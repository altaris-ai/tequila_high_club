import { Router, Request, Response } from "express";
import { db } from "./db";
import { 
  affiliates, 
  affiliateTiers,
  affiliateLinks,
  affiliateClicks,
  affiliateReferrals,
  affiliateCommissions,
  affiliatePayouts,
  affiliateAssets,
  affiliateLeaderboards,
  affiliateBonuses,
  affiliateBonusClaims,
  affiliatePromoCodes,
  affiliateAchievements,
  affiliateAchievementUnlocks,
  affiliateWebhooks,
  affiliateDisputes,
  affiliateAnalytics,
  affiliateCurrencies,
  affiliateApiKeys,
  users
} from "@shared/schema";
import { eq, desc, and, gte, lte, sql, count, sum, inArray } from "drizzle-orm";
import crypto from "crypto";
import { z } from "zod";

// Validation schemas for new endpoints
const createPromoCodeSchema = z.object({
  code: z.string().min(3).max(20),
  discountType: z.enum(["percentage", "fixed"]).default("percentage"),
  discountValue: z.number().min(1).max(100),
  maxUses: z.number().optional(),
  validUntil: z.string().optional(),
});

const createWebhookSchema = z.object({
  url: z.string().url(),
  events: z.array(z.enum(["click", "conversion", "commission", "payout"])).min(1),
});

const createApiKeySchema = z.object({
  name: z.string().min(1).max(100),
  permissions: z.array(z.enum(["read", "write", "webhooks"])).default(["read"]),
});

const submitDisputeSchema = z.object({
  type: z.enum(["missing_commission", "incorrect_amount", "delayed_payout", "other"]),
  description: z.string().min(10).max(2000),
  commissionId: z.number().optional(),
  evidence: z.any().optional(),
});

const createLinkSchema = z.object({
  name: z.string().min(1).max(100),
  destinationUrl: z.string().url(),
});

const router = Router();

// Generate unique affiliate code
function generateAffiliateCode(username: string): string {
  const base = username.slice(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${base}${suffix}`;
}

// ========================================
// PUBLIC ROUTES (No auth required)
// ========================================

// Track affiliate click
router.get("/ref/:code", async (req: Request, res: Response) => {
  try {
    const { code } = req.params;
    const { redirect = "/" } = req.query;
    
    // Find affiliate by code
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.affiliateCode, code))
      .limit(1);
    
    if (!affiliate || affiliate.status !== "active") {
      return res.redirect(redirect as string);
    }
    
    // Get visitor info
    const visitorId = req.cookies?.visitor_id || crypto.randomBytes(16).toString('hex');
    const ipAddress = req.ip || req.headers['x-forwarded-for']?.toString() || '';
    const userAgent = req.headers['user-agent'] || '';
    const referrer = req.headers['referer'] || '';
    
    // Record click
    await db.insert(affiliateClicks).values({
      affiliateId: affiliate.id,
      visitorId,
      ipAddress,
      userAgent,
      referrer,
      device: userAgent.includes('Mobile') ? 'mobile' : userAgent.includes('Tablet') ? 'tablet' : 'desktop',
      browser: extractBrowser(userAgent),
    });
    
    // Update affiliate stats
    await db
      .update(affiliates)
      .set({ 
        totalReferrals: sql`${affiliates.totalReferrals} + 1`,
        updatedAt: new Date()
      })
      .where(eq(affiliates.id, affiliate.id));
    
    // Get tier for cookie duration
    let cookieDays = 30;
    if (affiliate.tierId) {
      const [tier] = await db
        .select()
        .from(affiliateTiers)
        .where(eq(affiliateTiers.id, affiliate.tierId))
        .limit(1);
      if (tier) cookieDays = tier.cookieDays;
    }
    
    // Set cookies
    res.cookie('affiliate_code', code, { 
      maxAge: cookieDays * 24 * 60 * 60 * 1000,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production'
    });
    res.cookie('visitor_id', visitorId, { 
      maxAge: 365 * 24 * 60 * 60 * 1000,
      httpOnly: true
    });
    
    res.redirect(redirect as string);
  } catch (error) {
    console.error("Affiliate click tracking error:", error);
    res.redirect(req.query.redirect as string || "/");
  }
});

// Track link-specific click
router.get("/link/:slug", async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    
    const [link] = await db
      .select()
      .from(affiliateLinks)
      .where(eq(affiliateLinks.slug, slug))
      .limit(1);
    
    if (!link || !link.isActive) {
      return res.redirect("/");
    }
    
    // Get affiliate
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.id, link.affiliateId))
      .limit(1);
    
    if (!affiliate || affiliate.status !== "active") {
      return res.redirect(link.destinationUrl);
    }
    
    const visitorId = req.cookies?.visitor_id || crypto.randomBytes(16).toString('hex');
    const isUnique = !req.cookies?.visitor_id;
    
    // Record click
    await db.insert(affiliateClicks).values({
      affiliateId: affiliate.id,
      linkId: link.id,
      visitorId,
      ipAddress: req.ip || '',
      userAgent: req.headers['user-agent'] || '',
      referrer: req.headers['referer'] || '',
      device: req.headers['user-agent']?.includes('Mobile') ? 'mobile' : 'desktop',
    });
    
    // Update link stats
    await db
      .update(affiliateLinks)
      .set({ 
        clicks: sql`${affiliateLinks.clicks} + 1`,
        uniqueClicks: isUnique ? sql`${affiliateLinks.uniqueClicks} + 1` : affiliateLinks.uniqueClicks
      })
      .where(eq(affiliateLinks.id, link.id));
    
    // Set cookies
    res.cookie('affiliate_code', affiliate.affiliateCode, { 
      maxAge: 30 * 24 * 60 * 60 * 1000,
      httpOnly: true
    });
    res.cookie('visitor_id', visitorId, { 
      maxAge: 365 * 24 * 60 * 60 * 1000,
      httpOnly: true
    });
    
    res.redirect(link.destinationUrl);
  } catch (error) {
    console.error("Link click error:", error);
    res.redirect("/");
  }
});

// Get public affiliate tiers info
router.get("/tiers", async (_req: Request, res: Response) => {
  try {
    const tiers = await db
      .select({
        id: affiliateTiers.id,
        name: affiliateTiers.name,
        commissionRate: affiliateTiers.commissionRate,
        recurringCommissionRate: affiliateTiers.recurringCommissionRate,
        secondTierRate: affiliateTiers.secondTierRate,
        cookieDays: affiliateTiers.cookieDays,
        minimumPayout: affiliateTiers.minimumPayout,
        benefits: affiliateTiers.benefits,
      })
      .from(affiliateTiers)
      .where(eq(affiliateTiers.isActive, true))
      .orderBy(affiliateTiers.minReferrals);
    
    res.json(tiers);
  } catch (error) {
    console.error("Get tiers error:", error);
    res.status(500).json({ error: "Failed to fetch affiliate tiers" });
  }
});

// Get public historical leaderboard (from affiliateLeaderboards table)
router.get("/leaderboard/historical", async (req: Request, res: Response) => {
  try {
    const { period = "monthly", limit = 10 } = req.query;
    
    const currentPeriod = new Date().toISOString().slice(0, 7); // YYYY-MM
    
    const leaderboard = await db
      .select({
        rank: affiliateLeaderboards.rank,
        referrals: affiliateLeaderboards.referrals,
        conversions: affiliateLeaderboards.conversions,
        earnings: affiliateLeaderboards.earnings,
        affiliateCode: affiliates.affiliateCode,
        username: users.username,
        avatar: users.avatar,
      })
      .from(affiliateLeaderboards)
      .innerJoin(affiliates, eq(affiliateLeaderboards.affiliateId, affiliates.id))
      .innerJoin(users, eq(affiliates.userId, users.id))
      .where(
        and(
          eq(affiliateLeaderboards.period, currentPeriod),
          eq(affiliateLeaderboards.periodType, period as string)
        )
      )
      .orderBy(affiliateLeaderboards.rank)
      .limit(Number(limit));
    
    res.json(leaderboard);
  } catch (error) {
    console.error("Leaderboard error:", error);
    res.status(500).json({ error: "Failed to fetch leaderboard" });
  }
});

// ========================================
// AUTHENTICATED AFFILIATE ROUTES
// ========================================

// Apply for affiliate program
router.post("/apply", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    const { website, socialMedia, promotionMethods, paypalEmail } = req.body;
    
    // Check if already an affiliate
    const [existing] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (existing) {
      return res.status(400).json({ error: "Already registered as affiliate", affiliate: existing });
    }
    
    // Get user info
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    
    // Get starter tier
    const [starterTier] = await db
      .select()
      .from(affiliateTiers)
      .where(eq(affiliateTiers.name, "starter"))
      .limit(1);
    
    // Check if referred by another affiliate
    const referringCode = req.cookies?.affiliate_code;
    let parentAffiliateId = null;
    
    if (referringCode) {
      const [parentAffiliate] = await db
        .select()
        .from(affiliates)
        .where(eq(affiliates.affiliateCode, referringCode))
        .limit(1);
      if (parentAffiliate) {
        parentAffiliateId = parentAffiliate.id;
      }
    }
    
    // Create affiliate
    const affiliateCode = generateAffiliateCode(user.username);
    
    const [newAffiliate] = await db
      .insert(affiliates)
      .values({
        userId,
        affiliateCode,
        tierId: starterTier?.id || null,
        parentAffiliateId,
        status: "pending",
        paypalEmail,
        website,
        socialMedia,
        promotionMethods,
      })
      .returning();
    
    res.status(201).json({
      message: "Affiliate application submitted successfully",
      affiliate: newAffiliate,
      referralLink: `${process.env.BASE_URL || ''}/api/affiliate/ref/${affiliateCode}`,
    });
  } catch (error) {
    console.error("Affiliate apply error:", error);
    res.status(500).json({ error: "Failed to submit affiliate application" });
  }
});

// Get my affiliate dashboard
router.get("/dashboard", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate) {
      return res.status(404).json({ error: "Not registered as affiliate", isAffiliate: false });
    }
    
    // Get tier info
    let tier = null;
    if (affiliate.tierId) {
      [tier] = await db
        .select()
        .from(affiliateTiers)
        .where(eq(affiliateTiers.id, affiliate.tierId))
        .limit(1);
    }
    
    // Get recent referrals
    const recentReferrals = await db
      .select({
        id: affiliateReferrals.id,
        status: affiliateReferrals.status,
        lifetimeValue: affiliateReferrals.lifetimeValue,
        createdAt: affiliateReferrals.createdAt,
        username: users.username,
      })
      .from(affiliateReferrals)
      .innerJoin(users, eq(affiliateReferrals.referredUserId, users.id))
      .where(eq(affiliateReferrals.affiliateId, affiliate.id))
      .orderBy(desc(affiliateReferrals.createdAt))
      .limit(10);
    
    // Get recent commissions
    const recentCommissions = await db
      .select()
      .from(affiliateCommissions)
      .where(eq(affiliateCommissions.affiliateId, affiliate.id))
      .orderBy(desc(affiliateCommissions.createdAt))
      .limit(10);
    
    // Get payout history
    const payouts = await db
      .select()
      .from(affiliatePayouts)
      .where(eq(affiliatePayouts.affiliateId, affiliate.id))
      .orderBy(desc(affiliatePayouts.createdAt))
      .limit(5);
    
    // Get performance stats for current month
    const currentMonth = new Date();
    currentMonth.setDate(1);
    currentMonth.setHours(0, 0, 0, 0);
    
    const [monthlyStats] = await db
      .select({
        clicks: count(affiliateClicks.id),
        conversions: count(sql`CASE WHEN ${affiliateClicks.converted} = true THEN 1 END`),
      })
      .from(affiliateClicks)
      .where(
        and(
          eq(affiliateClicks.affiliateId, affiliate.id),
          gte(affiliateClicks.createdAt, currentMonth)
        )
      );
    
    // Get links
    const links = await db
      .select()
      .from(affiliateLinks)
      .where(eq(affiliateLinks.affiliateId, affiliate.id))
      .orderBy(desc(affiliateLinks.clicks));
    
    res.json({
      affiliate,
      tier,
      stats: {
        totalReferrals: affiliate.totalReferrals,
        activeReferrals: affiliate.activeReferrals,
        totalEarnings: affiliate.totalEarnings,
        pendingEarnings: affiliate.pendingEarnings,
        paidEarnings: affiliate.paidEarnings,
        conversionRate: affiliate.conversionRate,
        monthlyClicks: monthlyStats?.clicks || 0,
        monthlyConversions: monthlyStats?.conversions || 0,
      },
      recentReferrals,
      recentCommissions,
      payouts,
      links,
      referralLink: `${process.env.BASE_URL || ''}/api/affiliate/ref/${affiliate.affiliateCode}`,
    });
  } catch (error) {
    console.error("Affiliate dashboard error:", error);
    res.status(500).json({ error: "Failed to fetch affiliate dashboard" });
  }
});

// Create custom tracking link
router.post("/links", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate || affiliate.status !== "active") {
      return res.status(403).json({ error: "Active affiliate status required" });
    }
    
    const { name, destinationUrl, utmSource, utmMedium, utmCampaign } = req.body;
    
    // Generate unique slug
    const slug = `${affiliate.affiliateCode.toLowerCase()}-${crypto.randomBytes(4).toString('hex')}`;
    
    const [link] = await db
      .insert(affiliateLinks)
      .values({
        affiliateId: affiliate.id,
        name,
        slug,
        destinationUrl: destinationUrl || "/",
        utmSource,
        utmMedium,
        utmCampaign,
      })
      .returning();
    
    res.status(201).json({
      link,
      trackingUrl: `${process.env.BASE_URL || ''}/api/affiliate/link/${slug}`,
    });
  } catch (error) {
    console.error("Create link error:", error);
    res.status(500).json({ error: "Failed to create tracking link" });
  }
});

// Get link stats
router.get("/links/:id/stats", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const linkId = parseInt(req.params.id);
    
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    const [link] = await db
      .select()
      .from(affiliateLinks)
      .where(eq(affiliateLinks.id, linkId))
      .limit(1);
    
    if (!link) {
      return res.status(404).json({ error: "Link not found" });
    }
    
    // Verify ownership
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate || link.affiliateId !== affiliate.id) {
      return res.status(403).json({ error: "Not authorized" });
    }
    
    // Get click breakdown by device
    const deviceStats = await db
      .select({
        device: affiliateClicks.device,
        count: count(),
      })
      .from(affiliateClicks)
      .where(eq(affiliateClicks.linkId, linkId))
      .groupBy(affiliateClicks.device);
    
    // Get clicks over time (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const clicksOverTime = await db
      .select({
        date: sql<string>`DATE(${affiliateClicks.createdAt})`,
        clicks: count(),
      })
      .from(affiliateClicks)
      .where(
        and(
          eq(affiliateClicks.linkId, linkId),
          gte(affiliateClicks.createdAt, thirtyDaysAgo)
        )
      )
      .groupBy(sql`DATE(${affiliateClicks.createdAt})`)
      .orderBy(sql`DATE(${affiliateClicks.createdAt})`);
    
    res.json({
      link,
      deviceStats,
      clicksOverTime,
      conversionRate: link.clicks > 0 ? (link.conversions / link.clicks * 100).toFixed(2) : 0,
    });
  } catch (error) {
    console.error("Link stats error:", error);
    res.status(500).json({ error: "Failed to fetch link stats" });
  }
});

// Request payout
router.post("/payouts/request", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate || affiliate.status !== "active") {
      return res.status(403).json({ error: "Active affiliate status required" });
    }
    
    // Get tier for minimum payout
    let minimumPayout = 5000; // $50 default
    if (affiliate.tierId) {
      const [tier] = await db
        .select()
        .from(affiliateTiers)
        .where(eq(affiliateTiers.id, affiliate.tierId))
        .limit(1);
      if (tier) minimumPayout = tier.minimumPayout;
    }
    
    if (affiliate.pendingEarnings < minimumPayout) {
      return res.status(400).json({ 
        error: `Minimum payout amount is $${(minimumPayout / 100).toFixed(2)}. Current balance: $${(affiliate.pendingEarnings / 100).toFixed(2)}` 
      });
    }
    
    // Check payout method is set
    if (!affiliate.paypalEmail && !affiliate.stripeAccountId) {
      return res.status(400).json({ error: "Please set up a payout method first" });
    }
    
    // Create payout request
    const periodStart = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const periodEnd = new Date().toISOString().split('T')[0];
    
    const [payout] = await db
      .insert(affiliatePayouts)
      .values({
        affiliateId: affiliate.id,
        amount: affiliate.pendingEarnings,
        method: affiliate.payoutMethod || "paypal",
        status: "pending",
        periodStart,
        periodEnd,
      })
      .returning();
    
    res.status(201).json({
      message: "Payout request submitted successfully",
      payout,
    });
  } catch (error) {
    console.error("Payout request error:", error);
    res.status(500).json({ error: "Failed to submit payout request" });
  }
});

// Update payout settings
router.patch("/settings", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    const { paypalEmail, payoutMethod, website, socialMedia } = req.body;
    
    const [affiliate] = await db
      .update(affiliates)
      .set({
        paypalEmail,
        payoutMethod,
        website,
        socialMedia,
        updatedAt: new Date(),
      })
      .where(eq(affiliates.userId, userId))
      .returning();
    
    if (!affiliate) {
      return res.status(404).json({ error: "Affiliate not found" });
    }
    
    res.json({ message: "Settings updated", affiliate });
  } catch (error) {
    console.error("Update settings error:", error);
    res.status(500).json({ error: "Failed to update settings" });
  }
});

// Get promotional assets
router.get("/assets", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate) {
      return res.status(404).json({ error: "Not registered as affiliate" });
    }
    
    // Get tier name for access control
    let tierName = "starter";
    if (affiliate.tierId) {
      const [tier] = await db
        .select()
        .from(affiliateTiers)
        .where(eq(affiliateTiers.id, affiliate.tierId))
        .limit(1);
      if (tier) tierName = tier.name;
    }
    
    const tierOrder = ["starter", "bronze", "silver", "gold", "platinum", "diamond"];
    const tierIndex = tierOrder.indexOf(tierName);
    
    // Get assets available to this tier
    const assets = await db
      .select()
      .from(affiliateAssets)
      .where(eq(affiliateAssets.isActive, true));
    
    // Filter by tier access
    const accessibleAssets = assets.filter(asset => {
      const assetTierIndex = tierOrder.indexOf(asset.minTier || "starter");
      return tierIndex >= assetTierIndex;
    });
    
    res.json(accessibleAssets);
  } catch (error) {
    console.error("Get assets error:", error);
    res.status(500).json({ error: "Failed to fetch assets" });
  }
});

// Get available bonuses
router.get("/bonuses", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate) {
      return res.status(404).json({ error: "Not registered as affiliate" });
    }
    
    const now = new Date();
    
    // Get active bonuses
    const bonuses = await db
      .select()
      .from(affiliateBonuses)
      .where(
        and(
          eq(affiliateBonuses.isActive, true),
          lte(affiliateBonuses.startDate, now),
          gte(affiliateBonuses.endDate, now)
        )
      );
    
    // Get claimed bonuses
    const claims = await db
      .select()
      .from(affiliateBonusClaims)
      .where(eq(affiliateBonusClaims.affiliateId, affiliate.id));
    
    const claimedBonusIds = new Set(claims.map(c => c.bonusId));
    
    // Mark which bonuses are claimed
    const bonusesWithStatus = bonuses.map(bonus => ({
      ...bonus,
      claimed: claimedBonusIds.has(bonus.id),
      claimStatus: claims.find(c => c.bonusId === bonus.id)?.status,
    }));
    
    res.json(bonusesWithStatus);
  } catch (error) {
    console.error("Get bonuses error:", error);
    res.status(500).json({ error: "Failed to fetch bonuses" });
  }
});

// ========================================
// ADMIN ROUTES
// ========================================

// Get all affiliates (admin)
router.get("/admin/affiliates", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    
    // Check admin
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    
    let query = db
      .select({
        affiliate: affiliates,
        user: {
          id: users.id,
          username: users.username,
          email: users.email,
          avatar: users.avatar,
        },
        tier: affiliateTiers,
      })
      .from(affiliates)
      .innerJoin(users, eq(affiliates.userId, users.id))
      .leftJoin(affiliateTiers, eq(affiliates.tierId, affiliateTiers.id));
    
    if (status) {
      query = query.where(eq(affiliates.status, status as string)) as any;
    }
    
    const results = await query
      .orderBy(desc(affiliates.createdAt))
      .limit(Number(limit))
      .offset(offset);
    
    // Get total count
    const [{ total }] = await db
      .select({ total: count() })
      .from(affiliates);
    
    res.json({
      affiliates: results,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error("Admin affiliates error:", error);
    res.status(500).json({ error: "Failed to fetch affiliates" });
  }
});

// Approve/Reject affiliate (admin)
router.patch("/admin/affiliates/:id/status", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const affiliateId = parseInt(req.params.id);
    
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const { status, notes } = req.body;
    
    if (!["pending", "active", "suspended", "banned"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }
    
    const updateData: any = { status, updatedAt: new Date() };
    if (status === "active") {
      updateData.approvedAt = new Date();
      updateData.approvedBy = userId;
    }
    if (notes) {
      updateData.notes = notes;
    }
    
    const [affiliate] = await db
      .update(affiliates)
      .set(updateData)
      .where(eq(affiliates.id, affiliateId))
      .returning();
    
    res.json({ message: `Affiliate ${status}`, affiliate });
  } catch (error) {
    console.error("Update affiliate status error:", error);
    res.status(500).json({ error: "Failed to update affiliate status" });
  }
});

// Process payout (admin)
router.patch("/admin/payouts/:id/process", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const payoutId = parseInt(req.params.id);
    
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const { status, transactionId, failureReason } = req.body;
    
    const [payout] = await db
      .select()
      .from(affiliatePayouts)
      .where(eq(affiliatePayouts.id, payoutId))
      .limit(1);
    
    if (!payout) {
      return res.status(404).json({ error: "Payout not found" });
    }
    
    const updateData: any = {
      status,
      processedBy: userId,
      processedAt: new Date(),
    };
    
    if (status === "completed") {
      if (payout.method === "paypal") {
        updateData.paypalTransactionId = transactionId;
      } else if (payout.method === "stripe") {
        updateData.stripeTransferId = transactionId;
      } else {
        updateData.bankReference = transactionId;
      }
      
      // Update affiliate earnings
      await db
        .update(affiliates)
        .set({
          pendingEarnings: sql`${affiliates.pendingEarnings} - ${payout.amount}`,
          paidEarnings: sql`${affiliates.paidEarnings} + ${payout.amount}`,
          updatedAt: new Date(),
        })
        .where(eq(affiliates.id, payout.affiliateId));
      
      // Mark commissions as paid
      await db
        .update(affiliateCommissions)
        .set({ status: "paid", paidAt: new Date(), payoutId })
        .where(
          and(
            eq(affiliateCommissions.affiliateId, payout.affiliateId),
            eq(affiliateCommissions.status, "approved")
          )
        );
    } else if (status === "failed") {
      updateData.failureReason = failureReason;
    }
    
    const [updatedPayout] = await db
      .update(affiliatePayouts)
      .set(updateData)
      .where(eq(affiliatePayouts.id, payoutId))
      .returning();
    
    res.json({ message: `Payout ${status}`, payout: updatedPayout });
  } catch (error) {
    console.error("Process payout error:", error);
    res.status(500).json({ error: "Failed to process payout" });
  }
});

// Get affiliate analytics (admin)
router.get("/admin/analytics", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    // Total affiliates by status
    const affiliatesByStatus = await db
      .select({
        status: affiliates.status,
        count: count(),
      })
      .from(affiliates)
      .groupBy(affiliates.status);
    
    // Total earnings and payouts
    const [totals] = await db
      .select({
        totalEarnings: sum(affiliates.totalEarnings),
        pendingEarnings: sum(affiliates.pendingEarnings),
        paidEarnings: sum(affiliates.paidEarnings),
        totalReferrals: sum(affiliates.totalReferrals),
      })
      .from(affiliates);
    
    // Pending payouts
    const [pendingPayouts] = await db
      .select({
        count: count(),
        amount: sum(affiliatePayouts.amount),
      })
      .from(affiliatePayouts)
      .where(eq(affiliatePayouts.status, "pending"));
    
    // Top performers
    const topPerformers = await db
      .select({
        affiliateCode: affiliates.affiliateCode,
        username: users.username,
        totalReferrals: affiliates.totalReferrals,
        totalEarnings: affiliates.totalEarnings,
      })
      .from(affiliates)
      .innerJoin(users, eq(affiliates.userId, users.id))
      .where(eq(affiliates.status, "active"))
      .orderBy(desc(affiliates.totalEarnings))
      .limit(10);
    
    res.json({
      affiliatesByStatus,
      totals,
      pendingPayouts,
      topPerformers,
    });
  } catch (error) {
    console.error("Admin analytics error:", error);
    res.status(500).json({ error: "Failed to fetch analytics" });
  }
});

// Create/Update affiliate tier (admin)
router.post("/admin/tiers", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const { 
      name, minReferrals, minRevenue, commissionRate, 
      recurringCommissionRate, secondTierRate, cookieDays, 
      minimumPayout, benefits 
    } = req.body;
    
    const [tier] = await db
      .insert(affiliateTiers)
      .values({
        name,
        minReferrals: minReferrals || 0,
        minRevenue: minRevenue || 0,
        commissionRate,
        recurringCommissionRate: recurringCommissionRate || 0,
        secondTierRate: secondTierRate || 0,
        cookieDays: cookieDays || 30,
        minimumPayout: minimumPayout || 5000,
        benefits,
      })
      .returning();
    
    res.status(201).json({ tier });
  } catch (error) {
    console.error("Create tier error:", error);
    res.status(500).json({ error: "Failed to create tier" });
  }
});

// Create promotional asset (admin)
router.post("/admin/assets", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const { name, description, type, category, fileUrl, thumbnailUrl, dimensions, copyText, htmlCode, minTier } = req.body;
    
    const [asset] = await db
      .insert(affiliateAssets)
      .values({
        name,
        description,
        type,
        category,
        fileUrl,
        thumbnailUrl,
        dimensions,
        copyText,
        htmlCode,
        minTier: minTier || "starter",
      })
      .returning();
    
    res.status(201).json({ asset });
  } catch (error) {
    console.error("Create asset error:", error);
    res.status(500).json({ error: "Failed to create asset" });
  }
});

// ========================================
// PROMO CODES
// ========================================

// Get affiliate's promo codes
router.get("/promo-codes", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate) return res.status(404).json({ error: "Affiliate not found" });
    
    const codes = await db
      .select()
      .from(affiliatePromoCodes)
      .where(eq(affiliatePromoCodes.affiliateId, affiliate.id))
      .orderBy(desc(affiliatePromoCodes.createdAt));
    
    res.json(codes);
  } catch (error) {
    console.error("Get promo codes error:", error);
    res.status(500).json({ error: "Failed to get promo codes" });
  }
});

// Create promo code
router.post("/promo-codes", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    
    const validation = createPromoCodeSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ error: validation.error.errors[0].message });
    }
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate || affiliate.status !== "active") {
      return res.status(403).json({ error: "Active affiliate account required" });
    }
    
    const { code, discountType, discountValue, maxUses, validUntil } = validation.data;
    
    const [promoCode] = await db
      .insert(affiliatePromoCodes)
      .values({
        affiliateId: affiliate.id,
        code: code.toUpperCase(),
        discountType,
        discountValue,
        maxUses,
        validUntil: validUntil ? new Date(validUntil) : null,
      })
      .returning();
    
    res.status(201).json(promoCode);
  } catch (error: any) {
    if (error.code === '23505') {
      return res.status(400).json({ error: "Promo code already exists" });
    }
    console.error("Create promo code error:", error);
    res.status(500).json({ error: "Failed to create promo code" });
  }
});

// ========================================
// ACHIEVEMENTS
// ========================================

// Get all achievements with unlock status
router.get("/achievements", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate) return res.status(404).json({ error: "Affiliate not found" });
    
    const allAchievements = await db.select().from(affiliateAchievements);
    const unlocked = await db
      .select()
      .from(affiliateAchievementUnlocks)
      .where(eq(affiliateAchievementUnlocks.affiliateId, affiliate.id));
    
    const unlockedIds = new Set(unlocked.map(u => u.achievementId));
    
    const result = allAchievements.map(achievement => ({
      ...achievement,
      unlocked: unlockedIds.has(achievement.id),
      unlockedAt: unlocked.find(u => u.achievementId === achievement.id)?.unlockedAt,
    }));
    
    res.json(result);
  } catch (error) {
    console.error("Get achievements error:", error);
    res.status(500).json({ error: "Failed to get achievements" });
  }
});

// ========================================
// LEADERBOARD
// ========================================

// Get affiliate leaderboard
router.get("/leaderboard", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    
    const topAffiliates = await db
      .select({
        affiliateCode: affiliates.affiliateCode,
        totalEarnings: affiliates.totalEarnings,
        totalReferrals: affiliates.totalReferrals,
        userId: affiliates.userId,
      })
      .from(affiliates)
      .where(eq(affiliates.status, "active"))
      .orderBy(desc(affiliates.totalEarnings))
      .limit(20);
    
    const userIds = topAffiliates.map(a => a.userId);
    let userMap = new Map<number, { id: number; username: string | null; avatar: string | null }>();
    if (userIds.length > 0) {
      const userDetails = await db
        .select({ id: users.id, username: users.username, avatar: users.avatar })
        .from(users)
        .where(inArray(users.id, userIds));
      userMap = new Map(userDetails.map(u => [u.id, u]));
    }
    
    const leaderboard = topAffiliates.map((a, i) => {
      const user = userMap.get(a.userId);
      return {
        rank: i + 1,
        affiliateCode: a.affiliateCode,
        username: user?.username || "Anonymous",
        avatar: user?.avatar,
        earnings: a.totalEarnings,
        referrals: a.totalReferrals,
        isCurrentUser: userId ? a.userId === userId : false,
      };
    });
    
    res.json(leaderboard);
  } catch (error) {
    console.error("Get leaderboard error:", error);
    res.status(500).json({ error: "Failed to get leaderboard" });
  }
});

// ========================================
// NETWORK (Sub-affiliates)
// ========================================

// Get affiliate network (sub-affiliates)
router.get("/network", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate) return res.status(404).json({ error: "Affiliate not found" });
    
    const subAffiliates = await db
      .select({
        id: affiliates.id,
        affiliateCode: affiliates.affiliateCode,
        userId: affiliates.userId,
        status: affiliates.status,
        totalReferrals: affiliates.totalReferrals,
        totalEarnings: affiliates.totalEarnings,
        createdAt: affiliates.createdAt,
      })
      .from(affiliates)
      .where(eq(affiliates.parentAffiliateId, affiliate.id));
    
    const userIds = subAffiliates.map(a => a.userId);
    const userDetails = userIds.length > 0 
      ? await db.select({ id: users.id, username: users.username }).from(users).where(inArray(users.id, userIds))
      : [];
    
    const userMap = new Map(userDetails.map(u => [u.id, u]));
    
    const network = subAffiliates.map(sub => ({
      ...sub,
      username: userMap.get(sub.userId)?.username || "Unknown",
      tier: "starter",
      joinedAt: sub.createdAt,
      earnings: sub.totalEarnings,
      referrals: sub.totalReferrals,
    }));
    
    res.json(network);
  } catch (error) {
    console.error("Get network error:", error);
    res.status(500).json({ error: "Failed to get network" });
  }
});

// ========================================
// ANALYTICS
// ========================================

// Get affiliate analytics
router.get("/analytics", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    
    const { range = "30d" } = req.query;
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate) return res.status(404).json({ error: "Affiliate not found" });
    
    // Calculate date range
    let days = 30;
    if (range === "7d") days = 7;
    else if (range === "90d") days = 90;
    else if (range === "1y") days = 365;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    // Get analytics data
    const analyticsData = await db
      .select()
      .from(affiliateAnalytics)
      .where(and(
        eq(affiliateAnalytics.affiliateId, affiliate.id),
        gte(affiliateAnalytics.date, startDate.toISOString().split('T')[0])
      ))
      .orderBy(affiliateAnalytics.date);
    
    // Get click data for the period
    const clickData = await db
      .select({ count: count() })
      .from(affiliateClicks)
      .where(and(
        eq(affiliateClicks.affiliateId, affiliate.id),
        gte(affiliateClicks.createdAt, startDate)
      ));
    
    // Get conversion data
    const conversionData = await db
      .select({ count: count() })
      .from(affiliateReferrals)
      .where(and(
        eq(affiliateReferrals.affiliateId, affiliate.id),
        gte(affiliateReferrals.createdAt, startDate)
      ));
    
    const totalClicks = clickData[0]?.count || 0;
    const totalConversions = conversionData[0]?.count || 0;
    
    res.json({
      daily: analyticsData.map(d => ({
        date: d.date,
        clicks: d.clicks,
        conversions: d.conversions,
        revenue: d.revenue,
        commissions: d.commissions,
      })),
      summary: {
        totalClicks,
        totalConversions,
        totalRevenue: affiliate.totalEarnings,
        avgConversionRate: totalClicks > 0 ? (totalConversions / totalClicks) * 100 : 0,
        bestDay: analyticsData.length > 0 
          ? analyticsData.reduce((best, d) => d.commissions > best.commissions ? d : best).date 
          : null,
        topProduct: "Premium Subscription",
      }
    });
  } catch (error) {
    console.error("Get analytics error:", error);
    res.status(500).json({ error: "Failed to get analytics" });
  }
});

// ========================================
// WEBHOOKS
// ========================================

// Get affiliate webhooks
router.get("/webhooks", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate) return res.status(404).json({ error: "Affiliate not found" });
    
    const hooks = await db
      .select({
        id: affiliateWebhooks.id,
        url: affiliateWebhooks.url,
        events: affiliateWebhooks.events,
        isActive: affiliateWebhooks.isActive,
        lastTriggeredAt: affiliateWebhooks.lastTriggeredAt,
        failureCount: affiliateWebhooks.failureCount,
      })
      .from(affiliateWebhooks)
      .where(eq(affiliateWebhooks.affiliateId, affiliate.id));
    
    res.json(hooks);
  } catch (error) {
    console.error("Get webhooks error:", error);
    res.status(500).json({ error: "Failed to get webhooks" });
  }
});

// Create webhook
router.post("/webhooks", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    
    const validation = createWebhookSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ error: validation.error.errors[0].message });
    }
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate || affiliate.status !== "active") {
      return res.status(403).json({ error: "Active affiliate account required" });
    }
    
    const { url, events } = validation.data;
    const secret = crypto.randomBytes(32).toString('hex');
    
    const [webhook] = await db
      .insert(affiliateWebhooks)
      .values({
        affiliateId: affiliate.id,
        url,
        secret,
        events,
      })
      .returning();
    
    res.status(201).json({ ...webhook, secret });
  } catch (error) {
    console.error("Create webhook error:", error);
    res.status(500).json({ error: "Failed to create webhook" });
  }
});

// ========================================
// API KEYS
// ========================================

// Get API keys
router.get("/api-keys", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate) return res.status(404).json({ error: "Affiliate not found" });
    
    const keys = await db
      .select({
        id: affiliateApiKeys.id,
        name: affiliateApiKeys.name,
        keyPrefix: affiliateApiKeys.keyPrefix,
        permissions: affiliateApiKeys.permissions,
        isActive: affiliateApiKeys.isActive,
        lastUsedAt: affiliateApiKeys.lastUsedAt,
        createdAt: affiliateApiKeys.createdAt,
      })
      .from(affiliateApiKeys)
      .where(eq(affiliateApiKeys.affiliateId, affiliate.id));
    
    res.json(keys);
  } catch (error) {
    console.error("Get API keys error:", error);
    res.status(500).json({ error: "Failed to get API keys" });
  }
});

// Create API key
router.post("/api-keys", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    
    const validation = createApiKeySchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ error: validation.error.errors[0].message });
    }
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate || affiliate.status !== "active") {
      return res.status(403).json({ error: "Active affiliate account required" });
    }
    
    const { name, permissions } = validation.data;
    const rawKey = `thc_aff_${crypto.randomBytes(24).toString('hex')}`;
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
    const keyPrefix = rawKey.slice(0, 12);
    
    const [apiKey] = await db
      .insert(affiliateApiKeys)
      .values({
        affiliateId: affiliate.id,
        name,
        keyHash,
        keyPrefix,
        permissions,
      })
      .returning();
    
    // Return the raw key only once (won't be stored or shown again)
    res.status(201).json({ 
      id: apiKey.id,
      name: apiKey.name,
      key: rawKey,
      keyPrefix,
      permissions: apiKey.permissions,
    });
  } catch (error) {
    console.error("Create API key error:", error);
    res.status(500).json({ error: "Failed to create API key" });
  }
});

// ========================================
// DISPUTES
// ========================================

// Get disputes
router.get("/disputes", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate) return res.status(404).json({ error: "Affiliate not found" });
    
    const disputes = await db
      .select()
      .from(affiliateDisputes)
      .where(eq(affiliateDisputes.affiliateId, affiliate.id))
      .orderBy(desc(affiliateDisputes.createdAt));
    
    res.json(disputes);
  } catch (error) {
    console.error("Get disputes error:", error);
    res.status(500).json({ error: "Failed to get disputes" });
  }
});

// Submit dispute
router.post("/disputes", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    
    const validation = submitDisputeSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ error: validation.error.errors[0].message });
    }
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate) return res.status(404).json({ error: "Affiliate not found" });
    
    const { type, description, commissionId, evidence } = validation.data;
    
    const [dispute] = await db
      .insert(affiliateDisputes)
      .values({
        affiliateId: affiliate.id,
        type,
        description,
        commissionId,
        evidence,
      })
      .returning();
    
    res.status(201).json(dispute);
  } catch (error) {
    console.error("Submit dispute error:", error);
    res.status(500).json({ error: "Failed to submit dispute" });
  }
});

// ========================================
// CURRENCY PREFERENCES
// ========================================

// Get currency preferences
router.get("/currency", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate) return res.status(404).json({ error: "Affiliate not found" });
    
    const [currency] = await db
      .select()
      .from(affiliateCurrencies)
      .where(eq(affiliateCurrencies.affiliateId, affiliate.id))
      .limit(1);
    
    res.json(currency || { preferredCurrency: "USD", payoutCurrency: "USD", autoConvert: true });
  } catch (error) {
    console.error("Get currency error:", error);
    res.status(500).json({ error: "Failed to get currency preferences" });
  }
});

// Update currency preferences
router.put("/currency", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    
    const [affiliate] = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);
    
    if (!affiliate) return res.status(404).json({ error: "Affiliate not found" });
    
    const { preferredCurrency, payoutCurrency, autoConvert } = req.body;
    
    const [existing] = await db
      .select()
      .from(affiliateCurrencies)
      .where(eq(affiliateCurrencies.affiliateId, affiliate.id))
      .limit(1);
    
    if (existing) {
      await db
        .update(affiliateCurrencies)
        .set({ preferredCurrency, payoutCurrency, autoConvert })
        .where(eq(affiliateCurrencies.affiliateId, affiliate.id));
    } else {
      await db.insert(affiliateCurrencies).values({
        affiliateId: affiliate.id,
        preferredCurrency,
        payoutCurrency,
        autoConvert,
      });
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error("Update currency error:", error);
    res.status(500).json({ error: "Failed to update currency preferences" });
  }
});

// ========================================
// ADMIN: MANAGE DISPUTES
// ========================================

// Get all disputes (admin)
router.get("/admin/disputes", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.isAdmin) return res.status(403).json({ error: "Admin access required" });
    
    const { status = "all" } = req.query;
    
    let query = db.select().from(affiliateDisputes);
    if (status !== "all") {
      query = query.where(eq(affiliateDisputes.status, status as string)) as any;
    }
    
    const disputes = await query.orderBy(desc(affiliateDisputes.createdAt));
    res.json(disputes);
  } catch (error) {
    console.error("Admin get disputes error:", error);
    res.status(500).json({ error: "Failed to get disputes" });
  }
});

// Resolve dispute (admin)
router.patch("/admin/disputes/:id/resolve", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.isAdmin) return res.status(403).json({ error: "Admin access required" });
    
    const { id } = req.params;
    const { status, resolution } = req.body;
    
    await db
      .update(affiliateDisputes)
      .set({
        status,
        resolution,
        resolvedBy: userId,
        resolvedAt: new Date(),
      })
      .where(eq(affiliateDisputes.id, parseInt(id)));
    
    res.json({ success: true });
  } catch (error) {
    console.error("Resolve dispute error:", error);
    res.status(500).json({ error: "Failed to resolve dispute" });
  }
});

// ========================================
// ADMIN: MANAGE ACHIEVEMENTS
// ========================================

// Create achievement (admin)
router.post("/admin/achievements", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.isAdmin) return res.status(403).json({ error: "Admin access required" });
    
    const { name, description, icon, category, requirement, xpReward, bonusAmount, badgeColor, isSecret } = req.body;
    
    const [achievement] = await db
      .insert(affiliateAchievements)
      .values({
        name,
        description,
        icon,
        category,
        requirement,
        xpReward: xpReward || 0,
        bonusAmount,
        badgeColor: badgeColor || "#e05841",
        isSecret: isSecret || false,
      })
      .returning();
    
    res.status(201).json(achievement);
  } catch (error) {
    console.error("Create achievement error:", error);
    res.status(500).json({ error: "Failed to create achievement" });
  }
});

// Helper function to extract browser from user agent
function extractBrowser(userAgent: string): string {
  if (userAgent.includes('Chrome')) return 'Chrome';
  if (userAgent.includes('Firefox')) return 'Firefox';
  if (userAgent.includes('Safari')) return 'Safari';
  if (userAgent.includes('Edge')) return 'Edge';
  if (userAgent.includes('Opera')) return 'Opera';
  return 'Other';
}

export default router;
