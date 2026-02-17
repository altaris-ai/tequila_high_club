import type { Express } from "express";
import { isAuthenticated } from "../replit_integrations/auth";
import { storage } from "../storage";
import { tequilas, sponsoredPosts, adCampaigns, advertisers } from "@shared/schema";
import { db } from "../db";
import { eq } from "drizzle-orm";

const adImpressionTracker = new Map<string, { count: number; lastReset: number }>();
const FREQUENCY_CAP = 3;
const FREQUENCY_WINDOW = 3600000;

function checkFrequencyCap(userId: string, adId: number): boolean {
  const key = `${userId}-${adId}`;
  const now = Date.now();
  const tracker = adImpressionTracker.get(key);
  if (!tracker || now - tracker.lastReset > FREQUENCY_WINDOW) {
    adImpressionTracker.set(key, { count: 1, lastReset: now });
    return true;
  }
  if (tracker.count >= FREQUENCY_CAP) return false;
  tracker.count++;
  return true;
}

export function registerAdvertiserRoutes(app: Express) {
  app.post("/api/advertisers/register", isAuthenticated, async (req, res) => {
    try {
      const { companyName, contactEmail, contactPhone } = req.body;
      if (!companyName) return res.status(400).json({ error: "Company name required" });
      const result = await db.insert(advertisers).values({
        companyName,
        contactEmail: contactEmail || '',
        contactPhone: contactPhone || null,
        status: 'pending',
      }).returning();
      res.json(result[0]);
    } catch (error) {
      console.error("Error registering advertiser:", error);
      res.status(500).json({ error: "Failed to register as advertiser" });
    }
  });

  app.post("/api/advertising/impression", async (req, res) => {
    try {
      const { adId, userId } = req.body;
      if (adId && userId) {
        checkFrequencyCap(String(userId), adId);
      }
      res.json({ tracked: true });
    } catch {
      res.json({ tracked: false });
    }
  });

  app.get("/api/advertisers/:id/roi", async (req, res) => {
    try {
      const advertiserId = parseInt(req.params.id);
      const campaigns = await db.select().from(adCampaigns)
        .where(eq(adCampaigns.advertiserId, advertiserId));
      
      const totalSpent = campaigns.reduce((sum, c) => sum + (c.spent || 0), 0);
      const totalImpressions = campaigns.reduce((sum, c) => sum + (c.impressions || 0), 0);
      const totalClicks = campaigns.reduce((sum, c) => sum + (c.clicks || 0), 0);
      const totalConversions = campaigns.reduce((sum, c) => sum + (c.conversions || 0), 0);
      
      const ctr = totalImpressions > 0 ? (totalClicks / totalImpressions * 100) : 0;
      const cpc = totalClicks > 0 ? (totalSpent / totalClicks) : 0;
      const conversionRate = totalClicks > 0 ? (totalConversions / totalClicks * 100) : 0;
      
      res.json({
        campaigns: campaigns.length,
        totalSpent: totalSpent.toFixed(2),
        totalImpressions,
        totalClicks,
        totalConversions,
        ctr: ctr.toFixed(2),
        cpc: cpc.toFixed(2),
        conversionRate: conversionRate.toFixed(2),
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch ROI data" });
    }
  });
  app.post("/api/advertisers", isAuthenticated, async (req, res) => {
    try {
      const advertiser = await storage.createAdvertiser(req.body);
      res.json(advertiser);
    } catch (error) {
      console.error("Error creating advertiser:", error);
      res.status(500).json({ error: "Failed to create advertiser" });
    }
  });

  // Get advertiser by ID
  app.get("/api/advertisers/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const advertiser = await storage.getAdvertiser(id);
      if (!advertiser) {
        return res.status(404).json({ error: "Advertiser not found" });
      }
      res.json(advertiser);
    } catch (error) {
      console.error("Error fetching advertiser:", error);
      res.status(500).json({ error: "Failed to fetch advertiser" });
    }
  });

  // Create ad campaign
  app.post("/api/campaigns", isAuthenticated, async (req, res) => {
    try {
      const campaign = await storage.createAdCampaign(req.body);
      res.json(campaign);
    } catch (error) {
      console.error("Error creating campaign:", error);
      res.status(500).json({ error: "Failed to create campaign" });
    }
  });

  // Get campaign by ID
  app.get("/api/campaigns/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const campaign = await storage.getAdCampaign(id);
      if (!campaign) {
        return res.status(404).json({ error: "Campaign not found" });
      }
      res.json(campaign);
    } catch (error) {
      console.error("Error fetching campaign:", error);
      res.status(500).json({ error: "Failed to fetch campaign" });
    }
  });

  // Get active campaigns
  app.get("/api/campaigns/active", async (req, res) => {
    try {
      const campaigns = await storage.getActiveCampaigns();
      res.json(campaigns);
    } catch (error) {
      console.error("Error fetching active campaigns:", error);
      res.status(500).json({ error: "Failed to fetch active campaigns" });
    }
  });

  // Get advertiser's campaigns
  app.get("/api/advertisers/:id/campaigns", isAuthenticated, async (req, res) => {
    try {
      const advertiserId = parseInt(req.params.id);
      const campaigns = await storage.getAdvertiserCampaigns(advertiserId);
      res.json(campaigns);
    } catch (error) {
      console.error("Error fetching advertiser campaigns:", error);
      res.status(500).json({ error: "Failed to fetch advertiser campaigns" });
    }
  });

  // Update campaign metrics (for tracking)
  app.post("/api/campaigns/:id/metrics", isAuthenticated, async (req, res) => {
    try {
      const campaignId = parseInt(req.params.id);
      await storage.updateCampaignMetrics(campaignId, req.body);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating campaign metrics:", error);
      res.status(500).json({ error: "Failed to update campaign metrics" });
    }
  });

  // Create sponsored post
  app.post("/api/sponsored-posts", isAuthenticated, async (req, res) => {
    try {
      const post = await storage.createSponsoredPost(req.body);
      res.json(post);
    } catch (error) {
      console.error("Error creating sponsored post:", error);
      res.status(500).json({ error: "Failed to create sponsored post" });
    }
  });

  app.get("/api/advertising/sponsored-posts", async (req, res) => {
    try {
      const userId = req.query.userId as string || '';
      const posts = await db.select().from(sponsoredPosts)
        .innerJoin(adCampaigns, eq(sponsoredPosts.campaignId, adCampaigns.id))
        .where(eq(adCampaigns.status, "active"))
        .limit(10);
      const filtered = posts
        .map(p => p.sponsored_posts)
        .filter(post => !userId || checkFrequencyCap(userId, post.id));
      res.json(filtered.slice(0, 5));
    } catch (error) {
      res.json([]);
    }
  });

  // Get sponsored posts by position
  app.get("/api/sponsored-posts", async (req, res) => {
    try {
      const position = req.query.position as string || 'feed';
      const posts = await storage.getSponsoredPosts(position);
      res.json(posts);
    } catch (error) {
      console.error("Error fetching sponsored posts:", error);
      res.status(500).json({ error: "Failed to fetch sponsored posts" });
    }
  });

  // Create sponsored tequila
  app.post("/api/sponsored-tequilas", isAuthenticated, async (req, res) => {
    try {
      const tequila = await storage.createSponsoredTequila(req.body);
      res.json(tequila);
    } catch (error) {
      console.error("Error creating sponsored tequila:", error);
      res.status(500).json({ error: "Failed to create sponsored tequila" });
    }
  });

  // Get active sponsored tequilas by placement
  app.get("/api/sponsored-tequilas", async (req, res) => {
    try {
      const placement = req.query.placement as string || 'top10_weekly';
      const tequilas = await storage.getActiveSponsoredTequilas(placement);
      res.json(tequilas);
    } catch (error) {
      console.error("Error fetching sponsored tequilas:", error);
      res.status(500).json({ error: "Failed to fetch sponsored tequilas" });
    }
  });

  // Create sponsored review
  app.post("/api/sponsored-reviews", isAuthenticated, async (req, res) => {
    try {
      const review = await storage.createSponsoredReview(req.body);
      res.json(review);
    } catch (error) {
      console.error("Error creating sponsored review:", error);
      res.status(500).json({ error: "Failed to create sponsored review" });
    }
  });

  // Get sponsored reviews for a tequila
  app.get("/api/tequilas/:id/sponsored-reviews", async (req, res) => {
    try {
      const tequilaId = parseInt(req.params.id);
      const reviews = await storage.getSponsoredReviews(tequilaId);
      res.json(reviews);
    } catch (error) {
      console.error("Error fetching sponsored reviews:", error);
      res.status(500).json({ error: "Failed to fetch sponsored reviews" });
    }
  });

  // Create content creation record
  app.post("/api/content-creations", isAuthenticated, async (req, res) => {
    try {
      const content = await storage.createContentCreation(req.body);
      res.json(content);
    } catch (error) {
      console.error("Error creating content creation:", error);
      res.status(500).json({ error: "Failed to create content creation" });
    }
  });

  // Get content creations for a campaign
  app.get("/api/campaigns/:id/content", async (req, res) => {
    try {
      const campaignId = parseInt(req.params.id);
      const content = await storage.getContentCreations(campaignId);
      res.json(content);
    } catch (error) {
      console.error("Error fetching content creations:", error);
      res.status(500).json({ error: "Failed to fetch content creations" });
    }
  });

  // Record ad analytics
  app.post("/api/ad-analytics", isAuthenticated, async (req, res) => {
    try {
      const analytics = await storage.createAdAnalytics(req.body);
      res.json(analytics);
    } catch (error) {
      console.error("Error recording ad analytics:", error);
      res.status(500).json({ error: "Failed to record ad analytics" });
    }
  });

  // Get ad analytics for a campaign
  app.get("/api/campaigns/:id/analytics", async (req, res) => {
    try {
      const campaignId = parseInt(req.params.id);
      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;
      const analytics = await storage.getAdAnalytics(campaignId, startDate, endDate);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching ad analytics:", error);
      res.status(500).json({ error: "Failed to fetch ad analytics" });
    }
  });
}
