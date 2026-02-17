import type { Express } from "express";
import { isAuthenticated } from "../replit_integrations/auth";
import { storage } from "../storage";
import { db } from "../db";
import { users, leaderboardSnapshots, analyticsEvents } from "@shared/schema";
import { eq, desc, sql, and } from "drizzle-orm";
import { getDbUser } from "../routes";
import { responseCache } from "../middleware/cache";

export function registerGamificationRoutes(app: Express) {
  app.post("/api/user/:userId/check-in", isAuthenticated, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const updatedUser = await storage.checkAndUpdateStreak(userId);
      
      res.json({
        success: true,
        user: updatedUser,
        streakBonus: Math.min(updatedUser.streakDays * 5, 50),
      });
    } catch (error) {
      console.error("Error checking in:", error);
      res.status(500).json({ error: "Failed to check in" });
    }
  });

  app.get("/api/achievements", async (req, res) => {
    try {
      const achievements = await storage.getAchievements();
      res.json(achievements);
    } catch (error) {
      console.error("Error fetching achievements:", error);
      res.status(500).json({ error: "Failed to fetch achievements" });
    }
  });

  app.get("/api/user/:userId/achievements", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const userAchievements = await storage.getUserAchievements(userId);
      const allAchievements = await storage.getAchievements();
      
      // Combine achievements with user progress
      const achievementsWithProgress = allAchievements.map(achievement => {
        const userAchievement = userAchievements.find(ua => ua.achievementId === achievement.id);
        return {
          ...achievement,
          progress: userAchievement?.progress || 0,
          unlockedAt: userAchievement?.unlockedAt || null,
          isUnlocked: !!userAchievement?.unlockedAt,
        };
      });
      
      res.json(achievementsWithProgress);
    } catch (error) {
      console.error("Error fetching user achievements:", error);
      res.status(500).json({ error: "Failed to fetch user achievements" });
    }
  });

  // ============================================
  // ENHANCED GAMIFICATION ROUTES
  // ============================================

  // Get active weekly challenges with user progress
  app.get("/api/challenges/weekly", async (req, res) => {
    try {
      const challenges = await storage.getActiveWeeklyChallenges();
      res.json(challenges);
    } catch (error) {
      console.error("Error fetching weekly challenges:", error);
      res.status(500).json({ error: "Failed to fetch weekly challenges" });
    }
  });

  // Get user's challenge progress
  app.get("/api/user/:userId/challenges", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const progress = await storage.getUserChallengeProgress(userId);
      res.json(progress);
    } catch (error) {
      console.error("Error fetching user challenges:", error);
      res.status(500).json({ error: "Failed to fetch user challenges" });
    }
  });

  // Get leaderboard
  app.get("/api/leaderboard/:type", async (req, res) => {
    try {
      const type = req.params.type as 'weekly' | 'monthly' | 'alltime';
      const limit = parseInt(req.query.limit as string) || 10;
      const leaderboard = await storage.getLeaderboard(type, limit);
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ error: "Failed to fetch leaderboard" });
    }
  });

  // Get all level unlocks
  app.get("/api/level-unlocks", async (req, res) => {
    try {
      const unlocks = await storage.getLevelUnlocks();
      res.json(unlocks);
    } catch (error) {
      console.error("Error fetching level unlocks:", error);
      res.status(500).json({ error: "Failed to fetch level unlocks" });
    }
  });

  // Get user's unlocked rewards
  app.get("/api/user/:userId/unlocks", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const unlocks = await storage.getUserUnlocks(userId);
      res.json(unlocks);
    } catch (error) {
      console.error("Error fetching user unlocks:", error);
      res.status(500).json({ error: "Failed to fetch user unlocks" });
    }
  });

  // Get user's passport stamps
  app.get("/api/user/:userId/passport", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const stamps = await storage.getPassportStamps(userId);
      res.json(stamps);
    } catch (error) {
      console.error("Error fetching passport stamps:", error);
      res.status(500).json({ error: "Failed to fetch passport stamps" });
    }
  });

  // Get user's streak freeze inventory
  app.get("/api/user/:userId/streak-freeze", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const freeze = await storage.getUserStreakFreeze(userId);
      res.json(freeze || { quantity: 0 });
    } catch (error) {
      console.error("Error fetching streak freeze:", error);
      res.status(500).json({ error: "Failed to fetch streak freeze" });
    }
  });

  // Use a streak freeze
  app.post("/api/user/:userId/streak-freeze/use", isAuthenticated, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const success = await storage.useStreakFreeze(userId);
      res.json({ success });
    } catch (error) {
      console.error("Error using streak freeze:", error);
      res.status(500).json({ error: "Failed to use streak freeze" });
    }
  });

  // Get current XP multiplier
  app.get("/api/xp-multiplier", async (req, res) => {
    try {
      const multiplier = await storage.getActiveXpMultiplier();
      res.json({ multiplier, isActive: multiplier > 1.0 });
    } catch (error) {
      console.error("Error fetching XP multiplier:", error);
      res.status(500).json({ error: "Failed to fetch XP multiplier" });
    }
  });

  // Get enhanced user gamification stats
  app.get("/api/user/:userId/gamification", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const [
        userAchievements,
        allAchievements,
        challenges,
        unlocks,
        stamps,
        streakFreeze,
        xpMultiplier
      ] = await Promise.all([
        storage.getUserAchievements(userId),
        storage.getAchievements(),
        storage.getUserChallengeProgress(userId),
        storage.getUserUnlocks(userId),
        storage.getPassportStamps(userId),
        storage.getUserStreakFreeze(userId),
        storage.getActiveXpMultiplier()
      ]);

      // Calculate XP to next level
      const currentLevelXp = storage.calculateExponentialLevelXp(user.level);
      const nextLevelXp = storage.calculateExponentialLevelXp(user.level + 1);
      const progressXp = user.xp - currentLevelXp;
      const neededXp = nextLevelXp - currentLevelXp;

      res.json({
        xp: user.xp || 0,
        level: user.level || 1,
        streakDays: user.streakDays || 0,
        lastCheckIn: user.lastCheckIn,
        achievementsUnlocked: userAchievements.filter(a => a.unlockedAt).length,
        totalAchievements: allAchievements.length,
        currentLevelXp,
        nextLevelXp,
        progressXp,
        neededXp,
        progressPercentage: Math.min((progressXp / neededXp) * 100, 100),
        activeChallenges: challenges.length,
        completedChallenges: challenges.filter(c => c.completed).length,
        unlockedRewards: unlocks.length,
        passportStamps: stamps.length,
        streakFreezes: streakFreeze?.quantity || 0,
        xpMultiplier,
        isDoubleXp: xpMultiplier > 1.0,
      });
    } catch (error) {
      console.error("Error fetching gamification stats:", error);
      res.status(500).json({ error: "Failed to fetch gamification stats" });
    }
  });

  app.get("/api/gamification/reward-tiers", responseCache(3600), async (_req, res) => {
    try {
      const tiers = [
        { xpRequired: 50, type: "access", name: "Unlock Basic Masterclasses", description: "Access beginner-level education content", icon: "book-open" },
        { xpRequired: 100, type: "badge", name: "Tequila Novice Badge", description: "Display on your profile", icon: "award" },
        { xpRequired: 250, type: "access", name: "Join Club Chat", description: "Access exclusive member discussions", icon: "message-circle" },
        { xpRequired: 500, type: "discount", name: "10% Shot Gift Discount", description: "Save on sending shots to friends", icon: "ticket" },
        { xpRequired: 1000, type: "event", name: "Local Tastings Access", description: "Attend local tequila tasting events", icon: "wine" },
        { xpRequired: 2500, type: "physical", name: "THC Branded Glass", description: "Premium tasting glass shipped to you", icon: "wine" },
        { xpRequired: 5000, type: "access", name: "Premium Masterclasses", description: "Unlock all advanced education content", icon: "graduation-cap" },
        { xpRequired: 7500, type: "event", name: "Private Event Access", description: "Invites to exclusive THC events", icon: "calendar" },
        { xpRequired: 10000, type: "physical", name: "Free Tequila Bottle", description: "Premium bottle of the month shipped free", icon: "wine" },
        { xpRequired: 15000, type: "badge", name: "Aficionado Status", description: "Verified aficionado badge + perks", icon: "crown" },
        { xpRequired: 25000, type: "event", name: "Distillery Tour", description: "Complimentary Mexico distillery tour spot", icon: "map" },
        { xpRequired: 50000, type: "physical", name: "Ultra-Premium Bottle", description: "Limited edition Extra Añejo ($500+ value)", icon: "gift" },
        { xpRequired: 100000, type: "lifetime", name: "Lifetime VIP", description: "Permanent VIP status + annual bottle gifts", icon: "star" },
      ];
      res.json(tiers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch reward tiers" });
    }
  });

  app.post("/api/gamification/claim-reward", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { xpRequired, rewardName } = req.body;
      const user = await storage.getUser(dbUser.id);
      if (!user || (user.xp || 0) < xpRequired) {
        return res.status(400).json({ error: "Not enough XP to claim this reward" });
      }
      res.json({ success: true, message: `Reward "${rewardName}" claimed successfully!` });
    } catch (error) {
      res.status(500).json({ error: "Failed to claim reward" });
    }
  });

  app.get("/api/user/:userId/xp-history", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const events = await db.select()
        .from(analyticsEvents)
        .where(and(
          eq(analyticsEvents.userId, userId),
          sql`${analyticsEvents.eventType} IN ('rating', 'scan', 'check_in', 'review', 'post', 'achievement')`
        ))
        .orderBy(desc(analyticsEvents.createdAt))
        .limit(50);
      
      const history = events.map(e => ({
        id: e.id,
        type: e.eventType,
        xpEarned: e.eventType === 'rating' ? 10 : e.eventType === 'scan' ? 25 : e.eventType === 'review' ? 20 : e.eventType === 'post' ? 15 : e.eventType === 'check_in' ? 5 : 50,
        description: `${e.eventType.charAt(0).toUpperCase() + e.eventType.slice(1)} activity`,
        createdAt: e.createdAt,
      }));
      res.json(history);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch XP history" });
    }
  });

  app.get("/api/leaderboard/live/:type", async (req, res) => {
    try {
      const type = req.params.type;
      const limit = parseInt(req.query.limit as string) || 20;
      
      const topUsers = await db.select({
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        avatar: users.avatar,
        xp: users.xp,
        level: users.level,
      })
      .from(users)
      .orderBy(desc(users.xp))
      .limit(limit);
      
      const leaderboard = topUsers.map((u, i) => ({
        rank: i + 1,
        userId: u.id,
        username: u.displayName || u.username,
        avatar: u.avatar,
        score: u.xp || 0,
        level: u.level || 1,
      }));
      
      res.json(leaderboard);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch live leaderboard" });
    }
  });
}
