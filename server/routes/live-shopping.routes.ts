import type { Express } from "express";
import { isAuthenticated } from "../replit_integrations/auth";
import { adminMiddleware } from "../middleware/auth.middleware";
import { db } from "../db";
import { getDbUser } from "../routes";
import { storage } from "../storage";
import { liveShoppingSellers, liveShoppingProducts, liveStreamProducts, liveStreams, users, liveShoppingCart, liveShoppingCartItems, liveShoppingOrders, liveShoppingOrderItems, liveStreamViewers, userFollows } from "@shared/schema";
import { eq, desc, and, sql, count, inArray, sum, gte, isNotNull } from "drizzle-orm";
import { z } from "zod";
import crypto from "crypto";
import { getUncachableStripeClient } from "../stripeClient";
import { stripeService } from "../stripeService";

const registerSellerSchema = z.object({
  businessName: z.string().min(1).max(200),
  businessType: z.enum(["retailer", "bottleshop", "distributor", "affiliate"]),
  description: z.string().max(1000).optional(),
  logoUrl: z.string().optional(),
  websiteUrl: z.string().max(500).optional(),
});

const updateSellerSchema = z.object({
  businessName: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional(),
  logoUrl: z.string().optional(),
  websiteUrl: z.string().max(500).optional(),
});

const createProductSchema = z.object({
  tequilaId: z.number().nullable().optional(),
  name: z.string().min(1).max(300),
  description: z.string().max(2000).optional(),
  imageUrl: z.string().optional(),
  price: z.number().positive(),
  compareAtPrice: z.number().positive().nullable().optional(),
  stock: z.number().int().min(0).optional(),
  category: z.string().max(100).optional(),
  isActive: z.boolean().optional(),
});

const updateProductSchema = createProductSchema.partial();

const createStreamSchema = z.object({
  title: z.string().min(1).max(300),
  description: z.string().max(2000).optional(),
  thumbnailUrl: z.string().optional(),
  category: z.string().optional(),
  scheduledAt: z.string().optional(),
  requiredTier: z.string().optional(),
});

const updateStreamSchema = createStreamSchema.partial();

const attachProductSchema = z.object({
  productId: z.number(),
  displayOrder: z.number().int().min(0).optional(),
  specialPrice: z.number().positive().nullable().optional(),
  isFlashDeal: z.boolean().optional(),
  flashDealEndsAt: z.string().nullable().optional(),
});

const updateSellerStatusSchema = z.object({
  status: z.enum(["pending", "approved", "rejected", "suspended"]),
  adminNotes: z.string().max(1000).optional(),
});

const addCartItemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).default(1),
  streamId: z.number().int().positive().nullable().optional(),
});

const updateCartItemSchema = z.object({
  quantity: z.number().int().min(1),
});

async function getApprovedSeller(userId: number) {
  const [seller] = await db.select().from(liveShoppingSellers)
    .where(and(eq(liveShoppingSellers.userId, userId), eq(liveShoppingSellers.status, "approved")))
    .limit(1);
  return seller || null;
}

export function registerLiveShoppingRoutes(app: Express) {
  app.post("/api/live-shopping/sellers/register", isAuthenticated, async (req, res) => {
    try {
      let dbUser = await getDbUser(req);
      if (!dbUser) {
        const user = req.user as any;
        const authId = user?.claims?.sub;
        if (!authId) return res.status(401).json({ error: "Authentication required" });

        const username = user.claims?.username || user.claims?.name || `user_${Date.now()}`;
        const displayName = user.claims?.name || user.claims?.first_name || username;
        const email = user.claims?.email || null;
        const avatar = user.claims?.profile_image || user.claims?.picture || null;

        const newUser = await storage.createUserFromAuth({
          username: username.toLowerCase().replace(/\s+/g, '_'),
          displayName,
          email,
          authId,
          avatar,
        });
        dbUser = { id: newUser.id, username: newUser.username };
      }

      const parsed = registerSellerSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid data", details: parsed.error.errors });

      const [existing] = await db.select().from(liveShoppingSellers)
        .where(eq(liveShoppingSellers.userId, dbUser.id)).limit(1);
      if (existing) return res.status(409).json({ error: "Seller profile already exists", seller: existing });

      const [seller] = await db.insert(liveShoppingSellers).values({
        userId: dbUser.id,
        businessName: parsed.data.businessName,
        businessType: parsed.data.businessType,
        description: parsed.data.description || null,
        logoUrl: parsed.data.logoUrl || null,
        websiteUrl: parsed.data.websiteUrl || null,
      }).returning();

      res.json(seller);
    } catch (error) {
      console.error("Error registering seller:", error);
      res.status(500).json({ error: "Failed to register seller" });
    }
  });

  app.get("/api/live-shopping/sellers/me", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const [seller] = await db.select().from(liveShoppingSellers)
        .where(eq(liveShoppingSellers.userId, dbUser.id)).limit(1);
      if (!seller) return res.status(404).json({ error: "Seller profile not found" });

      res.json(seller);
    } catch (error) {
      console.error("Error fetching seller profile:", error);
      res.status(500).json({ error: "Failed to fetch seller profile" });
    }
  });

  app.patch("/api/live-shopping/sellers/me", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const parsed = updateSellerSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid data", details: parsed.error.errors });

      const updates: Record<string, any> = {};
      if (parsed.data.businessName !== undefined) updates.businessName = parsed.data.businessName;
      if (parsed.data.description !== undefined) updates.description = parsed.data.description;
      if (parsed.data.logoUrl !== undefined) updates.logoUrl = parsed.data.logoUrl;
      if (parsed.data.websiteUrl !== undefined) updates.websiteUrl = parsed.data.websiteUrl;

      if (Object.keys(updates).length === 0) return res.status(400).json({ error: "No fields to update" });

      const [updated] = await db.update(liveShoppingSellers)
        .set(updates)
        .where(eq(liveShoppingSellers.userId, dbUser.id))
        .returning();

      if (!updated) return res.status(404).json({ error: "Seller profile not found" });
      res.json(updated);
    } catch (error) {
      console.error("Error updating seller profile:", error);
      res.status(500).json({ error: "Failed to update seller profile" });
    }
  });

  app.get("/api/live-shopping/sellers/:sellerId/products", async (req, res) => {
    try {
      const sellerId = parseInt(req.params.sellerId);
      if (isNaN(sellerId)) return res.status(400).json({ error: "Invalid seller ID" });

      const products = await db.select().from(liveShoppingProducts)
        .where(eq(liveShoppingProducts.sellerId, sellerId))
        .orderBy(desc(liveShoppingProducts.createdAt));

      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ error: "Failed to fetch products" });
    }
  });

  app.post("/api/live-shopping/products", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const seller = await getApprovedSeller(dbUser.id);
      if (!seller) return res.status(403).json({ error: "Approved seller profile required" });

      const parsed = createProductSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid data", details: parsed.error.errors });

      const [product] = await db.insert(liveShoppingProducts).values({
        sellerId: seller.id,
        tequilaId: parsed.data.tequilaId || null,
        name: parsed.data.name,
        description: parsed.data.description || null,
        imageUrl: parsed.data.imageUrl || null,
        price: parsed.data.price,
        compareAtPrice: parsed.data.compareAtPrice || null,
        stock: parsed.data.stock ?? 0,
        category: parsed.data.category || null,
        isActive: parsed.data.isActive ?? true,
      }).returning();

      res.json(product);
    } catch (error) {
      console.error("Error creating product:", error);
      res.status(500).json({ error: "Failed to create product" });
    }
  });

  app.patch("/api/live-shopping/products/:id", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const seller = await getApprovedSeller(dbUser.id);
      if (!seller) return res.status(403).json({ error: "Approved seller profile required" });

      const productId = parseInt(req.params.id);
      if (isNaN(productId)) return res.status(400).json({ error: "Invalid product ID" });

      const [existing] = await db.select().from(liveShoppingProducts)
        .where(and(eq(liveShoppingProducts.id, productId), eq(liveShoppingProducts.sellerId, seller.id)))
        .limit(1);
      if (!existing) return res.status(404).json({ error: "Product not found" });

      const parsed = updateProductSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid data", details: parsed.error.errors });

      const updates: Record<string, any> = {};
      if (parsed.data.name !== undefined) updates.name = parsed.data.name;
      if (parsed.data.description !== undefined) updates.description = parsed.data.description;
      if (parsed.data.imageUrl !== undefined) updates.imageUrl = parsed.data.imageUrl;
      if (parsed.data.price !== undefined) updates.price = parsed.data.price;
      if (parsed.data.compareAtPrice !== undefined) updates.compareAtPrice = parsed.data.compareAtPrice;
      if (parsed.data.stock !== undefined) updates.stock = parsed.data.stock;
      if (parsed.data.category !== undefined) updates.category = parsed.data.category;
      if (parsed.data.isActive !== undefined) updates.isActive = parsed.data.isActive;
      if (parsed.data.tequilaId !== undefined) updates.tequilaId = parsed.data.tequilaId;

      if (Object.keys(updates).length === 0) return res.status(400).json({ error: "No fields to update" });

      const [updated] = await db.update(liveShoppingProducts)
        .set(updates)
        .where(eq(liveShoppingProducts.id, productId))
        .returning();

      res.json(updated);
    } catch (error) {
      console.error("Error updating product:", error);
      res.status(500).json({ error: "Failed to update product" });
    }
  });

  app.delete("/api/live-shopping/products/:id", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const seller = await getApprovedSeller(dbUser.id);
      if (!seller) return res.status(403).json({ error: "Approved seller profile required" });

      const productId = parseInt(req.params.id);
      if (isNaN(productId)) return res.status(400).json({ error: "Invalid product ID" });

      const [existing] = await db.select().from(liveShoppingProducts)
        .where(and(eq(liveShoppingProducts.id, productId), eq(liveShoppingProducts.sellerId, seller.id)))
        .limit(1);
      if (!existing) return res.status(404).json({ error: "Product not found" });

      await db.delete(liveStreamProducts).where(eq(liveStreamProducts.productId, productId));
      await db.delete(liveShoppingProducts).where(eq(liveShoppingProducts.id, productId));

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting product:", error);
      res.status(500).json({ error: "Failed to delete product" });
    }
  });

  app.post("/api/live-shopping/streams", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const seller = await getApprovedSeller(dbUser.id);
      if (!seller) return res.status(403).json({ error: "Approved seller profile required" });

      const parsed = createStreamSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid data", details: parsed.error.errors });

      const streamKey = `ls_${crypto.randomBytes(16).toString("hex")}`;

      const [stream] = await db.insert(liveStreams).values({
        userId: dbUser.id,
        title: parsed.data.title,
        description: parsed.data.description || null,
        thumbnailUrl: parsed.data.thumbnailUrl || null,
        streamKey,
        category: parsed.data.category || "live_shopping",
        scheduledAt: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : new Date(),
        requiredTier: parsed.data.requiredTier || "free",
        status: "scheduled",
      }).returning();

      res.json(stream);
    } catch (error) {
      console.error("Error creating stream:", error);
      res.status(500).json({ error: "Failed to create stream" });
    }
  });

  app.get("/api/live-shopping/streams", async (_req, res) => {
    try {
      const streams = await db.select({
        id: liveStreams.id,
        userId: liveStreams.userId,
        title: liveStreams.title,
        description: liveStreams.description,
        thumbnailUrl: liveStreams.thumbnailUrl,
        status: liveStreams.status,
        category: liveStreams.category,
        scheduledAt: liveStreams.scheduledAt,
        startedAt: liveStreams.startedAt,
        viewerCount: liveStreams.viewerCount,
        peakViewers: liveStreams.peakViewers,
        requiredTier: liveStreams.requiredTier,
        createdAt: liveStreams.createdAt,
        sellerBusinessName: liveShoppingSellers.businessName,
        sellerLogoUrl: liveShoppingSellers.logoUrl,
        sellerId: liveShoppingSellers.id,
        hostUsername: users.username,
        hostDisplayName: users.displayName,
        hostAvatar: users.avatar,
      })
        .from(liveStreams)
        .innerJoin(liveShoppingSellers, eq(liveShoppingSellers.userId, liveStreams.userId))
        .innerJoin(users, eq(users.id, liveStreams.userId))
        .where(sql`${liveStreams.status} IN ('scheduled', 'live')`)
        .orderBy(liveStreams.scheduledAt);

      const streamsWithProductCount = await Promise.all(streams.map(async (s) => {
        const [result] = await db.select({ count: count() }).from(liveStreamProducts)
          .where(eq(liveStreamProducts.streamId, s.id));
        return { ...s, productCount: result?.count || 0 };
      }));

      res.json(streamsWithProductCount);
    } catch (error) {
      console.error("Error fetching streams:", error);
      res.status(500).json({ error: "Failed to fetch streams" });
    }
  });

  app.get("/api/live-shopping/streams/:id", async (req, res) => {
    try {
      const streamId = parseInt(req.params.id);
      if (isNaN(streamId)) return res.status(400).json({ error: "Invalid stream ID" });

      const [stream] = await db.select({
        id: liveStreams.id,
        userId: liveStreams.userId,
        title: liveStreams.title,
        description: liveStreams.description,
        thumbnailUrl: liveStreams.thumbnailUrl,
        status: liveStreams.status,
        category: liveStreams.category,
        scheduledAt: liveStreams.scheduledAt,
        startedAt: liveStreams.startedAt,
        endedAt: liveStreams.endedAt,
        viewerCount: liveStreams.viewerCount,
        peakViewers: liveStreams.peakViewers,
        requiredTier: liveStreams.requiredTier,
        replayUrl: liveStreams.replayUrl,
        createdAt: liveStreams.createdAt,
        sellerBusinessName: liveShoppingSellers.businessName,
        sellerBusinessType: liveShoppingSellers.businessType,
        sellerDescription: liveShoppingSellers.description,
        sellerLogoUrl: liveShoppingSellers.logoUrl,
        sellerWebsiteUrl: liveShoppingSellers.websiteUrl,
        sellerId: liveShoppingSellers.id,
        hostUsername: users.username,
        hostDisplayName: users.displayName,
        hostAvatar: users.avatar,
      })
        .from(liveStreams)
        .innerJoin(liveShoppingSellers, eq(liveShoppingSellers.userId, liveStreams.userId))
        .innerJoin(users, eq(users.id, liveStreams.userId))
        .where(eq(liveStreams.id, streamId))
        .limit(1);

      if (!stream) return res.status(404).json({ error: "Stream not found" });

      const products = await db.select({
        id: liveStreamProducts.id,
        displayOrder: liveStreamProducts.displayOrder,
        specialPrice: liveStreamProducts.specialPrice,
        isFlashDeal: liveStreamProducts.isFlashDeal,
        flashDealEndsAt: liveStreamProducts.flashDealEndsAt,
        productId: liveShoppingProducts.id,
        productName: liveShoppingProducts.name,
        productDescription: liveShoppingProducts.description,
        productImageUrl: liveShoppingProducts.imageUrl,
        productPrice: liveShoppingProducts.price,
        productCompareAtPrice: liveShoppingProducts.compareAtPrice,
        productStock: liveShoppingProducts.stock,
        productCategory: liveShoppingProducts.category,
      })
        .from(liveStreamProducts)
        .innerJoin(liveShoppingProducts, eq(liveShoppingProducts.id, liveStreamProducts.productId))
        .where(eq(liveStreamProducts.streamId, streamId))
        .orderBy(liveStreamProducts.displayOrder);

      res.json({ ...stream, products });
    } catch (error) {
      console.error("Error fetching stream detail:", error);
      res.status(500).json({ error: "Failed to fetch stream" });
    }
  });

  app.patch("/api/live-shopping/streams/:id", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const seller = await getApprovedSeller(dbUser.id);
      if (!seller) return res.status(403).json({ error: "Approved seller profile required" });

      const streamId = parseInt(req.params.id);
      if (isNaN(streamId)) return res.status(400).json({ error: "Invalid stream ID" });

      const [existing] = await db.select().from(liveStreams)
        .where(and(eq(liveStreams.id, streamId), eq(liveStreams.userId, dbUser.id)))
        .limit(1);
      if (!existing) return res.status(404).json({ error: "Stream not found" });

      const parsed = updateStreamSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid data", details: parsed.error.errors });

      const updates: Record<string, any> = {};
      if (parsed.data.title !== undefined) updates.title = parsed.data.title;
      if (parsed.data.description !== undefined) updates.description = parsed.data.description;
      if (parsed.data.thumbnailUrl !== undefined) updates.thumbnailUrl = parsed.data.thumbnailUrl;
      if (parsed.data.category !== undefined) updates.category = parsed.data.category;
      if (parsed.data.scheduledAt !== undefined) updates.scheduledAt = new Date(parsed.data.scheduledAt);
      if (parsed.data.requiredTier !== undefined) updates.requiredTier = parsed.data.requiredTier;

      if (Object.keys(updates).length === 0) return res.status(400).json({ error: "No fields to update" });

      const [updated] = await db.update(liveStreams)
        .set(updates)
        .where(eq(liveStreams.id, streamId))
        .returning();

      res.json(updated);
    } catch (error) {
      console.error("Error updating stream:", error);
      res.status(500).json({ error: "Failed to update stream" });
    }
  });

  app.post("/api/live-shopping/streams/:id/products", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const seller = await getApprovedSeller(dbUser.id);
      if (!seller) return res.status(403).json({ error: "Approved seller profile required" });

      const streamId = parseInt(req.params.id);
      if (isNaN(streamId)) return res.status(400).json({ error: "Invalid stream ID" });

      const [stream] = await db.select().from(liveStreams)
        .where(and(eq(liveStreams.id, streamId), eq(liveStreams.userId, dbUser.id)))
        .limit(1);
      if (!stream) return res.status(404).json({ error: "Stream not found" });

      const parsed = attachProductSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid data", details: parsed.error.errors });

      const [product] = await db.select().from(liveShoppingProducts)
        .where(and(eq(liveShoppingProducts.id, parsed.data.productId), eq(liveShoppingProducts.sellerId, seller.id)))
        .limit(1);
      if (!product) return res.status(404).json({ error: "Product not found" });

      const [existing] = await db.select().from(liveStreamProducts)
        .where(and(eq(liveStreamProducts.streamId, streamId), eq(liveStreamProducts.productId, parsed.data.productId)))
        .limit(1);
      if (existing) return res.status(409).json({ error: "Product already attached to stream" });

      const [attached] = await db.insert(liveStreamProducts).values({
        streamId,
        productId: parsed.data.productId,
        displayOrder: parsed.data.displayOrder ?? 0,
        specialPrice: parsed.data.specialPrice || null,
        isFlashDeal: parsed.data.isFlashDeal ?? false,
        flashDealEndsAt: parsed.data.flashDealEndsAt ? new Date(parsed.data.flashDealEndsAt) : null,
      }).returning();

      res.json(attached);
    } catch (error) {
      console.error("Error attaching product to stream:", error);
      res.status(500).json({ error: "Failed to attach product" });
    }
  });

  app.delete("/api/live-shopping/streams/:id/products/:productId", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const seller = await getApprovedSeller(dbUser.id);
      if (!seller) return res.status(403).json({ error: "Approved seller profile required" });

      const streamId = parseInt(req.params.id);
      const productId = parseInt(req.params.productId);
      if (isNaN(streamId) || isNaN(productId)) return res.status(400).json({ error: "Invalid IDs" });

      const [stream] = await db.select().from(liveStreams)
        .where(and(eq(liveStreams.id, streamId), eq(liveStreams.userId, dbUser.id)))
        .limit(1);
      if (!stream) return res.status(404).json({ error: "Stream not found" });

      await db.delete(liveStreamProducts)
        .where(and(eq(liveStreamProducts.streamId, streamId), eq(liveStreamProducts.productId, productId)));

      res.json({ success: true });
    } catch (error) {
      console.error("Error removing product from stream:", error);
      res.status(500).json({ error: "Failed to remove product" });
    }
  });

  app.get("/api/live-shopping/admin/sellers", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const [user] = await db.select().from(users).where(eq(users.id, dbUser.id)).limit(1);
      if (!user?.isAdmin) return res.status(403).json({ error: "Admin access required" });

      const sellers = await db.select({
        id: liveShoppingSellers.id,
        userId: liveShoppingSellers.userId,
        businessName: liveShoppingSellers.businessName,
        businessType: liveShoppingSellers.businessType,
        description: liveShoppingSellers.description,
        logoUrl: liveShoppingSellers.logoUrl,
        websiteUrl: liveShoppingSellers.websiteUrl,
        status: liveShoppingSellers.status,
        adminNotes: liveShoppingSellers.adminNotes,
        verifiedAt: liveShoppingSellers.verifiedAt,
        createdAt: liveShoppingSellers.createdAt,
        username: users.username,
        displayName: users.displayName,
        avatar: users.avatar,
      })
        .from(liveShoppingSellers)
        .innerJoin(users, eq(users.id, liveShoppingSellers.userId))
        .orderBy(desc(liveShoppingSellers.createdAt));

      res.json(sellers);
    } catch (error) {
      console.error("Error fetching sellers (admin):", error);
      res.status(500).json({ error: "Failed to fetch sellers" });
    }
  });

  app.patch("/api/live-shopping/admin/sellers/:id/status", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const [user] = await db.select().from(users).where(eq(users.id, dbUser.id)).limit(1);
      if (!user?.isAdmin) return res.status(403).json({ error: "Admin access required" });

      const sellerId = parseInt(req.params.id);
      if (isNaN(sellerId)) return res.status(400).json({ error: "Invalid seller ID" });

      const parsed = updateSellerStatusSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid data", details: parsed.error.errors });

      const updates: Record<string, any> = { status: parsed.data.status };
      if (parsed.data.adminNotes !== undefined) updates.adminNotes = parsed.data.adminNotes;
      if (parsed.data.status === "approved") updates.verifiedAt = new Date();

      const [updated] = await db.update(liveShoppingSellers)
        .set(updates)
        .where(eq(liveShoppingSellers.id, sellerId))
        .returning();

      if (!updated) return res.status(404).json({ error: "Seller not found" });
      res.json(updated);
    } catch (error) {
      console.error("Error updating seller status:", error);
      res.status(500).json({ error: "Failed to update seller status" });
    }
  });

  app.get("/api/live-shopping/sellers/me/streams", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const [seller] = await db.select().from(liveShoppingSellers)
        .where(eq(liveShoppingSellers.userId, dbUser.id)).limit(1);
      if (!seller) return res.status(404).json({ error: "Seller profile not found" });

      const streams = await db.select().from(liveStreams)
        .where(eq(liveStreams.userId, dbUser.id))
        .orderBy(desc(liveStreams.scheduledAt));

      const streamsWithProducts = await Promise.all(streams.map(async (stream) => {
        const products = await db.select({
          id: liveStreamProducts.id,
          productId: liveShoppingProducts.id,
          productName: liveShoppingProducts.name,
          specialPrice: liveStreamProducts.specialPrice,
          isFlashDeal: liveStreamProducts.isFlashDeal,
        })
          .from(liveStreamProducts)
          .innerJoin(liveShoppingProducts, eq(liveShoppingProducts.id, liveStreamProducts.productId))
          .where(eq(liveStreamProducts.streamId, stream.id))
          .orderBy(liveStreamProducts.displayOrder);

        return { ...stream, products };
      }));

      res.json(streamsWithProducts);
    } catch (error) {
      console.error("Error fetching seller streams:", error);
      res.status(500).json({ error: "Failed to fetch streams" });
    }
  });

  app.get("/api/live-shopping/sellers/me/stats", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const [seller] = await db.select().from(liveShoppingSellers)
        .where(eq(liveShoppingSellers.userId, dbUser.id)).limit(1);
      if (!seller) return res.status(404).json({ error: "Seller profile not found" });

      const [productCount] = await db.select({ count: count() }).from(liveShoppingProducts)
        .where(eq(liveShoppingProducts.sellerId, seller.id));

      const [streamCount] = await db.select({ count: count() }).from(liveStreams)
        .where(and(eq(liveStreams.userId, dbUser.id), sql`${liveStreams.status} IN ('scheduled', 'live')`));

      const viewsResult = await db.select({
        totalViews: sql<number>`COALESCE(SUM(${liveStreams.viewerCount}), 0)`,
        peakViews: sql<number>`COALESCE(MAX(${liveStreams.peakViewers}), 0)`,
      }).from(liveStreams)
        .where(eq(liveStreams.userId, dbUser.id));

      res.json({
        totalProducts: productCount?.count || 0,
        scheduledStreams: streamCount?.count || 0,
        totalViews: Number(viewsResult[0]?.totalViews) || 0,
        peakViewers: Number(viewsResult[0]?.peakViews) || 0,
        status: seller.status,
      });
    } catch (error) {
      console.error("Error fetching seller stats:", error);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  app.post("/api/live-shopping/sellers/connect-onboarding", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const [seller] = await db.select().from(liveShoppingSellers)
        .where(eq(liveShoppingSellers.userId, dbUser.id)).limit(1);
      if (!seller) return res.status(404).json({ error: "Seller profile not found" });
      if (seller.status !== "approved") return res.status(403).json({ error: "Seller must be approved before connecting to Stripe" });

      const [user] = await db.select().from(users).where(eq(users.id, dbUser.id)).limit(1);
      const email = user?.email || `seller-${seller.id}@tequilahighclub.com`;

      let connectAccountId = seller.stripeConnectAccountId;

      if (!connectAccountId) {
        const account = await stripeService.createConnectAccount(email, seller.id, seller.businessName);
        connectAccountId = account.id;

        await db.update(liveShoppingSellers)
          .set({ stripeConnectAccountId: connectAccountId })
          .where(eq(liveShoppingSellers.id, seller.id));
      }

      const baseUrl = `${req.protocol}://${req.get("host")}`;
      const accountLink = await stripeService.createAccountLink(
        connectAccountId,
        `${baseUrl}/seller-dashboard?refresh=true`,
        `${baseUrl}/seller-dashboard?onboarding=complete`
      );

      res.json({ url: accountLink.url, accountId: connectAccountId });
    } catch (error) {
      console.error("Error creating Connect onboarding:", error);
      res.status(500).json({ error: "Failed to create Stripe Connect onboarding" });
    }
  });

  app.get("/api/live-shopping/sellers/connect-status", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const [seller] = await db.select().from(liveShoppingSellers)
        .where(eq(liveShoppingSellers.userId, dbUser.id)).limit(1);
      if (!seller) return res.status(404).json({ error: "Seller profile not found" });

      if (!seller.stripeConnectAccountId) {
        return res.json({
          connected: false,
          onboarded: false,
          accountId: null,
          chargesEnabled: false,
          payoutsEnabled: false,
        });
      }

      const stripe = await getUncachableStripeClient();
      const account = await stripe.accounts.retrieve(seller.stripeConnectAccountId);

      const isOnboarded = !!(account.charges_enabled && account.payouts_enabled);

      if (isOnboarded && !seller.stripeConnectOnboarded) {
        await db.update(liveShoppingSellers)
          .set({ stripeConnectOnboarded: true })
          .where(eq(liveShoppingSellers.id, seller.id));
      }

      res.json({
        connected: true,
        onboarded: isOnboarded,
        accountId: seller.stripeConnectAccountId,
        chargesEnabled: account.charges_enabled || false,
        payoutsEnabled: account.payouts_enabled || false,
      });
    } catch (error) {
      console.error("Error checking Connect status:", error);
      res.status(500).json({ error: "Failed to check Stripe Connect status" });
    }
  });

  app.post("/api/live-shopping/sellers/connect-dashboard", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const [seller] = await db.select().from(liveShoppingSellers)
        .where(eq(liveShoppingSellers.userId, dbUser.id)).limit(1);
      if (!seller) return res.status(404).json({ error: "Seller profile not found" });

      if (!seller.stripeConnectAccountId) {
        return res.status(400).json({ error: "Stripe Connect account not set up yet" });
      }

      const stripe = await getUncachableStripeClient();
      const loginLink = await stripe.accounts.createLoginLink(seller.stripeConnectAccountId);

      res.json({ url: loginLink.url });
    } catch (error) {
      console.error("Error creating Connect dashboard link:", error);
      res.status(500).json({ error: "Failed to create Stripe dashboard link" });
    }
  });

  app.get("/api/live-shopping/sellers/me/orders", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const [seller] = await db.select().from(liveShoppingSellers)
        .where(eq(liveShoppingSellers.userId, dbUser.id)).limit(1);
      if (!seller) return res.status(404).json({ error: "Seller profile not found" });

      const orders = await db.select({
        id: liveShoppingOrders.id,
        buyerId: liveShoppingOrders.buyerId,
        sellerId: liveShoppingOrders.sellerId,
        streamId: liveShoppingOrders.streamId,
        status: liveShoppingOrders.status,
        totalAmount: liveShoppingOrders.totalAmount,
        platformFee: liveShoppingOrders.platformFee,
        sellerPayout: liveShoppingOrders.sellerPayout,
        trackingNumber: liveShoppingOrders.trackingNumber,
        trackingUrl: liveShoppingOrders.trackingUrl,
        notes: liveShoppingOrders.notes,
        createdAt: liveShoppingOrders.createdAt,
        paidAt: liveShoppingOrders.paidAt,
        shippedAt: liveShoppingOrders.shippedAt,
        deliveredAt: liveShoppingOrders.deliveredAt,
        buyerUsername: users.username,
        buyerDisplayName: users.displayName,
        buyerAvatar: users.avatar,
      })
        .from(liveShoppingOrders)
        .innerJoin(users, eq(users.id, liveShoppingOrders.buyerId))
        .where(eq(liveShoppingOrders.sellerId, seller.id))
        .orderBy(desc(liveShoppingOrders.createdAt));

      const ordersWithItems = await Promise.all(orders.map(async (order) => {
        const items = await db.select().from(liveShoppingOrderItems)
          .where(eq(liveShoppingOrderItems.orderId, order.id));
        return { ...order, items };
      }));

      res.json(ordersWithItems);
    } catch (error) {
      console.error("Error fetching seller orders:", error);
      res.status(500).json({ error: "Failed to fetch orders" });
    }
  });

  const shipOrderSchema = z.object({
    trackingNumber: z.string().min(1).max(200),
    trackingUrl: z.string().max(500).optional(),
  });

  app.patch("/api/live-shopping/sellers/me/orders/:id/ship", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const [seller] = await db.select().from(liveShoppingSellers)
        .where(eq(liveShoppingSellers.userId, dbUser.id)).limit(1);
      if (!seller) return res.status(404).json({ error: "Seller profile not found" });

      const orderId = parseInt(req.params.id);
      if (isNaN(orderId)) return res.status(400).json({ error: "Invalid order ID" });

      const [order] = await db.select().from(liveShoppingOrders)
        .where(and(eq(liveShoppingOrders.id, orderId), eq(liveShoppingOrders.sellerId, seller.id)))
        .limit(1);
      if (!order) return res.status(404).json({ error: "Order not found" });

      if (order.status !== 'paid') {
        return res.status(400).json({ error: "Order must be in 'paid' status to ship" });
      }

      const parsed = shipOrderSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid data", details: parsed.error.errors });

      const [updated] = await db.update(liveShoppingOrders)
        .set({
          status: 'shipped',
          trackingNumber: parsed.data.trackingNumber,
          trackingUrl: parsed.data.trackingUrl || null,
          shippedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(liveShoppingOrders.id, orderId))
        .returning();

      res.json(updated);
    } catch (error) {
      console.error("Error shipping order:", error);
      res.status(500).json({ error: "Failed to mark order as shipped" });
    }
  });

  app.patch("/api/live-shopping/sellers/me/orders/:id/deliver", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const [seller] = await db.select().from(liveShoppingSellers)
        .where(eq(liveShoppingSellers.userId, dbUser.id)).limit(1);
      if (!seller) return res.status(404).json({ error: "Seller profile not found" });

      const orderId = parseInt(req.params.id);
      if (isNaN(orderId)) return res.status(400).json({ error: "Invalid order ID" });

      const [order] = await db.select().from(liveShoppingOrders)
        .where(and(eq(liveShoppingOrders.id, orderId), eq(liveShoppingOrders.sellerId, seller.id)))
        .limit(1);
      if (!order) return res.status(404).json({ error: "Order not found" });

      if (order.status !== 'shipped') {
        return res.status(400).json({ error: "Order must be in 'shipped' status to mark as delivered" });
      }

      const [updated] = await db.update(liveShoppingOrders)
        .set({
          status: 'delivered',
          deliveredAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(liveShoppingOrders.id, orderId))
        .returning();

      res.json(updated);
    } catch (error) {
      console.error("Error delivering order:", error);
      res.status(500).json({ error: "Failed to mark order as delivered" });
    }
  });

  async function getOrCreateCart(userId: number) {
    const [existing] = await db.select().from(liveShoppingCart)
      .where(eq(liveShoppingCart.userId, userId)).limit(1);
    if (existing) return existing;
    const [cart] = await db.insert(liveShoppingCart).values({ userId }).returning();
    return cart;
  }

  app.get("/api/live-shopping/cart", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const cart = await getOrCreateCart(dbUser.id);

      const items = await db.select({
        id: liveShoppingCartItems.id,
        cartId: liveShoppingCartItems.cartId,
        productId: liveShoppingCartItems.productId,
        streamId: liveShoppingCartItems.streamId,
        quantity: liveShoppingCartItems.quantity,
        addedAt: liveShoppingCartItems.addedAt,
        productName: liveShoppingProducts.name,
        productDescription: liveShoppingProducts.description,
        productImageUrl: liveShoppingProducts.imageUrl,
        productPrice: liveShoppingProducts.price,
        productCompareAtPrice: liveShoppingProducts.compareAtPrice,
        productStock: liveShoppingProducts.stock,
        productCategory: liveShoppingProducts.category,
        sellerId: liveShoppingProducts.sellerId,
      })
        .from(liveShoppingCartItems)
        .innerJoin(liveShoppingProducts, eq(liveShoppingProducts.id, liveShoppingCartItems.productId))
        .where(eq(liveShoppingCartItems.cartId, cart.id))
        .orderBy(desc(liveShoppingCartItems.addedAt));

      res.json({ cart, items });
    } catch (error) {
      console.error("Error fetching cart:", error);
      res.status(500).json({ error: "Failed to fetch cart" });
    }
  });

  app.post("/api/live-shopping/cart/items", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const parsed = addCartItemSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid data", details: parsed.error.errors });

      const [product] = await db.select().from(liveShoppingProducts)
        .where(and(eq(liveShoppingProducts.id, parsed.data.productId), eq(liveShoppingProducts.isActive, true)))
        .limit(1);
      if (!product) return res.status(404).json({ error: "Product not found or inactive" });

      if (product.stock !== null && product.stock < parsed.data.quantity) {
        return res.status(400).json({ error: "Insufficient stock" });
      }

      const cart = await getOrCreateCart(dbUser.id);

      const [existingItem] = await db.select().from(liveShoppingCartItems)
        .where(and(eq(liveShoppingCartItems.cartId, cart.id), eq(liveShoppingCartItems.productId, parsed.data.productId)))
        .limit(1);

      if (existingItem) {
        const newQuantity = existingItem.quantity + parsed.data.quantity;
        if (product.stock !== null && product.stock < newQuantity) {
          return res.status(400).json({ error: "Insufficient stock" });
        }
        const [updated] = await db.update(liveShoppingCartItems)
          .set({ quantity: newQuantity })
          .where(eq(liveShoppingCartItems.id, existingItem.id))
          .returning();
        await db.update(liveShoppingCart).set({ updatedAt: new Date() }).where(eq(liveShoppingCart.id, cart.id));
        return res.json(updated);
      }

      const [item] = await db.insert(liveShoppingCartItems).values({
        cartId: cart.id,
        productId: parsed.data.productId,
        quantity: parsed.data.quantity,
        streamId: parsed.data.streamId || null,
      }).returning();

      await db.update(liveShoppingCart).set({ updatedAt: new Date() }).where(eq(liveShoppingCart.id, cart.id));

      res.json(item);
    } catch (error) {
      console.error("Error adding cart item:", error);
      res.status(500).json({ error: "Failed to add item to cart" });
    }
  });

  app.patch("/api/live-shopping/cart/items/:id", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const itemId = parseInt(req.params.id);
      if (isNaN(itemId)) return res.status(400).json({ error: "Invalid item ID" });

      const parsed = updateCartItemSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid data", details: parsed.error.errors });

      const cart = await getOrCreateCart(dbUser.id);

      const [existingItem] = await db.select().from(liveShoppingCartItems)
        .where(and(eq(liveShoppingCartItems.id, itemId), eq(liveShoppingCartItems.cartId, cart.id)))
        .limit(1);
      if (!existingItem) return res.status(404).json({ error: "Cart item not found" });

      const [product] = await db.select().from(liveShoppingProducts)
        .where(eq(liveShoppingProducts.id, existingItem.productId)).limit(1);
      if (product && product.stock !== null && product.stock < parsed.data.quantity) {
        return res.status(400).json({ error: "Insufficient stock" });
      }

      const [updated] = await db.update(liveShoppingCartItems)
        .set({ quantity: parsed.data.quantity })
        .where(eq(liveShoppingCartItems.id, itemId))
        .returning();

      await db.update(liveShoppingCart).set({ updatedAt: new Date() }).where(eq(liveShoppingCart.id, cart.id));

      res.json(updated);
    } catch (error) {
      console.error("Error updating cart item:", error);
      res.status(500).json({ error: "Failed to update cart item" });
    }
  });

  app.delete("/api/live-shopping/cart/items/:id", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const itemId = parseInt(req.params.id);
      if (isNaN(itemId)) return res.status(400).json({ error: "Invalid item ID" });

      const cart = await getOrCreateCart(dbUser.id);

      const [existingItem] = await db.select().from(liveShoppingCartItems)
        .where(and(eq(liveShoppingCartItems.id, itemId), eq(liveShoppingCartItems.cartId, cart.id)))
        .limit(1);
      if (!existingItem) return res.status(404).json({ error: "Cart item not found" });

      await db.delete(liveShoppingCartItems).where(eq(liveShoppingCartItems.id, itemId));
      await db.update(liveShoppingCart).set({ updatedAt: new Date() }).where(eq(liveShoppingCart.id, cart.id));

      res.json({ success: true });
    } catch (error) {
      console.error("Error removing cart item:", error);
      res.status(500).json({ error: "Failed to remove cart item" });
    }
  });

  app.delete("/api/live-shopping/cart", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const [cart] = await db.select().from(liveShoppingCart)
        .where(eq(liveShoppingCart.userId, dbUser.id)).limit(1);
      if (!cart) return res.json({ success: true });

      await db.delete(liveShoppingCartItems).where(eq(liveShoppingCartItems.cartId, cart.id));
      await db.update(liveShoppingCart).set({ updatedAt: new Date() }).where(eq(liveShoppingCart.id, cart.id));

      res.json({ success: true });
    } catch (error) {
      console.error("Error clearing cart:", error);
      res.status(500).json({ error: "Failed to clear cart" });
    }
  });

  app.post("/api/live-shopping/checkout", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const cart = await getOrCreateCart(dbUser.id);

      const cartItems = await db.select({
        id: liveShoppingCartItems.id,
        productId: liveShoppingCartItems.productId,
        streamId: liveShoppingCartItems.streamId,
        quantity: liveShoppingCartItems.quantity,
        productName: liveShoppingProducts.name,
        productPrice: liveShoppingProducts.price,
        productStock: liveShoppingProducts.stock,
        sellerId: liveShoppingProducts.sellerId,
        productImageUrl: liveShoppingProducts.imageUrl,
      })
        .from(liveShoppingCartItems)
        .innerJoin(liveShoppingProducts, eq(liveShoppingProducts.id, liveShoppingCartItems.productId))
        .where(eq(liveShoppingCartItems.cartId, cart.id));

      if (cartItems.length === 0) return res.status(400).json({ error: "Cart is empty" });

      const recentPending = await db.select({ id: liveShoppingOrders.id })
        .from(liveShoppingOrders)
        .where(and(
          eq(liveShoppingOrders.buyerId, dbUser.id),
          eq(liveShoppingOrders.status, "pending"),
          sql`${liveShoppingOrders.createdAt} > NOW() - INTERVAL '5 minutes'`
        ))
        .limit(1);
      if (recentPending.length > 0) {
        return res.status(409).json({ error: "A checkout is already in progress. Please wait a moment or check your orders." });
      }

      const sellerIds = [...new Set(cartItems.map(i => i.sellerId))];
      if (sellerIds.length > 1) {
        return res.status(400).json({ error: "Cart contains items from multiple sellers. Please checkout items from one seller at a time." });
      }

      const sellerId = sellerIds[0];
      const [seller] = await db.select().from(liveShoppingSellers)
        .where(eq(liveShoppingSellers.id, sellerId)).limit(1);
      if (!seller) return res.status(400).json({ error: "Seller not found" });

      for (const item of cartItems) {
        if (item.productStock !== null && item.productStock < item.quantity) {
          return res.status(400).json({ error: `Insufficient stock for "${item.productName}"` });
        }
      }

      const itemsWithPricing = await Promise.all(cartItems.map(async (item) => {
        let effectivePrice = item.productPrice;
        let specialPrice: number | null = null;
        if (item.streamId) {
          const [streamProduct] = await db.select({
            specialPrice: liveStreamProducts.specialPrice,
            isFlashDeal: liveStreamProducts.isFlashDeal,
            flashDealEndsAt: liveStreamProducts.flashDealEndsAt,
          }).from(liveStreamProducts)
            .where(and(
              eq(liveStreamProducts.streamId, item.streamId),
              eq(liveStreamProducts.productId, item.productId)
            )).limit(1);
          if (streamProduct?.specialPrice) {
            const isFlashActive = !streamProduct.flashDealEndsAt || new Date(streamProduct.flashDealEndsAt) > new Date();
            if (isFlashActive) {
              effectivePrice = streamProduct.specialPrice;
              specialPrice = streamProduct.specialPrice;
            }
          }
        }
        return { ...item, effectivePrice, specialPrice };
      }));

      const totalAmount = itemsWithPricing.reduce((sum, item) => sum + (item.effectivePrice * item.quantity), 0);
      const platformFee = Math.round(totalAmount * 0.10 * 100) / 100;
      const sellerPayout = Math.round((totalAmount - platformFee) * 100) / 100;

      const streamId = cartItems.find(i => i.streamId)?.streamId || null;

      const [order] = await db.insert(liveShoppingOrders).values({
        buyerId: dbUser.id,
        sellerId: seller.id,
        streamId,
        status: "pending",
        totalAmount,
        platformFee,
        sellerPayout,
      }).returning();

      await Promise.all(itemsWithPricing.map(item =>
        db.insert(liveShoppingOrderItems).values({
          orderId: order.id,
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          unitPrice: item.effectivePrice,
          totalPrice: item.effectivePrice * item.quantity,
          specialPrice: item.specialPrice,
        })
      ));

      const stripe = await getUncachableStripeClient();
      const baseUrl = `${req.protocol}://${req.get("host")}`;

      const sessionConfig: any = {
        payment_method_types: ["card"],
        line_items: itemsWithPricing.map(item => ({
          price_data: {
            currency: "usd",
            product_data: {
              name: item.productName,
              ...(item.productImageUrl ? { images: [item.productImageUrl] } : {}),
            },
            unit_amount: Math.round(item.effectivePrice * 100),
          },
          quantity: item.quantity,
        })),
        mode: "payment",
        success_url: `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}&type=live_shopping&order_id=${order.id}`,
        cancel_url: `${baseUrl}/checkout/cancelled?type=live_shopping&order_id=${order.id}`,
        metadata: {
          type: "live_shopping",
          orderId: String(order.id),
          sellerId: String(seller.id),
          buyerId: String(dbUser.id),
        },
        shipping_address_collection: {
          allowed_countries: ["US"],
        },
      };

      if (seller.stripeConnectAccountId && seller.stripeConnectOnboarded) {
        sessionConfig.payment_intent_data = {
          application_fee_amount: Math.round(platformFee * 100),
          transfer_data: {
            destination: seller.stripeConnectAccountId,
          },
        };
      }

      const session = await stripe.checkout.sessions.create(sessionConfig);

      await db.update(liveShoppingOrders)
        .set({ stripeCheckoutSessionId: session.id })
        .where(eq(liveShoppingOrders.id, order.id));

      res.json({ url: session.url, sessionId: session.id, orderId: order.id });
    } catch (error) {
      console.error("Error creating checkout:", error);
      res.status(500).json({ error: "Failed to create checkout session" });
    }
  });

  app.get("/api/live-shopping/orders", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const rawOrders = await db.select({
        id: liveShoppingOrders.id,
        buyerId: liveShoppingOrders.buyerId,
        sellerId: liveShoppingOrders.sellerId,
        streamId: liveShoppingOrders.streamId,
        status: liveShoppingOrders.status,
        totalAmount: liveShoppingOrders.totalAmount,
        platformFee: liveShoppingOrders.platformFee,
        sellerPayout: liveShoppingOrders.sellerPayout,
        trackingNumber: liveShoppingOrders.trackingNumber,
        trackingUrl: liveShoppingOrders.trackingUrl,
        notes: liveShoppingOrders.notes,
        createdAt: liveShoppingOrders.createdAt,
        paidAt: liveShoppingOrders.paidAt,
        shippedAt: liveShoppingOrders.shippedAt,
        deliveredAt: liveShoppingOrders.deliveredAt,
        sellerBusinessName: liveShoppingSellers.businessName,
        sellerLogoUrl: liveShoppingSellers.logoUrl,
      })
        .from(liveShoppingOrders)
        .innerJoin(liveShoppingSellers, eq(liveShoppingSellers.id, liveShoppingOrders.sellerId))
        .where(eq(liveShoppingOrders.buyerId, dbUser.id))
        .orderBy(desc(liveShoppingOrders.createdAt));

      const orderIds = rawOrders.map(o => o.id);
      let allItems: any[] = [];
      if (orderIds.length > 0) {
        allItems = await db.select().from(liveShoppingOrderItems)
          .where(inArray(liveShoppingOrderItems.orderId, orderIds));
      }

      const orders = rawOrders.map(order => ({
        ...order,
        items: allItems.filter(item => item.orderId === order.id),
      }));

      res.json(orders);
    } catch (error) {
      console.error("Error fetching orders:", error);
      res.status(500).json({ error: "Failed to fetch orders" });
    }
  });

  app.get("/api/live-shopping/sellers/me/analytics", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const seller = await getApprovedSeller(dbUser.id);
      if (!seller) return res.status(403).json({ error: "Approved seller profile required" });

      const period = (req.query.period as string) || "30d";
      let dateFilter: Date | null = null;
      const now = new Date();
      if (period === "7d") {
        dateFilter = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (period === "30d") {
        dateFilter = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      } else if (period === "90d") {
        dateFilter = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      }

      const streamConditions = dateFilter
        ? and(eq(liveStreams.userId, dbUser.id), gte(liveStreams.createdAt, dateFilter))
        : eq(liveStreams.userId, dbUser.id);

      const sellerStreams = await db.select({
        id: liveStreams.id,
        title: liveStreams.title,
        status: liveStreams.status,
        viewerCount: liveStreams.viewerCount,
        peakViewers: liveStreams.peakViewers,
        startedAt: liveStreams.startedAt,
        endedAt: liveStreams.endedAt,
        createdAt: liveStreams.createdAt,
      }).from(liveStreams).where(streamConditions).orderBy(desc(liveStreams.createdAt));

      const totalStreams = sellerStreams.length;
      const totalViewers = sellerStreams.reduce((sum, s) => sum + (s.peakViewers || 0), 0);
      const avgViewers = totalStreams > 0 ? Math.round(totalViewers / totalStreams) : 0;
      const peakViewersMax = sellerStreams.reduce((max, s) => Math.max(max, s.peakViewers || 0), 0);

      const orderConditions = dateFilter
        ? and(eq(liveShoppingOrders.sellerId, seller.id), gte(liveShoppingOrders.createdAt, dateFilter))
        : eq(liveShoppingOrders.sellerId, seller.id);

      const orders = await db.select({
        id: liveShoppingOrders.id,
        streamId: liveShoppingOrders.streamId,
        totalAmount: liveShoppingOrders.totalAmount,
        platformFee: liveShoppingOrders.platformFee,
        sellerPayout: liveShoppingOrders.sellerPayout,
        status: liveShoppingOrders.status,
        createdAt: liveShoppingOrders.createdAt,
      }).from(liveShoppingOrders).where(orderConditions);

      const paidOrders = orders.filter(o => o.status !== "cancelled" && o.status !== "refunded");
      const totalOrders = paidOrders.length;
      const totalRevenue = paidOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
      const totalPlatformFees = paidOrders.reduce((sum, o) => sum + (o.platformFee || 0), 0);
      const netSellerRevenue = paidOrders.reduce((sum, o) => sum + (o.sellerPayout || 0), 0);

      const streamIds = sellerStreams.map(s => s.id);
      let uniqueViewerCount = totalViewers;
      if (streamIds.length > 0) {
        const viewerConditions = [inArray(liveStreamViewers.streamId, streamIds)];
        if (dateFilter) {
          viewerConditions.push(gte(liveStreamViewers.joinedAt, dateFilter));
        }
        const [viewerResult] = await db.select({
          uniqueViewers: sql<number>`COUNT(DISTINCT ${liveStreamViewers.userId})`,
        }).from(liveStreamViewers).where(and(...viewerConditions));
        uniqueViewerCount = viewerResult?.uniqueViewers || totalViewers || 1;
      }

      const conversionRate = uniqueViewerCount > 0
        ? Math.round((totalOrders / uniqueViewerCount) * 10000) / 100
        : 0;

      const revenueByStream = sellerStreams.map(stream => {
        const streamOrders = paidOrders.filter(o => o.streamId === stream.id);
        const revenue = streamOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
        const orderCount = streamOrders.length;
        return {
          streamId: stream.id,
          title: stream.title,
          status: stream.status,
          viewers: stream.peakViewers || 0,
          orders: orderCount,
          revenue: Math.round(revenue * 100) / 100,
          startedAt: stream.startedAt,
          endedAt: stream.endedAt,
          createdAt: stream.createdAt,
        };
      });

      const orderIds = paidOrders.map(o => o.id);
      let topProducts: { productId: number; productName: string; unitsSold: number; revenue: number }[] = [];
      if (orderIds.length > 0) {
        const productSales = await db.select({
          productId: liveShoppingOrderItems.productId,
          productName: liveShoppingOrderItems.productName,
          unitsSold: sql<number>`COALESCE(SUM(${liveShoppingOrderItems.quantity}), 0)`,
          revenue: sql<number>`COALESCE(SUM(${liveShoppingOrderItems.totalPrice}), 0)`,
        }).from(liveShoppingOrderItems)
          .where(inArray(liveShoppingOrderItems.orderId, orderIds))
          .groupBy(liveShoppingOrderItems.productId, liveShoppingOrderItems.productName)
          .orderBy(sql`SUM(${liveShoppingOrderItems.quantity}) DESC`)
          .limit(10);

        topProducts = productSales.map(p => ({
          productId: p.productId,
          productName: p.productName,
          unitsSold: Number(p.unitsSold),
          revenue: Math.round(Number(p.revenue) * 100) / 100,
        }));
      }

      const days = period === "7d" ? 7 : period === "90d" ? 90 : 30;
      const viewerTrend: { date: string; viewers: number; orders: number; revenue: number }[] = [];
      for (let i = days - 1; i >= 0; i--) {
        const dayDate = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dayStr = dayDate.toISOString().split("T")[0];
        const dayStreams = sellerStreams.filter(s => {
          const streamDate = s.createdAt ? new Date(s.createdAt).toISOString().split("T")[0] : null;
          return streamDate === dayStr;
        });
        const dayViewers = dayStreams.reduce((sum, s) => sum + (s.peakViewers || 0), 0);
        const dayOrders = paidOrders.filter(o => {
          const orderDate = o.createdAt ? new Date(o.createdAt).toISOString().split("T")[0] : null;
          return orderDate === dayStr;
        });
        const dayRevenue = dayOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
        viewerTrend.push({
          date: dayStr,
          viewers: dayViewers,
          orders: dayOrders.length,
          revenue: Math.round(dayRevenue * 100) / 100,
        });
      }

      res.json({
        period,
        summary: {
          totalStreams,
          totalViewers,
          avgViewersPerStream: avgViewers,
          peakViewers: peakViewersMax,
          totalOrders,
          totalRevenue: Math.round(totalRevenue * 100) / 100,
          totalPlatformFees: Math.round(totalPlatformFees * 100) / 100,
          netSellerRevenue: Math.round(netSellerRevenue * 100) / 100,
          conversionRate,
        },
        revenueByStream,
        topProducts,
        viewerTrend,
      });
    } catch (error) {
      console.error("Error fetching seller analytics:", error);
      res.status(500).json({ error: "Failed to fetch analytics" });
    }
  });

  app.get("/api/live-shopping/orders/:id", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const orderId = parseInt(req.params.id);
      if (isNaN(orderId)) return res.status(400).json({ error: "Invalid order ID" });

      const [order] = await db.select({
        id: liveShoppingOrders.id,
        buyerId: liveShoppingOrders.buyerId,
        sellerId: liveShoppingOrders.sellerId,
        streamId: liveShoppingOrders.streamId,
        status: liveShoppingOrders.status,
        totalAmount: liveShoppingOrders.totalAmount,
        platformFee: liveShoppingOrders.platformFee,
        sellerPayout: liveShoppingOrders.sellerPayout,
        stripePaymentIntentId: liveShoppingOrders.stripePaymentIntentId,
        shippingName: liveShoppingOrders.shippingName,
        shippingAddress: liveShoppingOrders.shippingAddress,
        shippingCity: liveShoppingOrders.shippingCity,
        shippingState: liveShoppingOrders.shippingState,
        shippingZip: liveShoppingOrders.shippingZip,
        shippingCountry: liveShoppingOrders.shippingCountry,
        trackingNumber: liveShoppingOrders.trackingNumber,
        trackingUrl: liveShoppingOrders.trackingUrl,
        notes: liveShoppingOrders.notes,
        createdAt: liveShoppingOrders.createdAt,
        updatedAt: liveShoppingOrders.updatedAt,
        paidAt: liveShoppingOrders.paidAt,
        shippedAt: liveShoppingOrders.shippedAt,
        deliveredAt: liveShoppingOrders.deliveredAt,
        sellerBusinessName: liveShoppingSellers.businessName,
        sellerLogoUrl: liveShoppingSellers.logoUrl,
        sellerBusinessType: liveShoppingSellers.businessType,
      })
        .from(liveShoppingOrders)
        .innerJoin(liveShoppingSellers, eq(liveShoppingSellers.id, liveShoppingOrders.sellerId))
        .where(and(eq(liveShoppingOrders.id, orderId), eq(liveShoppingOrders.buyerId, dbUser.id)))
        .limit(1);

      if (!order) return res.status(404).json({ error: "Order not found" });

      const items = await db.select().from(liveShoppingOrderItems)
        .where(eq(liveShoppingOrderItems.orderId, orderId));

      res.json({ ...order, items });
    } catch (error) {
      console.error("Error fetching order detail:", error);
      res.status(500).json({ error: "Failed to fetch order" });
    }
  });

  app.get("/api/live-streams/replays", async (_req, res) => {
    try {
      const streams = await db.select({
        id: liveStreams.id,
        userId: liveStreams.userId,
        title: liveStreams.title,
        description: liveStreams.description,
        thumbnailUrl: liveStreams.thumbnailUrl,
        status: liveStreams.status,
        category: liveStreams.category,
        scheduledAt: liveStreams.scheduledAt,
        startedAt: liveStreams.startedAt,
        endedAt: liveStreams.endedAt,
        viewerCount: liveStreams.viewerCount,
        peakViewers: liveStreams.peakViewers,
        replayUrl: liveStreams.replayUrl,
        isFeatured: liveStreams.isFeatured,
        createdAt: liveStreams.createdAt,
        sellerBusinessName: liveShoppingSellers.businessName,
        sellerLogoUrl: liveShoppingSellers.logoUrl,
        sellerId: liveShoppingSellers.id,
        hostUsername: users.username,
        hostDisplayName: users.displayName,
        hostAvatar: users.avatar,
      })
        .from(liveStreams)
        .innerJoin(liveShoppingSellers, eq(liveShoppingSellers.userId, liveStreams.userId))
        .innerJoin(users, eq(users.id, liveStreams.userId))
        .where(and(eq(liveStreams.status, "ended"), isNotNull(liveStreams.replayUrl)))
        .orderBy(desc(liveStreams.endedAt))
        .limit(50);

      const streamsWithProductCount = await Promise.all(streams.map(async (s) => {
        const [result] = await db.select({ count: count() }).from(liveStreamProducts)
          .where(eq(liveStreamProducts.streamId, s.id));
        return { ...s, productCount: result?.count || 0 };
      }));

      res.json(streamsWithProductCount);
    } catch (error) {
      console.error("Error fetching replays:", error);
      res.status(500).json({ error: "Failed to fetch replays" });
    }
  });

  app.get("/api/live-streams/recommended", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const followedUserIds = await db.select({ followingId: userFollows.followingId })
        .from(userFollows)
        .where(eq(userFollows.followerId, dbUser.id));
      const followedIds = followedUserIds.map(f => f.followingId);

      const watchedCategories = await db.select({ category: liveStreams.category })
        .from(liveStreamViewers)
        .innerJoin(liveStreams, eq(liveStreams.id, liveStreamViewers.streamId))
        .where(eq(liveStreamViewers.userId, dbUser.id))
        .groupBy(liveStreams.category);
      const categories = watchedCategories.map(c => c.category).filter(Boolean) as string[];

      const selectFields = {
        id: liveStreams.id,
        userId: liveStreams.userId,
        title: liveStreams.title,
        description: liveStreams.description,
        thumbnailUrl: liveStreams.thumbnailUrl,
        status: liveStreams.status,
        category: liveStreams.category,
        scheduledAt: liveStreams.scheduledAt,
        startedAt: liveStreams.startedAt,
        endedAt: liveStreams.endedAt,
        viewerCount: liveStreams.viewerCount,
        peakViewers: liveStreams.peakViewers,
        replayUrl: liveStreams.replayUrl,
        isFeatured: liveStreams.isFeatured,
        createdAt: liveStreams.createdAt,
        sellerBusinessName: liveShoppingSellers.businessName,
        sellerLogoUrl: liveShoppingSellers.logoUrl,
        sellerId: liveShoppingSellers.id,
        hostUsername: users.username,
        hostDisplayName: users.displayName,
        hostAvatar: users.avatar,
      };

      const recommended: any[] = [];
      const seenIds = new Set<number>();

      if (followedIds.length > 0) {
        const followedStreams = await db.select(selectFields)
          .from(liveStreams)
          .innerJoin(liveShoppingSellers, eq(liveShoppingSellers.userId, liveStreams.userId))
          .innerJoin(users, eq(users.id, liveStreams.userId))
          .where(and(
            inArray(liveStreams.userId, followedIds),
            sql`${liveStreams.status} IN ('scheduled', 'live', 'ended')`
          ))
          .orderBy(desc(liveStreams.createdAt))
          .limit(10);
        for (const s of followedStreams) {
          if (!seenIds.has(s.id)) { seenIds.add(s.id); recommended.push({ ...s, reason: "followed" }); }
        }
      }

      if (categories.length > 0) {
        const categoryStreams = await db.select(selectFields)
          .from(liveStreams)
          .innerJoin(liveShoppingSellers, eq(liveShoppingSellers.userId, liveStreams.userId))
          .innerJoin(users, eq(users.id, liveStreams.userId))
          .where(and(
            inArray(liveStreams.category, categories),
            sql`${liveStreams.status} IN ('scheduled', 'live', 'ended')`
          ))
          .orderBy(desc(liveStreams.createdAt))
          .limit(10);
        for (const s of categoryStreams) {
          if (!seenIds.has(s.id)) { seenIds.add(s.id); recommended.push({ ...s, reason: "category" }); }
        }
      }

      const popularStreams = await db.select(selectFields)
        .from(liveStreams)
        .innerJoin(liveShoppingSellers, eq(liveShoppingSellers.userId, liveStreams.userId))
        .innerJoin(users, eq(users.id, liveStreams.userId))
        .where(sql`${liveStreams.status} IN ('scheduled', 'live', 'ended')`)
        .orderBy(desc(liveStreams.peakViewers))
        .limit(10);
      for (const s of popularStreams) {
        if (!seenIds.has(s.id)) { seenIds.add(s.id); recommended.push({ ...s, reason: "popular" }); }
      }

      if (recommended.length < 20) {
        const newestStreams = await db.select(selectFields)
          .from(liveStreams)
          .innerJoin(liveShoppingSellers, eq(liveShoppingSellers.userId, liveStreams.userId))
          .innerJoin(users, eq(users.id, liveStreams.userId))
          .where(sql`${liveStreams.status} IN ('scheduled', 'live', 'ended')`)
          .orderBy(desc(liveStreams.createdAt))
          .limit(20);
        for (const s of newestStreams) {
          if (!seenIds.has(s.id)) { seenIds.add(s.id); recommended.push({ ...s, reason: "newest" }); }
        }
      }

      const withProductCount = await Promise.all(recommended.slice(0, 20).map(async (s) => {
        const [result] = await db.select({ count: count() }).from(liveStreamProducts)
          .where(eq(liveStreamProducts.streamId, s.id));
        return { ...s, productCount: result?.count || 0 };
      }));

      res.json(withProductCount);
    } catch (error) {
      console.error("Error fetching recommended streams:", error);
      res.status(500).json({ error: "Failed to fetch recommended streams" });
    }
  });

  app.get("/api/live-streams/featured", async (_req, res) => {
    try {
      const streams = await db.select({
        id: liveStreams.id,
        userId: liveStreams.userId,
        title: liveStreams.title,
        description: liveStreams.description,
        thumbnailUrl: liveStreams.thumbnailUrl,
        status: liveStreams.status,
        category: liveStreams.category,
        scheduledAt: liveStreams.scheduledAt,
        startedAt: liveStreams.startedAt,
        endedAt: liveStreams.endedAt,
        viewerCount: liveStreams.viewerCount,
        peakViewers: liveStreams.peakViewers,
        replayUrl: liveStreams.replayUrl,
        isFeatured: liveStreams.isFeatured,
        createdAt: liveStreams.createdAt,
        sellerBusinessName: liveShoppingSellers.businessName,
        sellerLogoUrl: liveShoppingSellers.logoUrl,
        sellerId: liveShoppingSellers.id,
        hostUsername: users.username,
        hostDisplayName: users.displayName,
        hostAvatar: users.avatar,
      })
        .from(liveStreams)
        .innerJoin(liveShoppingSellers, eq(liveShoppingSellers.userId, liveStreams.userId))
        .innerJoin(users, eq(users.id, liveStreams.userId))
        .where(and(eq(liveStreams.isFeatured, true), sql`${liveStreams.status} IN ('scheduled', 'live')`))
        .orderBy(liveStreams.scheduledAt);

      const streamsWithProductCount = await Promise.all(streams.map(async (s) => {
        const [result] = await db.select({ count: count() }).from(liveStreamProducts)
          .where(eq(liveStreamProducts.streamId, s.id));
        return { ...s, productCount: result?.count || 0 };
      }));

      res.json(streamsWithProductCount);
    } catch (error) {
      console.error("Error fetching featured streams:", error);
      res.status(500).json({ error: "Failed to fetch featured streams" });
    }
  });

  app.post("/api/live-shopping/cleanup-stale-orders", isAuthenticated, adminMiddleware, async (_req, res) => {
    try {
      const result = await db.execute(sql`
        UPDATE live_shopping_orders
        SET status = 'cancelled', updated_at = NOW()
        WHERE status = 'pending'
          AND created_at < NOW() - INTERVAL '2 hours'
        RETURNING id
      `);
      res.json({ cleaned: result.rows.length });
    } catch (error) {
      console.error("Error cleaning stale orders:", error);
      res.status(500).json({ error: "Failed to cleanup stale orders" });
    }
  });
}
