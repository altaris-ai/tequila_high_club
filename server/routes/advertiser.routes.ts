import type { Express } from "express";
import { isAuthenticated } from "../replit_integrations/auth";
import { storage } from "../storage";
import { tequilas, adCampaigns, sponsoredPosts } from "@shared/schema";
import { db } from "../db";
import { eq, and, sql } from "drizzle-orm";

export function registerAdvertiserRoutes(app: Express) {
  app.get("/api/ads/active", async (req, res) => {
    try {
      const now = new Date();
      const activeAds = await db
        .select({
          id: adCampaigns.id,
          name: adCampaigns.name,
          type: adCampaigns.type,
          startDate: adCampaigns.startDate,
          endDate: adCampaigns.endDate,
          impressions: adCampaigns.impressions,
          clicks: adCampaigns.clicks,
          title: sponsoredPosts.title,
          description: sponsoredPosts.content,
          imageUrl: sponsoredPosts.imageUrl,
          targetUrl: sponsoredPosts.ctaUrl,
          ctaText: sponsoredPosts.ctaText,
        })
        .from(adCampaigns)
        .leftJoin(sponsoredPosts, eq(sponsoredPosts.campaignId, adCampaigns.id))
        .where(
          and(
            eq(adCampaigns.status, 'active'),
            sql`${adCampaigns.startDate} <= ${now}`,
            sql`${adCampaigns.endDate} >= ${now}`
          )
        )
        .limit(5);
      res.json(activeAds);
    } catch (error) {
      console.error("Error fetching active ads:", error);
      res.status(500).json({ error: "Failed to fetch ads" });
    }
  });

  app.post("/api/ads/:id/impression", async (req, res) => {
    try {
      const adId = parseInt(req.params.id);
      await db
        .update(adCampaigns)
        .set({ impressions: sql`COALESCE(${adCampaigns.impressions}, 0) + 1` })
        .where(eq(adCampaigns.id, adId));
      res.json({ success: true });
    } catch (error) {
      console.error("Error tracking impression:", error);
      res.status(500).json({ error: "Failed to track impression" });
    }
  });

  app.post("/api/ads/:id/click", async (req, res) => {
    try {
      const adId = parseInt(req.params.id);
      await db
        .update(adCampaigns)
        .set({ clicks: sql`COALESCE(${adCampaigns.clicks}, 0) + 1` })
        .where(eq(adCampaigns.id, adId));
      res.json({ success: true });
    } catch (error) {
      console.error("Error tracking click:", error);
      res.status(500).json({ error: "Failed to track click" });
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
