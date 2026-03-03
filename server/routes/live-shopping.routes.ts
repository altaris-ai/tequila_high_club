import type { Express } from "express";
import { isAuthenticated } from "../replit_integrations/auth";
import { db } from "../db";
import { getDbUser } from "../routes";
import { liveShoppingSellers, liveShoppingProducts, liveStreamProducts, liveStreams, users } from "@shared/schema";
import { eq, desc, and, sql, count } from "drizzle-orm";
import { z } from "zod";
import crypto from "crypto";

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
  scheduledAt: z.string(),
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

async function getApprovedSeller(userId: number) {
  const [seller] = await db.select().from(liveShoppingSellers)
    .where(and(eq(liveShoppingSellers.userId, userId), eq(liveShoppingSellers.status, "approved")))
    .limit(1);
  return seller || null;
}

export function registerLiveShoppingRoutes(app: Express) {
  app.post("/api/live-shopping/sellers/register", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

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
        scheduledAt: new Date(parsed.data.scheduledAt),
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
}
