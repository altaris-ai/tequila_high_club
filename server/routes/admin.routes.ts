import type { Express } from "express";
import { isAuthenticated } from "../replit_integrations/auth";
import { authMiddleware, adminMiddleware } from "../middleware/auth.middleware";
import { db } from "../db";
import { storage } from "../storage";
import { getDbUser } from "../routes";
import { brands, events, distilleries, paymentAuditLog, refundRequests, shotGifts, shotGiftItems, venuePayouts, tequilas, tequilaReviews, users, venues } from "@shared/schema";
import { eq, desc, gte, and, sql, inArray, count } from "drizzle-orm";

export function registerAdminRoutes(app: Express) {
  app.get("/api/admin/security", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const { AlertService } = await import('./services/alert.service');
      const { AuditService } = await import('./services/audit.service');
      
      const securityStats = AlertService.getSecurityDashboardStats();
      const recentAudits = await AuditService.getRecentLogs({ limit: 20 });
      
      res.json({
        alerts: securityStats,
        recentAuditLogs: recentAudits,
        securityFeatures: {
          twoFactorAuth: true,
          bruteForceProtection: true,
          csrfProtection: true,
          rateLimiting: true,
          sessionManagement: true,
          anomalyDetection: true,
          auditLogging: true,
          encryptionAtRest: true,
        },
      });
    } catch (error) {
      console.error("Error fetching security dashboard:", error);
      res.status(500).json({ error: "Failed to fetch security data" });
    }
  });

  // Admin Overview Stats
  app.get("/api/admin/stats", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const stats = await storage.getAdminStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ error: "Failed to fetch admin stats" });
    }
  });

  app.get("/api/admin/users/growth", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const growth = await db.execute(sql`
        SELECT DATE_TRUNC('day', created_at) as date, COUNT(*) as count
        FROM tequila_reviews
        WHERE created_at > NOW() - INTERVAL '30 days'
        GROUP BY DATE_TRUNC('day', created_at)
        ORDER BY date
      `);
      res.json(growth.rows || []);
    } catch (error) {
      console.error("Error fetching growth data:", error);
      res.status(500).json({ error: "Failed to fetch growth data" });
    }
  });

  app.get("/api/admin/activity/recent", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const recentReviews = await db.select({
        id: tequilaReviews.id,
        userId: tequilaReviews.userId,
        tequilaId: tequilaReviews.tequilaId,
        totalRating: tequilaReviews.totalRating,
        title: tequilaReviews.title,
        createdAt: tequilaReviews.createdAt,
        username: users.username,
        tequilaName: tequilas.name,
      })
      .from(tequilaReviews)
      .leftJoin(users, eq(tequilaReviews.userId, users.id))
      .leftJoin(tequilas, eq(tequilaReviews.tequilaId, tequilas.id))
      .orderBy(desc(tequilaReviews.createdAt))
      .limit(10);

      const recentEvents = await db.select({
        id: events.id,
        title: events.title,
        eventType: events.eventType,
        city: events.city,
        status: events.status,
      })
      .from(events)
      .orderBy(desc(events.eventDate))
      .limit(5);

      res.json({ recentReviews, recentEvents });
    } catch (error) {
      console.error("Error fetching activity:", error);
      res.status(500).json({ error: "Failed to fetch activity" });
    }
  });

  app.get("/api/admin/export/users", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const allUsers = await db.select({
        id: users.id,
        username: users.username,
        email: users.email,
        displayName: users.displayName,
        subscriptionTier: users.subscriptionTier,
        level: users.level,
        xp: users.xp,
      }).from(users);

      const csv = [
        'id,username,email,displayName,subscriptionTier,level,xp',
        ...allUsers.map(u => `${u.id},"${u.username || ''}","${u.email || ''}","${u.displayName || ''}","${u.subscriptionTier || ''}",${u.level || 0},${u.xp || 0}`)
      ].join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=users-export.csv');
      res.send(csv);
    } catch (error) {
      console.error("Error exporting users:", error);
      res.status(500).json({ error: "Failed to export" });
    }
  });

  // ==========================================
  // PROFILE ANALYTICS API ENDPOINTS
  // ==========================================

  // Record a profile view
  app.post("/api/profile/:userId/view", async (req, res) => {
    try {
      const viewedUserId = parseInt(req.params.userId);
      const viewerUserId = req.body.viewerUserId || null;
      const source = req.body.source || 'direct';
      const viewerIp = req.ip;
      
      const view = await storage.recordProfileView({
        viewedUserId,
        viewerUserId,
        viewerIp,
        source
      });
      res.json(view);
    } catch (error) {
      console.error("Error recording profile view:", error);
      res.status(500).json({ error: "Failed to record profile view" });
    }
  });

  // Get profile view count
  app.get("/api/profile/:userId/views", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const days = parseInt(req.query.days as string) || 30;
      const count = await storage.getProfileViewCount(userId, days);
      res.json({ count, userId, days });
    } catch (error) {
      console.error("Error getting profile views:", error);
      res.status(500).json({ error: "Failed to get profile views" });
    }
  });

  // Record a profile share
  app.post("/api/profile/:userId/share", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { shareType, referralCode } = req.body;
      
      const share = await storage.recordProfileShare({
        userId,
        shareType,
        referralCode
      });
      res.json(share);
    } catch (error) {
      console.error("Error recording profile share:", error);
      res.status(500).json({ error: "Failed to record profile share" });
    }
  });

  // Get profile shares
  app.get("/api/profile/:userId/shares", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const shares = await storage.getProfileShares(userId);
      res.json(shares);
    } catch (error) {
      console.error("Error getting profile shares:", error);
      res.status(500).json({ error: "Failed to get profile shares" });
    }
  });

  // Track share click
  app.post("/api/profile/share/:shareId/click", async (req, res) => {
    try {
      const shareId = parseInt(req.params.shareId);
      await storage.incrementShareClickCount(shareId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error tracking share click:", error);
      res.status(500).json({ error: "Failed to track share click" });
    }
  });

  // Get profile highlights
  app.get("/api/profile/:userId/highlights", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const highlights = await storage.getProfileHighlights(userId);
      res.json(highlights);
    } catch (error) {
      console.error("Error getting profile highlights:", error);
      res.status(500).json({ error: "Failed to get profile highlights" });
    }
  });

  // Create profile highlight
  app.post("/api/profile/:userId/highlights", isAuthenticated, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { title, coverImageUrl, storyIds, orderIndex } = req.body;
      
      const highlight = await storage.createProfileHighlight({
        userId,
        title,
        coverImageUrl,
        storyIds,
        orderIndex: orderIndex || 0
      });
      res.json(highlight);
    } catch (error) {
      console.error("Error creating profile highlight:", error);
      res.status(500).json({ error: "Failed to create profile highlight" });
    }
  });

  // Update profile highlight
  app.patch("/api/profile/highlights/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updateProfileHighlight(id, req.body);
      res.json(updated);
    } catch (error) {
      console.error("Error updating profile highlight:", error);
      res.status(500).json({ error: "Failed to update profile highlight" });
    }
  });

  // Delete profile highlight
  app.delete("/api/profile/highlights/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteProfileHighlight(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting profile highlight:", error);
      res.status(500).json({ error: "Failed to delete profile highlight" });
    }
  });

  // Get user profile extended data
  app.get("/api/profile/:userId/data", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const profile = await storage.getUserProfileData(userId);
      res.json(profile || null);
    } catch (error) {
      console.error("Error getting user profile data:", error);
      res.status(500).json({ error: "Failed to get user profile data" });
    }
  });

  // Update/create user profile data
  app.put("/api/profile/:userId/data", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const profile = await storage.upsertUserProfile({ userId: dbUser.id, ...req.body });
      res.json(profile);
    } catch (error) {
      console.error("Error updating user profile data:", error);
      res.status(500).json({ error: "Failed to update user profile data" });
    }
  });

  // Admin - Get profile dashboard stats
  app.get("/api/admin/profiles/stats", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const stats = await storage.getProfileDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error getting profile dashboard stats:", error);
      res.status(500).json({ error: "Failed to get profile dashboard stats" });
    }
  });

  // Admin - Get profile analytics by date range
  app.get("/api/admin/profiles/analytics", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;
      const analytics = await storage.getProfileAnalytics(startDate, endDate);
      res.json(analytics);
    } catch (error) {
      console.error("Error getting profile analytics:", error);
      res.status(500).json({ error: "Failed to get profile analytics" });
    }
  });

  // ==========================================
  // END PROFILE ANALYTICS API ENDPOINTS
  // ==========================================

  // Admin - All Users with pagination and filters
  app.get("/api/admin/users", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const search = req.query.search as string;
      const tier = req.query.tier as string;
      const users = await storage.getAdminUsers(page, limit, search, tier);
      res.json(users);
    } catch (error) {
      console.error("Error fetching admin users:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.post("/api/admin/users/bulk-action", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const { action, userIds } = req.body;
      if (!action || !Array.isArray(userIds) || userIds.length === 0) {
        return res.status(400).json({ error: "Missing action or userIds" });
      }
      
      if (action === "suspend") {
        await db.update(users).set({ subscriptionTier: "suspended" }).where(inArray(users.id, userIds));
      } else if (action === "activate") {
        await db.update(users).set({ subscriptionTier: "blanco" }).where(inArray(users.id, userIds));
      } else if (action === "upgrade-reposado") {
        await db.update(users).set({ subscriptionTier: "reposado" }).where(inArray(users.id, userIds));
      }
      
      res.json({ success: true, affected: userIds.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Admin - All Transactions
  app.get("/api/admin/transactions", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const status = req.query.status as string;
      const transactions = await storage.getAdminTransactions(page, limit, status);
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({ error: "Failed to fetch transactions" });
    }
  });

  // Admin - All Venues with management options
  app.get("/api/admin/venues", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const status = req.query.status as string;
      const venues = await storage.getAdminVenues(page, limit, status);
      res.json(venues);
    } catch (error) {
      console.error("Error fetching admin venues:", error);
      res.status(500).json({ error: "Failed to fetch venues" });
    }
  });

  // Admin - Create/Update Venue
  app.post("/api/admin/venues", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const venue = await storage.createVenue(req.body);
      res.json(venue);
    } catch (error) {
      console.error("Error creating venue:", error);
      res.status(500).json({ error: "Failed to create venue" });
    }
  });

  app.patch("/api/admin/venues/:id", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const venue = await storage.updateVenue(id, req.body);
      res.json(venue);
    } catch (error) {
      console.error("Error updating venue:", error);
      res.status(500).json({ error: "Failed to update venue" });
    }
  });

  // Admin - Ad Placements
  app.get("/api/admin/ad-placements", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const placements = await storage.getAdPlacements();
      res.json(placements);
    } catch (error) {
      console.error("Error fetching ad placements:", error);
      res.status(500).json({ error: "Failed to fetch ad placements" });
    }
  });

  app.post("/api/admin/ad-placements", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const placement = await storage.createAdPlacement(req.body);
      res.json(placement);
    } catch (error) {
      console.error("Error creating ad placement:", error);
      res.status(500).json({ error: "Failed to create ad placement" });
    }
  });

  app.patch("/api/admin/ad-placements/:id", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const placement = await storage.updateAdPlacement(id, req.body);
      res.json(placement);
    } catch (error) {
      console.error("Error updating ad placement:", error);
      res.status(500).json({ error: "Failed to update ad placement" });
    }
  });

  // Admin - Ad Slot Bookings
  app.get("/api/admin/ad-bookings", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const status = req.query.status as string;
      const bookings = await storage.getAdSlotBookings(status);
      res.json(bookings);
    } catch (error) {
      console.error("Error fetching ad bookings:", error);
      res.status(500).json({ error: "Failed to fetch ad bookings" });
    }
  });

  app.post("/api/admin/ad-bookings", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const booking = await storage.createAdSlotBooking(req.body);
      res.json(booking);
    } catch (error) {
      console.error("Error creating ad booking:", error);
      res.status(500).json({ error: "Failed to create ad booking" });
    }
  });

  app.patch("/api/admin/ad-bookings/:id", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const booking = await storage.updateAdSlotBooking(id, req.body);
      res.json(booking);
    } catch (error) {
      console.error("Error updating ad booking:", error);
      res.status(500).json({ error: "Failed to update ad booking" });
    }
  });

  // Admin - Payouts Management
  app.get("/api/admin/payouts", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const status = req.query.status as string;
      const payouts = await storage.getVenuePayouts(undefined, status);
      res.json(payouts);
    } catch (error) {
      console.error("Error fetching payouts:", error);
      res.status(500).json({ error: "Failed to fetch payouts" });
    }
  });

  app.post("/api/admin/payouts", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const payout = await storage.createVenuePayout(req.body);
      res.json(payout);
    } catch (error) {
      console.error("Error creating payout:", error);
      res.status(500).json({ error: "Failed to create payout" });
    }
  });

  app.patch("/api/admin/payouts/:id", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const payout = await storage.updateVenuePayout(id, req.body);
      res.json(payout);
    } catch (error) {
      console.error("Error updating payout:", error);
      res.status(500).json({ error: "Failed to update payout" });
    }
  });

  app.get("/api/user/purchase-history/export", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const gifts = await db.select().from(shotGifts)
        .where(eq(shotGifts.senderId, dbUser.id))
        .orderBy(desc(shotGifts.createdAt));

      const received = await db.select().from(shotGifts)
        .where(eq(shotGifts.recipientId, dbUser.id))
        .orderBy(desc(shotGifts.createdAt));

      const allGiftIds = [...gifts, ...received].map(g => g.id);
      let items: any[] = [];
      if (allGiftIds.length > 0) {
        items = await db.select().from(shotGiftItems)
          .where(inArray(shotGiftItems.shotGiftId, allGiftIds));
      }

      const refunds = await db.select().from(refundRequests)
        .where(eq(refundRequests.userId, dbUser.id));

      const exportData = {
        exportDate: new Date().toISOString(),
        userId: dbUser.id,
        username: dbUser.username,
        sentGifts: gifts.map(g => ({
          id: g.id,
          amount: g.amount,
          status: g.status,
          createdAt: g.createdAt,
          expiresAt: g.expiresAt,
          redeemedAt: g.redeemedAt,
          items: items.filter(i => i.shotGiftId === g.id),
        })),
        receivedGifts: received.map(g => ({
          id: g.id,
          amount: g.amount,
          status: g.status,
          createdAt: g.createdAt,
          expiresAt: g.expiresAt,
          redeemedAt: g.redeemedAt,
          items: items.filter(i => i.shotGiftId === g.id),
        })),
        refundRequests: refunds,
      };

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="purchase-history-${dbUser.id}.json"`);
      res.json(exportData);
    } catch (error) {
      console.error("Error exporting purchase history:", error);
      res.status(500).json({ error: "Failed to export data" });
    }
  });

  app.get("/api/admin/revenue-reconciliation", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const [revenue] = await db.select({
        totalGross: sql<string>`COALESCE(SUM(CAST(amount AS DECIMAL)), 0)`,
        totalPlatformFees: sql<string>`COALESCE(SUM(CAST(platform_fee AS DECIMAL)), 0)`,
        totalVenuePayouts: sql<string>`COALESCE(SUM(CAST(venue_payout AS DECIMAL)), 0)`,
        totalTips: sql<string>`COALESCE(SUM(CAST(tip_amount AS DECIMAL)), 0)`,
        totalOrders: sql<number>`COUNT(*)`,
        paidOrders: sql<number>`COUNT(*) FILTER (WHERE status IN ('paid', 'redeemed', 'partially_redeemed'))`,
        refundedOrders: sql<number>`COUNT(*) FILTER (WHERE status = 'refunded')`,
        expiredOrders: sql<number>`COUNT(*) FILTER (WHERE status = 'expired')`,
      }).from(shotGifts)
        .where(gte(shotGifts.createdAt, startDate));

      const dailyBreakdown = await db.select({
        date: sql<string>`DATE(created_at)`,
        gross: sql<string>`COALESCE(SUM(CAST(amount AS DECIMAL)), 0)`,
        fees: sql<string>`COALESCE(SUM(CAST(platform_fee AS DECIMAL)), 0)`,
        payouts: sql<string>`COALESCE(SUM(CAST(venue_payout AS DECIMAL)), 0)`,
        orders: sql<number>`COUNT(*)`,
      }).from(shotGifts)
        .where(gte(shotGifts.createdAt, startDate))
        .groupBy(sql`DATE(created_at)`)
        .orderBy(sql`DATE(created_at)`);

      const [payoutStatus] = await db.select({
        totalPaid: sql<string>`COALESCE(SUM(CASE WHEN status = 'paid' THEN net_payout ELSE 0 END), 0)`,
        totalPending: sql<string>`COALESCE(SUM(CASE WHEN status = 'pending' THEN net_payout ELSE 0 END), 0)`,
        totalFailed: sql<string>`COALESCE(SUM(CASE WHEN status = 'failed' THEN net_payout ELSE 0 END), 0)`,
      }).from(venuePayouts);

      const topVenues = await db.select({
        venueId: shotGifts.venueId,
        venueName: venues.name,
        totalRevenue: sql<string>`COALESCE(SUM(CAST(${shotGifts.amount} AS DECIMAL)), 0)`,
        orderCount: sql<number>`COUNT(*)`,
      }).from(shotGifts)
        .innerJoin(venues, eq(shotGifts.venueId, venues.id))
        .where(gte(shotGifts.createdAt, startDate))
        .groupBy(shotGifts.venueId, venues.name)
        .orderBy(sql`SUM(CAST(${shotGifts.amount} AS DECIMAL)) DESC`)
        .limit(10);

      res.json({
        period: { days, startDate: startDate.toISOString() },
        summary: {
          totalGross: parseFloat(revenue?.totalGross || '0'),
          totalPlatformFees: parseFloat(revenue?.totalPlatformFees || '0'),
          totalVenuePayouts: parseFloat(revenue?.totalVenuePayouts || '0'),
          totalTips: parseFloat(revenue?.totalTips || '0'),
          totalOrders: revenue?.totalOrders || 0,
          paidOrders: revenue?.paidOrders || 0,
          refundedOrders: revenue?.refundedOrders || 0,
          expiredOrders: revenue?.expiredOrders || 0,
        },
        payouts: {
          totalPaid: parseFloat(payoutStatus?.totalPaid || '0') / 100,
          totalPending: parseFloat(payoutStatus?.totalPending || '0') / 100,
          totalFailed: parseFloat(payoutStatus?.totalFailed || '0') / 100,
        },
        dailyBreakdown: dailyBreakdown.map(d => ({
          date: d.date,
          gross: parseFloat(d.gross),
          fees: parseFloat(d.fees),
          payouts: parseFloat(d.payouts),
          orders: d.orders,
        })),
        topVenues: topVenues.map(v => ({
          venueId: v.venueId,
          venueName: v.venueName,
          totalRevenue: parseFloat(v.totalRevenue),
          orderCount: v.orderCount,
        })),
      });
    } catch (error) {
      console.error("Error fetching revenue reconciliation:", error);
      res.status(500).json({ error: "Failed to fetch reconciliation data" });
    }
  });

  app.post("/api/user/purchase-history/delete-request", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      await db.insert(paymentAuditLog).values({
        eventType: 'gdpr_deletion_request',
        shotGiftId: null,
        userId: dbUser.id,
        amount: '0',
        status: 'pending',
        metadata: { requestedAt: new Date().toISOString(), reason: req.body.reason },
      });

      res.json({ success: true, message: "Your data deletion request has been submitted. We will process it within 30 days as required by GDPR." });
    } catch (error) {
      console.error("Error submitting deletion request:", error);
      res.status(500).json({ error: "Failed to submit deletion request" });
    }
  });

  app.post("/api/admin/payouts/:id/execute", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const payout = await storage.getVenuePayout(id);
      if (!payout) return res.status(404).json({ error: "Payout not found" });
      if (payout.status !== 'pending') return res.status(400).json({ error: `Payout is already ${payout.status}` });

      const venue = await storage.getVenue(payout.venueId);
      if (!venue) return res.status(404).json({ error: "Venue not found" });
      if (!venue.stripeAccountId) return res.status(400).json({ error: "Venue has no Stripe Connect account" });

      const { stripeService: stripe } = await import('./stripeService');
      await storage.updateVenuePayout(id, { status: 'processing' });

      try {
        const transfer = await (stripe as any).stripe?.transfers?.create({
          amount: payout.netPayout,
          currency: 'usd',
          destination: venue.stripeAccountId,
          description: `Venue payout ${payout.periodStart} to ${payout.periodEnd}`,
          metadata: { payoutId: id.toString(), venueId: payout.venueId.toString() },
        });

        await storage.updateVenuePayout(id, {
          status: 'paid',
          stripeTransferId: transfer.id,
          paidAt: new Date(),
        });

        await db.insert(paymentAuditLog).values({
          eventType: 'venue_payout_executed',
          shotGiftId: null,
          userId: null,
          amount: (payout.netPayout / 100).toFixed(2),
          status: 'paid',
          metadata: { payoutId: id, venueId: payout.venueId, transferId: transfer.id },
        });

        res.json({ success: true, transferId: transfer.id });
      } catch (stripeError: any) {
        await storage.updateVenuePayout(id, { status: 'failed' });
        await db.insert(paymentAuditLog).values({
          eventType: 'venue_payout_failed',
          shotGiftId: null,
          userId: null,
          amount: (payout.netPayout / 100).toFixed(2),
          status: 'failed',
          metadata: { payoutId: id, venueId: payout.venueId, error: stripeError.message },
        });
        return res.status(500).json({ error: `Stripe transfer failed: ${stripeError.message}` });
      }
    } catch (error) {
      console.error("Error executing payout:", error);
      res.status(500).json({ error: "Failed to execute payout" });
    }
  });

  // Admin - App Metrics
  app.get("/api/admin/metrics", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const metrics = await storage.getAppMetrics(days);
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching app metrics:", error);
      res.status(500).json({ error: "Failed to fetch app metrics" });
    }
  });

  // Admin - Content Management (Tequilas)
  // Shot analytics for admin
  app.get("/api/admin/shot-analytics", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const analytics = await storage.getShotAnalytics();
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching shot analytics:", error);
      res.status(500).json({ error: "Failed to fetch analytics" });
    }
  });

  app.post("/api/admin/tequilas", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const tequila = await storage.createTequila(req.body);
      res.json(tequila);
    } catch (error) {
      console.error("Error creating tequila:", error);
      res.status(500).json({ error: "Failed to create tequila" });
    }
  });

  app.patch("/api/admin/tequilas/:id", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const tequila = await storage.updateTequila(id, req.body);
      res.json(tequila);
    } catch (error) {
      console.error("Error updating tequila:", error);
      res.status(500).json({ error: "Failed to update tequila" });
    }
  });

  app.delete("/api/admin/tequilas/:id", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteTequila(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting tequila:", error);
      res.status(500).json({ error: "Failed to delete tequila" });
    }
  });

  // Admin - Brand Management
  app.post("/api/admin/brands", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const brand = await storage.createBrand(req.body);
      res.json(brand);
    } catch (error) {
      console.error("Error creating brand:", error);
      res.status(500).json({ error: "Failed to create brand" });
    }
  });

  app.patch("/api/admin/brands/:id", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const brand = await storage.updateBrand(id, req.body);
      res.json(brand);
    } catch (error) {
      console.error("Error updating brand:", error);
      res.status(500).json({ error: "Failed to update brand" });
    }
  });

  app.delete("/api/admin/brands/:id", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(brands).where(eq(brands.id, id));
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting brand:", error);
      res.status(500).json({ error: "Failed to delete brand" });
    }
  });

  // Admin - Distillery Management
  app.post("/api/admin/distilleries", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const distilleryData = {
        nom: req.body.nom,
        name: req.body.name,
        region: req.body.region,
        city: req.body.city || null,
        state: req.body.state || "Jalisco",
        status: req.body.status || "Active",
        activeBrands: req.body.activeBrands || 0,
        privateLabelsAvailable: req.body.privateLabelsAvailable || false,
        toursAvailable: req.body.toursAvailable || false,
      };
      const [distillery] = await db.insert(distilleries).values(distilleryData).returning();
      res.json(distillery);
    } catch (error) {
      console.error("Error creating distillery:", error);
      res.status(500).json({ error: "Failed to create distillery" });
    }
  });

  app.patch("/api/admin/distilleries/:id", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updateData: any = {};
      if (req.body.nom !== undefined) updateData.nom = req.body.nom;
      if (req.body.name !== undefined) updateData.name = req.body.name;
      if (req.body.region !== undefined) updateData.region = req.body.region;
      if (req.body.city !== undefined) updateData.city = req.body.city;
      if (req.body.state !== undefined) updateData.state = req.body.state;
      if (req.body.status !== undefined) updateData.status = req.body.status;
      if (req.body.activeBrands !== undefined) updateData.activeBrands = req.body.activeBrands;
      if (req.body.ranking !== undefined) updateData.ranking = req.body.ranking;
      if (req.body.latitude !== undefined) updateData.latitude = req.body.latitude;
      if (req.body.longitude !== undefined) updateData.longitude = req.body.longitude;
      if (req.body.heroImageUrl !== undefined) updateData.heroImageUrl = req.body.heroImageUrl;
      if (req.body.privateLabelsAvailable !== undefined) updateData.privateLabelsAvailable = req.body.privateLabelsAvailable;
      if (req.body.toursAvailable !== undefined) updateData.toursAvailable = req.body.toursAvailable;
      
      const [distillery] = await db.update(distilleries).set(updateData).where(eq(distilleries.id, id)).returning();
      res.json(distillery);
    } catch (error) {
      console.error("Error updating distillery:", error);
      res.status(500).json({ error: "Failed to update distillery" });
    }
  });

  app.get("/api/admin/payments/analytics", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const { stripeService } = await import('./stripeService');
      const [revenue, subscriptions] = await Promise.all([
        stripeService.getRevenueAnalytics(),
        stripeService.getSubscriptionAnalytics()
      ]);
      
      res.json({ revenue, subscriptions });
    } catch (error) {
      console.error("Error fetching payment analytics:", error);
      res.status(500).json({ error: "Failed to fetch analytics" });
    }
  });

  // Admin - Get recent payment intents
  app.get("/api/admin/payments/recent", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const { stripeService } = await import('./stripeService');
      const payments = await stripeService.getPaymentIntents(50);
      res.json({ payments });
    } catch (error) {
      console.error("Error fetching payments:", error);
      res.status(500).json({ error: "Failed to fetch payments" });
    }
  });

  app.get("/api/admin/subscriptions/analytics", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const { iapService } = await import('./iapService');
      const analytics = await iapService.getSubscriptionAnalytics();
      res.json(analytics);
    } catch (error) {
      console.error("Error getting subscription analytics:", error);
      res.status(500).json({ error: "Failed to get analytics" });
    }
  });

  // Admin - Get all subscriptions
  app.get("/api/admin/subscriptions", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const result = await db.execute(sql`
        SELECT 
          s.*,
          u.username,
          u.email,
          u.display_name
        FROM app_subscriptions s
        JOIN users u ON s.user_id = u.id
        ORDER BY s.created_at DESC
        LIMIT 100
      `);
      res.json({ subscriptions: result.rows });
    } catch (error) {
      console.error("Error fetching subscriptions:", error);
      res.status(500).json({ error: "Failed to fetch subscriptions" });
    }
  });

  // Admin - Get B2B payments (brands & venues)
  app.get("/api/admin/b2b-payments", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const result = await db.execute(sql`
        SELECT * FROM b2b_payments
        ORDER BY created_at DESC
        LIMIT 100
      `);
      res.json({ payments: result.rows });
    } catch (error) {
      console.error("Error fetching B2B payments:", error);
      res.status(500).json({ error: "Failed to fetch payments" });
    }
  });

  // Admin - Get venue payouts
  app.get("/api/admin/venue-payouts", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const result = await db.execute(sql`
        SELECT 
          p.*,
          v.name as venue_name
        FROM venue_payouts p
        JOIN venues v ON p.venue_id = v.id
        ORDER BY p.created_at DESC
        LIMIT 100
      `);
      res.json({ payouts: result.rows });
    } catch (error) {
      console.error("Error fetching venue payouts:", error);
      res.status(500).json({ error: "Failed to fetch payouts" });
    }
  });

  // Admin - Get comprehensive payment dashboard stats
  app.get("/api/admin/payments/dashboard", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      // Get subscription stats by platform
      const subsByPlatform = await db.execute(sql`
        SELECT 
          platform,
          tier,
          COUNT(*) as count,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_count
        FROM app_subscriptions
        GROUP BY platform, tier
      `);

      // Get B2B payment totals
      const b2bTotals = await db.execute(sql`
        SELECT 
          entity_type,
          payment_type,
          SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) as total_paid,
          COUNT(*) as count
        FROM b2b_payments
        GROUP BY entity_type, payment_type
      `);

      // Get venue payout totals
      const payoutTotals = await db.execute(sql`
        SELECT 
          status,
          SUM(amount) as total,
          COUNT(*) as count
        FROM venue_payouts
        GROUP BY status
      `);

      // Monthly revenue trend (last 6 months)
      const monthlyRevenue = await db.execute(sql`
        SELECT 
          DATE_TRUNC('month', created_at) as month,
          SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) as revenue
        FROM b2b_payments
        WHERE created_at > NOW() - INTERVAL '6 months'
        GROUP BY DATE_TRUNC('month', created_at)
        ORDER BY month DESC
      `);

      res.json({
        subscriptionsByPlatform: subsByPlatform.rows,
        b2bPayments: b2bTotals.rows,
        venuePayouts: payoutTotals.rows,
        monthlyRevenue: monthlyRevenue.rows
      });
    } catch (error) {
      console.error("Error fetching payment dashboard:", error);
      res.status(500).json({ error: "Failed to fetch dashboard" });
    }
  });

  app.post("/api/admin/events", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const eventData = {
        title: req.body.title,
        description: req.body.description || null,
        shortDescription: req.body.shortDescription || null,
        eventType: req.body.eventType || 'party',
        coverImage: req.body.coverImage || null,
        eventDate: req.body.eventDate ? new Date(req.body.eventDate) : new Date(),
        endTime: req.body.endTime ? new Date(req.body.endTime) : null,
        timezone: req.body.timezone || 'America/New_York',
        venueName: req.body.venueName || null,
        venueAddress: req.body.venueAddress || null,
        city: req.body.city || null,
        country: req.body.country || null,
        hostName: req.body.hostName || 'Tequila High Club',
        hostAvatar: req.body.hostAvatar || null,
        maxCapacity: req.body.maxCapacity || null,
        currentGuests: 0,
        isPrivate: req.body.isPrivate || false,
        requiresApproval: req.body.requiresApproval || false,
        dressCode: req.body.dressCode || null,
        specialNotes: req.body.specialNotes || null,
        ticketPrice: req.body.ticketPrice || null,
        ticketCurrency: req.body.ticketCurrency || 'USD',
        isFeatured: req.body.isFeatured || false,
        status: 'active',
      };
      const [event] = await db.insert(events).values(eventData).returning();
      res.json(event);
    } catch (error) {
      console.error("Error creating event:", error);
      res.status(500).json({ error: "Failed to create event" });
    }
  });

  app.patch("/api/admin/events/:id", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updateData: any = {};
      if (req.body.title !== undefined) updateData.title = req.body.title;
      if (req.body.description !== undefined) updateData.description = req.body.description;
      if (req.body.shortDescription !== undefined) updateData.shortDescription = req.body.shortDescription;
      if (req.body.eventType !== undefined) updateData.eventType = req.body.eventType;
      if (req.body.coverImage !== undefined) updateData.coverImage = req.body.coverImage;
      if (req.body.eventDate !== undefined) updateData.eventDate = new Date(req.body.eventDate);
      if (req.body.endTime !== undefined) updateData.endTime = req.body.endTime ? new Date(req.body.endTime) : null;
      if (req.body.timezone !== undefined) updateData.timezone = req.body.timezone;
      if (req.body.venueName !== undefined) updateData.venueName = req.body.venueName;
      if (req.body.venueAddress !== undefined) updateData.venueAddress = req.body.venueAddress;
      if (req.body.city !== undefined) updateData.city = req.body.city;
      if (req.body.country !== undefined) updateData.country = req.body.country;
      if (req.body.hostName !== undefined) updateData.hostName = req.body.hostName;
      if (req.body.maxCapacity !== undefined) updateData.maxCapacity = req.body.maxCapacity;
      if (req.body.isPrivate !== undefined) updateData.isPrivate = req.body.isPrivate;
      if (req.body.requiresApproval !== undefined) updateData.requiresApproval = req.body.requiresApproval;
      if (req.body.dressCode !== undefined) updateData.dressCode = req.body.dressCode;
      if (req.body.specialNotes !== undefined) updateData.specialNotes = req.body.specialNotes;
      if (req.body.ticketPrice !== undefined) updateData.ticketPrice = req.body.ticketPrice;
      if (req.body.ticketCurrency !== undefined) updateData.ticketCurrency = req.body.ticketCurrency;
      if (req.body.isFeatured !== undefined) updateData.isFeatured = req.body.isFeatured;
      if (req.body.status !== undefined) updateData.status = req.body.status;
      
      const [event] = await db.update(events).set(updateData).where(eq(events.id, id)).returning();
      res.json(event);
    } catch (error) {
      console.error("Error updating event:", error);
      res.status(500).json({ error: "Failed to update event" });
    }
  });

  app.delete("/api/admin/events/:id", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(events).where(eq(events.id, id));
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting event:", error);
      res.status(500).json({ error: "Failed to delete event" });
    }
  });

  app.get("/api/admin/shot-revenue-trend", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const result = await db.execute(sql`
        SELECT DATE(created_at) as day,
               COUNT(*) as orders,
               SUM(CAST(amount AS numeric)) as revenue,
               SUM(CAST(platform_fee AS numeric)) as platform_fees,
               SUM(CAST(venue_payout AS numeric)) as venue_payouts,
               SUM(CASE WHEN tip_amount IS NOT NULL THEN CAST(tip_amount AS numeric) ELSE 0 END) as tips
        FROM shot_gifts
        WHERE status IN ('paid', 'redeemed')
          AND created_at > NOW() - INTERVAL '7 days'
        GROUP BY DATE(created_at)
        ORDER BY day
      `);
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dayStr = d.toISOString().split('T')[0];
        const row = result.rows.find((r: any) => (r.day as string)?.substring(0, 10) === dayStr);
        days.push({
          day: d.toLocaleDateString('en-US', { weekday: 'short' }),
          date: dayStr,
          orders: row ? parseInt(row.orders as string) : 0,
          revenue: row ? parseFloat(row.revenue as string) : 0,
          platformFees: row ? parseFloat(row.platform_fees as string) : 0,
          venuePayouts: row ? parseFloat(row.venue_payouts as string) : 0,
          tips: row ? parseFloat(row.tips as string) : 0,
        });
      }
      res.json(days);
    } catch (error) {
      console.error("Revenue trend error:", error);
      res.json([]);
    }
  });

  app.post("/api/admin/shots/:id/refund", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const shot = await storage.getShotGift(id);
      if (!shot) return res.status(404).json({ error: "Shot not found" });
      if (shot.status === 'redeemed') return res.status(400).json({ error: "Cannot refund redeemed shot" });
      if (shot.status === 'refunded') return res.status(400).json({ error: "Shot already refunded" });
      if (shot.status === 'expired') return res.status(400).json({ error: "Cannot refund expired shot" });
      
      const refunded = await storage.refundShotGift(id);
      
      await storage.createNotification({
        userId: shot.senderId,
        type: 'refund',
        title: 'Shot Gift Refunded',
        body: `Your $${shot.amount} shot gift has been refunded.`,
        data: { shotGiftId: id },
      });
      
      await db.insert(paymentAuditLog).values({
        eventType: 'admin_refund',
        shotGiftId: id,
        userId: shot.senderId,
        amount: shot.amount,
        status: 'refunded',
        metadata: { adminAction: true },
      });
      
      res.json(refunded);
    } catch (error) {
      console.error("Error refunding shot:", error);
      res.status(500).json({ error: "Failed to refund" });
    }
  });

  // Admin payment audit log
  app.get("/api/admin/payment-audit-log", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(parseInt(req.query.limit as string) || 100, 100);
      const offset = (page - 1) * limit;
      
      const entries = await db.select().from(paymentAuditLog)
        .orderBy(desc(paymentAuditLog.createdAt))
        .limit(limit)
        .offset(offset);
      
      const countResult = await db.execute(sql`SELECT COUNT(*) as total FROM payment_audit_log`);
      const total = parseInt(countResult.rows[0]?.total as string) || 0;
      
      res.json({ entries, total, page, limit });
    } catch (error) {
      console.error("Error fetching payment audit log:", error);
      res.status(500).json({ error: "Failed to fetch audit log" });
    }
  });

  app.get("/api/admin/refund-requests", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const statusFilter = (req.query.status as string) || 'pending';
      const requests = await db.select().from(refundRequests)
        .where(eq(refundRequests.status, statusFilter))
        .orderBy(desc(refundRequests.createdAt));
      res.json(requests);
    } catch (error) {
      console.error("Error fetching refund requests:", error);
      res.status(500).json({ error: "Failed to fetch refund requests" });
    }
  });

  // Admin: approve refund request
  app.post("/api/admin/refund-requests/:id/approve", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const [request] = await db.select().from(refundRequests).where(eq(refundRequests.id, id)).limit(1);
      if (!request) return res.status(404).json({ error: "Refund request not found" });
      if (request.status !== 'pending') return res.status(400).json({ error: "Request is not pending" });
      
      const shot = await storage.getShotGift(request.shotGiftId);
      if (!shot) return res.status(404).json({ error: "Shot gift not found" });
      
      let stripeRefundId: string | null = null;
      
      if (shot.stripePaymentIntentId && process.env.STRIPE_SECRET_KEY) {
        try {
          const Stripe = (await import('stripe')).default;
          const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
          const refund = await stripe.refunds.create({
            payment_intent: shot.stripePaymentIntentId,
          });
          stripeRefundId = refund.id;
        } catch (stripeError: any) {
          console.error("Stripe refund error:", stripeError);
          return res.status(500).json({ error: "Stripe refund failed: " + (stripeError.message || "Unknown error") });
        }
      }
      
      await storage.refundShotGift(request.shotGiftId);
      
      await db.execute(sql`
        UPDATE refund_requests
        SET status = 'approved', stripe_refund_id = ${stripeRefundId}, resolved_at = NOW()
        WHERE id = ${id}
      `);
      
      await storage.createNotification({
        userId: request.userId,
        type: 'refund',
        title: 'Refund Approved',
        body: `Your refund request for $${shot.amount} has been approved.`,
        data: { shotGiftId: request.shotGiftId, refundRequestId: id },
      });
      
      await db.insert(paymentAuditLog).values({
        eventType: 'refund_approved',
        shotGiftId: request.shotGiftId,
        userId: request.userId,
        amount: shot.amount,
        status: 'refunded',
        metadata: { refundRequestId: id, stripeRefundId },
      });
      
      res.json({ success: true, stripeRefundId });
    } catch (error) {
      console.error("Error approving refund:", error);
      res.status(500).json({ error: "Failed to approve refund" });
    }
  });

  // Admin: deny refund request
  app.post("/api/admin/refund-requests/:id/deny", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { adminNotes } = req.body;
      
      const [request] = await db.select().from(refundRequests).where(eq(refundRequests.id, id)).limit(1);
      if (!request) return res.status(404).json({ error: "Refund request not found" });
      if (request.status !== 'pending') return res.status(400).json({ error: "Request is not pending" });
      
      await db.execute(sql`
        UPDATE refund_requests
        SET status = 'denied', admin_notes = ${adminNotes || null}, resolved_at = NOW()
        WHERE id = ${id}
      `);
      
      await storage.createNotification({
        userId: request.userId,
        type: 'refund',
        title: 'Refund Request Denied',
        body: adminNotes ? `Your refund request was denied: ${adminNotes}` : 'Your refund request was denied.',
        data: { shotGiftId: request.shotGiftId, refundRequestId: id },
      });
      
      await db.insert(paymentAuditLog).values({
        eventType: 'refund_denied',
        shotGiftId: request.shotGiftId,
        userId: request.userId,
        status: 'denied',
        metadata: { refundRequestId: id, adminNotes },
      });
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error denying refund:", error);
      res.status(500).json({ error: "Failed to deny refund" });
    }
  });

  app.post("/api/admin/events", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const [newEvent] = await db.insert(events).values(req.body).returning();
      res.json(newEvent);
    } catch (error) {
      console.error("Error creating event:", error);
      res.status(500).json({ error: "Failed to create event" });
    }
  });

  // Seed sample events (for demo)
  app.post("/api/admin/seed-events", isAuthenticated, adminMiddleware, async (req, res) => {
    try {
      const sampleEvents = [
        {
          title: "Tequila High Club Launch Party",
          shortDescription: "The official launch of Tequila High Club in Miami",
          description: "Join us for the official launch of Tequila High Club! Experience an exclusive evening featuring premium tequila tastings, live music, and networking with fellow tequila enthusiasts.\n\nComplimentary drinks included.\n\nDress Code: Smart Casual\nNo sneakers or sandals.",
          eventType: "party",
          coverImage: "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800",
          eventDate: new Date("2026-02-15T20:00:00Z"),
          endTime: new Date("2026-02-16T02:00:00Z"),
          timezone: "EST",
          venueName: "The Rooftop at 1 Hotel",
          venueAddress: "2341 Collins Ave",
          city: "Miami Beach",
          country: "USA",
          hostName: "Tequila High Club",
          maxCapacity: 200,
          currentGuests: 87,
          isPrivate: false,
          requiresApproval: false,
          dressCode: "Smart Casual - No sneakers or sandals",
          specialNotes: "Complimentary tequila tastings for first 100 guests",
          isFeatured: true,
          status: "upcoming"
        },
        {
          title: "Don Julio 1942 Masterclass",
          shortDescription: "Learn the art of premium tequila from master distillers",
          description: "An intimate masterclass experience with Don Julio's master distiller. Learn about the 60-year heritage, production process, and tasting notes of the iconic 1942.\n\nLimited to 30 guests.",
          eventType: "masterclass",
          coverImage: "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=800",
          eventDate: new Date("2026-02-22T18:00:00Z"),
          endTime: new Date("2026-02-22T21:00:00Z"),
          timezone: "PST",
          venueName: "The Whiskey House",
          venueAddress: "456 Sunset Blvd",
          city: "Los Angeles",
          country: "USA",
          hostName: "Don Julio",
          maxCapacity: 30,
          currentGuests: 24,
          isPrivate: true,
          requiresApproval: true,
          dressCode: "Business Casual",
          ticketPrice: "150.00",
          ticketCurrency: "USD",
          isFeatured: false,
          status: "upcoming"
        },
        {
          title: "Casa Dragones Tasting Experience",
          shortDescription: "Exclusive tasting of rare Casa Dragones expressions",
          description: "Experience the ultra-premium world of Casa Dragones with an exclusive tasting of their rare expressions, including the limited-edition Barrel Blend.\n\nEach guest receives a tasting flight and commemorative glass.",
          eventType: "tasting",
          coverImage: "https://images.unsplash.com/photo-1516997121675-4c2d1684aa3e?w=800",
          eventDate: new Date("2026-03-08T19:00:00Z"),
          endTime: new Date("2026-03-08T22:00:00Z"),
          timezone: "CST",
          venueName: "The Agave Room",
          venueAddress: "789 Main St",
          city: "Austin",
          country: "USA",
          hostName: "Casa Dragones",
          maxCapacity: 50,
          currentGuests: 12,
          isPrivate: false,
          requiresApproval: false,
          ticketPrice: "75.00",
          ticketCurrency: "USD",
          isFeatured: false,
          status: "upcoming"
        },
        {
          title: "Fortaleza Distillery Tour",
          shortDescription: "Visit the legendary Fortaleza distillery in Jalisco",
          description: "Join us for an exclusive tour of the Fortaleza distillery in Tequila, Jalisco. See traditional tahona production methods and taste directly from the barrel.\n\nIncludes round-trip transportation from Guadalajara.",
          eventType: "tasting",
          coverImage: "https://images.unsplash.com/photo-1578911373434-0cb395d2cbfb?w=800",
          eventDate: new Date("2026-03-22T10:00:00Z"),
          endTime: new Date("2026-03-22T17:00:00Z"),
          timezone: "CST",
          venueName: "Destilería Fortaleza",
          city: "Tequila, Jalisco",
          country: "Mexico",
          hostName: "Tequila High Club",
          maxCapacity: 20,
          currentGuests: 8,
          isPrivate: true,
          requiresApproval: true,
          ticketPrice: "350.00",
          ticketCurrency: "USD",
          specialNotes: "Transportation included from Guadalajara. Passport required.",
          isFeatured: false,
          status: "upcoming"
        },
        {
          title: "THC Members Meetup - NYC",
          shortDescription: "Connect with fellow tequila enthusiasts in New York",
          description: "Monthly meetup for Tequila High Club members in New York City. Casual networking, tequila flights, and great conversation.\n\nOpen to all premium members.",
          eventType: "party",
          coverImage: "https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=800",
          eventDate: new Date("2026-02-28T19:00:00Z"),
          endTime: new Date("2026-02-28T23:00:00Z"),
          timezone: "EST",
          venueName: "Leyenda Brooklyn",
          venueAddress: "221 Smith St",
          city: "Brooklyn",
          country: "USA",
          hostName: "Tequila High Club",
          maxCapacity: 60,
          currentGuests: 34,
          isPrivate: false,
          requiresApproval: false,
          isFeatured: false,
          status: "upcoming"
        }
      ];

      const inserted = await db.insert(events).values(sampleEvents).returning();
      res.json({ success: true, count: inserted.length, events: inserted });
    } catch (error) {
      console.error("Error seeding events:", error);
      res.status(500).json({ error: "Failed to seed events" });
    }
  });
}
