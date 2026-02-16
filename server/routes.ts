import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { saveMediaFile } from "./media";
import { registerObjectStorageRoutes } from "./replit_integrations/object_storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { db } from "./db";
import { partnershipInquiries, brands, userPresence, messageReactions, notifications, events, eventRsvps, eventActivity, distilleries, contentReports, analyticsEvents, paymentAuditLog, refundRequests, shotGifts, shotGiftItems, venuePayouts, userBlocks, commentLikes, postLikes, postComments, communityPosts, savedPosts, postReactions, storyHighlights, storyHighlightItems, stories, userProfiles, userWishlists, userCollections, tequilas, userAppSettings } from "@shared/schema";
import { eq, desc, gte, lt, and, sql, inArray, count } from "drizzle-orm";
import { users, venues, profileSetupSchema } from "@shared/schema";
import { authMiddleware, adminMiddleware } from "./middleware/auth.middleware";
import affiliateRoutes from "./affiliate-routes";
import moderationRoutes from "./moderation-routes";

// Helper: get DB user from auth session
async function getDbUser(req: any): Promise<{ id: number; username: string } | null> {
  const user = req.user as any;
  if (!user?.claims?.sub) return null;
  const dbUser = await storage.getUserByAuthId(user.claims.sub);
  return dbUser ? { id: dbUser.id, username: dbUser.username } : null;
}

// DB-backed rate limiter (persists across restarts, works across instances)
async function checkDbRateLimit(key: string, maxRequests: number, windowMs: number): Promise<boolean> {
  try {
    const windowStart = new Date(Date.now() - windowMs);
    const result = await db.execute(sql`
      SELECT COUNT(*) as cnt FROM rate_limits
      WHERE key = ${key} AND created_at > ${windowStart}
    `);
    const count = parseInt(result.rows[0]?.cnt as string) || 0;
    if (count >= maxRequests) return false;
    await db.execute(sql`
      INSERT INTO rate_limits (key, created_at) VALUES (${key}, NOW())
    `);
    return true;
  } catch {
    return true;
  }
}

// WebSocket clients map: userId -> WebSocket
const wsClients = new Map<number, WebSocket>();

// Broadcast to specific user
function sendToUser(userId: number, data: object) {
  const client = wsClients.get(userId);
  if (client && client.readyState === WebSocket.OPEN) {
    client.send(JSON.stringify(data));
  }
}

// Broadcast to all users in a conversation
async function broadcastToConversation(conversationId: number, data: object, excludeUserId?: number) {
  const participants = await storage.getConversationParticipants(conversationId);
  for (const participant of participants) {
    if (participant.userId !== excludeUserId) {
      sendToUser(participant.userId, data);
    }
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup Replit Auth (BEFORE other routes)
  await setupAuth(app);
  registerAuthRoutes(app);
  
  // Register object storage routes for file uploads
  registerObjectStorageRoutes(app);

  // Serve migrated images from object storage
  app.get("/api/storage/:type/:path(*)", async (req, res) => {
    try {
      const { ObjectStorageService } = await import("./replit_integrations/object_storage/objectStorage");
      const storageService = new ObjectStorageService();
      const filePath = `${req.params.type}/${req.params.path}`;
      const file = await storageService.searchPublicObject(filePath);
      if (!file) {
        return res.status(404).json({ error: "Image not found" });
      }
      await storageService.downloadObject(file, res, 86400);
    } catch (error) {
      console.error("Error serving stored image:", error);
      res.status(500).json({ error: "Failed to serve image" });
    }
  });

  // Register affiliate program routes
  app.use("/api/affiliate", affiliateRoutes);
  
  // Register content moderation routes
  app.use("/api/moderation", moderationRoutes);
  
  // Check username availability
  app.get("/api/check-username", async (req, res) => {
    try {
      const username = req.query.username as string;
      if (!username || username.length < 3) {
        return res.json({ available: false, message: "Username must be at least 3 characters" });
      }
      
      const existing = await storage.getUserByUsername(username.toLowerCase());
      res.json({ available: !existing });
    } catch (error) {
      console.error("Error checking username:", error);
      res.status(500).json({ message: "Failed to check username" });
    }
  });

  // Profile setup for new users (protected by auth)
  app.post("/api/profile/setup", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const authUserId = user.claims?.sub;
      const authEmail = user.claims?.email;
      const authFirstName = user.claims?.first_name;
      const authLastName = user.claims?.last_name;
      const authAvatar = user.claims?.profile_image_url;
      
      if (!authUserId) {
        return res.status(400).json({ message: "Invalid authentication - missing user ID" });
      }
      
      // Validate request body with Zod schema
      const parseResult = profileSetupSchema.safeParse(req.body);
      if (!parseResult.success) {
        const errors = parseResult.error.errors.map(e => e.message).join(", ");
        return res.status(400).json({ message: errors });
      }
      
      const { username, displayName } = parseResult.data;
      
      // Check if username is taken using storage interface
      const existingUsername = await storage.getUserByUsername(username.toLowerCase());
      if (existingUsername) {
        return res.status(400).json({ message: "Username already taken" });
      }
      
      // Check if user already has a profile linked to this auth user (by authId)
      const existingProfile = await storage.getUserByAuthId(authUserId);
      if (existingProfile) {
        return res.json({ success: true, user: existingProfile, existing: true });
      }
      
      // Create new user profile using storage interface
      const newUser = await storage.createUserFromAuth({
        username: username.toLowerCase(),
        displayName: displayName || `${authFirstName || ''} ${authLastName || ''}`.trim() || username,
        email: authEmail || null,
        authId: authUserId,
        avatar: authAvatar || null,
      });
      
      res.json({ success: true, user: newUser });
    } catch (error) {
      console.error("Error creating profile:", error);
      res.status(500).json({ message: "Failed to create profile" });
    }
  });
  
  // Check if current user has completed profile setup
  app.get("/api/profile/status", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const authUserId = user.claims?.sub;
      
      if (!authUserId) {
        return res.json({ hasProfile: false, error: "No auth user ID" });
      }
      
      // Check by authId using storage interface
      const existingProfile = await storage.getUserByAuthId(authUserId);
      res.json({ hasProfile: !!existingProfile, user: existingProfile || null });
    } catch (error) {
      console.error("Error checking profile status:", error);
      res.status(500).json({ message: "Failed to check profile status" });
    }
  });

  // ===== /api/users/me - Get current authenticated user's app profile =====
  app.get("/api/users/me", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(404).json({ error: "Profile not found. Please complete setup." });
      const [fullUser] = await db.select().from(users).where(eq(users.id, dbUser.id));
      if (!fullUser) return res.status(404).json({ error: "User not found" });

      const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, dbUser.id)).limit(1);
      const [postCountResult] = await db.select({ count: count() }).from(communityPosts).where(eq(communityPosts.userId, dbUser.id));
      const [followerResult] = await db.execute(sql`SELECT COUNT(*) as cnt FROM follows WHERE following_id = ${dbUser.id}`).then(r => r.rows).catch(() => [{ cnt: 0 }]);
      const [followingResult] = await db.execute(sql`SELECT COUNT(*) as cnt FROM follows WHERE follower_id = ${dbUser.id}`).then(r => r.rows).catch(() => [{ cnt: 0 }]);

      res.json({
        ...fullUser,
        bio: profile?.bio || null,
        location: profile?.location || null,
        website: profile?.website || null,
        favoriteTequila: profile?.favoriteTequila || null,
        isVerified: profile?.isVerified || false,
        category: profile?.category || "Tequila Enthusiast",
        postCount: postCountResult?.count || 0,
        followerCount: Number(followerResult?.cnt) || 0,
        followingCount: Number(followingResult?.cnt) || 0,
      });
    } catch (error) {
      console.error("Error fetching current user:", error);
      res.status(500).json({ error: "Failed to fetch user profile" });
    }
  });

  // ===== Update current user's profile =====
  app.patch("/api/users/me", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const { displayName, bio, location, website, favoriteTequila, avatar } = req.body;
      const userUpdates: Record<string, any> = {};
      const profileUpdates: Record<string, any> = {};
      const stripHtml = (s: string) => s.replace(/<[^>]*>/g, '');

      if (displayName !== undefined) {
        if (typeof displayName !== 'string' || displayName.length > 50) return res.status(400).json({ error: "Display name must be under 50 characters" });
        userUpdates.displayName = stripHtml(displayName);
      }
      if (avatar !== undefined) userUpdates.avatar = avatar;
      if (bio !== undefined) profileUpdates.bio = typeof bio === 'string' ? stripHtml(bio).slice(0, 150) : null;
      if (location !== undefined) profileUpdates.location = typeof location === 'string' ? stripHtml(location).slice(0, 100) : null;
      if (website !== undefined) profileUpdates.website = typeof website === 'string' ? stripHtml(website).slice(0, 200) : null;
      if (favoriteTequila !== undefined) profileUpdates.favoriteTequila = typeof favoriteTequila === 'string' ? stripHtml(favoriteTequila).slice(0, 100) : null;

      if (Object.keys(userUpdates).length === 0 && Object.keys(profileUpdates).length === 0) {
        return res.status(400).json({ error: "No valid fields to update" });
      }

      if (Object.keys(userUpdates).length > 0) {
        await db.update(users).set(userUpdates).where(eq(users.id, dbUser.id));
      }
      if (Object.keys(profileUpdates).length > 0) {
        const [existingProfile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, dbUser.id)).limit(1);
        if (existingProfile) {
          await db.update(userProfiles).set(profileUpdates).where(eq(userProfiles.userId, dbUser.id));
        } else {
          await db.insert(userProfiles).values({ userId: dbUser.id, ...profileUpdates });
        }
      }

      const [updatedUser] = await db.select().from(users).where(eq(users.id, dbUser.id));
      const [updatedProfile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, dbUser.id)).limit(1);
      res.json({
        ...updatedUser,
        bio: updatedProfile?.bio || null,
        location: updatedProfile?.location || null,
        website: updatedProfile?.website || null,
        favoriteTequila: updatedProfile?.favoriteTequila || null,
      });
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  // ===== Block user =====
  app.post("/api/users/:userId/block", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const blockedId = parseInt(req.params.userId);
      if (isNaN(blockedId) || blockedId === dbUser.id) return res.status(400).json({ error: "Invalid user" });

      const existing = await db.select().from(userBlocks).where(and(eq(userBlocks.blockerId, dbUser.id), eq(userBlocks.blockedId, blockedId))).limit(1);
      if (existing.length > 0) {
        await db.delete(userBlocks).where(and(eq(userBlocks.blockerId, dbUser.id), eq(userBlocks.blockedId, blockedId)));
        return res.json({ blocked: false });
      }
      await db.insert(userBlocks).values({ blockerId: dbUser.id, blockedId });
      res.json({ blocked: true });
    } catch (error) {
      console.error("Error blocking user:", error);
      res.status(500).json({ error: "Failed to block user" });
    }
  });

  // ===== Report content =====
  app.post("/api/report", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { contentType, contentId, reason, description } = req.body;
      if (!contentType || !contentId || !reason) return res.status(400).json({ error: "Missing required fields" });
      if (typeof contentType !== 'string' || typeof reason !== 'string') return res.status(400).json({ error: "Invalid field types" });
      const validTypes = ['post', 'comment', 'story', 'message', 'user'];
      const validReasons = ['illegal', 'violence', 'hate_speech', 'harassment', 'spam', 'misinformation', 'nudity', 'other'];
      if (!validTypes.includes(contentType)) return res.status(400).json({ error: "Invalid content type" });
      if (!validReasons.includes(reason)) return res.status(400).json({ error: "Invalid reason" });
      const parsedContentId = parseInt(contentId);
      if (isNaN(parsedContentId)) return res.status(400).json({ error: "Invalid content ID" });
      
      const stripHtml = (s: string) => s.replace(/<[^>]*>/g, '');
      const sanitizedDescription = description && typeof description === 'string' ? stripHtml(description).slice(0, 500) : null;

      await db.insert(contentReports).values({
        reporterId: dbUser.id,
        contentType,
        contentId: parsedContentId,
        reason,
        description: sanitizedDescription,
      });
      res.json({ success: true });
    } catch (error) {
      console.error("Error reporting content:", error);
      res.status(500).json({ error: "Failed to submit report" });
    }
  });

  // ===== Comment like toggle =====
  app.post("/api/comments/:commentId/like", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const commentId = parseInt(req.params.commentId);
      if (isNaN(commentId)) return res.status(400).json({ error: "Invalid comment ID" });

      const existing = await db.select().from(commentLikes).where(and(eq(commentLikes.userId, dbUser.id), eq(commentLikes.commentId, commentId))).limit(1);
      if (existing.length > 0) {
        await db.delete(commentLikes).where(and(eq(commentLikes.userId, dbUser.id), eq(commentLikes.commentId, commentId)));
        await db.update(postComments).set({ likes: sql`GREATEST(COALESCE(likes, 0) - 1, 0)` }).where(eq(postComments.id, commentId));
        return res.json({ liked: false });
      }
      await db.insert(commentLikes).values({ userId: dbUser.id, commentId });
      await db.update(postComments).set({ likes: sql`COALESCE(likes, 0) + 1` }).where(eq(postComments.id, commentId));
      res.json({ liked: true });
    } catch (error) {
      console.error("Error toggling comment like:", error);
      res.status(500).json({ error: "Failed to toggle comment like" });
    }
  });

  // ===== Post like toggle (fixes one-way-only bug) =====
  app.post("/api/community/posts/:postId/like-toggle", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const postId = parseInt(req.params.postId);
      if (isNaN(postId)) return res.status(400).json({ error: "Invalid post ID" });

      const existing = await db.select().from(postLikes).where(and(eq(postLikes.userId, dbUser.id), eq(postLikes.postId, postId))).limit(1);
      if (existing.length > 0) {
        await db.delete(postLikes).where(and(eq(postLikes.userId, dbUser.id), eq(postLikes.postId, postId)));
        await db.update(communityPosts).set({ likes: sql`GREATEST(COALESCE(likes, 0) - 1, 0)` }).where(eq(communityPosts.id, postId));
        return res.json({ liked: false, postId });
      }
      await db.insert(postLikes).values({ userId: dbUser.id, postId });
      await db.update(communityPosts).set({ likes: sql`COALESCE(likes, 0) + 1` }).where(eq(communityPosts.id, postId));

      const [post] = await db.select().from(communityPosts).where(eq(communityPosts.id, postId)).limit(1);
      if (post && post.userId !== dbUser.id) {
        await db.insert(notifications).values({
          userId: post.userId,
          type: 'like',
          actorId: dbUser.id,
          postId,
          content: 'liked your post',
        });
      }
      res.json({ liked: true, postId });
    } catch (error) {
      console.error("Error toggling post like:", error);
      res.status(500).json({ error: "Failed to toggle like" });
    }
  });

  // ===== Get users who liked a post (real data, replaces mockLikers) =====
  app.get("/api/community/posts/:postId/likers", async (req, res) => {
    try {
      const postId = parseInt(req.params.postId);
      if (isNaN(postId)) return res.status(400).json({ error: "Invalid post ID" });
      const likers = await db.select({
        username: users.username,
        displayName: users.displayName,
        avatar: users.avatar,
        userId: users.id,
      }).from(postLikes)
        .innerJoin(users, eq(postLikes.userId, users.id))
        .where(eq(postLikes.postId, postId))
        .orderBy(desc(postLikes.createdAt))
        .limit(50);
      res.json(likers);
    } catch (error) {
      console.error("Error fetching likers:", error);
      res.status(500).json({ error: "Failed to fetch likers" });
    }
  });

  // ===== Get current user's liked post IDs =====
  app.get("/api/community/liked-ids", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const liked = await db.select({ postId: postLikes.postId }).from(postLikes).where(eq(postLikes.userId, dbUser.id));
      res.json({ likedPostIds: liked.map(l => l.postId) });
    } catch (error) {
      console.error("Error fetching liked IDs:", error);
      res.status(500).json({ error: "Failed to fetch liked posts" });
    }
  });

  // ===== Get current user's liked comment IDs =====
  app.get("/api/community/liked-comment-ids", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const liked = await db.select({ commentId: commentLikes.commentId }).from(commentLikes).where(eq(commentLikes.userId, dbUser.id));
      res.json({ likedCommentIds: liked.map(l => l.commentId) });
    } catch (error) {
      console.error("Error fetching liked comment IDs:", error);
      res.status(500).json({ error: "Failed to fetch liked comments" });
    }
  });

  // ===== Message reaction (real endpoint, fixes double-tap sending new message) =====
  app.post("/api/messages/:messageId/react", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const messageId = parseInt(req.params.messageId);
      const { emoji } = req.body;
      if (isNaN(messageId) || !emoji) return res.status(400).json({ error: "Invalid message ID or emoji" });

      const existing = await db.select().from(messageReactions).where(and(eq(messageReactions.messageId, messageId), eq(messageReactions.userId, dbUser.id), eq(messageReactions.emoji, emoji))).limit(1);
      if (existing.length > 0) {
        await db.delete(messageReactions).where(eq(messageReactions.id, existing[0].id));
        return res.json({ reacted: false, emoji });
      }
      await db.insert(messageReactions).values({ messageId, userId: dbUser.id, emoji });
      res.json({ reacted: true, emoji });
    } catch (error) {
      console.error("Error reacting to message:", error);
      res.status(500).json({ error: "Failed to react" });
    }
  });

  // ===== Get real notifications for current user =====
  app.get("/api/notifications", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const results = await db.select({
        id: notifications.id,
        type: notifications.type,
        actorId: notifications.actorId,
        postId: notifications.postId,
        content: notifications.content,
        isRead: notifications.isRead,
        createdAt: notifications.createdAt,
        actorUsername: users.username,
        actorAvatar: users.avatar,
      }).from(notifications)
        .leftJoin(users, eq(notifications.actorId, users.id))
        .where(eq(notifications.userId, dbUser.id))
        .orderBy(desc(notifications.createdAt))
        .limit(50);
      res.json(results);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  // ===== Mark notifications read =====
  app.post("/api/notifications/read-all", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      await db.update(notifications).set({ isRead: true }).where(eq(notifications.userId, dbUser.id));
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking notifications read:", error);
      res.status(500).json({ error: "Failed to mark notifications read" });
    }
  });

  // Get featured tequila
  app.get("/api/tequila/featured", async (req, res) => {
    try {
      const featured = await storage.getFeaturedTequila();
      res.json(featured);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch featured tequila" });
    }
  });

  // Get top tequilas
  app.get("/api/tequilas/top", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const topTequilas = await storage.getTopTequilas(limit);
      res.json(topTequilas);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch top tequilas" });
    }
  });

  app.get("/api/membership/stats", async (req, res) => {
    try {
      const result = await db.select({ count: sql<number>`count(*)` }).from(users);
      res.json({ totalMembers: Number(result[0]?.count || 0) });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch membership stats" });
    }
  });

  app.get("/api/tequilas/trending", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 8;
      const trending = await db.select({
        id: tequilas.id,
        name: tequilas.name,
        brand: tequilas.brand,
        type: tequilas.type,
        imageUrl: tequilas.imageUrl,
        panelRating: tequilas.panelRating,
        communityRating: tequilas.communityRating,
      }).from(tequilas)
        .where(sql`${tequilas.communityRating} IS NOT NULL`)
        .orderBy(sql`${tequilas.communityRating} DESC NULLS LAST, ${tequilas.totalRatings} DESC NULLS LAST`)
        .limit(limit);
      res.json(trending);
    } catch (error) {
      console.error("Error fetching trending tequilas:", error);
      res.status(500).json({ message: "Failed to fetch trending tequilas" });
    }
  });

  // Get all tequilas
  app.get("/api/tequilas", async (req, res) => {
    try {
      const tequilas = await storage.getTequilas();
      res.json(tequilas);
    } catch (error) {
      console.error("Error fetching tequilas:", error);
      res.status(500).json({ message: "Failed to fetch tequilas" });
    }
  });

  // Get individual tequila
  app.get("/api/tequilas/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const tequila = await storage.getTequila(id);
      if (!tequila) {
        return res.status(404).json({ message: "Tequila not found" });
      }
      res.json(tequila);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch tequila" });
    }
  });

  app.get("/api/brands/paginated", async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(parseInt(req.query.limit as string) || 25, 100);
      const offset = (page - 1) * limit;
      const search = (req.query.q as string) || "";
      const sortBy = (req.query.sort as string) || "name";
      const region = (req.query.region as string) || "";
      
      let query = db.select().from(brands).$dynamic();
      let countQuery = db.select({ count: sql<number>`count(*)::int` }).from(brands).$dynamic();
      
      if (search.trim()) {
        const searchFilter = sql`(${brands.name} ILIKE ${'%' + search + '%'} OR ${brands.nom} ILIKE ${'%' + search + '%'})`;
        query = query.where(searchFilter);
        countQuery = countQuery.where(searchFilter);
      }
      
      if (region.trim()) {
        const regionFilter = sql`${brands.region} ILIKE ${'%' + region + '%'}`;
        query = query.where(regionFilter);
        countQuery = countQuery.where(regionFilter);
      }
      
      if (sortBy === "name") {
        query = query.orderBy(brands.name);
      } else if (sortBy === "nom") {
        query = query.orderBy(brands.nom);
      } else if (sortBy === "region") {
        query = query.orderBy(brands.region);
      }
      
      const [totalResult] = await countQuery;
      const total = totalResult.count;
      const results = await query.limit(limit).offset(offset);
      
      res.json({
        brands: results,
        total,
        page,
        totalPages: Math.ceil(total / limit),
        limit,
      });
    } catch (error) {
      console.error("Error fetching paginated brands:", error);
      res.status(500).json({ message: "Failed to fetch brands" });
    }
  });

  // Get all brands
  app.get("/api/brands", async (req, res) => {
    try {
      const brands = await storage.getBrands();
      res.json(brands);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch brands" });
    }
  });

  // Get top 100 brands (In Production only, sorted by rating)
  app.get("/api/brands/top", async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 100, 100);
      const brands = await storage.getTopBrands(limit);
      res.json(brands);
    } catch (error) {
      console.error("Error fetching top brands:", error);
      res.status(500).json({ message: "Failed to fetch top brands" });
    }
  });

  // Search brands
  app.get("/api/brands/search", async (req, res) => {
    try {
      const query = (req.query.q as string) || "";
      if (!query.trim()) {
        return res.json([]);
      }
      const brands = await storage.searchBrands(query);
      res.json(brands);
    } catch (error) {
      console.error("Error searching brands:", error);
      res.status(500).json({ message: "Failed to search brands" });
    }
  });

  // Get individual brand
  app.get("/api/brands/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const brand = await storage.getBrand(id);
      if (!brand) {
        return res.status(404).json({ message: "Brand not found" });
      }
      res.json(brand);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch brand" });
    }
  });

  // Get tequilas by brand
  app.get("/api/brands/:id/tequilas", async (req, res) => {
    try {
      const brandId = parseInt(req.params.id);
      const tequilas = await storage.getTequilasByBrand(brandId);
      res.json(tequilas);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch brand tequilas" });
    }
  });

  app.get("/api/distilleries/paginated", async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(parseInt(req.query.limit as string) || 25, 100);
      const offset = (page - 1) * limit;
      const search = (req.query.q as string) || "";
      const sortBy = (req.query.sort as string) || "name";
      const region = (req.query.region as string) || "";
      
      let query = db.select().from(distilleries).$dynamic();
      let countQuery = db.select({ count: sql<number>`count(*)::int` }).from(distilleries).$dynamic();
      
      if (search.trim()) {
        const searchFilter = sql`(${distilleries.name} ILIKE ${'%' + search + '%'} OR ${distilleries.nom} ILIKE ${'%' + search + '%'})`;
        query = query.where(searchFilter);
        countQuery = countQuery.where(searchFilter);
      }
      
      if (region.trim()) {
        const regionFilter = sql`${distilleries.region} ILIKE ${'%' + region + '%'}`;
        query = query.where(regionFilter);
        countQuery = countQuery.where(regionFilter);
      }
      
      if (sortBy === "name") {
        query = query.orderBy(distilleries.name);
      } else if (sortBy === "nom") {
        query = query.orderBy(distilleries.nom);
      } else if (sortBy === "region") {
        query = query.orderBy(distilleries.region);
      }
      
      const [totalResult] = await countQuery;
      const total = totalResult.count;
      const results = await query.limit(limit).offset(offset);
      
      res.json({
        distilleries: results,
        total,
        page,
        totalPages: Math.ceil(total / limit),
        limit,
      });
    } catch (error) {
      console.error("Error fetching paginated distilleries:", error);
      res.status(500).json({ message: "Failed to fetch distilleries" });
    }
  });

  // Get all distilleries
  app.get("/api/distilleries", async (req, res) => {
    try {
      const distilleries = await storage.getDistilleries();
      res.json(distilleries);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch distilleries" });
    }
  });

  // Search distilleries
  app.get("/api/distilleries/search", async (req, res) => {
    try {
      const query = (req.query.q as string) || "";
      if (!query.trim()) {
        const distilleries = await storage.getDistilleries();
        return res.json(distilleries);
      }
      const distilleries = await storage.searchDistilleries(query);
      res.json(distilleries);
    } catch (error) {
      console.error("Error searching distilleries:", error);
      res.status(500).json({ message: "Failed to search distilleries" });
    }
  });

  // Users
  app.get("/api/user/:id", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  // Search users
  app.get("/api/users/search", async (req, res) => {
    try {
      const query = (req.query.q as string) || '';
      if (query.length < 2) return res.json([]);
      const users = await storage.searchUsers(query, 10);
      res.json(users);
    } catch (error) {
      res.status(500).json({ error: "Failed to search users" });
    }
  });

  app.get("/api/users", async (req, res) => {
    try {
      // For now, return sample users with different tiers
      const users = [
        { id: 1, username: "current_user", subscriptionTier: "free", avatar: null },
        { id: 2, username: "free_user", subscriptionTier: "free", avatar: null },
        { id: 3, username: "basic_member", subscriptionTier: "basic", avatar: null },
        { id: 4, username: "premium_member", subscriptionTier: "premium", avatar: null },
        { id: 5, username: "pro_member", subscriptionTier: "pro", avatar: null },
      ];
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  // Get distillery by NOM (must come before :id route)
  app.get("/api/distilleries/nom/:nom", async (req, res) => {
    try {
      const distillery = await storage.getDistilleryByNom(req.params.nom);
      if (!distillery) {
        return res.status(404).json({ message: "Distillery not found" });
      }
      res.json(distillery);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch distillery" });
    }
  });

  // Get individual distillery by ID
  app.get("/api/distilleries/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const distillery = await storage.getDistillery(id);
      if (!distillery) {
        return res.status(404).json({ message: "Distillery not found" });
      }
      res.json(distillery);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch distillery" });
    }
  });

  // Get brands by distillery ID
  app.get("/api/distilleries/:id/brands", async (req, res) => {
    try {
      const distilleryId = parseInt(req.params.id);
      const brands = await storage.getBrandsByDistillery(distilleryId);
      res.json(brands);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch distillery brands" });
    }
  });

  // Get brands by NOM number (for distilleries where brands may not have distilleryId set)
  app.get("/api/distilleries/nom/:nom/brands", async (req, res) => {
    try {
      const nom = req.params.nom;
      const result = await db.select().from(brands).where(eq(brands.nom, nom)).orderBy(brands.name);
      res.json(result);
    } catch (error) {
      console.error("Error fetching brands by NOM:", error);
      res.status(500).json({ message: "Failed to fetch distillery brands" });
    }
  });

  // Submit partnership inquiry for distillery
  app.post("/api/partnership-inquiries", async (req, res) => {
    try {
      const { distilleryNom, distilleryName, inquiryType, name, email, phone, company, message, userId, distilleryId } = req.body;
      
      if (!distilleryNom || !distilleryName || !inquiryType || !name || !email) {
        return res.status(400).json({ message: "Missing required fields" });
      }
      
      const authUser = await getDbUser(req);
      const [inquiry] = await db.insert(partnershipInquiries).values({
        userId: authUser?.id || null,
        distilleryId: distilleryId || null,
        distilleryNom,
        distilleryName,
        inquiryType,
        name,
        email,
        phone: phone || null,
        company: company || null,
        message: message || null,
        status: "pending",
      }).returning();
      
      res.status(201).json(inquiry);
    } catch (error) {
      console.error("Error creating partnership inquiry:", error);
      res.status(500).json({ message: "Failed to submit partnership inquiry" });
    }
  });

  // Get masterclasses
  app.get("/api/masterclasses", async (req, res) => {
    try {
      const masterclasses = await storage.getMasterclasses();
      res.json(masterclasses);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch masterclasses" });
    }
  });

  app.get("/api/masterclasses/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const all = await storage.getMasterclasses();
      const found = all.find((m: any) => m.id === id);
      if (!found) return res.status(404).json({ message: "Masterclass not found" });
      res.json(found);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch masterclass" });
    }
  });

  // Get user profile by username
  app.get("/api/users/:username/profile", async (req, res) => {
    try {
      const { username } = req.params;
      const profile = await storage.getUserProfile(username);
      if (!profile) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(profile);
    } catch (error) {
      console.error("Error fetching user profile:", error);
      res.status(500).json({ message: "Failed to fetch user profile" });
    }
  });

  // Get user's posts by username
  app.get("/api/users/:username/posts", async (req, res) => {
    try {
      const { username } = req.params;
      const posts = await storage.getUserPosts(username);
      res.json(posts);
    } catch (error) {
      console.error("Error fetching user posts:", error);
      res.status(500).json({ message: "Failed to fetch user posts" });
    }
  });

  // Follow/unfollow a user
  app.post("/api/users/:username/follow", async (req, res) => {
    try {
      const { username } = req.params;
      // For now, assume current user ID is 1 (would come from authentication)
      const currentUserId = 1;
      const result = await storage.toggleFollow(currentUserId, username);
      res.json(result);
    } catch (error) {
      console.error("Error toggling follow:", error);
      res.status(500).json({ message: "Failed to follow/unfollow user" });
    }
  });

  // Like a community post
  app.post("/api/community/posts/:postId/like", async (req, res) => {
    try {
      const postId = parseInt(req.params.postId);
      // For now, assume current user ID is 1 (would come from authentication)
      const currentUserId = 1;
      const result = await storage.togglePostLike(currentUserId, postId);
      res.json(result);
    } catch (error) {
      console.error("Error toggling like:", error);
      res.status(500).json({ message: "Failed to like/unlike post" });
    }
  });

  // Get community posts with pagination and sorting
  app.get("/api/community/posts", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = parseInt(req.query.offset as string) || 0;
      const sortBy = (req.query.sortBy as 'latest' | 'popular' | 'reviews' | 'trending') || 'latest';
      
      const result = await storage.getCommunityPosts({ limit, offset, sortBy });
      res.json(result);
    } catch (error) {
      console.error("Error fetching community posts:", error);
      res.status(500).json({ message: "Failed to fetch community posts" });
    }
  });
  
  // Get comments for a post
  app.get("/api/community/posts/:postId/comments", async (req, res) => {
    try {
      const postId = parseInt(req.params.postId);
      const limit = parseInt(req.query.limit as string) || undefined;
      const comments = await storage.getPostComments(postId, limit);
      res.json(comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ message: "Failed to fetch comments" });
    }
  });
  
  // Create a comment (supports replies with parentId)
  app.post("/api/community/posts/:postId/comments", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const postId = parseInt(req.params.postId);
      if (isNaN(postId)) return res.status(400).json({ error: "Invalid post ID" });
      
      const stripHtml = (s: string) => s.replace(/<[^>]*>/g, '');
      
      let content = req.body.content;
      if (!content || typeof content !== 'string' || content.trim().length === 0) {
        return res.status(400).json({ error: "Comment text is required" });
      }
      content = stripHtml(content).trim();
      if (content.length === 0) {
        return res.status(400).json({ error: "Comment text is required" });
      }
      if (content.length > 500) {
        return res.status(400).json({ error: "Comment must be 500 characters or less" });
      }
      
      const commentData = {
        postId,
        userId: dbUser.id,
        content,
        parentId: req.body.parentId ? parseInt(req.body.parentId) : null,
      };
      const comment = await storage.createPostComment(commentData);
      res.json(comment);
    } catch (error) {
      console.error("Error creating comment:", error);
      res.status(500).json({ message: "Failed to create comment" });
    }
  });

  // Get replies for a comment
  app.get("/api/community/comments/:commentId/replies", async (req, res) => {
    try {
      const commentId = parseInt(req.params.commentId);
      const replies = await storage.getCommentReplies(commentId);
      res.json(replies);
    } catch (error) {
      console.error("Error fetching replies:", error);
      res.status(500).json({ message: "Failed to fetch replies" });
    }
  });

  // Toggle save/bookmark post
  app.post("/api/community/posts/:postId/save", async (req, res) => {
    try {
      const postId = parseInt(req.params.postId);
      const currentUserId = 1; // Would come from authentication
      const result = await storage.toggleSavedPost(currentUserId, postId);
      res.json(result);
    } catch (error) {
      console.error("Error toggling save:", error);
      res.status(500).json({ message: "Failed to save/unsave post" });
    }
  });

  // Get user's saved posts
  app.get("/api/community/saved", async (req, res) => {
    try {
      const currentUserId = 1; // Would come from authentication
      const savedPostIds = await storage.getSavedPosts(currentUserId);
      res.json({ savedPostIds });
    } catch (error) {
      console.error("Error fetching saved posts:", error);
      res.status(500).json({ message: "Failed to fetch saved posts" });
    }
  });
  
  // Get user's saved posts with full post data
  app.get("/api/community/saved/posts", async (req, res) => {
    try {
      const currentUserId = 1; // Would come from authentication
      const savedPostIds = await storage.getSavedPosts(currentUserId);
      
      if (savedPostIds.length === 0) {
        return res.json([]);
      }
      
      // Fetch full post data for each saved post
      const posts = await Promise.all(
        savedPostIds.map(async (postId) => {
          const post = await storage.getCommunityPost(postId);
          return post;
        })
      );
      
      // Filter out nulls and format for frontend
      const validPosts = posts.filter((post): post is NonNullable<typeof post> => post !== null).map(post => ({
        id: post.id,
        imageUrl: post.imageUrl,
        likes: post.likes,
        comments: post.comments,
        content: post.content
      }));
      
      res.json(validPosts);
    } catch (error) {
      console.error("Error fetching saved posts:", error);
      res.status(500).json({ message: "Failed to fetch saved posts" });
    }
  });
  
  // Get user's liked posts with full post data
  app.get("/api/community/liked/posts", async (req, res) => {
    try {
      const currentUserId = 1; // Would come from authentication
      const likedPostIds = await storage.getLikedPosts(currentUserId);
      
      if (likedPostIds.length === 0) {
        return res.json([]);
      }
      
      // Fetch full post data for each liked post
      const posts = await Promise.all(
        likedPostIds.map(async (postId) => {
          const post = await storage.getCommunityPost(postId);
          return post;
        })
      );
      
      // Filter out nulls and format for frontend
      const validPosts = posts.filter((post): post is NonNullable<typeof post> => post !== null).map(post => ({
        id: post.id,
        imageUrl: post.imageUrl,
        likes: post.likes,
        comments: post.comments,
        content: post.content
      }));
      
      res.json(validPosts);
    } catch (error) {
      console.error("Error fetching liked posts:", error);
      res.status(500).json({ message: "Failed to fetch liked posts" });
    }
  });

  // ===== Post Reactions (emoji reactions beyond likes) =====
  app.post("/api/community/posts/:postId/react", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const postId = parseInt(req.params.postId);
      const { emoji } = req.body;
      const validEmojis = ['🔥', '🥃', '💯', '🌵', '👏', '😂'];
      if (!emoji || !validEmojis.includes(emoji)) {
        return res.status(400).json({ error: "Invalid reaction emoji" });
      }
      const existing = await db.select().from(postReactions).where(
        and(eq(postReactions.postId, postId), eq(postReactions.userId, dbUser.id), eq(postReactions.emoji, emoji))
      );
      if (existing.length > 0) {
        await db.delete(postReactions).where(
          and(eq(postReactions.postId, postId), eq(postReactions.userId, dbUser.id), eq(postReactions.emoji, emoji))
        );
        res.json({ reacted: false, emoji });
      } else {
        await db.insert(postReactions).values({ postId, userId: dbUser.id, emoji });
        res.json({ reacted: true, emoji });
      }
    } catch (error) {
      console.error("Error toggling reaction:", error);
      res.status(500).json({ error: "Failed to toggle reaction" });
    }
  });

  app.get("/api/community/posts/:postId/reactions", async (req, res) => {
    try {
      const postId = parseInt(req.params.postId);
      const reactions = await db.select({
        emoji: postReactions.emoji,
        count: sql<number>`count(*)::int`,
      }).from(postReactions).where(eq(postReactions.postId, postId)).groupBy(postReactions.emoji);
      res.json(reactions);
    } catch (error) {
      console.error("Error fetching reactions:", error);
      res.status(500).json({ error: "Failed to fetch reactions" });
    }
  });

  app.get("/api/community/user-reactions", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const userReactions = await db.select({
        postId: postReactions.postId,
        emoji: postReactions.emoji,
      }).from(postReactions).where(eq(postReactions.userId, dbUser.id));
      res.json(userReactions);
    } catch (error) {
      console.error("Error fetching user reactions:", error);
      res.status(500).json({ error: "Failed to fetch user reactions" });
    }
  });

  // Create community post
  app.post("/api/community/posts", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      let imageUrl = req.body.imageUrl || null;
      
      const stripHtml = (s: string) => s.replace(/<[^>]*>/g, '');
      
      let content = req.body.content;
      const hasMedia = !!(imageUrl || req.body.mediaUrl);
      if (!hasMedia && (!content || typeof content !== 'string' || content.trim().length === 0)) {
        return res.status(400).json({ error: "Post content is required when no media is attached" });
      }
      if (content && typeof content === 'string') {
        content = stripHtml(content);
        if (content.length > 2000) {
          return res.status(400).json({ error: "Post content must be 2000 characters or less" });
        }
      }

      // If the imageUrl is base64 data, save it as a proper file
      if (imageUrl && imageUrl.startsWith('data:')) {
        imageUrl = await saveMediaFile(imageUrl, 'image');
      }

      const postData = {
        userId: dbUser.id,
        content: content || '',
        imageUrl: imageUrl,
        rating: req.body.rating || null,
        likes: 0,
        comments: 0,
        createdAt: new Date()
      };

      const post = await storage.createCommunityPost(postData);
      res.json(post);
    } catch (error) {
      console.error('Community post creation error:', error);
      res.status(500).json({ message: "Failed to create community post" });
    }
  });

  // Upload media for community post
  app.post("/api/community/posts/media", async (req, res) => {
    try {
      const { postId, mediaType, mediaUrl, aspectRatio, orderIndex, width, height } = req.body;
      
      // If the mediaUrl is base64 data, save it as a proper file
      let finalMediaUrl = mediaUrl;
      if (mediaUrl && mediaUrl.startsWith('data:')) {
        finalMediaUrl = await saveMediaFile(mediaUrl, mediaType);
      }

      const mediaData = {
        postId: parseInt(postId),
        mediaType: mediaType as 'image' | 'video',
        mediaUrl: finalMediaUrl,
        aspectRatio: aspectRatio as '1:1' | '4:5' | '16:9' | '9:16',
        width: width ? parseInt(width) : null,
        height: height ? parseInt(height) : null,
        orderIndex: parseInt(orderIndex) || 0,
        createdAt: new Date()
      };

      const media = await storage.createCommunityPostMedia(mediaData);
      res.json(media);
    } catch (error) {
      console.error('Media upload error:', error);
      res.status(500).json({ message: "Failed to upload media" });
    }
  });

  // Update community post (edit caption)
  app.patch("/api/community/posts/:postId", async (req, res) => {
    try {
      const postId = parseInt(req.params.postId);
      const { content } = req.body;
      
      // Update only the content field
      const result = await storage.updateCommunityPost(postId, { content });
      res.json(result);
    } catch (error) {
      console.error('Post update error:', error);
      res.status(500).json({ message: "Failed to update post" });
    }
  });

  // Delete community post
  app.delete("/api/community/posts/:postId", async (req, res) => {
    try {
      const postId = parseInt(req.params.postId);
      await storage.deleteCommunityPost(postId);
      res.json({ success: true, message: "Post deleted" });
    } catch (error) {
      console.error('Post delete error:', error);
      res.status(500).json({ message: "Failed to delete post" });
    }
  });

  // Pin/unpin community post
  app.post("/api/community/posts/:postId/pin", async (req, res) => {
    try {
      const postId = parseInt(req.params.postId);
      if (isNaN(postId)) {
        return res.status(400).json({ message: "Invalid post ID" });
      }
      const { isPinned } = req.body;
      if (typeof isPinned !== 'boolean') {
        return res.status(400).json({ message: "isPinned must be a boolean" });
      }
      const result = await storage.updateCommunityPost(postId, { isPinned });
      if (!result) {
        return res.status(404).json({ message: "Post not found" });
      }
      res.json({ success: true, isPinned: result.isPinned });
    } catch (error) {
      console.error('Post pin error:', error);
      res.status(500).json({ message: "Failed to pin post" });
    }
  });

  // Archive/unarchive community post
  app.post("/api/community/posts/:postId/archive", async (req, res) => {
    try {
      const postId = parseInt(req.params.postId);
      if (isNaN(postId)) {
        return res.status(400).json({ message: "Invalid post ID" });
      }
      const { isArchived } = req.body;
      if (typeof isArchived !== 'boolean') {
        return res.status(400).json({ message: "isArchived must be a boolean" });
      }
      const result = await storage.updateCommunityPost(postId, { isArchived });
      if (!result) {
        return res.status(404).json({ message: "Post not found" });
      }
      res.json({ success: true, isArchived: result.isArchived });
    } catch (error) {
      console.error('Post archive error:', error);
      res.status(500).json({ message: "Failed to archive post" });
    }
  });

  // Toggle hide like count
  app.post("/api/community/posts/:postId/hide-likes", async (req, res) => {
    try {
      const postId = parseInt(req.params.postId);
      if (isNaN(postId)) {
        return res.status(400).json({ message: "Invalid post ID" });
      }
      const { hideLikeCount } = req.body;
      if (typeof hideLikeCount !== 'boolean') {
        return res.status(400).json({ message: "hideLikeCount must be a boolean" });
      }
      const result = await storage.updateCommunityPost(postId, { hideLikeCount });
      if (!result) {
        return res.status(404).json({ message: "Post not found" });
      }
      res.json({ success: true, hideLikeCount: result.hideLikeCount });
    } catch (error) {
      console.error('Post hide likes error:', error);
      res.status(500).json({ message: "Failed to update like visibility" });
    }
  });

  // Toggle comments
  app.post("/api/community/posts/:postId/comments-toggle", async (req, res) => {
    try {
      const postId = parseInt(req.params.postId);
      if (isNaN(postId)) {
        return res.status(400).json({ message: "Invalid post ID" });
      }
      const { commentsDisabled } = req.body;
      if (typeof commentsDisabled !== 'boolean') {
        return res.status(400).json({ message: "commentsDisabled must be a boolean" });
      }
      const result = await storage.updateCommunityPost(postId, { commentsDisabled });
      if (!result) {
        return res.status(404).json({ message: "Post not found" });
      }
      res.json({ success: true, commentsDisabled: result.commentsDisabled });
    } catch (error) {
      console.error('Post comments toggle error:', error);
      res.status(500).json({ message: "Failed to toggle comments" });
    }
  });

  // Report a post - tracks behavioral data for analytics
  app.post("/api/community/posts/:postId/report", async (req, res) => {
    try {
      const postId = parseInt(req.params.postId);
      if (isNaN(postId)) {
        return res.status(400).json({ message: "Invalid post ID" });
      }
      const { reason, description } = req.body;
      if (!reason) {
        return res.status(400).json({ message: "Report reason is required" });
      }
      const currentUserId = 1; // Would come from authentication
      
      // Get post to find the author
      const post = await storage.getCommunityPost(postId);
      if (!post) {
        return res.status(404).json({ message: "Post not found" });
      }
      
      // Create content report for tracking
      await db.insert(contentReports).values({
        reporterId: currentUserId,
        contentType: 'post',
        contentId: postId,
        reportedUserId: post.userId,
        reason: reason,
        description: description || null,
        status: 'pending',
        priority: 'normal',
      });
      
      // Also log as analytics event for behavioral tracking
      await db.insert(analyticsEvents).values({
        userId: currentUserId,
        eventType: 'report',
        eventData: { postId, reason, contentType: 'post' },
      });
      
      res.json({ success: true, message: 'Report submitted' });
    } catch (error) {
      console.error('Post report error:', error);
      res.status(500).json({ message: "Failed to submit report" });
    }
  });

  // Create tequila review/rating
  app.post("/api/tequilas/:id/reviews", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const tequilaId = parseInt(req.params.id);
      
      const userId = dbUser.id;
      const reviewData = {
        userId,
        tequilaId,
        ...req.body
      };

      const review = await storage.createTequilaReview(reviewData);
      
      // Update user's taste profile based on this rating
      try {
        const tequila = await storage.getTequila(tequilaId);
        if (tequila) {
          await storage.updateTasteProfileFromRating(userId, tequilaId, review.totalRating, tequila.type);
        }
      } catch (profileError) {
        console.error('Failed to update taste profile:', profileError);
      }
      
      // Log analytics event
      try {
        await storage.logAnalyticsEvent({
          userId,
          eventType: 'rating',
          tequilaId,
          eventData: { rating: review.totalRating }
        });
      } catch (analyticsError) {
        console.error('Failed to log analytics:', analyticsError);
      }
      
      res.json(review);
    } catch (error) {
      res.status(500).json({ message: "Failed to create review" });
    }
  });

  // Get tequila reviews
  app.get("/api/tequilas/:id/reviews", async (req, res) => {
    try {
      const tequilaId = parseInt(req.params.id);
      const reviews = await storage.getTequilaReviews(tequilaId);
      res.json(reviews);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch reviews" });
    }
  });

  // Get user's review for a specific tequila
  app.get("/api/tequilas/:id/user-review", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const tequilaId = parseInt(req.params.id);
      const userId = dbUser.id;
      const review = await storage.getUserTequilaReview(userId, tequilaId);
      res.json(review || null);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user review" });
    }
  });

  // Like a tequila
  app.post("/api/tequilas/:id/like", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const tequilaId = parseInt(req.params.id);
      const userId = dbUser.id;
      
      await storage.likeTequila(userId, tequilaId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to like tequila" });
    }
  });

  // Gamification routes
  app.get("/api/user/:userId/stats", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const userAchievements = await storage.getUserAchievements(userId);
      
      res.json({
        xp: user.xp || 0,
        level: user.level || 1,
        streakDays: user.streakDays || 0,
        lastCheckIn: user.lastCheckIn,
        achievementsUnlocked: userAchievements.filter(a => a.unlockedAt).length,
        totalAchievements: (await storage.getAchievements()).length,
      });
    } catch (error) {
      console.error("Error fetching user stats:", error);
      res.status(500).json({ error: "Failed to fetch user stats" });
    }
  });

  app.post("/api/user/:userId/check-in", async (req, res) => {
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
  app.post("/api/user/:userId/streak-freeze/use", async (req, res) => {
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

  // ============================================
  // NOTIFICATIONS ROUTES  
  // ============================================
  app.get("/api/notifications", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const userId = dbUser.id;
      const type = req.query.type as string;
      const limit = parseInt(req.query.limit as string) || 50;
      
      const userNotifications = await db.select()
        .from(notifications)
        .where(eq(notifications.userId, userId))
        .orderBy(notifications.createdAt)
        .limit(limit);
      
      const filteredNotifications = type && type !== 'all'
        ? userNotifications.filter(n => {
            if (type === 'likes') return n.type === 'like';
            if (type === 'comments') return n.type === 'comment';
            if (type === 'follows') return n.type === 'follow';
            if (type === 'mentions') return n.type === 'mention';
            return true;
          })
        : userNotifications;
      
      res.json(filteredNotifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  app.post("/api/notifications", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { type, actorId, postId, storyId, commentId, content } = req.body;
      const userId = dbUser.id;
      
      const [notification] = await db.insert(notifications)
        .values({
          userId,
          type,
          actorId,
          postId,
          storyId,
          commentId,
          content,
          isRead: false,
        })
        .returning();
      
      sendToUser(userId, { type: 'notification', data: notification });
      
      res.json(notification);
    } catch (error) {
      console.error("Error creating notification:", error);
      res.status(500).json({ error: "Failed to create notification" });
    }
  });

  app.post("/api/notifications/:id/read", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      await db.update(notifications)
        .set({ isRead: true })
        .where(eq(notifications.id, id));
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ error: "Failed to mark notification as read" });
    }
  });

  app.post("/api/notifications/read-all", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      
      await db.update(notifications)
        .set({ isRead: true })
        .where(eq(notifications.userId, dbUser.id));
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      res.status(500).json({ error: "Failed to mark all as read" });
    }
  });

  app.get("/api/notifications/unread-count", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const userId = dbUser.id;
      
      const unread = await db.select()
        .from(notifications)
        .where(eq(notifications.userId, userId))
        .then(rows => rows.filter(r => !r.isRead).length);
      
      res.json({ count: unread });
    } catch (error) {
      console.error("Error fetching unread count:", error);
      res.status(500).json({ error: "Failed to fetch unread count" });
    }
  });

  // Server-side cache for expensive API calls (reduces Google API costs by ~90%)
  const locationCache = new Map<string, { data: any; timestamp: number }>();
  const CACHE_TTL = 60 * 60 * 1000; // 1 hour cache

  const getCachedOrFetch = async (cacheKey: string, fetchFn: () => Promise<any>) => {
    const cached = locationCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }
    const data = await fetchFn();
    locationCache.set(cacheKey, { data, timestamp: Date.now() });
    if (locationCache.size > 1000) {
      const firstKey = locationCache.keys().next().value;
      if (firstKey) locationCache.delete(firstKey);
    }
    return data;
  };

  // Location search using Google Places API (with caching)
  app.get("/api/locations/search", async (req, res) => {
    try {
      const query = req.query.q as string;
      if (!query || query.length < 2) {
        return res.json({ locations: [] });
      }
      
      const cacheKey = `search:${query.toLowerCase()}`;
      const locations = await getCachedOrFetch(cacheKey, async () => {
        const apiKey = process.env.GOOGLE_API_KEY;
        if (!apiKey) {
          const fallbackLocations = [
            "Jalisco, Mexico", "Guadalajara, Mexico", "Tequila, Mexico",
            "Los Angeles, CA", "New York, NY", "Miami, FL", 
            "Chicago, IL", "Austin, TX", "San Diego, CA",
            "Las Vegas, NV", "Houston, TX", "Phoenix, AZ"
          ].filter(loc => loc.toLowerCase().includes(query.toLowerCase()));
          return fallbackLocations;
        }
        
        const placesUrl = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(query)}&types=(cities)&key=${apiKey}`;
        const response = await fetch(placesUrl);
        
        if (!response.ok) {
          throw new Error(`Google Places API error: ${response.status}`);
        }
        
        const data = await response.json();
        return data.predictions?.map((p: any) => p.description) || [];
      });
      
      res.json({ locations });
    } catch (error) {
      console.error("Location search error:", error);
      res.status(500).json({ error: "Failed to search locations" });
    }
  });

  // Reverse geocoding with caching (rounds coords to reduce API calls)
  app.get("/api/locations/reverse", async (req, res) => {
    try {
      const lat = parseFloat(req.query.lat as string);
      const lng = parseFloat(req.query.lng as string);
      
      if (isNaN(lat) || isNaN(lng)) {
        return res.status(400).json({ error: "Invalid coordinates" });
      }
      
      // Round to 2 decimal places (~1km precision) to maximize cache hits
      const roundedLat = Math.round(lat * 100) / 100;
      const roundedLng = Math.round(lng * 100) / 100;
      const cacheKey = `reverse:${roundedLat},${roundedLng}`;
      
      const location = await getCachedOrFetch(cacheKey, async () => {
        const apiKey = process.env.GOOGLE_API_KEY;
        if (!apiKey) {
          let region = "Unknown Location";
          if (lat > 14 && lat < 33 && lng > -118 && lng < -86) {
            region = "Mexico";
          } else if (lat > 25 && lat < 50 && lng > -130 && lng < -66) {
            region = "United States";
          }
          return region;
        }
        
        const geocodeUrl = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${roundedLat},${roundedLng}&key=${apiKey}`;
        const response = await fetch(geocodeUrl);
      
        if (!response.ok) {
          throw new Error(`Google Geocoding API error: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.results && data.results.length > 0) {
          const cityResult = data.results.find((r: any) => 
            r.types.includes("locality") || r.types.includes("administrative_area_level_2")
          ) || data.results[0];
          return cityResult.formatted_address || cityResult.address_components?.[0]?.long_name;
        }
        return null;
      });
      
      res.json({ location });
    } catch (error) {
      console.error("Reverse geocoding error:", error);
      res.status(500).json({ error: "Failed to get location" });
    }
  });

  // GIF search using Tenor API (with Google API key)
  app.get("/api/gifs/search", async (req, res) => {
    try {
      const query = req.query.q as string || "tequila";
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
      
      const apiKey = process.env.GOOGLE_API_KEY;
      if (!apiKey) {
        // Return curated fallback GIFs for tequila/celebration theme
        const fallbackGifs = [
          { id: "1", url: "https://media.giphy.com/media/3o7TKSjRrfIPjeiVyM/giphy.gif", preview: "https://media.giphy.com/media/3o7TKSjRrfIPjeiVyM/200w.gif" },
          { id: "2", url: "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif", preview: "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/200w.gif" },
          { id: "3", url: "https://media.giphy.com/media/3oEjI6SIIHBdRxXI40/giphy.gif", preview: "https://media.giphy.com/media/3oEjI6SIIHBdRxXI40/200w.gif" },
          { id: "4", url: "https://media.giphy.com/media/xT9IgG50Fb7Mi0prBC/giphy.gif", preview: "https://media.giphy.com/media/xT9IgG50Fb7Mi0prBC/200w.gif" },
          { id: "5", url: "https://media.giphy.com/media/l3q2K5jinAlChoCLS/giphy.gif", preview: "https://media.giphy.com/media/l3q2K5jinAlChoCLS/200w.gif" },
          { id: "6", url: "https://media.giphy.com/media/3oz8xLd9DJq2l2VFtu/giphy.gif", preview: "https://media.giphy.com/media/3oz8xLd9DJq2l2VFtu/200w.gif" },
          { id: "7", url: "https://media.giphy.com/media/26ufdipQqU2lhNA4g/giphy.gif", preview: "https://media.giphy.com/media/26ufdipQqU2lhNA4g/200w.gif" },
          { id: "8", url: "https://media.giphy.com/media/l0MYC0LajbaPoEADu/giphy.gif", preview: "https://media.giphy.com/media/l0MYC0LajbaPoEADu/200w.gif" },
          { id: "9", url: "https://media.giphy.com/media/xT0xeJpnrWC4XWblEk/giphy.gif", preview: "https://media.giphy.com/media/xT0xeJpnrWC4XWblEk/200w.gif" },
          { id: "10", url: "https://media.giphy.com/media/3oKIPnAiaMCws8nOsE/giphy.gif", preview: "https://media.giphy.com/media/3oKIPnAiaMCws8nOsE/200w.gif" },
          { id: "11", url: "https://media.giphy.com/media/l4Ho0At2UD2d7WyD6/giphy.gif", preview: "https://media.giphy.com/media/l4Ho0At2UD2d7WyD6/200w.gif" },
          { id: "12", url: "https://media.giphy.com/media/26BRv0ThflsHCqDrG/giphy.gif", preview: "https://media.giphy.com/media/26BRv0ThflsHCqDrG/200w.gif" },
        ];
        return res.json({ gifs: fallbackGifs.slice(0, limit), source: "fallback" });
      }
      
      // Use Tenor API v2
      const tenorUrl = `https://tenor.googleapis.com/v2/search?q=${encodeURIComponent(query)}&key=${apiKey}&limit=${limit}&media_filter=minimal`;
      const response = await fetch(tenorUrl);
      
      if (!response.ok) {
        throw new Error(`Tenor API error: ${response.status}`);
      }
      
      const data = await response.json();
      const gifs = data.results?.map((result: any) => ({
        id: result.id,
        url: result.media_formats?.gif?.url || result.media_formats?.mediumgif?.url,
        preview: result.media_formats?.tinygif?.url || result.media_formats?.nanogif?.url,
        title: result.title || "",
      })) || [];
      
      res.json({ gifs, source: "tenor" });
    } catch (error) {
      console.error("GIF search error:", error);
      res.status(500).json({ error: "Failed to search GIFs" });
    }
  });

  // Get trending GIFs
  app.get("/api/gifs/trending", async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
      
      const apiKey = process.env.GOOGLE_API_KEY;
      if (!apiKey) {
        const fallbackGifs = [
          { id: "1", url: "https://media.giphy.com/media/3o7TKSjRrfIPjeiVyM/giphy.gif", preview: "https://media.giphy.com/media/3o7TKSjRrfIPjeiVyM/200w.gif" },
          { id: "2", url: "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif", preview: "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/200w.gif" },
          { id: "3", url: "https://media.giphy.com/media/3oEjI6SIIHBdRxXI40/giphy.gif", preview: "https://media.giphy.com/media/3oEjI6SIIHBdRxXI40/200w.gif" },
        ];
        return res.json({ gifs: fallbackGifs, source: "fallback" });
      }
      
      const tenorUrl = `https://tenor.googleapis.com/v2/featured?key=${apiKey}&limit=${limit}&media_filter=minimal`;
      const response = await fetch(tenorUrl);
      
      if (!response.ok) {
        throw new Error(`Tenor API error: ${response.status}`);
      }
      
      const data = await response.json();
      const gifs = data.results?.map((result: any) => ({
        id: result.id,
        url: result.media_formats?.gif?.url || result.media_formats?.mediumgif?.url,
        preview: result.media_formats?.tinygif?.url || result.media_formats?.nanogif?.url,
        title: result.title || "",
      })) || [];
      
      res.json({ gifs, source: "tenor" });
    } catch (error) {
      console.error("Trending GIFs error:", error);
      res.status(500).json({ error: "Failed to get trending GIFs" });
    }
  });

  // Messaging routes
  app.get("/api/messages/conversations", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const userId = dbUser.id;
      const conversations = await storage.getConversations(userId);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  app.post("/api/messages/conversations", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { recipientId } = req.body;
      const userId = dbUser.id;
      
      // Check if user can message recipient
      const canMessage = await storage.canUserMessage(userId, recipientId);
      if (!canMessage) {
        return res.status(403).json({ 
          error: "You cannot message this user. Upgrade your subscription to message higher tier members." 
        });
      }
      
      const conversation = await storage.getOrCreateConversation(userId, recipientId);
      res.json(conversation);
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(500).json({ error: "Failed to create conversation" });
    }
  });

  app.get("/api/messages/conversations/:conversationId", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const conversationId = parseInt(req.params.conversationId);
      const userId = dbUser.id;
      
      const messages = await storage.getMessages(conversationId, userId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.post("/api/messages/send", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { conversationId, content, imageUrl } = req.body;
      const userId = dbUser.id;
      
      const message = await storage.sendMessage({
        conversationId,
        senderId: userId,
        content,
        imageUrl
      });
      
      res.json(message);
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  app.post("/api/messages/conversations/:conversationId/read", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const conversationId = parseInt(req.params.conversationId);
      const userId = dbUser.id;
      
      await storage.markMessagesAsRead(conversationId, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking messages as read:", error);
      res.status(500).json({ error: "Failed to mark messages as read" });
    }
  });

  app.get("/api/messages/can-message/:recipientId", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const recipientId = parseInt(req.params.recipientId);
      const userId = dbUser.id;
      
      const canMessage = await storage.canUserMessage(userId, recipientId);
      res.json({ canMessage });
    } catch (error) {
      console.error("Error checking message permissions:", error);
      res.status(500).json({ error: "Failed to check message permissions" });
    }
  });

  // Check if Google Vision API is available
  app.get("/api/check-google-vision", async (req, res) => {
    try {
      const hasKey = !!process.env.GOOGLE_APPLICATION_CREDENTIALS || !!process.env.GOOGLE_API_KEY;
      res.json({ available: hasKey });
    } catch (error: any) {
      res.json({ available: false });
    }
  });

  // Google Vision OCR endpoint
  app.post("/api/ocr/google-vision", async (req, res) => {
    try {
      const { image } = req.body;
      
      if (!image) {
        return res.status(400).json({ message: "Image data is required" });
      }

      // Check if Google Vision is configured
      if (!process.env.GOOGLE_APPLICATION_CREDENTIALS && !process.env.GOOGLE_API_KEY) {
        return res.status(503).json({ 
          message: "Google Vision API not configured. Please set GOOGLE_APPLICATION_CREDENTIALS or GOOGLE_API_KEY environment variable." 
        });
      }

      let result;
      
      if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
        // Use service account credentials with client library
        const vision = await import('@google-cloud/vision');
        const client = new vision.ImageAnnotatorClient({
          keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS
        });
        
        const [visionResult] = await client.textDetection({
          image: {
            content: image
          }
        });
        result = visionResult;
      } else if (process.env.GOOGLE_API_KEY) {
        // Use API key with REST API
        const apiKey = process.env.GOOGLE_API_KEY;
        const apiUrl = `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`;
        
        const apiResponse = await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            requests: [{
              image: {
                content: image
              },
              features: [{
                type: 'TEXT_DETECTION',
                maxResults: 50
              }]
            }]
          })
        });
        
        if (!apiResponse.ok) {
          const errorData = await apiResponse.json();
          throw new Error(errorData.error?.message || 'Google Vision API request failed');
        }
        
        const apiData = await apiResponse.json();
        result = apiData.responses[0];
      }

      res.json({
        textAnnotations: result.textAnnotations || [],
        fullTextAnnotation: result.fullTextAnnotation || null
      });
    } catch (error: any) {
      console.error('Google Vision OCR error:', error);
      res.status(500).json({ 
        message: error.message || "Failed to perform OCR",
        error: error.toString()
      });
    }
  });

  // Intelligent bottle scan endpoint using GPT-5 Vision for best-in-class accuracy
  // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
  app.post("/api/scan/intelligent", async (req, res) => {
    try {
      const { image, manualTexts } = req.body;
      
      if (!image && !manualTexts) {
        return res.status(400).json({ message: "Image data or manual texts required" });
      }

      let brandName = "";
      let productType = "";
      let nomNumber = "";
      let confidence = 0;
      let detectedTexts: string[] = [];
      
      // If manual texts provided (fallback mode), use those for matching
      if (manualTexts && Array.isArray(manualTexts)) {
        detectedTexts = manualTexts;
        console.log('Using manual texts for matching:', detectedTexts);
        
        // Use intelligent matcher for manual input
        const { matchBrandFromOCR } = await import('./intelligent-scanner');
        const matchResult = await matchBrandFromOCR(detectedTexts);
        return res.json(matchResult);
      }
      
      // Use GPT-5 Vision for best-in-class bottle scanning
      if (!process.env.OPENAI_API_KEY) {
        return res.json({ 
          found: false,
          confidence: 0,
          needsManualInput: true,
          matchDetails: { detectedTexts: [], normalizedTexts: [], brandNameMatch: 0, productNameMatch: 0, nomMatch: 0 },
          message: "AI scanner not configured. Please enter the brand name manually."
        });
      }

      console.log('Using GPT-5 Vision for bottle analysis...');
      
      try {
        const OpenAI = (await import('openai')).default;
        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
        
        // Use GPT-5 Vision for accurate bottle label reading
        const visionResponse = await openai.chat.completions.create({
          model: "gpt-4o", // Using gpt-4o which has excellent vision capabilities
          messages: [
            {
              role: "system",
              content: `You are an expert tequila bottle scanner. Your job is to accurately identify tequila bottles from images.
              
Extract the following information from the bottle label:
1. BRAND NAME - The exact brand name (e.g., "Patrón", "Don Julio", "Herradura", "Clase Azul")
2. PRODUCT TYPE - The specific product variant (e.g., "XO Cafe", "Reposado", "Añejo", "Blanco", "1942", "Cristalino")
3. NOM NUMBER - The Mexican distillery registration number if visible (e.g., "1492", "1449")

IMPORTANT: 
- Read the label text EXACTLY as shown, don't guess or make assumptions
- If you see "XO CAFE" or "XO CAFÉ", the product type is "XO Cafe" 
- If you see "PATRON" or "PATRÓN", the brand is "Patrón"
- Be very precise with brand names - they must match exactly

Respond ONLY with valid JSON in this exact format:
{
  "brandName": "exact brand name",
  "productType": "exact product type or variant",
  "nomNumber": "NOM number if visible or empty string",
  "confidence": 95,
  "allTextDetected": ["list", "of", "all", "visible", "text"]
}`
            },
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: "Analyze this tequila bottle image and extract the brand name, product type, and NOM number. Be very precise - this is for bottle identification."
                },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:image/jpeg;base64,${image}`,
                    detail: "high"
                  }
                }
              ]
            }
          ],
          max_completion_tokens: 500,
          response_format: { type: "json_object" }
        });

        const content = visionResponse.choices[0]?.message?.content;
        console.log('GPT-5 Vision response:', content);
        
        if (content) {
          const parsed = JSON.parse(content);
          brandName = parsed.brandName || "";
          productType = parsed.productType || "";
          nomNumber = parsed.nomNumber || "";
          confidence = parsed.confidence || 85;
          detectedTexts = parsed.allTextDetected || [];
          
          console.log('Parsed vision result:', { brandName, productType, nomNumber, confidence });
        }
      } catch (visionError: any) {
        console.error('GPT-5 Vision error:', visionError.message);
        return res.json({ 
          found: false,
          confidence: 0,
          needsManualInput: true,
          matchDetails: { detectedTexts: [], normalizedTexts: [], brandNameMatch: 0, productNameMatch: 0, nomMatch: 0 },
          message: "AI scanner error. Please enter the brand name manually."
        });
      }

      // Now match against our database
      if (!brandName) {
        return res.json({ 
          found: false,
          confidence: 0,
          needsManualInput: true,
          matchDetails: { detectedTexts, normalizedTexts: [], brandNameMatch: 0, productNameMatch: 0, nomMatch: 0 },
          message: "Could not identify the brand from the image. Please enter the brand name manually."
        });
      }

      // Search for the brand in our database
      const { matchBrandFromOCR } = await import('./intelligent-scanner');
      
      // Create search texts from GPT-5 Vision results
      const searchTexts = [brandName];
      if (productType) searchTexts.push(productType);
      if (nomNumber) searchTexts.push(`NOM ${nomNumber}`);
      searchTexts.push(...detectedTexts);
      
      const matchResult = await matchBrandFromOCR(searchTexts);
      
      // Boost confidence if GPT-5 Vision was confident
      if (matchResult.found && confidence >= 90) {
        matchResult.confidence = Math.min(99, Math.max(matchResult.confidence, confidence));
      }
      
      // Add product type info to message
      if (matchResult.found && productType) {
        matchResult.message = `Identified: ${matchResult.brand?.name} - ${productType}`;
      }
      
      // Include detected texts in response
      matchResult.matchDetails.detectedTexts = [brandName, productType, ...detectedTexts.slice(0, 8)].filter(Boolean);
      
      res.json(matchResult);
    } catch (error: any) {
      console.error('Intelligent scan error:', error);
      res.json({ 
        found: false,
        confidence: 0,
        needsManualInput: true,
        matchDetails: { detectedTexts: [], normalizedTexts: [], brandNameMatch: 0, productNameMatch: 0, nomMatch: 0 },
        message: "Scan failed. Please enter the brand name manually."
      });
    }
  });

  // Claude Vision hybrid scan endpoint (improved accuracy 75-85%)
  // All paths return ScanMatchResult interface from intelligent-scanner.ts
  app.post("/api/scan/hybrid", async (req, res) => {
    // Helper to ensure consistent response shape - defined at route level for all paths
    const formatResponse = (result: any, needsManualInput: boolean = false) => ({
      found: result.found ?? false,
      confidence: result.confidence ?? 0,
      brand: result.brand,
      tequila: result.tequila,
      matchDetails: {
        brandNameMatch: result.matchDetails?.brandNameMatch ?? result.confidence ?? 0,
        productNameMatch: result.matchDetails?.productNameMatch ?? 0,
        nomMatch: result.matchDetails?.nomMatch ?? 0,
        detectedTexts: result.matchDetails?.detectedTexts ?? [],
        normalizedTexts: result.matchDetails?.normalizedTexts ?? []
      },
      message: result.message ?? '',
      needsManualInput: needsManualInput || !result.found
    });
    
    try {
      const { image, ocrTexts, manualTexts } = req.body;
      
      // Handle manual text input (fallback mode)
      if (manualTexts && Array.isArray(manualTexts) && manualTexts.length > 0) {
        console.log('Using manual texts for matching:', manualTexts);
        const { matchBrandFromOCR } = await import('./intelligent-scanner');
        const matchResult = await matchBrandFromOCR(manualTexts);
        return res.json(formatResponse(matchResult));
      }
      
      if (!image) {
        return res.status(400).json({ message: "Image data or manual texts required" });
      }

      // Check if Claude Vision is configured
      if (!process.env.ANTHROPIC_API_KEY) {
        console.log('Claude Vision not available, falling back to intelligent scanner');
        if (ocrTexts && Array.isArray(ocrTexts) && ocrTexts.length > 0) {
          const { matchBrandFromOCR } = await import('./intelligent-scanner');
          const matchResult = await matchBrandFromOCR(ocrTexts);
          return res.json(formatResponse(matchResult));
        }
        return res.json(formatResponse({
          found: false,
          confidence: 0,
          matchDetails: { brandNameMatch: 0, productNameMatch: 0, nomMatch: 0, detectedTexts: [], normalizedTexts: [] },
          message: "Vision scanner not configured. Please enter the brand name manually."
        }, true));
      }

      console.log('Using Claude Vision hybrid scanner for bottle analysis...');
      
      const { hybridBottleScan } = await import('./claude-vision-scanner');
      const result = await hybridBottleScan(image, ocrTexts || []);
      
      // Transform Claude result to match expected frontend schema
      const claudeVision = result.matchDetails?.claudeVision;
      const brandNameScore = result.found ? result.confidence : (result.matchDetails?.combinedConfidence ?? 0);
      const nomScore = (claudeVision?.nom && result.brand?.nom === claudeVision.nom) ? 100 : 0;
      
      const detectedTexts = [
        claudeVision?.brand,
        claudeVision?.product,
        claudeVision?.type,
        claudeVision?.nom ? `NOM ${claudeVision.nom}` : null,
        ...(result.matchDetails?.ocrTexts || [])
      ].filter(Boolean) as string[];
      
      res.json(formatResponse({
        found: result.found,
        confidence: result.confidence,
        brand: result.brand,
        tequila: result.tequila,
        matchDetails: {
          brandNameMatch: brandNameScore,
          productNameMatch: 0, // Not verified against database
          nomMatch: nomScore,
          detectedTexts,
          normalizedTexts: result.matchDetails?.ocrTexts || []
        },
        message: result.message
      }));
    } catch (error: any) {
      console.error('Hybrid scan error:', error);
      // Use formatResponse even in error path for consistency
      res.json(formatResponse({
        found: false,
        confidence: 0,
        matchDetails: { brandNameMatch: 0, productNameMatch: 0, nomMatch: 0, detectedTexts: [], normalizedTexts: [] },
        message: "Scan failed. Please enter the brand name manually."
      }, true));
    }
  });

  // Scan feedback endpoint - collect user corrections to improve matching
  app.post("/api/scan/feedback", async (req, res) => {
    try {
      const { scanId, brandId, tequilaId, isCorrect, confidence, detectedBrand, actualBrandId } = req.body;
      
      console.log('Scan feedback received:', {
        isCorrect,
        confidence,
        detectedBrand,
        matchedBrandId: brandId,
        actualBrandId: actualBrandId || 'not provided'
      });
      
      // If incorrect and user provided the correct brand, learn from it
      if (!isCorrect && actualBrandId && detectedBrand) {
        try {
          const { learnBrandAlias } = await import('./brand-matcher');
          await learnBrandAlias(detectedBrand, actualBrandId);
          console.log(`Learned: "${detectedBrand}" -> brand ID ${actualBrandId}`);
        } catch (learnError) {
          console.error('Failed to learn alias:', learnError);
        }
      }
      
      res.json({ 
        success: true, 
        message: isCorrect ? 'Thanks for confirming!' : 'Thanks for the correction, we\'ll improve!'
      });
    } catch (error) {
      console.error('Feedback error:', error);
      res.status(500).json({ success: false, message: 'Failed to save feedback' });
    }
  });

  // World-class AI scanner endpoint (100/100 quality target)
  app.post("/api/scan/world-class", async (req, res) => {
    try {
      const { image, images } = req.body;
      
      console.log('=== SCAN REQUEST RECEIVED ===');
      console.log('req.body.image length:', image?.length || 0);
      console.log('req.body.images:', images ? 'present' : 'not present');
      
      // Determine primary image to use
      const primaryImage = image || images?.front || images?.back || images?.full;
      
      console.log('primaryImage length:', primaryImage?.length || 0);
      console.log('primaryImage first 100 chars:', primaryImage?.substring(0, 100));
      
      if (!primaryImage) {
        return res.status(400).json({ 
          success: false,
          message: "Image data required" 
        });
      }

      let result;
      const scanErrors: string[] = [];
      
      // Helper function to add timeout to promises
      const withTimeout = <T>(promise: Promise<T>, timeoutMs: number, name: string): Promise<T> => {
        return Promise.race([
          promise,
          new Promise<T>((_, reject) => 
            setTimeout(() => reject(new Error(`${name} timed out after ${timeoutMs}ms`)), timeoutMs)
          )
        ]);
      };
      
      // Priority: OCR Brand Matcher - matches OCR text directly against all 2570 brands
      if (!result && process.env.GOOGLE_API_KEY) {
        try {
          const { ocrBrandMatcherScan } = await import('./ocr-brand-matcher');
          console.log('=== SCAN: Using OCR Brand Matcher (2570 brands) ===');
          result = await withTimeout(ocrBrandMatcherScan(primaryImage), 30000, 'OCR Brand Matcher');
          console.log('OCR Brand Matcher result:', result?.primaryMatch?.brand?.name || 'No match', 'conf:', result?.primaryMatch?.confidence);
        } catch (ocrError: any) {
          console.error('OCR Brand Matcher failed:', ocrError.message);
          scanErrors.push(`OCR Brand Matcher: ${ocrError.message}`);
        }
      }
      
      // No scanner available or all failed
      if (!result) {
        console.error('All scanners failed:', scanErrors);
        return res.status(500).json({
          success: false,
          message: scanErrors.length > 0 
            ? "Scan failed. Please try again with a clearer photo of the label."
            : "No scan services available. Please try again later.",
          errors: scanErrors
        });
      }
      
      // Log analytics and update profile for scan
      const scanUser = await getDbUser(req);
      const userId: number | null = scanUser?.id ?? null;
      
      // Log to scan history
      if (userId) {
        try {
          await storage.logScanHistory({
            userId,
            matchedTequilaId: result.primaryMatch?.tequila?.id || null,
            matchedBrandId: result.primaryMatch?.brand?.id || null,
            confidence: result.primaryMatch?.confidence || null,
            wasConfirmed: null,
            imageQuality: result.imageQuality?.score || null,
            detectedBrand: result.primaryMatch?.brand?.name || null,
            detectedType: result.primaryMatch?.tequila?.type || null,
          });
        } catch (historyError) {
          console.error('Failed to log scan history:', historyError);
        }
      }
      
      // Log analytics event
      if (userId) {
        try {
          await storage.logAnalyticsEvent({
            userId,
            eventType: 'scan',
            brandId: result.primaryMatch?.brand?.id,
            tequilaId: result.primaryMatch?.tequila?.id,
            eventData: { 
              confidence: result.primaryMatch?.confidence,
              detectedBrand: result.primaryMatch?.brand?.name
            }
          });
        } catch (analyticsError) {
          console.error('Failed to log scan analytics:', analyticsError);
        }
      }
      
      // Update taste profile from scan if tequila was identified
      if (userId && result.primaryMatch?.found && result.primaryMatch?.tequila?.id) {
        try {
          const tequila = await storage.getTequila(result.primaryMatch.tequila.id);
          if (tequila) {
            await storage.updateTasteProfileFromScan(userId, tequila.id, tequila.type);
          }
        } catch (profileError) {
          console.error('Failed to update taste profile from scan:', profileError);
        }
      }
      
      res.json(result);
    } catch (error: any) {
      console.error('World-class scan error:', error);
      res.status(500).json({ 
        success: false,
        message: error.message || "Scan failed"
      });
    }
  });

  // ============= TASTE PROFILE & PERSONALIZED RECOMMENDATIONS =============
  
  // Get user's taste profile
  app.get("/api/taste-profile/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const profile = await storage.getUserTasteProfile(userId);
      res.json(profile);
    } catch (error) {
      console.error("Error fetching taste profile:", error);
      res.status(500).json({ error: "Failed to fetch taste profile" });
    }
  });

  // Update user's taste profile based on a rating
  app.post("/api/taste-profile/update", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { tequilaId, rating, type } = req.body;
      const profile = await storage.updateTasteProfileFromRating(dbUser.id, tequilaId, rating, type);
      res.json(profile);
    } catch (error) {
      console.error("Error updating taste profile:", error);
      res.status(500).json({ error: "Failed to update taste profile" });
    }
  });

  // Get personalized "Tequilas You'll Love" recommendations
  app.get("/api/recommendations/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const limit = parseInt(req.query.limit as string) || 10;
      const recommendations = await storage.getPersonalizedRecommendations(userId, limit);
      res.json(recommendations);
    } catch (error) {
      console.error("Error fetching recommendations:", error);
      res.status(500).json({ error: "Failed to fetch recommendations" });
    }
  });

  // ============= ANALYTICS DASHBOARD =============
  
  // Log analytics event
  app.post("/api/analytics/event", async (req, res) => {
    try {
      const event = await storage.logAnalyticsEvent(req.body);
      res.json(event);
    } catch (error) {
      console.error("Error logging analytics event:", error);
      res.status(500).json({ error: "Failed to log event" });
    }
  });

  // Get analytics dashboard data
  app.get("/api/analytics/dashboard", async (req, res) => {
    try {
      const dashboard = await storage.getAnalyticsDashboard();
      res.json(dashboard);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ error: "Failed to fetch analytics" });
    }
  });

  // Get user analytics
  app.get("/api/analytics/user/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const analytics = await storage.getUserAnalytics(userId);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching user analytics:", error);
      res.status(500).json({ error: "Failed to fetch user analytics" });
    }
  });

  // Advertising routes
  
  // Create advertiser account
  app.post("/api/advertisers", async (req, res) => {
    try {
      const advertiser = await storage.createAdvertiser(req.body);
      res.json(advertiser);
    } catch (error) {
      console.error("Error creating advertiser:", error);
      res.status(500).json({ error: "Failed to create advertiser" });
    }
  });

  // Get advertiser by ID
  app.get("/api/advertisers/:id", async (req, res) => {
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
  app.post("/api/campaigns", async (req, res) => {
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
  app.get("/api/advertisers/:id/campaigns", async (req, res) => {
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
  app.post("/api/campaigns/:id/metrics", async (req, res) => {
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
  app.post("/api/sponsored-posts", async (req, res) => {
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
  app.post("/api/sponsored-tequilas", async (req, res) => {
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
  app.post("/api/sponsored-reviews", async (req, res) => {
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
  app.post("/api/content-creations", async (req, res) => {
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
  app.post("/api/ad-analytics", async (req, res) => {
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

  // Venue routes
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

  app.get("/api/venues/:id/analytics", async (req, res) => {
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

  // Shot gift routes
  app.post("/api/shot-gifts", async (req, res) => {
    try {
      const gift = await storage.createShotGift(req.body);
      res.json(gift);
    } catch (error) {
      console.error("Error creating shot gift:", error);
      res.status(500).json({ error: "Failed to create shot gift" });
    }
  });

  app.get("/api/shot-gifts/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const gift = await storage.getShotGift(id);
      if (!gift) {
        return res.status(404).json({ error: "Shot gift not found" });
      }
      res.json(gift);
    } catch (error) {
      console.error("Error fetching shot gift:", error);
      res.status(500).json({ error: "Failed to fetch shot gift" });
    }
  });

  app.get("/api/users/:id/sent-gifts", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const gifts = await storage.getUserSentGifts(userId);
      res.json(gifts);
    } catch (error) {
      console.error("Error fetching sent gifts:", error);
      res.status(500).json({ error: "Failed to fetch sent gifts" });
    }
  });

  app.get("/api/users/:id/received-gifts", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const gifts = await storage.getUserReceivedGifts(userId);
      res.json(gifts);
    } catch (error) {
      console.error("Error fetching received gifts:", error);
      res.status(500).json({ error: "Failed to fetch received gifts" });
    }
  });

  app.post("/api/shot-gifts/redeem", async (req, res) => {
    try {
      const { code } = req.body;
      if (!code) {
        return res.status(400).json({ error: "Redemption code is required" });
      }
      const gift = await storage.redeemShotGift(code);
      res.json(gift);
    } catch (error) {
      console.error("Error redeeming shot gift:", error);
      res.status(500).json({ error: "Failed to redeem shot gift" });
    }
  });

  // Payment method routes
  app.get("/api/users/:id/payment-methods", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const methods = await storage.getUserPaymentMethods(userId);
      res.json(methods);
    } catch (error) {
      console.error("Error fetching payment methods:", error);
      res.status(500).json({ error: "Failed to fetch payment methods" });
    }
  });

  app.post("/api/payment-methods", async (req, res) => {
    try {
      const method = await storage.createPaymentMethod(req.body);
      res.json(method);
    } catch (error) {
      console.error("Error creating payment method:", error);
      res.status(500).json({ error: "Failed to create payment method" });
    }
  });

  app.put("/api/users/:userId/payment-methods/:methodId/default", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const methodId = parseInt(req.params.methodId);
      await storage.setDefaultPaymentMethod(userId, methodId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error setting default payment method:", error);
      res.status(500).json({ error: "Failed to set default payment method" });
    }
  });


  // ============================================
  // ALGORITHM 100/100 - PERSONALIZATION ENGINE
  // ============================================

  // Get personalized feed (For You or Following)
  app.get("/api/feed/personalized", async (req, res) => {
    try {
      const feedUser = await getDbUser(req);
      const userId = feedUser?.id || (req.query.userId ? parseInt(req.query.userId as string) : 1);
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
      const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;
      const feedType = (req.query.feedType as 'for_you' | 'following') || 'for_you';
      
      const result = await storage.getPersonalizedFeed(userId, { limit, offset, feedType });
      res.json(result);
    } catch (error) {
      console.error("Error fetching personalized feed:", error);
      res.status(500).json({ error: "Failed to fetch personalized feed" });
    }
  });

  // Get user's interest profile
  app.get("/api/users/:userId/interests", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const interests = await storage.getUserInterestProfile(userId);
      res.json(interests);
    } catch (error) {
      console.error("Error fetching user interests:", error);
      res.status(500).json({ error: "Failed to fetch interests" });
    }
  });

  // Track engagement - update interest scores
  app.post("/api/engagement/track", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { action, targetType, targetId, metadata } = req.body;
      
      // Record the interaction
      await storage.recordInteraction({
        userId: dbUser.id,
        targetType,
        targetId,
        interactionType: action,
        weight: metadata?.weight || 1,
        metadata
      });

      // Update interest scores based on action
      const scoreDeltas: Record<string, number> = {
        like: 0.1,
        save: 0.15,
        share: 0.2,
        comment: 0.12,
        view: 0.02,
        follow: 0.25
      };

      if (targetType === 'user' && scoreDeltas[action]) {
        await storage.updateInterestScore(dbUser.id, 'user_id', String(targetId), scoreDeltas[action]);
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error tracking engagement:", error);
      res.status(500).json({ error: "Failed to track engagement" });
    }
  });

  // Record negative feedback (not interested, hide, etc.)
  app.post("/api/feedback/negative", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { targetType, targetId, feedbackType, reason } = req.body;
      const feedback = await storage.recordNegativeFeedback({
        userId: dbUser.id,
        targetType,
        targetId,
        feedbackType,
        reason
      });
      res.json(feedback);
    } catch (error) {
      console.error("Error recording negative feedback:", error);
      res.status(500).json({ error: "Failed to record feedback" });
    }
  });

  // Record watch time for videos
  app.post("/api/engagement/watch-time", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { postId, watchDuration, totalDuration, completionRate, loops } = req.body;
      const event = await storage.recordWatchTime({
        userId: dbUser.id,
        postId,
        watchDuration,
        totalDuration,
        completionRate,
        loops: loops || 0
      });
      res.json(event);
    } catch (error) {
      console.error("Error recording watch time:", error);
      res.status(500).json({ error: "Failed to record watch time" });
    }
  });

  // Record post impression
  app.post("/api/engagement/impression", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { postId, impressionType, dwellTime, engaged } = req.body;
      const impression = await storage.recordImpression({
        userId: dbUser.id,
        postId,
        impressionType: impressionType || 'feed',
        dwellTime,
        engaged: engaged || false
      });
      res.json(impression);
    } catch (error) {
      console.error("Error recording impression:", error);
      res.status(500).json({ error: "Failed to record impression" });
    }
  });

  // Save onboarding preferences (for cold start)
  app.post("/api/onboarding/preferences", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { favoriteTypes, experienceLevel, interests, followedTopics } = req.body;
      const prefs = await storage.saveOnboardingPreferences({
        userId: dbUser.id,
        favoriteTypes,
        experienceLevel,
        interests,
        followedTopics
      });
      res.json(prefs);
    } catch (error) {
      console.error("Error saving onboarding preferences:", error);
      res.status(500).json({ error: "Failed to save preferences" });
    }
  });

  // Get onboarding preferences
  app.get("/api/users/:userId/onboarding", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const prefs = await storage.getOnboardingPreferences(userId);
      res.json(prefs || null);
    } catch (error) {
      console.error("Error fetching onboarding preferences:", error);
      res.status(500).json({ error: "Failed to fetch preferences" });
    }
  });

  // ============================================
  // FEED 100/100: SHARE ANALYTICS
  // ============================================
  
  app.post("/api/shares/track", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { postId, shareDestination, recipientId, metadata } = req.body;
      const share = await storage.trackShare({
        userId: dbUser.id,
        postId,
        shareDestination,
        recipientId,
        metadata
      });
      res.json(share);
    } catch (error) {
      console.error("Error tracking share:", error);
      res.status(500).json({ error: "Failed to track share" });
    }
  });

  app.get("/api/posts/:postId/share-analytics", async (req, res) => {
    try {
      const postId = parseInt(req.params.postId);
      const analytics = await storage.getShareAnalytics(postId);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching share analytics:", error);
      res.status(500).json({ error: "Failed to fetch share analytics" });
    }
  });

  // ============================================
  // USER APP SETTINGS ENDPOINTS
  // ============================================

  app.get("/api/user-settings", isAuthenticated, async (req, res) => {
    try {
      const userId = (req as any).userId;
      const [settings] = await db.select().from(userAppSettings).where(eq(userAppSettings.userId, userId));
      if (!settings) {
        const [newSettings] = await db.insert(userAppSettings).values({ userId }).returning();
        return res.json(newSettings);
      }
      res.json(settings);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/user-settings", isAuthenticated, async (req, res) => {
    try {
      const userId = (req as any).userId;
      const updates = req.body;
      updates.updatedAt = new Date();
      
      const [existing] = await db.select().from(userAppSettings).where(eq(userAppSettings.userId, userId));
      if (!existing) {
        const [newSettings] = await db.insert(userAppSettings).values({ userId, ...updates }).returning();
        return res.json(newSettings);
      }
      
      const [updated] = await db.update(userAppSettings).set(updates).where(eq(userAppSettings.userId, userId)).returning();
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // WISHLIST & USER COLLECTION ENDPOINTS
  // ============================================

  app.get("/api/wishlists", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Auth required" });
      const items = await db.select().from(userWishlists)
        .leftJoin(tequilas, eq(userWishlists.tequilaId, tequilas.id))
        .where(eq(userWishlists.userId, dbUser.id))
        .orderBy(desc(userWishlists.addedAt));
      res.json(items.map(i => ({ ...i.user_wishlists, tequila: i.tequilas })));
    } catch (error) {
      console.error("Error fetching wishlist:", error);
      res.status(500).json({ error: "Failed to fetch wishlist" });
    }
  });

  app.post("/api/wishlists", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Auth required" });
      const { tequilaId } = req.body;
      const [item] = await db.insert(userWishlists).values({ userId: dbUser.id, tequilaId }).returning();
      res.json(item);
    } catch (error) {
      console.error("Error adding to wishlist:", error);
      res.status(500).json({ error: "Failed to add to wishlist" });
    }
  });

  app.delete("/api/wishlists/:tequilaId", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Auth required" });
      await db.delete(userWishlists).where(and(eq(userWishlists.userId, dbUser.id), eq(userWishlists.tequilaId, parseInt(req.params.tequilaId))));
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing from wishlist:", error);
      res.status(500).json({ error: "Failed to remove from wishlist" });
    }
  });

  app.get("/api/user-collections", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Auth required" });
      const items = await db.select().from(userCollections)
        .leftJoin(tequilas, eq(userCollections.tequilaId, tequilas.id))
        .where(eq(userCollections.userId, dbUser.id))
        .orderBy(desc(userCollections.addedAt));
      res.json(items.map(i => ({ ...i.user_collections, tequila: i.tequilas })));
    } catch (error) {
      console.error("Error fetching collection:", error);
      res.status(500).json({ error: "Failed to fetch collection" });
    }
  });

  app.post("/api/user-collections", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Auth required" });
      const { tequilaId, userRating, notes } = req.body;
      const [item] = await db.insert(userCollections).values({ userId: dbUser.id, tequilaId, userRating, notes }).returning();
      res.json(item);
    } catch (error) {
      console.error("Error adding to collection:", error);
      res.status(500).json({ error: "Failed to add to collection" });
    }
  });

  app.delete("/api/user-collections/:tequilaId", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Auth required" });
      await db.delete(userCollections).where(and(eq(userCollections.userId, dbUser.id), eq(userCollections.tequilaId, parseInt(req.params.tequilaId))));
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing from collection:", error);
      res.status(500).json({ error: "Failed to remove from collection" });
    }
  });

  // ============================================
  // FEED 100/100: SAVE COLLECTIONS
  // ============================================

  app.post("/api/collections", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { name, description, isPrivate } = req.body;
      const collection = await storage.createCollection({
        userId: dbUser.id,
        name,
        description,
        isPrivate
      });
      res.json(collection);
    } catch (error) {
      console.error("Error creating collection:", error);
      res.status(500).json({ error: "Failed to create collection" });
    }
  });

  app.get("/api/users/:userId/collections", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const collections = await storage.getUserCollections(userId);
      res.json(collections);
    } catch (error) {
      console.error("Error fetching collections:", error);
      res.status(500).json({ error: "Failed to fetch collections" });
    }
  });

  app.post("/api/collections/:collectionId/posts", async (req, res) => {
    try {
      const collectionId = parseInt(req.params.collectionId);
      const { postId } = req.body;
      const added = await storage.addToCollection(collectionId, postId);
      res.json(added);
    } catch (error) {
      console.error("Error adding to collection:", error);
      res.status(500).json({ error: "Failed to add to collection" });
    }
  });

  app.delete("/api/collections/:collectionId/posts/:postId", async (req, res) => {
    try {
      const collectionId = parseInt(req.params.collectionId);
      const postId = parseInt(req.params.postId);
      await storage.removeFromCollection(collectionId, postId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing from collection:", error);
      res.status(500).json({ error: "Failed to remove from collection" });
    }
  });

  app.get("/api/collections/:collectionId/posts", async (req, res) => {
    try {
      const collectionId = parseInt(req.params.collectionId);
      const posts = await storage.getCollectionPosts(collectionId);
      res.json(posts);
    } catch (error) {
      console.error("Error fetching collection posts:", error);
      res.status(500).json({ error: "Failed to fetch collection posts" });
    }
  });

  app.delete("/api/collections/:collectionId", async (req, res) => {
    try {
      const collectionId = parseInt(req.params.collectionId);
      const userId = parseInt(req.query.userId as string);
      await storage.deleteCollection(collectionId, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting collection:", error);
      res.status(500).json({ error: "Failed to delete collection" });
    }
  });

  // ============================================
  // FEED 100/100: REPOSTS & QUOTE POSTS
  // ============================================

  app.post("/api/reposts", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { originalPostId, quoteContent } = req.body;
      const repost = await storage.createRepost({
        userId: dbUser.id,
        originalPostId,
        quoteContent
      });
      res.json(repost);
    } catch (error) {
      console.error("Error creating repost:", error);
      res.status(500).json({ error: "Failed to create repost" });
    }
  });

  app.delete("/api/reposts", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { originalPostId } = req.body;
      await storage.removeRepost(dbUser.id, originalPostId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing repost:", error);
      res.status(500).json({ error: "Failed to remove repost" });
    }
  });

  app.get("/api/users/:userId/reposts", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const reposts = await storage.getUserReposts(userId);
      res.json(reposts);
    } catch (error) {
      console.error("Error fetching reposts:", error);
      res.status(500).json({ error: "Failed to fetch reposts" });
    }
  });

  app.get("/api/reposts/check", async (req, res) => {
    try {
      const userId = parseInt(req.query.userId as string);
      const postId = parseInt(req.query.postId as string);
      const hasReposted = await storage.hasReposted(userId, postId);
      res.json({ hasReposted });
    } catch (error) {
      console.error("Error checking repost:", error);
      res.status(500).json({ error: "Failed to check repost" });
    }
  });

  // ============================================
  // FEED 100/100: PINNED POSTS
  // ============================================

  app.post("/api/pins", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { postId } = req.body;
      const pin = await storage.pinPost(dbUser.id, postId);
      res.json(pin);
    } catch (error: any) {
      console.error("Error pinning post:", error);
      if (error.message?.includes('Maximum')) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to pin post" });
      }
    }
  });

  app.delete("/api/pins", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { postId } = req.body;
      await storage.unpinPost(dbUser.id, postId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error unpinning post:", error);
      res.status(500).json({ error: "Failed to unpin post" });
    }
  });

  app.get("/api/users/:userId/pins", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const pins = await storage.getUserPinnedPosts(userId);
      res.json(pins);
    } catch (error) {
      console.error("Error fetching pinned posts:", error);
      res.status(500).json({ error: "Failed to fetch pinned posts" });
    }
  });

  app.get("/api/pins/check", async (req, res) => {
    try {
      const userId = parseInt(req.query.userId as string);
      const postId = parseInt(req.query.postId as string);
      const isPinned = await storage.isPinned(userId, postId);
      res.json({ isPinned });
    } catch (error) {
      console.error("Error checking pin:", error);
      res.status(500).json({ error: "Failed to check pin" });
    }
  });

  // ============================================
  // FEED 100/100: SUGGESTED POSTS (Discovery Break)
  // ============================================

  app.get("/api/feed/suggested", async (req, res) => {
    try {
      const suggestedUser = await getDbUser(req);
      const userId = suggestedUser?.id || (parseInt(req.query.userId as string) || 1);
      const limit = parseInt(req.query.limit as string) || 5;
      const suggestedPosts = await storage.getSuggestedPosts(userId, limit);
      res.json(suggestedPosts);
    } catch (error) {
      console.error("Error fetching suggested posts:", error);
      res.status(500).json({ error: "Failed to fetch suggested posts" });
    }
  });

  app.get("/api/feed/suggested-users", async (req, res) => {
    try {
      const currentUser = await getDbUser(req);
      const currentUserId = currentUser?.id || 0;
      const limit = parseInt(req.query.limit as string) || 6;
      
      const suggestedUsers = await db.select({
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        profileImageUrl: users.avatar,
        level: users.level,
        postCount: sql<number>`(SELECT count(*) FROM community_posts WHERE user_id = ${users.id})::int`,
        followerCount: sql<number>`(SELECT count(*) FROM user_follows WHERE following_id = ${users.id})::int`,
      }).from(users)
        .where(sql`${users.id} != ${currentUserId} AND ${users.username} IS NOT NULL`)
        .orderBy(sql`RANDOM()`)
        .limit(limit);
      
      const withReasons = suggestedUsers.map(user => {
        let reason = 'New to the community';
        if ((user.followerCount || 0) > 50) reason = `${user.followerCount} followers`;
        else if ((user.postCount || 0) > 10) reason = `${user.postCount} posts shared`;
        else if ((user.level || 1) >= 5) reason = `Level ${user.level} enthusiast`;
        else if ((user.followerCount || 0) > 10) reason = 'Popular creator';
        else if ((user.postCount || 0) > 3) reason = 'Active member';
        return { ...user, reason };
      });
      
      res.json(withReasons);
    } catch (error: any) {
      console.error("Suggested users error:", error);
      res.status(500).json({ error: "Failed to fetch suggested users" });
    }
  });

  // ============================================
  // STORIES ROUTES
  // ============================================
  app.get("/api/stories", async (req, res) => {
    try {
      const userId = req.query.userId ? parseInt(req.query.userId as string) : undefined;
      const stories = await storage.getStories(userId);
      res.json(stories);
    } catch (error) {
      console.error("Error fetching stories:", error);
      res.status(500).json({ error: "Failed to fetch stories" });
    }
  });

  app.get("/api/stories/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const story = await storage.getStory(id);
      if (!story) {
        return res.status(404).json({ error: "Story not found" });
      }
      res.json(story);
    } catch (error) {
      console.error("Error fetching story:", error);
      res.status(500).json({ error: "Failed to fetch story" });
    }
  });

  app.post("/api/stories", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { mediaUrl, mediaType, duration, caption, location, musicTrack, stickers, filters } = req.body;
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);
      
      const story = await storage.createStory({
        userId: dbUser.id,
        mediaUrl,
        mediaType,
        duration: duration || 5,
        caption,
        location,
        musicTrack,
        stickers,
        filters,
        expiresAt
      });
      res.json(story);
    } catch (error) {
      console.error("Error creating story:", error);
      res.status(500).json({ error: "Failed to create story" });
    }
  });

  app.post("/api/stories/:id/view", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const storyId = parseInt(req.params.id);
      await storage.viewStory(storyId, dbUser.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error viewing story:", error);
      res.status(500).json({ error: "Failed to record story view" });
    }
  });

  app.post("/api/stories/:id/react", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const storyId = parseInt(req.params.id);
      const { emoji } = req.body;
      const reaction = await storage.reactToStory(storyId, dbUser.id, emoji);
      res.json(reaction);
    } catch (error) {
      console.error("Error reacting to story:", error);
      res.status(500).json({ error: "Failed to react to story" });
    }
  });

  app.post("/api/stories/:id/reply", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const storyId = parseInt(req.params.id);
      const { content } = req.body;
      const reply = await storage.createStoryReply(storyId, dbUser.id, content);
      res.json(reply);
    } catch (error) {
      console.error("Error replying to story:", error);
      res.status(500).json({ error: "Failed to reply to story" });
    }
  });

  app.get("/api/stories/:id/analytics", async (req, res) => {
    try {
      const storyId = parseInt(req.params.id);
      const analytics = await storage.getStoryAnalytics(storyId);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching story analytics:", error);
      res.status(500).json({ error: "Failed to fetch story analytics" });
    }
  });

  app.get("/api/users/:userId/highlights", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const highlights = await storage.getUserHighlights(userId);
      res.json(highlights);
    } catch (error) {
      console.error("Error fetching highlights:", error);
      res.status(500).json({ error: "Failed to fetch highlights" });
    }
  });

  app.post("/api/users/:userId/highlights", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { title, coverImageUrl } = req.body;
      const highlight = await storage.createStoryHighlight({ userId, title, coverImageUrl });
      res.json(highlight);
    } catch (error) {
      console.error("Error creating highlight:", error);
      res.status(500).json({ error: "Failed to create highlight" });
    }
  });

  app.post("/api/highlights/:highlightId/stories", async (req, res) => {
    try {
      const highlightId = parseInt(req.params.highlightId);
      const { storyId } = req.body;
      await storage.addStoryToHighlight(highlightId, storyId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error adding story to highlight:", error);
      res.status(500).json({ error: "Failed to add story to highlight" });
    }
  });

  // ============================================
  // CLOSE FRIENDS ROUTES
  // ============================================
  app.get("/api/users/:userId/close-friends", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const closeFriends = await storage.getCloseFriends(userId);
      res.json(closeFriends);
    } catch (error) {
      console.error("Error fetching close friends:", error);
      res.status(500).json({ error: "Failed to fetch close friends" });
    }
  });

  app.post("/api/users/:userId/close-friends", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { friendId } = req.body;
      await storage.addCloseFriend(userId, friendId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error adding close friend:", error);
      res.status(500).json({ error: "Failed to add close friend" });
    }
  });

  app.delete("/api/users/:userId/close-friends/:friendId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const friendId = parseInt(req.params.friendId);
      await storage.removeCloseFriend(userId, friendId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing close friend:", error);
      res.status(500).json({ error: "Failed to remove close friend" });
    }
  });

  // ============================================
  // STORY DRAFTS ROUTES
  // ============================================
  app.get("/api/users/:userId/story-drafts", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const drafts = await storage.getStoryDrafts(userId);
      res.json(drafts);
    } catch (error) {
      console.error("Error fetching story drafts:", error);
      res.status(500).json({ error: "Failed to fetch story drafts" });
    }
  });

  app.post("/api/story-drafts", async (req, res) => {
    try {
      const draft = await storage.createStoryDraft(req.body);
      res.json(draft);
    } catch (error) {
      console.error("Error creating story draft:", error);
      res.status(500).json({ error: "Failed to create story draft" });
    }
  });

  app.put("/api/story-drafts/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const draft = await storage.updateStoryDraft(id, req.body);
      res.json(draft);
    } catch (error) {
      console.error("Error updating story draft:", error);
      res.status(500).json({ error: "Failed to update story draft" });
    }
  });

  app.delete("/api/story-drafts/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteStoryDraft(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting story draft:", error);
      res.status(500).json({ error: "Failed to delete story draft" });
    }
  });

  // ============================================
  // CLOSE FRIENDS ROUTES
  // ============================================
  app.get("/api/users/:userId/close-friends", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const closeFriends = await storage.getCloseFriends(userId);
      res.json(closeFriends);
    } catch (error) {
      console.error("Error fetching close friends:", error);
      res.status(500).json({ error: "Failed to fetch close friends" });
    }
  });

  app.post("/api/close-friends", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { friendId } = req.body;
      const result = await storage.addCloseFriend(dbUser.id, friendId);
      res.json(result);
    } catch (error) {
      console.error("Error adding close friend:", error);
      res.status(500).json({ error: "Failed to add close friend" });
    }
  });

  app.delete("/api/close-friends", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { friendId } = req.body;
      await storage.removeCloseFriend(dbUser.id, friendId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing close friend:", error);
      res.status(500).json({ error: "Failed to remove close friend" });
    }
  });

  app.get("/api/close-friends/check", async (req, res) => {
    try {
      const userId = parseInt(req.query.userId as string);
      const friendId = parseInt(req.query.friendId as string);
      const isCloseFriend = await storage.isCloseFriend(userId, friendId);
      res.json({ isCloseFriend });
    } catch (error) {
      console.error("Error checking close friend:", error);
      res.status(500).json({ error: "Failed to check close friend" });
    }
  });

  // ============================================
  // INTERACTIVE STICKERS ROUTES
  // ============================================
  
  // Polls
  app.post("/api/story-polls", async (req, res) => {
    try {
      const { storyId, question, options } = req.body;
      const poll = await storage.createStoryPoll(storyId, question, options);
      res.json(poll);
    } catch (error) {
      console.error("Error creating poll:", error);
      res.status(500).json({ error: "Failed to create poll" });
    }
  });

  app.post("/api/story-polls/:pollId/vote", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const pollId = parseInt(req.params.pollId);
      const { selectedOption } = req.body;
      const vote = await storage.voteOnPoll(pollId, dbUser.id, selectedOption);
      res.json(vote);
    } catch (error) {
      console.error("Error voting on poll:", error);
      res.status(500).json({ error: "Failed to vote on poll" });
    }
  });

  app.get("/api/story-polls/:pollId/results", async (req, res) => {
    try {
      const pollId = parseInt(req.params.pollId);
      const results = await storage.getPollResults(pollId);
      res.json(results);
    } catch (error) {
      console.error("Error fetching poll results:", error);
      res.status(500).json({ error: "Failed to fetch poll results" });
    }
  });

  // Quizzes
  app.post("/api/story-quizzes", async (req, res) => {
    try {
      const { storyId, question, options, correctAnswer } = req.body;
      const quiz = await storage.createStoryQuiz(storyId, question, options, correctAnswer);
      res.json(quiz);
    } catch (error) {
      console.error("Error creating quiz:", error);
      res.status(500).json({ error: "Failed to create quiz" });
    }
  });

  app.post("/api/story-quizzes/:quizId/attempt", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const quizId = parseInt(req.params.quizId);
      const { selectedOption } = req.body;
      const result = await storage.attemptQuiz(quizId, dbUser.id, selectedOption);
      res.json(result);
    } catch (error) {
      console.error("Error attempting quiz:", error);
      res.status(500).json({ error: "Failed to attempt quiz" });
    }
  });

  // Sliders
  app.post("/api/story-sliders", async (req, res) => {
    try {
      const { storyId, question, emoji } = req.body;
      const slider = await storage.createStorySlider(storyId, question, emoji);
      res.json(slider);
    } catch (error) {
      console.error("Error creating slider:", error);
      res.status(500).json({ error: "Failed to create slider" });
    }
  });

  app.post("/api/story-sliders/:sliderId/respond", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const sliderId = parseInt(req.params.sliderId);
      const { value } = req.body;
      const response = await storage.respondToSlider(sliderId, dbUser.id, value);
      res.json(response);
    } catch (error) {
      console.error("Error responding to slider:", error);
      res.status(500).json({ error: "Failed to respond to slider" });
    }
  });

  // Countdowns
  app.post("/api/story-countdowns", async (req, res) => {
    try {
      const { storyId, title, endTime } = req.body;
      const countdown = await storage.createStoryCountdown(storyId, title, new Date(endTime));
      res.json(countdown);
    } catch (error) {
      console.error("Error creating countdown:", error);
      res.status(500).json({ error: "Failed to create countdown" });
    }
  });

  app.post("/api/story-countdowns/:countdownId/remind", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const countdownId = parseInt(req.params.countdownId);
      const reminder = await storage.setCountdownReminder(countdownId, dbUser.id);
      res.json(reminder);
    } catch (error) {
      console.error("Error setting reminder:", error);
      res.status(500).json({ error: "Failed to set reminder" });
    }
  });

  // ============================================
  // ADD YOURS CHAINS ROUTES
  // ============================================
  app.post("/api/add-yours-chains", async (req, res) => {
    try {
      const { creatorId, prompt, emoji } = req.body;
      const chain = await storage.createAddYoursChain(creatorId, prompt, emoji);
      res.json(chain);
    } catch (error) {
      console.error("Error creating chain:", error);
      res.status(500).json({ error: "Failed to create chain" });
    }
  });

  app.get("/api/add-yours-chains/trending", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const chains = await storage.getTrendingChains(limit);
      res.json(chains);
    } catch (error) {
      console.error("Error fetching trending chains:", error);
      res.status(500).json({ error: "Failed to fetch trending chains" });
    }
  });

  app.post("/api/add-yours-chains/:chainId/participate", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const chainId = parseInt(req.params.chainId);
      const { storyId } = req.body;
      const participation = await storage.participateInChain(chainId, dbUser.id, storyId);
      res.json(participation);
    } catch (error) {
      console.error("Error participating in chain:", error);
      res.status(500).json({ error: "Failed to participate in chain" });
    }
  });

  app.get("/api/add-yours-chains/:chainId/participations", async (req, res) => {
    try {
      const chainId = parseInt(req.params.chainId);
      const participations = await storage.getChainParticipations(chainId);
      res.json(participations);
    } catch (error) {
      console.error("Error fetching participations:", error);
      res.status(500).json({ error: "Failed to fetch participations" });
    }
  });

  // ============================================
  // STORY LINKS ROUTES
  // ============================================
  app.post("/api/story-links", async (req, res) => {
    try {
      const { storyId, url, title } = req.body;
      const link = await storage.createStoryLink(storyId, url, title);
      res.json(link);
    } catch (error) {
      console.error("Error creating story link:", error);
      res.status(500).json({ error: "Failed to create story link" });
    }
  });

  app.post("/api/story-links/:linkId/click", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const linkId = parseInt(req.params.linkId);
      await storage.trackLinkClick(linkId, dbUser.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error tracking link click:", error);
      res.status(500).json({ error: "Failed to track link click" });
    }
  });

  // ============================================
  // SCHEDULED STORIES ROUTES
  // ============================================
  app.get("/api/users/:userId/scheduled-stories", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const scheduledStories = await storage.getScheduledStories(userId);
      res.json(scheduledStories);
    } catch (error) {
      console.error("Error fetching scheduled stories:", error);
      res.status(500).json({ error: "Failed to fetch scheduled stories" });
    }
  });

  app.post("/api/scheduled-stories", async (req, res) => {
    try {
      const scheduled = await storage.createScheduledStory(req.body);
      res.json(scheduled);
    } catch (error) {
      console.error("Error creating scheduled story:", error);
      res.status(500).json({ error: "Failed to create scheduled story" });
    }
  });

  app.delete("/api/scheduled-stories/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.cancelScheduledStory(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error cancelling scheduled story:", error);
      res.status(500).json({ error: "Failed to cancel scheduled story" });
    }
  });

  // ============================================
  // STORY ARCHIVE ROUTES
  // ============================================
  app.get("/api/users/:userId/story-archive", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const archive = await storage.getStoryArchive(userId);
      res.json(archive);
    } catch (error) {
      console.error("Error fetching story archive:", error);
      res.status(500).json({ error: "Failed to fetch story archive" });
    }
  });

  // ============================================
  // GIF SEARCH (GIPHY PROXY)
  // ============================================
  app.get("/api/gifs/search", async (req, res) => {
    try {
      const query = req.query.q as string;
      const limit = parseInt(req.query.limit as string) || 25;
      const offset = parseInt(req.query.offset as string) || 0;
      
      // Use GIPHY API - in production, use process.env.GIPHY_API_KEY
      // For demo, we use the public beta key
      const apiKey = process.env.GIPHY_API_KEY || 'dc6zaTOxFJmzC';
      const response = await fetch(
        `https://api.giphy.com/v1/gifs/search?api_key=${apiKey}&q=${encodeURIComponent(query)}&limit=${limit}&offset=${offset}&rating=pg-13`
      );
      const data = await response.json();
      
      // Transform to simpler format
      const gifs = data.data?.map((gif: any) => ({
        id: gif.id,
        title: gif.title,
        url: gif.images.fixed_height.url,
        previewUrl: gif.images.fixed_height_small.url,
        width: parseInt(gif.images.fixed_height.width),
        height: parseInt(gif.images.fixed_height.height),
      })) || [];
      
      res.json({ gifs, pagination: data.pagination });
    } catch (error) {
      console.error("Error searching GIFs:", error);
      res.status(500).json({ error: "Failed to search GIFs" });
    }
  });

  app.get("/api/gifs/trending", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 25;
      
      const apiKey = process.env.GIPHY_API_KEY || 'dc6zaTOxFJmzC';
      const response = await fetch(
        `https://api.giphy.com/v1/gifs/trending?api_key=${apiKey}&limit=${limit}&rating=pg-13`
      );
      const data = await response.json();
      
      const gifs = data.data?.map((gif: any) => ({
        id: gif.id,
        title: gif.title,
        url: gif.images.fixed_height.url,
        previewUrl: gif.images.fixed_height_small.url,
        width: parseInt(gif.images.fixed_height.width),
        height: parseInt(gif.images.fixed_height.height),
      })) || [];
      
      res.json({ gifs });
    } catch (error) {
      console.error("Error fetching trending GIFs:", error);
      res.status(500).json({ error: "Failed to fetch trending GIFs" });
    }
  });

  // ============================================
  // STORY MUSIC TRACKS
  // ============================================
  app.get("/api/story-music/search", async (req, res) => {
    try {
      const query = req.query.q as string;
      const tracks = await storage.searchMusicTracks(query);
      res.json(tracks);
    } catch (error) {
      console.error("Error searching music:", error);
      res.status(500).json({ error: "Failed to search music" });
    }
  });

  app.get("/api/story-music/popular", async (req, res) => {
    try {
      const tracks = await storage.getPopularMusicTracks();
      res.json(tracks);
    } catch (error) {
      console.error("Error fetching popular music:", error);
      res.status(500).json({ error: "Failed to fetch popular music" });
    }
  });

  // ============================================
  // AR EFFECTS
  // ============================================
  app.get("/api/story-effects", async (req, res) => {
    try {
      const category = req.query.category as string | undefined;
      const effects = await storage.getStoryArEffects(category);
      res.json(effects);
    } catch (error) {
      console.error("Error fetching AR effects:", error);
      res.status(500).json({ error: "Failed to fetch AR effects" });
    }
  });

  // ============================================
  // STORY REPLIES INBOX
  // ============================================
  app.get("/api/users/:userId/story-replies", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const replies = await storage.getStoryRepliesInbox(userId);
      res.json(replies);
    } catch (error) {
      console.error("Error fetching story replies:", error);
      res.status(500).json({ error: "Failed to fetch story replies" });
    }
  });

  app.post("/api/story-replies/:id/read", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.markStoryReplyRead(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking reply as read:", error);
      res.status(500).json({ error: "Failed to mark reply as read" });
    }
  });

  // ============================================
  // LIVE STREAMS ROUTES
  // ============================================
  app.get("/api/live-streams", async (req, res) => {
    try {
      const status = req.query.status as string | undefined;
      const streams = await storage.getLiveStreams(status);
      res.json(streams);
    } catch (error) {
      console.error("Error fetching live streams:", error);
      res.status(500).json({ error: "Failed to fetch live streams" });
    }
  });

  app.get("/api/live-streams/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const stream = await storage.getLiveStream(id);
      if (!stream) {
        return res.status(404).json({ error: "Live stream not found" });
      }
      res.json(stream);
    } catch (error) {
      console.error("Error fetching live stream:", error);
      res.status(500).json({ error: "Failed to fetch live stream" });
    }
  });

  app.post("/api/live-streams", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { title, description, thumbnailUrl, category, scheduledAt, requiredTier } = req.body;
      const streamKey = `stream_${dbUser.id}_${Date.now()}_${Math.random().toString(36).substring(7)}`;
      
      const stream = await storage.createLiveStream({
        userId: dbUser.id,
        title,
        description,
        thumbnailUrl,
        streamKey,
        category,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
        requiredTier: requiredTier || 'premium'
      });
      res.json(stream);
    } catch (error) {
      console.error("Error creating live stream:", error);
      res.status(500).json({ error: "Failed to create live stream" });
    }
  });

  app.post("/api/live-streams/:id/start", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const stream = await storage.startLiveStream(id);
      res.json(stream);
    } catch (error) {
      console.error("Error starting live stream:", error);
      res.status(500).json({ error: "Failed to start live stream" });
    }
  });

  app.post("/api/live-streams/:id/end", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const stream = await storage.endLiveStream(id);
      res.json(stream);
    } catch (error) {
      console.error("Error ending live stream:", error);
      res.status(500).json({ error: "Failed to end live stream" });
    }
  });

  app.post("/api/live-streams/:id/join", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const streamId = parseInt(req.params.id);
      await storage.joinLiveStream(streamId, dbUser.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error joining live stream:", error);
      res.status(500).json({ error: "Failed to join live stream" });
    }
  });

  app.post("/api/live-streams/:id/leave", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const streamId = parseInt(req.params.id);
      await storage.leaveLiveStream(streamId, dbUser.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error leaving live stream:", error);
      res.status(500).json({ error: "Failed to leave live stream" });
    }
  });

  app.get("/api/live-streams/:id/chat", async (req, res) => {
    try {
      const streamId = parseInt(req.params.id);
      const limit = parseInt(req.query.limit as string) || 100;
      const messages = await storage.getLiveStreamChat(streamId, limit);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching live stream chat:", error);
      res.status(500).json({ error: "Failed to fetch chat messages" });
    }
  });

  app.post("/api/live-streams/:id/chat", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const streamId = parseInt(req.params.id);
      const { message, giftAmount } = req.body;
      const chatMessage = await storage.sendLiveStreamChat({
        streamId,
        userId: dbUser.id,
        message,
        giftAmount
      });
      res.json(chatMessage);
    } catch (error) {
      console.error("Error sending chat message:", error);
      res.status(500).json({ error: "Failed to send chat message" });
    }
  });

  // ============================================
  // AI RECOMMENDATIONS ROUTES
  // ============================================
  app.get("/api/users/:userId/preferences", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const preferences = await storage.getUserPreferences(userId);
      res.json(preferences || {});
    } catch (error) {
      console.error("Error fetching preferences:", error);
      res.status(500).json({ error: "Failed to fetch preferences" });
    }
  });

  app.put("/api/users/:userId/preferences", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const prefs = req.body;
      const updated = await storage.updateUserPreferences(userId, prefs);
      res.json(updated);
    } catch (error) {
      console.error("Error updating preferences:", error);
      res.status(500).json({ error: "Failed to update preferences" });
    }
  });

  app.post("/api/interactions", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { targetType, targetId, interactionType, weight, metadata } = req.body;
      const interaction = await storage.recordInteraction({
        userId: dbUser.id,
        targetType,
        targetId,
        interactionType,
        weight,
        metadata
      });
      res.json(interaction);
    } catch (error) {
      console.error("Error recording interaction:", error);
      res.status(500).json({ error: "Failed to record interaction" });
    }
  });

  app.get("/api/users/:userId/recommendations", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const type = req.query.type as string | undefined;
      const recommendations = await storage.getRecommendations(userId, type);
      res.json(recommendations);
    } catch (error) {
      console.error("Error fetching recommendations:", error);
      res.status(500).json({ error: "Failed to fetch recommendations" });
    }
  });

  app.post("/api/users/:userId/recommendations/generate", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const recommendations = await storage.generateRecommendations(userId);
      res.json(recommendations);
    } catch (error) {
      console.error("Error generating recommendations:", error);
      res.status(500).json({ error: "Failed to generate recommendations" });
    }
  });

  // ============================================
  // CREATOR MONETIZATION ROUTES
  // ============================================
  app.get("/api/creators/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const profile = await storage.getCreatorProfile(userId);
      res.json(profile || null);
    } catch (error) {
      console.error("Error fetching creator profile:", error);
      res.status(500).json({ error: "Failed to fetch creator profile" });
    }
  });

  app.post("/api/creators", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { displayName, bio, tipEnabled, minimumTip, subscriptionEnabled, subscriptionPrice } = req.body;
      const profile = await storage.createCreatorProfile({
        userId: dbUser.id,
        displayName,
        bio,
        tipEnabled,
        minimumTip,
        subscriptionEnabled,
        subscriptionPrice
      });
      res.json(profile);
    } catch (error) {
      console.error("Error creating creator profile:", error);
      res.status(500).json({ error: "Failed to create creator profile" });
    }
  });

  app.put("/api/creators/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const updates = req.body;
      const profile = await storage.updateCreatorProfile(userId, updates);
      res.json(profile);
    } catch (error) {
      console.error("Error updating creator profile:", error);
      res.status(500).json({ error: "Failed to update creator profile" });
    }
  });

  app.post("/api/creators/:creatorId/subscribe", async (req, res) => {
    try {
      const creatorId = parseInt(req.params.creatorId);
      const { subscriberId } = req.body;
      const subscription = await storage.subscribeToCreator(creatorId, subscriberId);
      res.json(subscription);
    } catch (error) {
      console.error("Error subscribing to creator:", error);
      res.status(500).json({ error: "Failed to subscribe to creator" });
    }
  });

  app.post("/api/creators/:creatorId/unsubscribe", async (req, res) => {
    try {
      const creatorId = parseInt(req.params.creatorId);
      const { subscriberId } = req.body;
      await storage.unsubscribeFromCreator(creatorId, subscriberId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error unsubscribing from creator:", error);
      res.status(500).json({ error: "Failed to unsubscribe from creator" });
    }
  });

  app.get("/api/creators/:creatorId/is-subscribed", async (req, res) => {
    try {
      const creatorId = parseInt(req.params.creatorId);
      const subscriberId = parseInt(req.query.subscriberId as string);
      const isSubscribed = await storage.isSubscribedToCreator(creatorId, subscriberId);
      res.json({ isSubscribed });
    } catch (error) {
      console.error("Error checking subscription:", error);
      res.status(500).json({ error: "Failed to check subscription status" });
    }
  });

  app.post("/api/creators/:creatorId/tip", async (req, res) => {
    try {
      const creatorId = parseInt(req.params.creatorId);
      const { tipperId, amount, message, postId, streamId } = req.body;
      const platformFee = amount * 0.15;
      const creatorPayout = amount - platformFee;
      
      const tip = await storage.tipCreator({
        creatorId,
        tipperId,
        amount,
        platformFee,
        creatorPayout,
        message,
        postId,
        streamId
      });
      res.json(tip);
    } catch (error) {
      console.error("Error tipping creator:", error);
      res.status(500).json({ error: "Failed to tip creator" });
    }
  });

  app.get("/api/creators/:creatorId/tips", async (req, res) => {
    try {
      const creatorId = parseInt(req.params.creatorId);
      const tips = await storage.getCreatorTips(creatorId);
      res.json(tips);
    } catch (error) {
      console.error("Error fetching tips:", error);
      res.status(500).json({ error: "Failed to fetch tips" });
    }
  });

  app.get("/api/creators/:creatorId/content", async (req, res) => {
    try {
      const creatorId = parseInt(req.params.creatorId);
      const content = await storage.getPaidContent(creatorId);
      res.json(content);
    } catch (error) {
      console.error("Error fetching paid content:", error);
      res.status(500).json({ error: "Failed to fetch paid content" });
    }
  });

  app.post("/api/creators/:creatorId/content", async (req, res) => {
    try {
      const creatorId = parseInt(req.params.creatorId);
      const { title, description, previewUrl, contentUrl, contentType, price, subscriberPrice } = req.body;
      const content = await storage.createPaidContent({
        creatorId,
        title,
        description,
        previewUrl,
        contentUrl,
        contentType,
        price,
        subscriberPrice
      });
      res.json(content);
    } catch (error) {
      console.error("Error creating paid content:", error);
      res.status(500).json({ error: "Failed to create paid content" });
    }
  });

  app.post("/api/content/:contentId/purchase", async (req, res) => {
    try {
      const contentId = parseInt(req.params.contentId);
      const { buyerId, amount } = req.body;
      const platformFee = amount * 0.15;
      const creatorPayout = amount - platformFee;
      
      const purchase = await storage.purchaseContent({
        contentId,
        buyerId,
        amount,
        platformFee,
        creatorPayout
      });
      res.json(purchase);
    } catch (error) {
      console.error("Error purchasing content:", error);
      res.status(500).json({ error: "Failed to purchase content" });
    }
  });

  app.get("/api/content/:contentId/purchased", async (req, res) => {
    try {
      const contentId = parseInt(req.params.contentId);
      const userId = parseInt(req.query.userId as string);
      const hasPurchased = await storage.hasUserPurchasedContent(userId, contentId);
      res.json({ hasPurchased });
    } catch (error) {
      console.error("Error checking purchase:", error);
      res.status(500).json({ error: "Failed to check purchase status" });
    }
  });

  // ============================================
  // USER FOLLOWS ROUTES
  // ============================================
  app.post("/api/users/:userId/follow", async (req, res) => {
    try {
      const followingId = parseInt(req.params.userId);
      const { followerId } = req.body;
      const follow = await storage.followUser(followerId, followingId);
      res.json(follow);
    } catch (error) {
      console.error("Error following user:", error);
      res.status(500).json({ error: "Failed to follow user" });
    }
  });

  app.post("/api/users/:userId/unfollow", async (req, res) => {
    try {
      const followingId = parseInt(req.params.userId);
      const { followerId } = req.body;
      await storage.unfollowUser(followerId, followingId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error unfollowing user:", error);
      res.status(500).json({ error: "Failed to unfollow user" });
    }
  });

  app.get("/api/users/:userId/is-following", async (req, res) => {
    try {
      const followingId = parseInt(req.params.userId);
      const followerId = parseInt(req.query.followerId as string);
      const isFollowing = await storage.isFollowingUser(followerId, followingId);
      res.json({ isFollowing });
    } catch (error) {
      console.error("Error checking follow status:", error);
      res.status(500).json({ error: "Failed to check follow status" });
    }
  });

  app.get("/api/users/:userId/followers", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const followers = await storage.getFollowers(userId);
      res.json(followers);
    } catch (error) {
      console.error("Error fetching followers:", error);
      res.status(500).json({ error: "Failed to fetch followers" });
    }
  });

  app.get("/api/users/:userId/following", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const following = await storage.getFollowing(userId);
      res.json(following);
    } catch (error) {
      console.error("Error fetching following:", error);
      res.status(500).json({ error: "Failed to fetch following" });
    }
  });

  // ============================================
  // ADMIN DASHBOARD ROUTES
  // ============================================

  // Admin Security Dashboard - Protected with auth + admin middleware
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
  app.get("/api/admin/stats", async (req, res) => {
    try {
      const stats = await storage.getAdminStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ error: "Failed to fetch admin stats" });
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
  app.post("/api/profile/:userId/highlights", async (req, res) => {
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
  app.patch("/api/profile/highlights/:id", async (req, res) => {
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
  app.delete("/api/profile/highlights/:id", async (req, res) => {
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
  app.get("/api/admin/profiles/stats", async (req, res) => {
    try {
      const stats = await storage.getProfileDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error getting profile dashboard stats:", error);
      res.status(500).json({ error: "Failed to get profile dashboard stats" });
    }
  });

  // Admin - Get profile analytics by date range
  app.get("/api/admin/profiles/analytics", async (req, res) => {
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
  app.get("/api/admin/users", async (req, res) => {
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
  app.get("/api/admin/transactions", async (req, res) => {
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
  app.get("/api/admin/venues", async (req, res) => {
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
  app.post("/api/admin/venues", async (req, res) => {
    try {
      const venue = await storage.createVenue(req.body);
      res.json(venue);
    } catch (error) {
      console.error("Error creating venue:", error);
      res.status(500).json({ error: "Failed to create venue" });
    }
  });

  app.patch("/api/admin/venues/:id", async (req, res) => {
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
  app.get("/api/admin/ad-placements", async (req, res) => {
    try {
      const placements = await storage.getAdPlacements();
      res.json(placements);
    } catch (error) {
      console.error("Error fetching ad placements:", error);
      res.status(500).json({ error: "Failed to fetch ad placements" });
    }
  });

  app.post("/api/admin/ad-placements", async (req, res) => {
    try {
      const placement = await storage.createAdPlacement(req.body);
      res.json(placement);
    } catch (error) {
      console.error("Error creating ad placement:", error);
      res.status(500).json({ error: "Failed to create ad placement" });
    }
  });

  app.patch("/api/admin/ad-placements/:id", async (req, res) => {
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
  app.get("/api/admin/ad-bookings", async (req, res) => {
    try {
      const status = req.query.status as string;
      const bookings = await storage.getAdSlotBookings(status);
      res.json(bookings);
    } catch (error) {
      console.error("Error fetching ad bookings:", error);
      res.status(500).json({ error: "Failed to fetch ad bookings" });
    }
  });

  app.post("/api/admin/ad-bookings", async (req, res) => {
    try {
      const booking = await storage.createAdSlotBooking(req.body);
      res.json(booking);
    } catch (error) {
      console.error("Error creating ad booking:", error);
      res.status(500).json({ error: "Failed to create ad booking" });
    }
  });

  app.patch("/api/admin/ad-bookings/:id", async (req, res) => {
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
  app.get("/api/admin/payouts", async (req, res) => {
    try {
      const status = req.query.status as string;
      const payouts = await storage.getVenuePayouts(undefined, status);
      res.json(payouts);
    } catch (error) {
      console.error("Error fetching payouts:", error);
      res.status(500).json({ error: "Failed to fetch payouts" });
    }
  });

  app.post("/api/admin/payouts", async (req, res) => {
    try {
      const payout = await storage.createVenuePayout(req.body);
      res.json(payout);
    } catch (error) {
      console.error("Error creating payout:", error);
      res.status(500).json({ error: "Failed to create payout" });
    }
  });

  app.patch("/api/admin/payouts/:id", async (req, res) => {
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
  app.get("/api/admin/metrics", async (req, res) => {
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
  app.get("/api/admin/shot-analytics", async (req, res) => {
    try {
      const analytics = await storage.getShotAnalytics();
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching shot analytics:", error);
      res.status(500).json({ error: "Failed to fetch analytics" });
    }
  });

  app.post("/api/admin/tequilas", async (req, res) => {
    try {
      const tequila = await storage.createTequila(req.body);
      res.json(tequila);
    } catch (error) {
      console.error("Error creating tequila:", error);
      res.status(500).json({ error: "Failed to create tequila" });
    }
  });

  app.patch("/api/admin/tequilas/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const tequila = await storage.updateTequila(id, req.body);
      res.json(tequila);
    } catch (error) {
      console.error("Error updating tequila:", error);
      res.status(500).json({ error: "Failed to update tequila" });
    }
  });

  app.delete("/api/admin/tequilas/:id", async (req, res) => {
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
  app.post("/api/admin/brands", async (req, res) => {
    try {
      const brand = await storage.createBrand(req.body);
      res.json(brand);
    } catch (error) {
      console.error("Error creating brand:", error);
      res.status(500).json({ error: "Failed to create brand" });
    }
  });

  app.patch("/api/admin/brands/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const brand = await storage.updateBrand(id, req.body);
      res.json(brand);
    } catch (error) {
      console.error("Error updating brand:", error);
      res.status(500).json({ error: "Failed to update brand" });
    }
  });

  app.delete("/api/admin/brands/:id", async (req, res) => {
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
  app.post("/api/admin/distilleries", async (req, res) => {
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

  app.patch("/api/admin/distilleries/:id", async (req, res) => {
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

  // ==========================================
  // STRIPE PAYMENT ROUTES
  // ==========================================
  
  // Get Stripe publishable key for frontend
  app.get("/api/stripe/publishable-key", async (req, res) => {
    try {
      const { getStripePublishableKey } = await import('./stripeClient');
      const publishableKey = await getStripePublishableKey();
      res.json({ publishableKey });
    } catch (error) {
      console.error("Error getting Stripe key:", error);
      res.status(500).json({ error: "Failed to get Stripe configuration" });
    }
  });

  // Get subscription products and prices
  app.get("/api/stripe/products", async (req, res) => {
    try {
      const { stripeService } = await import('./stripeService');
      const products = await stripeService.getProductsWithPrices();
      res.json({ products });
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ error: "Failed to fetch products" });
    }
  });

  // Create subscription checkout session
  app.post("/api/stripe/create-subscription-checkout", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { priceId, tier } = req.body;
      const userId = dbUser.id;
      if (!priceId) {
        return res.status(400).json({ error: "Missing priceId" });
      }

      const { stripeService } = await import('./stripeService');
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Get or create Stripe customer
      let customerId = user.stripeCustomerId;
      if (!customerId) {
        const customer = await stripeService.createCustomer(
          user.email || `user${userId}@tequilahighclub.com`,
          userId,
          user.displayName || user.username
        );
        customerId = customer.id;
        
        // Update user with Stripe customer ID
        await db.update(users).set({ stripeCustomerId: customerId }).where(eq(users.id, userId));
      }

      const baseUrl = `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}`;
      const session = await stripeService.createSubscriptionCheckout(
        customerId,
        priceId,
        `${baseUrl}/subscription/success?session_id={CHECKOUT_SESSION_ID}`,
        `${baseUrl}/subscription`,
        { userId: String(userId), tier: tier || 'premium' }
      );

      res.json({ url: session.url, sessionId: session.id });
    } catch (error) {
      console.error("Error creating checkout session:", error);
      res.status(500).json({ error: "Failed to create checkout session" });
    }
  });

  // Create one-time payment checkout (shot gifts, etc.)
  app.post("/api/stripe/create-payment-checkout", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { priceId, type, metadata } = req.body;
      const userId = dbUser.id;
      
      const { stripeService } = await import('./stripeService');
      let customerId = null;
      
      {
        const user = await storage.getUser(userId);
        if (user) {
          customerId = user.stripeCustomerId;
          if (!customerId) {
            const customer = await stripeService.createCustomer(
              user.email || `user${userId}@tequilahighclub.com`,
              userId,
              user.displayName || user.username
            );
            customerId = customer.id;
            await db.update(users).set({ stripeCustomerId: customerId }).where(eq(users.id, userId));
          }
        }
      }

      const baseUrl = `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}`;
      const session = await stripeService.createPaymentCheckout(
        customerId,
        priceId,
        `${baseUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}&type=${type || 'payment'}`,
        `${baseUrl}/payment/cancel`,
        { ...metadata, type: type || 'payment' }
      );

      res.json({ url: session.url, sessionId: session.id });
    } catch (error) {
      console.error("Error creating payment checkout:", error);
      res.status(500).json({ error: "Failed to create payment checkout" });
    }
  });

  // Create customer portal session for managing subscription
  app.post("/api/stripe/customer-portal", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const userId = dbUser.id;

      const user = await storage.getUser(userId);
      if (!user || !user.stripeCustomerId) {
        return res.status(404).json({ error: "No subscription found" });
      }

      const { stripeService } = await import('./stripeService');
      const baseUrl = `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}`;
      const session = await stripeService.createCustomerPortalSession(
        user.stripeCustomerId,
        `${baseUrl}/profile`
      );

      res.json({ url: session.url });
    } catch (error) {
      console.error("Error creating portal session:", error);
      res.status(500).json({ error: "Failed to create portal session" });
    }
  });

  // Get user subscription status
  app.get("/api/stripe/subscription/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      let subscription = null;
      if (user.stripeSubscriptionId) {
        const { stripeService } = await import('./stripeService');
        subscription = await stripeService.getSubscription(user.stripeSubscriptionId);
      }

      res.json({
        tier: user.subscriptionTier,
        subscriptionId: user.stripeSubscriptionId,
        customerId: user.stripeCustomerId,
        subscription
      });
    } catch (error) {
      console.error("Error fetching subscription:", error);
      res.status(500).json({ error: "Failed to fetch subscription" });
    }
  });

  // Admin - Get payment analytics
  app.get("/api/admin/payments/analytics", async (req, res) => {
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
  app.get("/api/admin/payments/recent", async (req, res) => {
    try {
      const { stripeService } = await import('./stripeService');
      const payments = await stripeService.getPaymentIntents(50);
      res.json({ payments });
    } catch (error) {
      console.error("Error fetching payments:", error);
      res.status(500).json({ error: "Failed to fetch payments" });
    }
  });

  // ==========================================
  // IN-APP PURCHASE ROUTES (iOS & Android)
  // ==========================================

  // Verify Apple App Store receipt
  app.post("/api/iap/verify-apple", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { receiptData } = req.body;
      if (!receiptData) {
        return res.status(400).json({ error: "Missing receiptData" });
      }

      const { iapService } = await import('./iapService');
      const result = await iapService.verifyAppleReceipt(receiptData, dbUser.id);
      res.json(result);
    } catch (error) {
      console.error("Error verifying Apple receipt:", error);
      res.status(500).json({ error: "Failed to verify receipt" });
    }
  });

  // Verify Google Play purchase
  app.post("/api/iap/verify-google", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const { purchaseToken, productId } = req.body;
      if (!purchaseToken || !productId) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const { iapService } = await import('./iapService');
      const result = await iapService.verifyGooglePlayPurchase(purchaseToken, productId, dbUser.id);
      res.json(result);
    } catch (error) {
      console.error("Error verifying Google Play purchase:", error);
      res.status(500).json({ error: "Failed to verify purchase" });
    }
  });

  // Get user subscription status (all platforms)
  app.get("/api/subscription/status/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { iapService } = await import('./iapService');
      const status = await iapService.getUserSubscriptionStatus(userId);
      res.json(status);
    } catch (error) {
      console.error("Error getting subscription status:", error);
      res.status(500).json({ error: "Failed to get subscription status" });
    }
  });

  // Admin - Get comprehensive subscription analytics
  app.get("/api/admin/subscriptions/analytics", async (req, res) => {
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
  app.get("/api/admin/subscriptions", async (req, res) => {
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
  app.get("/api/admin/b2b-payments", async (req, res) => {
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
  app.get("/api/admin/venue-payouts", async (req, res) => {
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
  app.get("/api/admin/payments/dashboard", async (req, res) => {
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

  // Venue Connect onboarding
  app.post("/api/stripe/venue-onboarding", async (req, res) => {
    try {
      const { venueId, email, venueName } = req.body;
      if (!venueId || !email) {
        return res.status(400).json({ error: "Missing venueId or email" });
      }

      const { stripeService } = await import('./stripeService');
      const account = await stripeService.createConnectAccount(email, venueId, venueName);
      
      // Save account ID to venue
      await db.update(venues).set({ stripeAccountId: account.id }).where(eq(venues.id, venueId));

      const baseUrl = `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}`;
      const accountLink = await stripeService.createAccountLink(
        account.id,
        `${baseUrl}/venue-dashboard?refresh=true`,
        `${baseUrl}/venue-dashboard?success=true`
      );

      res.json({ url: accountLink.url, accountId: account.id });
    } catch (error) {
      console.error("Error creating venue onboarding:", error);
      res.status(500).json({ error: "Failed to create onboarding" });
    }
  });

  // Admin - Event Management
  app.post("/api/admin/events", async (req, res) => {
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

  app.patch("/api/admin/events/:id", async (req, res) => {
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

  app.delete("/api/admin/events/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(events).where(eq(events.id, id));
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting event:", error);
      res.status(500).json({ error: "Failed to delete event" });
    }
  });

  // ============================================
  // SEND A SHOT PAYMENT ROUTES
  // ============================================

  // Create shot purchase (with Stripe checkout) - supports multi-item cart
  app.post("/api/shots/purchase", async (req, res) => {
    try {
      const { recipientId, venueId, message, items, occasion, tipAmount, idempotencyKey } = req.body;
      
      const dbUser = await getDbUser(req);
      if (!dbUser) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const senderId = dbUser.id;
      
      // DB-backed rate limit: max 5 purchases per minute per user
      const rateLimitOk = await checkDbRateLimit(`purchase:${senderId}`, 5, 60000);
      if (!rateLimitOk) {
        return res.status(429).json({ error: "Too many purchases. Please wait a moment." });
      }
      
      if (!recipientId || !venueId || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      
      if (items.length > 20) {
        return res.status(400).json({ error: "Maximum 20 items per order" });
      }
      
      if (senderId === recipientId) {
        return res.status(400).json({ error: "Cannot send a shot to yourself" });
      }
      
      // Validate recipient exists
      const recipient = await storage.getUser(recipientId);
      if (!recipient) {
        return res.status(400).json({ error: "Recipient not found" });
      }
      
      // Idempotency: check if this request was already processed
      if (idempotencyKey) {
        const existingResult = await db.execute(sql`
          SELECT id, redemption_code, stripe_payment_intent_id, status
          FROM shot_gifts
          WHERE idempotency_key = ${idempotencyKey} AND sender_id = ${senderId}
          LIMIT 1
        `);
        if (existingResult.rows.length > 0) {
          const existing = existingResult.rows[0];
          return res.json({
            shotGiftId: existing.id,
            redemptionCode: existing.redemption_code,
            duplicate: true,
            status: existing.status,
          });
        }
      }
      
      let subtotal = 0;
      for (const item of items) {
        if (!item.name || !item.category || !item.unitPrice || !item.quantity) {
          return res.status(400).json({ error: "Each item must have name, category, unitPrice, and quantity" });
        }
        if (item.unitPrice <= 0 || item.quantity <= 0 || item.quantity > 100) {
          return res.status(400).json({ error: "Invalid price or quantity" });
        }
        subtotal += item.unitPrice * item.quantity;
      }
      
      const validOccasions = ['birthday', 'celebration', 'congrats', 'thank-you', 'just-because'];
      const sanitizedOccasion = occasion && validOccasions.includes(occasion) ? occasion : null;
      const sanitizedTip = tipAmount && !isNaN(parseFloat(tipAmount)) && parseFloat(tipAmount) >= 0 ? parseFloat(tipAmount) : 0;
      
      let totalAmount = parseFloat((subtotal + sanitizedTip).toFixed(2));
      
      if (totalAmount > 10000) {
        return res.status(400).json({ error: "Order total cannot exceed $10,000" });
      }
      
      const venue = await storage.getVenue(venueId);
      if (!venue || !venue.isActive) {
        return res.status(400).json({ error: "Invalid or inactive venue" });
      }
      
      // Server-side price validation: fetch venue menu items from DB
      const venueMenuResult = await db.execute(sql`
        SELECT * FROM venue_menu_items WHERE venue_id = ${venueId} AND is_available = true
      `);
      const venueMenuRows = venueMenuResult.rows;
      
      if (venueMenuRows.length > 0) {
        subtotal = 0;
        for (const item of items) {
          const menuMatch = venueMenuRows.find((m: any) =>
            (m.custom_name || '').toLowerCase() === (item.name || '').toLowerCase() &&
            (m.category || '').toLowerCase() === (item.category || '').toLowerCase()
          );
          if (!menuMatch) {
            return res.status(400).json({ error: "Item not available at this venue" });
          }
          item.unitPrice = parseFloat(menuMatch.price as string);
          subtotal += item.unitPrice * item.quantity;
        }
        totalAmount = parseFloat((subtotal + sanitizedTip).toFixed(2));
      }
      
      // Check venue hours (handles overnight hours like 8pm-2am)
      if (venue.openingHours) {
        const now = new Date();
        const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const today = dayNames[now.getDay()];
        const hours = venue.openingHours as Record<string, any>;
        const todayHours = hours[today];
        if (todayHours && todayHours.closed === true) {
          return res.status(400).json({ error: "This venue is currently closed. Try again during business hours." });
        }
        if (todayHours && todayHours.open && todayHours.close) {
          const currentTime = now.getHours() * 100 + now.getMinutes();
          const openTime = parseInt(todayHours.open.replace(':', ''));
          const closeTime = parseInt(todayHours.close.replace(':', ''));
          
          let isOpen: boolean;
          if (closeTime > openTime) {
            isOpen = currentTime >= openTime && currentTime <= closeTime;
          } else {
            isOpen = currentTime >= openTime || currentTime <= closeTime;
          }
          
          if (!isOpen) {
            return res.status(400).json({ error: `This venue is open ${todayHours.open} - ${todayHours.close}. Try again during business hours.` });
          }
        }
      }
      
      // Revenue split: 70% venue, 30% platform (on subtotal, not tip)
      const platformFee = parseFloat((subtotal * 0.30).toFixed(2));
      const venuePayout = parseFloat((subtotal - platformFee + sanitizedTip).toFixed(2));
      const redemptionCode = `THC-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 90);
      
      const currency = (venue as any).currency || 'usd';
      
      const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

      if (stripeSecretKey) {
        // STRIPE MODE: Create gift in 'pending_payment' status, only activate after webhook confirms payment
        const shotGift = await storage.createShotGift({
          senderId,
          recipientId,
          venueId,
          message,
          occasion: sanitizedOccasion,
          tipAmount: sanitizedTip.toString(),
          amount: totalAmount.toString(),
          platformFee: platformFee.toString(),
          venuePayout: venuePayout.toString(),
          expiresAt,
        });
        
        await storage.updateShotGift(shotGift.id, {
          redemptionCode,
          status: 'pending_payment',
          ...(idempotencyKey ? {} : {}),
        });
        
        // Store idempotency key if provided
        if (idempotencyKey) {
          await db.execute(sql`
            UPDATE shot_gifts SET idempotency_key = ${idempotencyKey} WHERE id = ${shotGift.id}
          `);
        }
        
        const giftItems = await storage.createShotGiftItems(
          items.map((item: any) => ({
            shotGiftId: shotGift.id,
            itemName: item.name,
            itemCategory: item.category,
            quantity: item.quantity,
            unitPrice: item.unitPrice.toString(),
            totalPrice: (item.unitPrice * item.quantity).toString(),
            description: item.description || null,
          }))
        );
        
        const Stripe = (await import('stripe')).default;
        const stripe = new Stripe(stripeSecretKey);
        
        const lineItems: any[] = items.map((item: any) => ({
          price_data: {
            currency,
            product_data: {
              name: item.name,
              description: item.description || `${item.category} gift`,
            },
            unit_amount: Math.round(item.unitPrice * 100),
          },
          quantity: item.quantity,
        }));
        
        if (sanitizedTip > 0) {
          lineItems.push({
            price_data: {
              currency,
              product_data: {
                name: 'Tip',
                description: 'Gratuity for bartender',
              },
              unit_amount: Math.round(sanitizedTip * 100),
            },
            quantity: 1,
          });
        }
        
        const session = await stripe.checkout.sessions.create({
          payment_method_types: ['card'],
          line_items: lineItems,
          mode: 'payment',
          success_url: `${req.headers.origin || 'https://localhost:5000'}/checkout/success?session_id={CHECKOUT_SESSION_ID}&code=${redemptionCode}`,
          cancel_url: `${req.headers.origin || 'https://localhost:5000'}/checkout/cancelled?gift_id=${shotGift.id}`,
          metadata: {
            shotGiftId: shotGift.id.toString(),
            redemptionCode,
            senderId: senderId.toString(),
            recipientId: recipientId.toString(),
            venueId: venueId.toString(),
          },
        });
        
        await storage.updateShotGift(shotGift.id, { stripePaymentIntentId: session.id });
        
        await db.insert(paymentAuditLog).values({
          eventType: 'purchase_initiated',
          shotGiftId: shotGift.id,
          userId: senderId,
          amount: totalAmount.toString(),
          status: 'pending_payment',
          metadata: { venueId, recipientId, itemCount: items.length, sessionId: session.id },
        });
        
        res.json({ checkoutUrl: session.url, shotGiftId: shotGift.id, redemptionCode });
      } else {
        // NO STRIPE KEY: Demo/dev mode - create as 'pending_payment', NOT 'paid'
        const shotGift = await storage.createShotGift({
          senderId,
          recipientId,
          venueId,
          message,
          occasion: sanitizedOccasion,
          tipAmount: sanitizedTip.toString(),
          amount: totalAmount.toString(),
          platformFee: platformFee.toString(),
          venuePayout: venuePayout.toString(),
          expiresAt,
        });
        
        await storage.updateShotGift(shotGift.id, { redemptionCode, status: 'pending_payment' });
        
        if (idempotencyKey) {
          await db.execute(sql`
            UPDATE shot_gifts SET idempotency_key = ${idempotencyKey} WHERE id = ${shotGift.id}
          `);
        }
        
        const giftItems = await storage.createShotGiftItems(
          items.map((item: any) => ({
            shotGiftId: shotGift.id,
            itemName: item.name,
            itemCategory: item.category,
            quantity: item.quantity,
            unitPrice: item.unitPrice.toString(),
            totalPrice: (item.unitPrice * item.quantity).toString(),
            description: item.description || null,
          }))
        );
        
        res.json({
          shotGift,
          items: giftItems,
          redemptionCode,
          mode: 'demo',
          note: 'Gift created in pending_payment status. In production, Stripe webhook will activate it.',
        });
      }
    } catch (error) {
      console.error("Error purchasing shot:", error);
      res.status(500).json({ error: "Failed to process purchase" });
    }
  });
  
  // Shot gift payment confirmation via Stripe webhook (handled by main webhook in index.ts)
  // This endpoint is kept for backwards compatibility but defers to the centralized handler
  app.post("/api/webhooks/stripe", async (_req, res) => {
    res.status(200).json({ received: true, note: 'Use /api/stripe/webhook for verified webhooks' });
  });

  // Get user's sent shots (supports auth or explicit userId)
  app.get("/api/shots/sent/:userId?", async (req, res) => {
    try {
      let userId: number;
      if (req.params.userId) {
        userId = parseInt(req.params.userId);
      } else {
        const dbUser = await getDbUser(req);
        if (!dbUser) return res.status(401).json({ error: "Authentication required" });
        userId = dbUser.id;
      }
      const shots = await storage.getSentShots(userId);
      res.json(shots);
    } catch (error) {
      console.error("Error fetching sent shots:", error);
      res.status(500).json({ error: "Failed to fetch sent shots" });
    }
  });

  // Get user's received shots (supports auth or explicit userId)
  app.get("/api/shots/received/:userId?", async (req, res) => {
    try {
      let userId: number;
      if (req.params.userId) {
        userId = parseInt(req.params.userId);
      } else {
        const dbUser = await getDbUser(req);
        if (!dbUser) return res.status(401).json({ error: "Authentication required" });
        userId = dbUser.id;
      }
      const shots = await storage.getReceivedShots(userId);
      res.json(shots);
    } catch (error) {
      console.error("Error fetching received shots:", error);
      res.status(500).json({ error: "Failed to fetch received shots" });
    }
  });

  // Get shot gift status (for polling after Stripe redirect)
  app.get("/api/shots/:id/status", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const dbUser = await getDbUser(req);
      if (!dbUser) {
        return res.status(401).json({ error: "Authentication required" });
      }
      
      const shot = await storage.getShotGift(id);
      if (!shot) {
        return res.status(404).json({ error: "Shot gift not found" });
      }
      
      if (shot.senderId !== dbUser.id && shot.recipientId !== dbUser.id) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      res.json({
        status: shot.status,
        redemptionCode: shot.redemptionCode,
        updatedAt: shot.createdAt,
      });
    } catch (error) {
      console.error("Error fetching shot status:", error);
      res.status(500).json({ error: "Failed to fetch shot status" });
    }
  });

  app.get("/api/shots/by-code/:code/status", async (req, res) => {
    try {
      const code = req.params.code;
      if (!code) return res.status(400).json({ error: "Missing code" });

      const dbUser = await getDbUser(req);
      if (!dbUser) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const result = await db.execute(sql`
        SELECT id, status, redemption_code, created_at, sender_id, recipient_id
        FROM shot_gifts
        WHERE redemption_code = ${code}
        LIMIT 1
      `);
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Gift not found" });
      }
      const shot = result.rows[0] as any;

      if (shot.sender_id !== dbUser.id && shot.recipient_id !== dbUser.id) {
        return res.status(403).json({ error: "Access denied" });
      }

      res.json({
        status: shot.status,
        redemptionCode: shot.redemption_code,
        updatedAt: shot.created_at,
      });
    } catch (error) {
      console.error("Error fetching shot status by code:", error);
      res.status(500).json({ error: "Failed to fetch status" });
    }
  });

  // Get shot gift items
  app.get("/api/shots/:id/items", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const items = await storage.getShotGiftItems(id);
      res.json(items);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch items" });
    }
  });

  // Get shot by redemption code (for voucher display) - includes items and venue
  app.get("/api/shots/redeem/:code", async (req, res) => {
    try {
      const code = req.params.code;
      const shot = await storage.getShotByRedemptionCode(code);
      if (!shot) {
        return res.status(404).json({ error: "Shot not found" });
      }
      const items = await storage.getShotGiftItems(shot.id);
      const venue = await storage.getVenue(shot.venueId);
      res.json({ ...shot, items, venue });
    } catch (error) {
      console.error("Error fetching shot:", error);
      res.status(500).json({ error: "Failed to fetch shot" });
    }
  });

  // Confirm shot redemption (bartender taps button)
  app.post("/api/shots/confirm/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const shot = await storage.getShotGift(id);
      
      if (!shot) {
        return res.status(404).json({ error: "Shot not found" });
      }
      
      if (shot.status === 'redeemed') {
        return res.status(400).json({ error: "Shot already redeemed" });
      }
      
      if (shot.status === 'pending_payment') {
        return res.status(400).json({ error: "Payment has not been confirmed yet" });
      }
      
      if (shot.status === 'expired') {
        return res.status(400).json({ error: "Shot has expired" });
      }
      
      if (shot.status === 'refunded') {
        return res.status(400).json({ error: "Shot was refunded" });
      }
      
      if (new Date() > new Date(shot.expiresAt)) {
        await storage.updateShotGift(id, { status: 'expired' });
        return res.status(400).json({ error: "Shot has expired" });
      }
      
      const giftItems = await storage.getShotGiftItems(id);
      for (const item of giftItems) {
        if ((item.redeemedQuantity || 0) < item.quantity) {
          await db.update(shotGiftItems)
            .set({ redeemedQuantity: item.quantity })
            .where(eq(shotGiftItems.id, item.id));
        }
      }

      const updatedShot = await storage.updateShotGift(id, {
        status: 'redeemed',
        redeemedAt: new Date()
      });
      
      await storage.createNotification({
        userId: shot.senderId,
        type: 'shot_redeemed',
        title: 'Your gift was redeemed!',
        body: `Your $${shot.amount} shot gift has been redeemed at the venue.`,
        data: { shotGiftId: id },
      });
      
      res.json(updatedShot);
    } catch (error) {
      console.error("Error confirming shot:", error);
      res.status(500).json({ error: "Failed to confirm shot redemption" });
    }
  });

  app.post("/api/shots/partial-redeem/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { items } = req.body as { items: { itemId: number; quantity: number }[] };

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Items array is required" });
      }

      const shot = await storage.getShotGift(id);
      if (!shot) return res.status(404).json({ error: "Shot not found" });
      if (shot.status === 'redeemed') return res.status(400).json({ error: "Already fully redeemed" });
      if (shot.status === 'pending_payment') return res.status(400).json({ error: "Payment not confirmed" });
      if (shot.status === 'expired' || new Date() > new Date(shot.expiresAt)) {
        if (shot.status !== 'expired') await storage.updateShotGift(id, { status: 'expired' });
        return res.status(400).json({ error: "Shot has expired" });
      }
      if (shot.status === 'refunded') return res.status(400).json({ error: "Shot was refunded" });

      const giftItems = await storage.getShotGiftItems(id);

      for (const redeemItem of items) {
        const giftItem = giftItems.find(gi => gi.id === redeemItem.itemId);
        if (!giftItem) return res.status(400).json({ error: `Item ${redeemItem.itemId} not found` });
        if (redeemItem.quantity < 1) return res.status(400).json({ error: "Quantity must be at least 1" });
        const remaining = giftItem.quantity - (giftItem.redeemedQuantity || 0);
        if (redeemItem.quantity > remaining) {
          return res.status(400).json({ error: `Cannot redeem ${redeemItem.quantity} of "${giftItem.itemName}" — only ${remaining} remaining` });
        }
      }

      for (const redeemItem of items) {
        const giftItem = giftItems.find(gi => gi.id === redeemItem.itemId)!;
        const newRedeemed = (giftItem.redeemedQuantity || 0) + redeemItem.quantity;
        await db.update(shotGiftItems)
          .set({ redeemedQuantity: newRedeemed })
          .where(eq(shotGiftItems.id, redeemItem.itemId));
      }

      const updatedItems = await storage.getShotGiftItems(id);
      const allFullyRedeemed = updatedItems.every(item => (item.redeemedQuantity || 0) >= item.quantity);
      const someRedeemed = updatedItems.some(item => (item.redeemedQuantity || 0) > 0);

      let newStatus = shot.status;
      if (allFullyRedeemed) {
        newStatus = 'redeemed';
        await storage.updateShotGift(id, { status: 'redeemed', redeemedAt: new Date() });
      } else if (someRedeemed) {
        newStatus = 'partially_redeemed';
        await storage.updateShotGift(id, { status: 'partially_redeemed' });
      }

      const itemNames = items.map(i => {
        const gi = giftItems.find(g => g.id === i.itemId);
        return `${i.quantity}x ${gi?.itemName}`;
      }).join(', ');

      await storage.createNotification({
        userId: shot.senderId,
        type: 'shot_redeemed',
        title: allFullyRedeemed ? 'Your gift was fully redeemed!' : 'Your gift was partially redeemed',
        body: `${itemNames} redeemed at the venue.`,
        data: { shotGiftId: id, partial: !allFullyRedeemed },
      });

      res.json({ status: newStatus, items: updatedItems });
    } catch (error) {
      console.error("Error partially redeeming shot:", error);
      res.status(500).json({ error: "Failed to partially redeem" });
    }
  });

  app.post("/api/shots/:id/forward", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { newRecipientId, message } = req.body;

      if (!newRecipientId) return res.status(400).json({ error: "New recipient is required" });

      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const shot = await storage.getShotGift(id);
      if (!shot) return res.status(404).json({ error: "Shot not found" });
      if (shot.recipientId !== dbUser.id) return res.status(403).json({ error: "Only the recipient can forward a gift" });
      if (shot.status !== 'paid' && shot.status !== 'partially_redeemed') {
        return res.status(400).json({ error: "Can only forward active gifts" });
      }
      if (new Date() > new Date(shot.expiresAt)) {
        await storage.updateShotGift(id, { status: 'expired' });
        return res.status(400).json({ error: "Shot has expired" });
      }
      if (newRecipientId === shot.senderId) return res.status(400).json({ error: "Cannot forward back to the sender" });
      if (newRecipientId === dbUser.id) return res.status(400).json({ error: "Cannot forward to yourself" });

      const newRecipient = await storage.getUser(newRecipientId);
      if (!newRecipient) return res.status(404).json({ error: "Recipient not found" });

      await storage.updateShotGift(id, { recipientId: newRecipientId });

      await storage.createNotification({
        userId: newRecipientId,
        type: 'shot_received',
        title: 'You received a forwarded gift!',
        body: `${dbUser.username} forwarded a $${shot.amount} shot gift to you${message ? `: "${message}"` : ''}`,
        data: { shotGiftId: id, forwardedBy: dbUser.id },
      });

      await storage.createNotification({
        userId: shot.senderId,
        type: 'shot_forwarded',
        title: 'Your gift was forwarded',
        body: `${dbUser.username} forwarded your gift to ${newRecipient.username || newRecipient.displayName}`,
        data: { shotGiftId: id },
      });

      res.json({ success: true, newRecipientId });
    } catch (error) {
      console.error("Error forwarding shot:", error);
      res.status(500).json({ error: "Failed to forward gift" });
    }
  });

  // ============================================
  // SHOT LEADERBOARD & RATINGS
  // ============================================

  app.get("/api/shots/leaderboard", async (_req, res) => {
    try {
      const result = await db.execute(sql`
        SELECT sg.sender_id, u.username, u.display_name, u.avatar,
               COUNT(*) as total_gifts, SUM(CAST(sg.amount AS numeric)) as total_spent
        FROM shot_gifts sg
        JOIN users u ON sg.sender_id = u.id
        WHERE sg.status IN ('paid', 'redeemed')
        GROUP BY sg.sender_id, u.username, u.display_name, u.avatar
        ORDER BY total_gifts DESC
        LIMIT 20
      `);
      res.json(result.rows);
    } catch (error) {
      console.error("Leaderboard error:", error);
      res.json([]);
    }
  });

  app.get("/api/shots/social-proof", async (_req, res) => {
    try {
      const result = await db.execute(sql`
        SELECT COUNT(*) as total_gifts,
               SUM(CAST(amount AS numeric)) as total_value,
               COUNT(DISTINCT sender_id) as unique_senders,
               COUNT(DISTINCT recipient_id) as unique_recipients,
               COUNT(DISTINCT venue_id) as venues_used
        FROM shot_gifts
        WHERE status IN ('paid', 'redeemed')
      `);
      const row = result.rows[0] || {};
      res.json({
        totalGifts: parseInt(row.total_gifts as string) || 0,
        totalValue: parseFloat(row.total_value as string) || 0,
        uniqueSenders: parseInt(row.unique_senders as string) || 0,
        uniqueRecipients: parseInt(row.unique_recipients as string) || 0,
        venuesUsed: parseInt(row.venues_used as string) || 0,
      });
    } catch (error) {
      console.error("Social proof error:", error);
      res.json({ totalGifts: 0, totalValue: 0, uniqueSenders: 0, uniqueRecipients: 0, venuesUsed: 0 });
    }
  });

  // Peak hours analytics for a venue (real data from redemption timestamps)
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

  // Admin: 7-day revenue aggregation (real data)
  app.get("/api/admin/shot-revenue-trend", async (req, res) => {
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

  // Cleanup abandoned pending_payment gifts (older than 1 hour without payment)
  app.post("/api/shots/cleanup-abandoned", async (_req, res) => {
    try {
      const result = await db.execute(sql`
        DELETE FROM shot_gifts
        WHERE status = 'pending_payment'
          AND created_at < NOW() - INTERVAL '1 hour'
        RETURNING id
      `);
      // Also cleanup old rate limit entries
      await db.execute(sql`
        DELETE FROM rate_limits WHERE created_at < NOW() - INTERVAL '10 minutes'
      `);
      res.json({ cleaned: result.rows.length });
    } catch (error) {
      console.error("Cleanup error:", error);
      res.status(500).json({ error: "Failed to cleanup" });
    }
  });

  // Auto-expire pending shots and return stats
  app.post("/api/shots/expire-check", async (_req, res) => {
    try {
      const result = await db.execute(sql`
        UPDATE shot_gifts
        SET status = 'expired'
        WHERE status IN ('pending', 'paid')
          AND expires_at < NOW()
        RETURNING id, sender_id, amount
      `);
      const expiredCount = result.rows.length;
      for (const row of result.rows) {
        await storage.createNotification({
          userId: parseInt(row.sender_id as string),
          type: 'shot_expired',
          title: 'Gift expired',
          body: `Your $${row.amount} gift has expired and is eligible for refund.`,
          data: { shotGiftId: parseInt(row.id as string) },
        });
      }
      res.json({ expired: expiredCount, message: `${expiredCount} shots marked as expired` });
    } catch (error) {
      console.error("Expire check error:", error);
      res.status(500).json({ error: "Failed to check expiry" });
    }
  });

  // ============================================
  // NOTIFICATION ROUTES
  // ============================================

  app.get("/api/notifications/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const notifications = await storage.getUserNotifications(userId);
      res.json(notifications);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  app.get("/api/notifications/:userId/unread-count", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const count = await storage.getUnreadNotificationCount(userId);
      res.json({ count });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch count" });
    }
  });

  app.post("/api/notifications/:id/read", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.markNotificationRead(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to mark as read" });
    }
  });

  // Admin shot refund
  app.post("/api/admin/shots/:id/refund", async (req, res) => {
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

  // User-facing refund request
  app.post("/api/shots/:id/request-refund", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { reason } = req.body;
      
      const dbUser = await getDbUser(req);
      if (!dbUser) {
        return res.status(401).json({ error: "Authentication required" });
      }
      
      if (!reason || reason.trim().length === 0) {
        return res.status(400).json({ error: "Reason is required" });
      }
      
      const shot = await storage.getShotGift(id);
      if (!shot) return res.status(404).json({ error: "Shot gift not found" });
      if (shot.senderId !== dbUser.id) return res.status(403).json({ error: "Only the sender can request a refund" });
      if (shot.status !== 'paid') return res.status(400).json({ error: "Only paid, unredeemed gifts can be refunded" });
      
      const existingRequest = await db.select().from(refundRequests)
        .where(and(eq(refundRequests.shotGiftId, id), eq(refundRequests.status, 'pending')))
        .limit(1);
      if (existingRequest.length > 0) {
        return res.status(400).json({ error: "A refund request is already pending for this gift" });
      }
      
      const [request] = await db.insert(refundRequests).values({
        shotGiftId: id,
        userId: dbUser.id,
        reason: reason.trim(),
        status: 'pending',
      }).returning();
      
      await db.insert(paymentAuditLog).values({
        eventType: 'refund_requested',
        shotGiftId: id,
        userId: dbUser.id,
        amount: shot.amount,
        status: 'pending',
        metadata: { refundRequestId: request.id, reason: reason.trim() },
      });
      
      res.json(request);
    } catch (error) {
      console.error("Error creating refund request:", error);
      res.status(500).json({ error: "Failed to create refund request" });
    }
  });

  // Admin: list refund requests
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

  // ============================================
  // VENUE PORTAL ROUTES
  // ============================================

  // Get venue for authenticated owner (links venue to user account)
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
  app.post("/api/venue/:venueId/menu", async (req, res) => {
    try {
      const venueId = parseInt(req.params.venueId);
      const item = await storage.createVenueMenuItem({ ...req.body, venueId });
      res.json(item);
    } catch (error) {
      res.status(500).json({ error: "Failed to create menu item" });
    }
  });

  app.patch("/api/venue/menu/:itemId", async (req, res) => {
    try {
      const itemId = parseInt(req.params.itemId);
      const item = await storage.updateVenueMenuItem(itemId, req.body);
      res.json(item);
    } catch (error) {
      res.status(500).json({ error: "Failed to update menu item" });
    }
  });

  app.delete("/api/venue/menu/:itemId", async (req, res) => {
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
  app.patch("/api/venue/:venueId/profile", async (req, res) => {
    try {
      const venueId = parseInt(req.params.venueId);
      const venue = await storage.updateVenue(venueId, req.body);
      res.json(venue);
    } catch (error) {
      console.error("Error updating venue profile:", error);
      res.status(500).json({ error: "Failed to update profile" });
    }
  });


  // ============= EVENTS API =============
  
  // Get all events
  app.get("/api/events", async (req, res) => {
    try {
      const allEvents = await db.select().from(events).orderBy(desc(events.eventDate));
      res.json(allEvents);
    } catch (error) {
      console.error("Error fetching events:", error);
      res.status(500).json({ error: "Failed to fetch events" });
    }
  });

  // Get upcoming events only
  app.get("/api/events/upcoming", async (req, res) => {
    try {
      const now = new Date();
      const upcomingEvents = await db.select()
        .from(events)
        .where(and(gte(events.eventDate, now), eq(events.status, 'upcoming')))
        .orderBy(events.eventDate)
        .limit(10);
      res.json(upcomingEvents);
    } catch (error) {
      console.error("Error fetching upcoming events:", error);
      res.status(500).json({ error: "Failed to fetch upcoming events" });
    }
  });

  // Get featured event
  app.get("/api/events/featured", async (req, res) => {
    try {
      const now = new Date();
      const [featured] = await db.select()
        .from(events)
        .where(and(eq(events.isFeatured, true), gte(events.eventDate, now)))
        .orderBy(events.eventDate)
        .limit(1);
      res.json(featured || null);
    } catch (error) {
      console.error("Error fetching featured event:", error);
      res.status(500).json({ error: "Failed to fetch featured event" });
    }
  });

  // Get single event by ID
  app.get("/api/events/:id", async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const [event] = await db.select().from(events).where(eq(events.id, eventId));
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }
      res.json(event);
    } catch (error) {
      console.error("Error fetching event:", error);
      res.status(500).json({ error: "Failed to fetch event" });
    }
  });

  // Get RSVPs for an event
  app.get("/api/events/:id/rsvps", async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const rsvps = await db.select().from(eventRsvps).where(eq(eventRsvps.eventId, eventId));
      res.json(rsvps);
    } catch (error) {
      console.error("Error fetching RSVPs:", error);
      res.status(500).json({ error: "Failed to fetch RSVPs" });
    }
  });

  // Get user's RSVP for an event
  app.get("/api/events/:id/my-rsvp", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const eventId = parseInt(req.params.id);
      const userId = dbUser.id;
      const [rsvp] = await db.select()
        .from(eventRsvps)
        .where(and(eq(eventRsvps.eventId, eventId), eq(eventRsvps.userId, userId)));
      res.json(rsvp || null);
    } catch (error) {
      console.error("Error fetching user RSVP:", error);
      res.status(500).json({ error: "Failed to fetch user RSVP" });
    }
  });

  // RSVP to an event
  app.post("/api/events/:id/rsvp", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const eventId = parseInt(req.params.id);
      const userId = dbUser.id;
      const { note } = req.body;
      
      // Check if event exists
      const [event] = await db.select().from(events).where(eq(events.id, eventId));
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }

      // Check if already RSVP'd
      const [existingRsvp] = await db.select()
        .from(eventRsvps)
        .where(and(eq(eventRsvps.eventId, eventId), eq(eventRsvps.userId, userId)));
      
      if (existingRsvp) {
        return res.status(400).json({ error: "Already RSVP'd to this event" });
      }

      // Create RSVP
      const status = event.requiresApproval ? 'pending' : 'on_the_list';
      const [newRsvp] = await db.insert(eventRsvps)
        .values({ eventId, userId, status, note })
        .returning();

      // Update guest count
      await db.update(events)
        .set({ currentGuests: sql`${events.currentGuests} + 1` })
        .where(eq(events.id, eventId));

      res.json(newRsvp);
    } catch (error) {
      console.error("Error creating RSVP:", error);
      res.status(500).json({ error: "Failed to RSVP" });
    }
  });

  // Get event activity feed
  app.get("/api/events/:id/activity", async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const activity = await db.select()
        .from(eventActivity)
        .where(eq(eventActivity.eventId, eventId))
        .orderBy(desc(eventActivity.createdAt));
      res.json(activity);
    } catch (error) {
      console.error("Error fetching activity:", error);
      res.status(500).json({ error: "Failed to fetch activity" });
    }
  });

  // Admin: Create event
  app.post("/api/admin/events", async (req, res) => {
    try {
      const [newEvent] = await db.insert(events).values(req.body).returning();
      res.json(newEvent);
    } catch (error) {
      console.error("Error creating event:", error);
      res.status(500).json({ error: "Failed to create event" });
    }
  });

  // Seed sample events (for demo)
  app.post("/api/admin/seed-events", async (req, res) => {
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

  // PDF generation endpoint for pitch deck
  app.get("/api/pitch-deck/download", async (req, res) => {
    try {
      const puppeteer = await import("puppeteer");
      const browser = await puppeteer.default.launch({
        headless: true,
        executablePath: '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium',
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
      });
      
      const page = await browser.newPage();
      
      // Set viewport to match PDF dimensions at 96 DPI (16in x 9in)
      await page.setViewport({ width: 1536, height: 864 });
      
      // Force screen media so we render the on-screen version (not @media print)
      await page.emulateMediaType('screen');
      
      // Navigate to the pitch deck
      const baseUrl = `http://localhost:5000`;
      await page.goto(`${baseUrl}/decks/pitch-deck.html`, { 
        waitUntil: 'networkidle0',
        timeout: 60000 
      });
      
      // Wait for content to fully render
      await page.waitForSelector('.slide', { timeout: 10000 });
      
      // Show all slides and set them to exact PDF page dimensions
      await page.addStyleTag({
        content: `
          .nav-controls, #print-modal, .slide-number { display: none !important; }
          .deck-container { max-width: none !important; }
          .slide {
            width: 16in !important;
            height: 9in !important;
            min-height: 9in !important;
            max-height: 9in !important;
            overflow: hidden !important;
            box-sizing: border-box !important;
            padding: 0.5in 0.7in !important;
            display: flex !important;
            flex-direction: column !important;
            page-break-after: always !important;
            break-after: page !important;
          }
          .slide:last-child {
            page-break-after: avoid !important;
          }
          .title-slide {
            justify-content: center !important;
          }
          .ask-slide, .vision-slide {
            justify-content: center !important;
          }
        `
      });
      
      // Make all slides visible (the deck JS only shows one at a time)
      await page.evaluate(() => {
        document.querySelectorAll('.slide').forEach((s) => {
          (s as HTMLElement).style.display = 'flex';
        });
      });
      
      // Generate PDF with 16:9 dimensions
      const pdfBuffer = await page.pdf({
        width: '16in',
        height: '9in',
        printBackground: true,
        margin: { top: 0, right: 0, bottom: 0, left: 0 }
      });
      
      await browser.close();
      
      // Convert Uint8Array to Buffer and send
      const buffer = Buffer.from(pdfBuffer);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Length', buffer.length);
      res.setHeader('Content-Disposition', 'attachment; filename="Tequila-High-Club-Pitch-Deck.pdf"');
      res.end(buffer);
    } catch (error) {
      console.error("Error generating PDF:", error);
      res.status(500).json({ error: "Failed to generate PDF" });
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

  app.get("/api/execution-blueprint/download", async (req, res) => {
    try {
      const puppeteer = await import("puppeteer");
      const browser = await puppeteer.default.launch({
        headless: true,
        executablePath: '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium',
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
      });
      
      const page = await browser.newPage();
      await page.setViewport({ width: 1920, height: 1080 });
      
      const baseUrl = `http://localhost:5000`;
      await page.goto(`${baseUrl}/decks/execution-blueprint.html`, { 
        waitUntil: 'networkidle0',
        timeout: 60000 
      });
      
      await page.waitForSelector('.slide', { timeout: 10000 });
      
      const pdfBuffer = await page.pdf({
        width: '16in',
        height: '9in',
        printBackground: true,
        margin: { top: 0, right: 0, bottom: 0, left: 0 }
      });
      
      await browser.close();
      
      const buffer = Buffer.from(pdfBuffer);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Length', buffer.length);
      res.setHeader('Content-Disposition', 'attachment; filename="Tequila-High-Club-Execution-Blueprint.pdf"');
      res.end(buffer);
    } catch (error) {
      console.error("Error generating execution blueprint PDF:", error);
      res.status(500).json({ error: "Failed to generate PDF" });
    }
  });

  const httpServer = createServer(app);
  
  // WebSocket server for real-time messaging
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  wss.on('connection', (ws, req) => {
    let userId: number | null = null;
    
    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        switch (data.type) {
          case 'auth':
            // Authenticate user and store connection
            userId = data.userId;
            if (userId) {
              wsClients.set(userId, ws);
              // Update user presence to online
              await db.insert(userPresence)
                .values({ userId, isOnline: true, lastSeen: new Date() })
                .onConflictDoUpdate({
                  target: userPresence.userId,
                  set: { isOnline: true, lastSeen: new Date() }
                });
              ws.send(JSON.stringify({ type: 'auth_success', userId }));
            }
            break;
            
          case 'typing':
            // Broadcast typing indicator to conversation
            if (userId && data.conversationId) {
              await db.update(userPresence)
                .set({ typingInConversation: data.conversationId })
                .where(eq(userPresence.userId, userId));
              
              broadcastToConversation(data.conversationId, {
                type: 'typing',
                userId,
                conversationId: data.conversationId,
                isTyping: data.isTyping
              }, userId);
            }
            break;
            
          case 'stop_typing':
            if (userId) {
              await db.update(userPresence)
                .set({ typingInConversation: null })
                .where(eq(userPresence.userId, userId));
              
              if (data.conversationId) {
                broadcastToConversation(data.conversationId, {
                  type: 'typing',
                  userId,
                  conversationId: data.conversationId,
                  isTyping: false
                }, userId);
              }
            }
            break;
            
          case 'message':
            // Send message and broadcast to conversation
            if (userId && data.conversationId && data.content) {
              const newMessage = await storage.sendMessage({
                conversationId: data.conversationId,
                senderId: userId,
                content: data.content,
              });
              
              broadcastToConversation(data.conversationId, {
                type: 'new_message',
                message: newMessage,
                conversationId: data.conversationId
              });
            }
            break;
            
          case 'reaction':
            // Add reaction to message
            if (userId && data.messageId && data.emoji) {
              await db.insert(messageReactions)
                .values({ messageId: data.messageId, userId, emoji: data.emoji });
              
              // Get the message to find conversation
              const msg = await storage.getMessage(data.messageId);
              if (msg) {
                broadcastToConversation(msg.conversationId, {
                  type: 'reaction',
                  messageId: data.messageId,
                  userId,
                  emoji: data.emoji
                });
              }
            }
            break;
            
          case 'read':
            // Mark messages as read
            if (userId && data.conversationId) {
              await storage.markMessagesAsRead(data.conversationId, userId);
              broadcastToConversation(data.conversationId, {
                type: 'read_receipt',
                conversationId: data.conversationId,
                userId
              }, userId);
            }
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });
    
    ws.on('close', async () => {
      if (userId) {
        wsClients.delete(userId);
        // Update user presence to offline
        await db.update(userPresence)
          .set({ isOnline: false, lastSeen: new Date(), typingInConversation: null })
          .where(eq(userPresence.userId, userId));
      }
    });
  });

  return httpServer;
}
