import type { Express } from "express";
import { isAuthenticated } from "../replit_integrations/auth";
import { db } from "../db";
import { storage } from "../storage";
import { getDbUser } from "../routes";
import { shotGifts, shotGiftItems, users, venues } from "@shared/schema";
import { eq, desc, and, sql, inArray, count } from "drizzle-orm";

export function registerVenueRoutes(app: Express) {
  app.get("/api/venues", async (req, res) => {
    try {
      const { city, country, isActive } = req.query;
      const filters: any = {};
      if (city) filters.city = city as string;
      if (country) filters.country = country as string;
      if (isActive !== undefined) filters.isActive = isActive === 'true';
      
      const venues = await storage.getVenues(filters);
      res.json(venues);
    } catch (error) {
      console.error("Error fetching venues:", error);
      res.status(500).json({ error: "Failed to fetch venues" });
    }
  });

  app.get("/api/venues/featured", async (req, res) => {
    try {
      const venues = await storage.getFeaturedVenues();
      res.json(venues);
    } catch (error) {
      console.error("Error fetching featured venues:", error);
      res.status(500).json({ error: "Failed to fetch featured venues" });
    }
  });

  app.get("/api/venues/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
      const venue = await storage.getVenue(id);
      if (!venue) {
        return res.status(404).json({ error: "Venue not found" });
      }
      res.json(venue);
    } catch (error) {
      console.error("Error fetching venue:", error);
      res.status(500).json({ error: "Failed to fetch venue" });
    }
  });

  app.get("/api/venues/:id/menu", async (req, res) => {
    try {
      const venueId = parseInt(req.params.id);
      if (isNaN(venueId)) return res.status(400).json({ error: "Invalid ID" });
      const menuItems = await storage.getVenueMenuItems(venueId);
      res.json(menuItems);
    } catch (error) {
      console.error("Error fetching venue menu:", error);
      res.status(500).json({ error: "Failed to fetch venue menu" });
    }
  });

  app.get("/api/venues/:id/pending-shots", async (req, res) => {
    try {
      const venueId = parseInt(req.params.id);
      // Mock data for now - would filter by venue and status
      res.json([
        {
          id: 1,
          senderName: "John D.",
          recipientName: "Sarah M.",
          tequilaName: "Don Julio Reposado",
          amount: 12,
          redemptionCode: "THC-A1B2C3",
          status: "pending",
          createdAt: new Date(),
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        }
      ]);
    } catch (error) {
      console.error("Error fetching pending shots:", error);
      res.status(500).json({ error: "Failed to fetch pending shots" });
    }
  });

  app.get("/api/venues/:id/analytics", isAuthenticated, async (req, res) => {
    try {
      const venueId = parseInt(req.params.id);
      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;
      const analytics = await storage.getVenueAnalytics(venueId, startDate, endDate);
      
      // Calculate today's stats
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayStats = analytics.find(a => 
        new Date(a.date).toDateString() === today.toDateString()
      );
      
      res.json({
        todayRevenue: todayStats?.revenue || 0,
        todayRedeemed: todayStats?.shotsRedeemed || 0,
        avgWaitTime: todayStats?.avgRedemptionTime || 15,
        analytics
      });
    } catch (error) {
      console.error("Error fetching venue analytics:", error);
      res.status(500).json({ error: "Failed to fetch venue analytics" });
    }
  });

  app.get("/api/venue/:venueId/peak-hours", async (req, res) => {
    try {
      const venueId = parseInt(req.params.venueId);
      const result = await db.execute(sql`
        SELECT EXTRACT(HOUR FROM redeemed_at) as hour, COUNT(*) as count
        FROM shot_gifts
        WHERE venue_id = ${venueId} AND status = 'redeemed' AND redeemed_at IS NOT NULL
          AND redeemed_at > NOW() - INTERVAL '30 days'
        GROUP BY EXTRACT(HOUR FROM redeemed_at)
        ORDER BY hour
      `);
      const hourCounts: Record<number, number> = {};
      let maxCount = 1;
      for (const row of result.rows) {
        const h = parseInt(row.hour as string);
        const c = parseInt(row.count as string);
        hourCounts[h] = c;
        if (c > maxCount) maxCount = c;
      }
      const hours = [];
      for (let h = 0; h <= 23; h++) {
        const count = hourCounts[h] || 0;
        const labels = h === 0 ? '12am' : h === 12 ? '12pm' : h > 12 ? `${h-12}pm` : `${h}am`;
        hours.push({ hour: labels, count, pct: Math.round((count / maxCount) * 100) });
      }
      res.json(hours);
    } catch (error) {
      console.error("Peak hours error:", error);
      res.json([]);
    }
  });

  app.get("/api/venue/my-venue", async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const result = await db.execute(sql`
        SELECT * FROM venues WHERE owner_user_id = ${dbUser.id} AND is_active = true LIMIT 1
      `);
      if (result.rows.length === 0) {
        // Also check venue_users table for staff/manager association
        const venueUserResult = await db.execute(sql`
          SELECT v.* FROM venues v
          INNER JOIN venue_users vu ON vu.venue_id = v.id
          WHERE vu.email = (SELECT email FROM users WHERE id = ${dbUser.id})
            AND v.is_active = true
          LIMIT 1
        `);
        if (venueUserResult.rows.length === 0) {
          return res.status(404).json({ error: "No venue associated with your account" });
        }
        return res.json(venueUserResult.rows[0]);
      }
      res.json(result.rows[0]);
    } catch (error) {
      console.error("Error fetching user venue:", error);
      res.status(500).json({ error: "Failed to fetch venue" });
    }
  });

  // Venue login
  app.post("/api/venue/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      const venueUser = await storage.authenticateVenueUser(email, password);
      if (!venueUser) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      res.json(venueUser);
    } catch (error) {
      console.error("Error logging in venue user:", error);
      res.status(500).json({ error: "Failed to login" });
    }
  });

  // Venue menu management
  app.post("/api/venue/:venueId/menu", isAuthenticated, async (req, res) => {
    try {
      const venueId = parseInt(req.params.venueId);
      const item = await storage.createVenueMenuItem({ ...req.body, venueId });
      res.json(item);
    } catch (error) {
      res.status(500).json({ error: "Failed to create menu item" });
    }
  });

  app.patch("/api/venue/menu/:itemId", isAuthenticated, async (req, res) => {
    try {
      const itemId = parseInt(req.params.itemId);
      const item = await storage.updateVenueMenuItem(itemId, req.body);
      res.json(item);
    } catch (error) {
      res.status(500).json({ error: "Failed to update menu item" });
    }
  });

  app.delete("/api/venue/menu/:itemId", isAuthenticated, async (req, res) => {
    try {
      const itemId = parseInt(req.params.itemId);
      await storage.deleteVenueMenuItem(itemId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete menu item" });
    }
  });

  // Venue dashboard stats
  app.get("/api/venue/:venueId/pending", async (req, res) => {
    try {
      const venueId = parseInt(req.params.venueId);
      const results = await db.select().from(shotGifts)
        .where(and(
          eq(shotGifts.venueId, venueId),
          inArray(shotGifts.status, ['paid', 'partially_redeemed'])
        ))
        .orderBy(desc(shotGifts.createdAt));

      const shotsWithDetails = await Promise.all(results.map(async (shot) => {
        const sender = await db.select().from(users).where(eq(users.id, shot.senderId)).limit(1);
        const recipient = await db.select().from(users).where(eq(users.id, shot.recipientId)).limit(1);
        const items = await db.select().from(shotGiftItems).where(eq(shotGiftItems.shotGiftId, shot.id));
        return {
          id: shot.id,
          senderName: sender[0]?.displayName || sender[0]?.username || 'Unknown',
          recipientName: recipient[0]?.displayName || recipient[0]?.username || 'Unknown',
          tequilaName: items.length > 0 ? items.map(i => i.itemName).join(', ') : 'Shot Gift',
          amount: shot.amount,
          redemptionCode: shot.redemptionCode,
          status: shot.status,
          createdAt: shot.createdAt,
          expiresAt: shot.expiresAt,
          items: items.map(i => ({
            id: i.id,
            itemName: i.itemName,
            itemCategory: i.itemCategory,
            quantity: i.quantity,
            redeemedQuantity: i.redeemedQuantity || 0,
            unitPrice: i.unitPrice,
            totalPrice: i.totalPrice,
          })),
        };
      }));

      res.json(shotsWithDetails);
    } catch (error) {
      console.error("Error fetching pending shots:", error);
      res.status(500).json({ error: "Failed to fetch pending shots" });
    }
  });

  app.get("/api/venue/:venueId/dashboard", async (req, res) => {
    try {
      const venueId = parseInt(req.params.venueId);
      const dashboard = await storage.getVenueDashboard(venueId);
      res.json(dashboard);
    } catch (error) {
      console.error("Error fetching venue dashboard:", error);
      res.status(500).json({ error: "Failed to fetch dashboard" });
    }
  });

  // Venue redemptions
  app.get("/api/venue/:venueId/redemptions", async (req, res) => {
    try {
      const venueId = parseInt(req.params.venueId);
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const redemptions = await storage.getVenueRedemptions(venueId, page, limit);
      res.json(redemptions);
    } catch (error) {
      console.error("Error fetching venue redemptions:", error);
      res.status(500).json({ error: "Failed to fetch redemptions" });
    }
  });

  // Venue payouts
  app.get("/api/venue/:venueId/payouts", async (req, res) => {
    try {
      const venueId = parseInt(req.params.venueId);
      const payouts = await storage.getVenuePayouts(venueId);
      res.json(payouts);
    } catch (error) {
      console.error("Error fetching venue payouts:", error);
      res.status(500).json({ error: "Failed to fetch payouts" });
    }
  });

  // Update venue profile
  app.patch("/api/venue/:venueId/profile", isAuthenticated, async (req, res) => {
    try {
      const venueId = parseInt(req.params.venueId);
      const venue = await storage.updateVenue(venueId, req.body);
      res.json(venue);
    } catch (error) {
      console.error("Error updating venue profile:", error);
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  app.get("/api/venue-deck/download", async (req, res) => {
    try {
      const puppeteer = await import("puppeteer");
      const browser = await puppeteer.default.launch({
        headless: true,
        executablePath: '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium',
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--font-render-hinting=none']
      });
      
      const page = await browser.newPage();
      await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 2 });
      await page.emulateMediaType('screen');
      
      const baseUrl = `http://localhost:5000`;
      await page.goto(`${baseUrl}/decks/venue-deck.html`, { 
        waitUntil: 'networkidle0',
        timeout: 60000 
      });
      
      await page.waitForSelector('.slide', { timeout: 10000 });
      
      await page.addStyleTag({
        content: `
          .nav-controls, #print-modal { display: none !important; }
          .deck-container { max-width: none !important; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          .slide {
            width: 1920px !important;
            height: 1080px !important;
            min-height: 1080px !important;
            max-height: 1080px !important;
            overflow: hidden !important;
            box-sizing: border-box !important;
            padding: 48px 64px !important;
            display: flex !important;
            flex-direction: column !important;
            page-break-after: always !important;
            break-after: page !important;
            margin: 0 !important;
            border-radius: 0 !important;
          }
          .slide:last-child {
            page-break-after: avoid !important;
            break-after: avoid !important;
          }
          .cover-slide {
            justify-content: center !important;
          }
          .cta-slide {
            justify-content: center !important;
            align-items: center !important;
          }
          .phone-mockups {
            gap: 40px !important;
            margin: 24px 0 !important;
            flex-wrap: nowrap !important;
            justify-content: center !important;
          }
          .phone-frame {
            width: 200px !important;
            height: 400px !important;
            border-radius: 24px !important;
          }
          .phone-label {
            font-size: 14px !important;
            margin-top: 10px !important;
          }
          .flow-container {
            flex: 1 !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: center !important;
          }
          .flow-steps {
            gap: 16px !important;
          }
          .flow-step {
            padding: 20px !important;
          }
          .flow-step p {
            font-size: 13px !important;
          }
          .flow-step h4 {
            font-size: 15px !important;
          }
          .slide-h2 {
            font-size: 32px !important;
          }
          .slide-sub {
            font-size: 16px !important;
            margin-bottom: 20px !important;
          }
          .benefits-grid {
            gap: 16px !important;
          }
          .benefit-card {
            padding: 20px !important;
          }
          .benefit-card h4 {
            font-size: 16px !important;
          }
          .benefit-card p, .benefit-card li {
            font-size: 13px !important;
          }
          .benefit-bullets li {
            font-size: 12px !important;
          }
          .revenue-split {
            gap: 16px !important;
          }
          .tiers-row {
            gap: 16px !important;
          }
          .stat-grid {
            gap: 16px !important;
          }
          .slide-number {
            font-size: 14px !important;
          }
        `
      });
      
      await page.evaluate(() => {
        document.querySelectorAll('.slide').forEach((s) => {
          (s as HTMLElement).style.display = 'flex';
        });
      });
      
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const pdfBuffer = await page.pdf({
        width: '1920px',
        height: '1080px',
        printBackground: true,
        margin: { top: '0', right: '0', bottom: '0', left: '0' },
        preferCSSPageSize: true
      });
      
      await browser.close();
      
      const buffer = Buffer.from(pdfBuffer);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Length', buffer.length);
      res.setHeader('Content-Disposition', 'attachment; filename="Tequila-High-Club-Venue-Partnership-Deck.pdf"');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.end(buffer);
    } catch (error) {
      console.error("Error generating venue deck PDF:", error);
      res.status(500).json({ error: "Failed to generate PDF" });
    }
  });
}
