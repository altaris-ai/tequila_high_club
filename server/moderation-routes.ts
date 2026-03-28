import { Router, Request, Response } from "express";
import { db } from "./db";
import { 
  contentReports, 
  contentViolations, 
  userWarnings, 
  userBans, 
  automatedModerationLogs,
  bannedKeywords,
  moderationQueue,
  communityPosts,
  postComments,
  users
} from "@shared/schema";
import { eq, desc, and, gte, lte, sql, count, or, isNull } from "drizzle-orm";
import { z } from "zod";
import OpenAI from "openai";

const router = Router();

// Initialize OpenAI for moderation (may be null if key not configured)
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

// Validation schemas
const reportContentSchema = z.object({
  contentType: z.enum(["post", "comment", "story", "message", "user"]),
  contentId: z.number(),
  reason: z.enum(["illegal", "csam", "violence", "hate_speech", "harassment", "spam", "misinformation", "nudity", "other"]),
  description: z.string().max(1000).optional(),
});

// ========================================
// CONTENT MODERATION SERVICE
// ========================================

async function moderateText(text: string): Promise<{
  flagged: boolean;
  categories: string[];
  scores: Record<string, number>;
}> {
  if (!openai) {
    return { flagged: false, categories: [], scores: {} };
  }
  try {
    const moderation = await openai.moderations.create({
      input: text,
    });
    
    const result = moderation.results[0];
    const flaggedCategories: string[] = [];
    const scores: Record<string, number> = {};
    
    // Map OpenAI categories to our categories
    const categoryMap: Record<string, string> = {
      'sexual': 'nudity',
      'sexual/minors': 'csam',
      'hate': 'hate_speech',
      'hate/threatening': 'violence',
      'harassment': 'harassment',
      'harassment/threatening': 'violence',
      'self-harm': 'self_harm',
      'self-harm/intent': 'self_harm',
      'self-harm/instructions': 'self_harm',
      'violence': 'violence',
      'violence/graphic': 'violence',
    };
    
    for (const [category, flagged] of Object.entries(result.categories)) {
      const mappedCategory = categoryMap[category] || category;
      const score = (result.category_scores as any)[category];
      scores[mappedCategory] = Math.max(scores[mappedCategory] || 0, score);
      
      if (flagged) {
        if (!flaggedCategories.includes(mappedCategory)) {
          flaggedCategories.push(mappedCategory);
        }
      }
    }
    
    return {
      flagged: result.flagged,
      categories: flaggedCategories,
      scores,
    };
  } catch (error) {
    console.error("OpenAI moderation error:", error);
    return { flagged: false, categories: [], scores: {} };
  }
}

async function checkBannedKeywords(text: string): Promise<{
  matched: boolean;
  keywords: Array<{ keyword: string; category: string; severity: string }>;
}> {
  const keywords = await db
    .select()
    .from(bannedKeywords)
    .where(eq(bannedKeywords.isActive, true));
  
  const matches: Array<{ keyword: string; category: string; severity: string }> = [];
  const lowerText = text.toLowerCase();
  
  for (const kw of keywords) {
    let matched = false;
    
    if (kw.matchType === "exact") {
      matched = lowerText === kw.keyword.toLowerCase();
    } else if (kw.matchType === "contains") {
      matched = lowerText.includes(kw.keyword.toLowerCase());
    } else if (kw.matchType === "regex") {
      try {
        matched = new RegExp(kw.keyword, "i").test(text);
      } catch (e) {
        // Invalid regex, skip
      }
    }
    
    if (matched) {
      matches.push({
        keyword: kw.keyword,
        category: kw.category,
        severity: kw.severity,
      });
    }
  }
  
  return {
    matched: matches.length > 0,
    keywords: matches,
  };
}

// Main moderation function - call this before saving content
export async function moderateContent(
  text: string,
  contentType: string,
  contentId: number,
  userId: number
): Promise<{
  allowed: boolean;
  action: string;
  reason?: string;
  categories?: string[];
}> {
  // Check for banned keywords first (fast)
  const keywordResult = await checkBannedKeywords(text);
  
  if (keywordResult.matched) {
    const criticalMatch = keywordResult.keywords.find(k => k.severity === "critical");
    
    if (criticalMatch) {
      // Log and auto-remove critical content
      await db.insert(automatedModerationLogs).values({
        contentType,
        contentId,
        userId,
        detectionType: "keyword_match",
        flaggedCategories: keywordResult.keywords.map(k => k.category),
        confidenceScores: { keyword_match: 1.0 },
        action: "auto_removed",
      });
      
      return {
        allowed: false,
        action: "auto_removed",
        reason: "Content violates community guidelines",
        categories: keywordResult.keywords.map(k => k.category),
      };
    }
    
    // High severity - flag for review
    if (keywordResult.keywords.some(k => k.severity === "high")) {
      await db.insert(automatedModerationLogs).values({
        contentType,
        contentId,
        userId,
        detectionType: "keyword_match",
        flaggedCategories: keywordResult.keywords.map(k => k.category),
        confidenceScores: { keyword_match: 0.9 },
        action: "flagged_review",
      });
      
      await db.insert(moderationQueue).values({
        contentType,
        contentId,
        userId,
        source: "auto_detection",
        priority: "high",
      });
    }
  }
  
  // Run AI moderation
  const aiResult = await moderateText(text);
  
  if (aiResult.flagged) {
    // Check for critical categories (CSAM, extreme violence)
    const criticalCategories = ["csam", "violence"];
    const hasCritical = aiResult.categories.some(c => criticalCategories.includes(c));
    
    const [logEntry] = await db.insert(automatedModerationLogs).values({
      contentType,
      contentId,
      userId,
      detectionType: "text_analysis",
      flaggedCategories: aiResult.categories,
      confidenceScores: aiResult.scores,
      action: hasCritical ? "auto_removed" : "flagged_review",
      rawResponse: aiResult,
    }).returning();
    
    if (hasCritical) {
      return {
        allowed: false,
        action: "auto_removed",
        reason: "Content violates community guidelines",
        categories: aiResult.categories,
      };
    }
    
    // Add to moderation queue
    await db.insert(moderationQueue).values({
      contentType,
      contentId,
      userId,
      source: "auto_detection",
      autoModLogId: logEntry.id,
      priority: aiResult.scores.hate_speech > 0.8 || aiResult.scores.violence > 0.8 ? "high" : "normal",
    });
  }
  
  return { allowed: true, action: "allowed" };
}

// ========================================
// PUBLIC ROUTES
// ========================================

// Get community guidelines
router.get("/guidelines", async (req: Request, res: Response) => {
  const guidelines = {
    version: "1.0",
    lastUpdated: "2025-01-01",
    philosophy: "We believe in free expression with common-sense boundaries. Our goal is to create a space where tequila enthusiasts can connect, share, and learn together without fear of harassment or exposure to harmful content.",
    
    principles: [
      {
        title: "Express Yourself Freely",
        description: "Share your opinions, debate, disagree, and engage in spirited discussions. We don't censor viewpoints or political speech.",
        icon: "💬"
      },
      {
        title: "Respect Others",
        description: "Disagree without being disagreeable. Attack ideas, not people. No doxxing, stalking, or targeted harassment.",
        icon: "🤝"
      },
      {
        title: "Keep It Legal",
        description: "Don't post anything that violates the law. This includes illegal substances, pirated content, and fraud.",
        icon: "⚖️"
      },
      {
        title: "Protect the Vulnerable",
        description: "Zero tolerance for content exploiting minors. Immediate permanent ban and report to authorities.",
        icon: "🛡️"
      }
    ],
    
    prohibited: [
      {
        category: "Zero Tolerance (Immediate Ban)",
        items: [
          "Child sexual abuse material (CSAM) or any sexualization of minors",
          "Credible threats of violence against individuals or groups",
          "Sharing private information to enable harassment (doxxing)",
          "Coordinating real-world violence or terrorism",
          "Non-consensual intimate images"
        ]
      },
      {
        category: "Content Removal + Warning",
        items: [
          "Targeted harassment campaigns against individuals",
          "Spam and commercial solicitation without disclosure",
          "Impersonation of other users or public figures",
          "Manipulation of engagement (fake likes, follows, etc.)",
          "Malware or phishing links"
        ]
      },
      {
        category: "May Be Restricted (Context-Dependent)",
        items: [
          "Graphic violence (may require content warning)",
          "Adult content (must be properly labeled)",
          "Controversial opinions (protected but may be labeled)",
          "Satire and parody (protected if clearly marked)"
        ]
      }
    ],
    
    allowed: [
      "Political speech and debate, even if controversial",
      "Criticism of public figures, brands, and institutions",
      "Sharing news and information, even if disputed",
      "Artistic expression including mature themes",
      "Discussing alcohol responsibly (we're a tequila app after all)",
      "Disagreeing with the majority opinion",
      "Calling out bad behavior publicly"
    ],
    
    enforcement: {
      strikes: [
        { level: 1, consequence: "Warning and content removal" },
        { level: 2, consequence: "24-hour posting restriction" },
        { level: 3, consequence: "7-day account suspension" },
        { level: 4, consequence: "Permanent account ban" }
      ],
      exceptions: "Zero-tolerance violations skip the strike system and result in immediate permanent bans.",
      appeals: "All enforcement actions can be appealed within 30 days. Appeals are reviewed by a different moderator than the original decision.",
      expiration: "Strikes expire after 90 days of good behavior."
    },
    
    reporting: {
      howTo: "Tap the three dots menu on any post, comment, or profile and select 'Report'.",
      timeline: "We aim to review all reports within 24 hours. Critical reports (illegal content, threats) are prioritized.",
      anonymous: "Reports are anonymous. The reported user will not know who reported them.",
      falseReports: "Submitting false reports to harass users may result in your account being suspended."
    }
  };
  
  res.json(guidelines);
});

// Report content
router.post("/report", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    const validation = reportContentSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ error: validation.error.errors[0].message });
    }
    
    const { contentType, contentId, reason, description } = validation.data;
    
    // Find the user who created the content
    let reportedUserId: number | null = null;
    
    if (contentType === "post") {
      const [post] = await db.select().from(communityPosts).where(eq(communityPosts.id, contentId)).limit(1);
      reportedUserId = post?.userId || null;
    } else if (contentType === "comment") {
      const [comment] = await db.select().from(postComments).where(eq(postComments.id, contentId)).limit(1);
      reportedUserId = comment?.userId || null;
    } else if (contentType === "user") {
      reportedUserId = contentId;
    }
    
    // Determine priority based on reason
    let priority = "normal";
    if (reason === "csam") priority = "critical";
    else if (reason === "violence" || reason === "illegal") priority = "high";
    
    const [report] = await db.insert(contentReports).values({
      reporterId: userId,
      contentType,
      contentId,
      reportedUserId,
      reason,
      description,
      priority,
    }).returning();
    
    // Add to moderation queue
    await db.insert(moderationQueue).values({
      contentType,
      contentId,
      userId: reportedUserId,
      source: "user_report",
      reportId: report.id,
      priority,
    });
    
    res.json({ 
      success: true, 
      message: "Report submitted. We'll review it within 24 hours.",
      reportId: report.id 
    });
  } catch (error) {
    console.error("Report error:", error);
    res.status(500).json({ error: "Failed to submit report" });
  }
});

// Check if user is banned
router.get("/ban-status", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    const activeBans = await db
      .select()
      .from(userBans)
      .where(and(
        eq(userBans.userId, userId),
        eq(userBans.isActive, true),
        or(
          isNull(userBans.expiresAt),
          gte(userBans.expiresAt, new Date())
        )
      ));
    
    if (activeBans.length === 0) {
      return res.json({ banned: false });
    }
    
    const fullBan = activeBans.find(b => b.banType === "full");
    if (fullBan) {
      return res.json({
        banned: true,
        type: "full",
        reason: fullBan.reason,
        expiresAt: fullBan.expiresAt,
        permanent: !fullBan.expiresAt,
      });
    }
    
    res.json({
      banned: true,
      type: "partial",
      restrictions: activeBans.map(b => ({
        type: b.banType,
        reason: b.reason,
        expiresAt: b.expiresAt,
      })),
    });
  } catch (error) {
    console.error("Ban status error:", error);
    res.status(500).json({ error: "Failed to check ban status" });
  }
});

// Get user's warnings
router.get("/warnings", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    const warnings = await db
      .select()
      .from(userWarnings)
      .where(eq(userWarnings.userId, userId))
      .orderBy(desc(userWarnings.createdAt));
    
    // Count active strikes (non-expired)
    const activeStrikes = warnings.filter(w => 
      !w.expiresAt || new Date(w.expiresAt) > new Date()
    ).length;
    
    res.json({
      warnings,
      activeStrikes,
      maxStrikes: 4,
    });
  } catch (error) {
    console.error("Get warnings error:", error);
    res.status(500).json({ error: "Failed to get warnings" });
  }
});

// Acknowledge warning
router.post("/warnings/:id/acknowledge", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    const { id } = req.params;
    
    await db
      .update(userWarnings)
      .set({ 
        acknowledged: true, 
        acknowledgedAt: new Date() 
      })
      .where(and(
        eq(userWarnings.id, parseInt(id)),
        eq(userWarnings.userId, userId)
      ));
    
    res.json({ success: true });
  } catch (error) {
    console.error("Acknowledge warning error:", error);
    res.status(500).json({ error: "Failed to acknowledge warning" });
  }
});

// Appeal a violation
router.post("/violations/:id/appeal", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    const { id } = req.params;
    const { reason } = req.body;
    
    if (!reason || reason.length < 20) {
      return res.status(400).json({ error: "Please provide a detailed appeal reason (at least 20 characters)" });
    }
    
    const [violation] = await db
      .select()
      .from(contentViolations)
      .where(and(
        eq(contentViolations.id, parseInt(id)),
        eq(contentViolations.userId, userId)
      ))
      .limit(1);
    
    if (!violation) {
      return res.status(404).json({ error: "Violation not found" });
    }
    
    if (violation.appealed) {
      return res.status(400).json({ error: "This violation has already been appealed" });
    }
    
    await db
      .update(contentViolations)
      .set({
        appealed: true,
        appealStatus: "pending",
        appealReason: reason,
      })
      .where(eq(contentViolations.id, parseInt(id)));
    
    // Add to moderation queue
    await db.insert(moderationQueue).values({
      contentType: violation.contentType,
      contentId: violation.contentId,
      userId,
      source: "appeal",
      priority: "normal",
    });
    
    res.json({ 
      success: true, 
      message: "Appeal submitted. We'll review it within 48 hours." 
    });
  } catch (error) {
    console.error("Appeal error:", error);
    res.status(500).json({ error: "Failed to submit appeal" });
  }
});

// ========================================
// ADMIN MODERATION ROUTES
// ========================================

// Get moderation queue
router.get("/admin/queue", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.isAdmin && user?.adminRole !== "moderator") {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const { status = "pending", priority, limit = 50 } = req.query;
    
    let query = db
      .select()
      .from(moderationQueue)
      .orderBy(
        sql`CASE priority WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'normal' THEN 3 ELSE 4 END`,
        desc(moderationQueue.createdAt)
      )
      .limit(Number(limit));
    
    const items = await query;
    
    res.json(items);
  } catch (error) {
    console.error("Get queue error:", error);
    res.status(500).json({ error: "Failed to get moderation queue" });
  }
});

// Get pending reports
router.get("/admin/reports", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.isAdmin && user?.adminRole !== "moderator") {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const { status = "pending" } = req.query;
    
    const reports = await db
      .select()
      .from(contentReports)
      .where(eq(contentReports.status, status as string))
      .orderBy(
        sql`CASE priority WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'normal' THEN 3 ELSE 4 END`,
        desc(contentReports.createdAt)
      )
      .limit(100);
    
    res.json(reports);
  } catch (error) {
    console.error("Get reports error:", error);
    res.status(500).json({ error: "Failed to get reports" });
  }
});

// Resolve a report
router.patch("/admin/reports/:id/resolve", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.isAdmin && user?.adminRole !== "moderator") {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const { id } = req.params;
    const { resolution, notes, issueWarning, issueBan, banDuration } = req.body;
    
    const [report] = await db
      .select()
      .from(contentReports)
      .where(eq(contentReports.id, parseInt(id)))
      .limit(1);
    
    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }
    
    // Update report
    await db
      .update(contentReports)
      .set({
        status: "resolved",
        resolution,
        notes,
        reviewedBy: userId,
        reviewedAt: new Date(),
      })
      .where(eq(contentReports.id, parseInt(id)));
    
    // If content was removed, create violation record
    if (resolution === "removed" && report.reportedUserId) {
      const [violation] = await db.insert(contentViolations).values({
        userId: report.reportedUserId,
        reportId: report.id,
        contentType: report.contentType,
        contentId: report.contentId,
        violationType: report.reason,
        severity: report.priority === "critical" ? "critical" : report.priority === "high" ? "severe" : "moderate",
        action: issueBan ? (banDuration ? "temp_ban" : "permanent_ban") : issueWarning ? "warning" : "content_removed",
        issuedBy: userId,
      }).returning();
      
      // Issue warning if specified
      if (issueWarning && report.reportedUserId) {
        const existingWarnings = await db
          .select({ count: count() })
          .from(userWarnings)
          .where(and(
            eq(userWarnings.userId, report.reportedUserId),
            or(
              isNull(userWarnings.expiresAt),
              gte(userWarnings.expiresAt, new Date())
            )
          ));
        
        const strikeLevel = (existingWarnings[0]?.count || 0) + 1;
        
        await db.insert(userWarnings).values({
          userId: report.reportedUserId,
          violationId: violation.id,
          warningType: `strike_${Math.min(strikeLevel, 4)}`,
          reason: `Violation: ${report.reason}`,
          expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
          issuedBy: userId,
        });
      }
      
      // Issue ban if specified
      if (issueBan && report.reportedUserId) {
        await db.insert(userBans).values({
          userId: report.reportedUserId,
          banType: "full",
          reason: `Violation: ${report.reason}`,
          violationId: violation.id,
          duration: banDuration ? "temporary" : "permanent",
          expiresAt: banDuration ? new Date(Date.now() + banDuration * 24 * 60 * 60 * 1000) : null,
          issuedBy: userId,
        });
      }
    }
    
    // Update moderation queue
    await db
      .update(moderationQueue)
      .set({ status: "completed", completedAt: new Date() })
      .where(eq(moderationQueue.reportId, parseInt(id)));
    
    res.json({ success: true });
  } catch (error) {
    console.error("Resolve report error:", error);
    res.status(500).json({ error: "Failed to resolve report" });
  }
});

// Get moderation stats
router.get("/admin/stats", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.isAdmin && user?.adminRole !== "moderator") {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const [pendingReports] = await db.select({ count: count() }).from(contentReports).where(eq(contentReports.status, "pending"));
    const [pendingQueue] = await db.select({ count: count() }).from(moderationQueue).where(eq(moderationQueue.status, "pending"));
    const [totalViolations] = await db.select({ count: count() }).from(contentViolations);
    const [activeBans] = await db.select({ count: count() }).from(userBans).where(eq(userBans.isActive, true));
    
    const recentReports = await db
      .select()
      .from(contentReports)
      .orderBy(desc(contentReports.createdAt))
      .limit(5);
    
    res.json({
      pendingReports: pendingReports?.count || 0,
      pendingQueue: pendingQueue?.count || 0,
      totalViolations: totalViolations?.count || 0,
      activeBans: activeBans?.count || 0,
      recentReports,
    });
  } catch (error) {
    console.error("Get stats error:", error);
    res.status(500).json({ error: "Failed to get moderation stats" });
  }
});

// Manage banned keywords
router.get("/admin/keywords", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const keywords = await db.select().from(bannedKeywords).orderBy(desc(bannedKeywords.createdAt));
    res.json(keywords);
  } catch (error) {
    console.error("Get keywords error:", error);
    res.status(500).json({ error: "Failed to get banned keywords" });
  }
});

router.post("/admin/keywords", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const { keyword, category, matchType, severity, action } = req.body;
    
    const [newKeyword] = await db.insert(bannedKeywords).values({
      keyword,
      category,
      matchType: matchType || "contains",
      severity: severity || "high",
      action: action || "flag",
      createdBy: userId,
    }).returning();
    
    res.status(201).json(newKeyword);
  } catch (error) {
    console.error("Create keyword error:", error);
    res.status(500).json({ error: "Failed to create banned keyword" });
  }
});

export default router;
