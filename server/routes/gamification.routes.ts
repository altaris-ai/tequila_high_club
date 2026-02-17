import type { Express } from "express";
import { isAuthenticated } from "../replit_integrations/auth";
import { storage } from "../storage";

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

  app.post("/api/gamification/claim-reward", isAuthenticated, async (req, res) => {
    try {
      const { rewardName, userId } = req.body;
      if (!rewardName || !userId) {
        return res.status(400).json({ error: "Missing rewardName or userId" });
      }
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      const existing = await storage.getClaimedRewards(userId);
      if (existing.includes(rewardName)) {
        return res.status(409).json({ error: "Already claimed" });
      }
      await storage.claimReward(userId, rewardName);
      res.json({ success: true, rewardName });
    } catch (error) {
      console.error("Error claiming reward:", error);
      res.status(500).json({ error: "Failed to claim reward" });
    }
  });

  app.get("/api/user/:userId/xp-history", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const history = await storage.getXpHistory(userId);
      res.json(history);
    } catch (error) {
      console.error("Error fetching XP history:", error);
      res.status(500).json({ error: "Failed to fetch XP history" });
    }
  });

  app.get("/api/gamification/reward-tiers", async (req, res) => {
    try {
      const tiers = [
        { name: "Bronze Explorer", xpRequired: 100, icon: "🥉", description: "Start your tequila journey" },
        { name: "Silver Enthusiast", xpRequired: 500, icon: "🥈", description: "A growing appreciation" },
        { name: "Gold Connoisseur", xpRequired: 1000, icon: "🥇", description: "True tequila knowledge" },
        { name: "Platinum Master", xpRequired: 2500, icon: "💎", description: "Elite tequila expertise" },
        { name: "Diamond Legend", xpRequired: 5000, icon: "👑", description: "Legendary status achieved" },
      ];
      res.json(tiers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch reward tiers" });
    }
  });

  app.get("/api/user/:userId/claimed-rewards", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const claimed = await storage.getClaimedRewards(userId);
      res.json(claimed);
    } catch (error) {
      console.error("Error fetching claimed rewards:", error);
      res.status(500).json({ error: "Failed to fetch claimed rewards" });
    }
  });
}
