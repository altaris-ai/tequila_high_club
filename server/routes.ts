import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { saveMediaFile } from "./media";
import { registerObjectStorageRoutes } from "./replit_integrations/object_storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { db } from "./db";
import { partnershipInquiries, brands, userPresence, messageReactions, notifications, events, eventRsvps, eventActivity, distilleries, contentReports, analyticsEvents, paymentAuditLog, refundRequests, shotGifts, shotGiftItems, venuePayouts, userBlocks, commentLikes, postLikes, postComments, communityPosts, savedPosts, postReactions, storyHighlights, storyHighlightItems, stories, userProfiles, userWishlists, userCollections, tequilas, userAppSettings, messages, liveStreams, liveStreamViewers, liveStreamChat, userFollows, inAppNotifications, liveShoppingSellers } from "@shared/schema";
import { eq, desc, gte, lt, and, not, sql, inArray, count } from "drizzle-orm";
import { z } from "zod";
import { users, venues, profileSetupSchema } from "@shared/schema";
import { authMiddleware, adminMiddleware } from "./middleware/auth.middleware";
import affiliateRoutes from "./affiliate-routes";
import moderationRoutes from "./moderation-routes";
import { registerCommunityRoutes } from "./routes/community.routes";
import { registerStoriesRoutes } from "./routes/stories.routes";
import { registerShotsRoutes } from "./routes/shots.routes";
import { registerEventsRoutes } from "./routes/events.routes";
import { registerScanRoutes } from "./routes/scan.routes";
import { registerGamificationRoutes } from "./routes/gamification.routes";
import { registerAdminRoutes } from "./routes/admin.routes";
import { registerVenueRoutes } from "./routes/venue.routes";
import { registerAdvertiserRoutes } from "./routes/advertiser.routes";
import { registerLiveShoppingRoutes } from "./routes/live-shopping.routes";

const responseCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 60000;

const updateProfileSchema = z.object({
  displayName: z.string().min(1).max(100).optional(),
  bio: z.string().max(500).optional(),
  location: z.string().max(100).optional(),
  website: z.string().max(200).optional(),
  favoriteTequila: z.string().max(100).optional(),
  avatar: z.string().optional(),
});

const partnershipInquirySchema = z.object({
  distilleryNom: z.string().min(1),
  distilleryName: z.string().min(1),
  inquiryType: z.string().min(1),
  name: z.string().min(1).max(100),
  email: z.string().email(),
  phone: z.string().max(20).optional(),
  company: z.string().max(100).optional(),
  message: z.string().max(1000).optional(),
  userId: z.number().optional(),
  distilleryId: z.number().optional(),
});

const sendMessageSchema = z.object({
  conversationId: z.number(),
  content: z.string().min(1).max(2000),
  imageUrl: z.string().optional(),
});

const analyticsTrackSchema = z.object({
  event: z.string().min(1).max(100),
  properties: z.record(z.any()).optional(),
});

function cacheMiddleware(req: any, res: any, next: any) {
  if (req.method !== 'GET') return next();
  const key = req.originalUrl;
  const cached = responseCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return res.json(cached.data);
  }
  const originalJson = res.json.bind(res);
  res.json = (data: any) => {
    if (res.statusCode === 200) {
      responseCache.set(key, { data, timestamp: Date.now() });
      if (responseCache.size > 1000) {
        const oldest = responseCache.keys().next().value;
        if (oldest) responseCache.delete(oldest);
      }
    }
    return originalJson(data);
  };
  next();
}

// Helper: get DB user from auth session
export async function getDbUser(req: any): Promise<{ id: number; username: string } | null> {
  const user = req.user as any;
  if (!user?.claims?.sub) return null;
  const dbUser = await storage.getUserByAuthId(user.claims.sub);
  return dbUser ? { id: dbUser.id, username: dbUser.username } : null;
}

// DB-backed rate limiter (persists across restarts, works across instances)
export async function checkDbRateLimit(key: string, maxRequests: number, windowMs: number): Promise<boolean> {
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
const wsClients = new Map<number, Set<WebSocket>>();

// Live stream viewers map: streamId -> Set<userId>
const streamViewers = new Map<number, Set<number>>();

function broadcastToStream(streamId: number, data: object, excludeUserId?: number) {
  const viewers = streamViewers.get(streamId);
  if (!viewers) return;
  const message = JSON.stringify(data);
  viewers.forEach((viewerId) => {
    if (viewerId !== excludeUserId) {
      sendToUser(viewerId, data);
    }
  });
}

function sendToUser(userId: number, data: object) {
  const sockets = wsClients.get(userId);
  if (!sockets) return;
  const message = JSON.stringify(data);
  for (const client of sockets) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}

async function pushNotification(targetUserId: number, notifData: { type: string; actorId?: number; postId?: number; content?: string }) {
  try {
    const [notif] = await db.insert(notifications).values({
      userId: targetUserId,
      type: notifData.type,
      actorId: notifData.actorId,
      postId: notifData.postId,
      content: notifData.content,
    }).returning();

    let fromUsername: string | undefined;
    let fromAvatar: string | undefined;
    if (notifData.actorId) {
      const [actor] = await db.select({ username: users.username, avatar: users.avatar }).from(users).where(eq(users.id, notifData.actorId)).limit(1);
      if (actor) {
        fromUsername = actor.username;
        fromAvatar = actor.avatar ?? undefined;
      }
    }

    sendToUser(targetUserId, {
      type: 'notification',
      id: notif.id,
      notifType: notifData.type,
      actorId: notifData.actorId,
      postId: notifData.postId,
      content: notifData.content,
      fromUsername,
      fromAvatar,
      createdAt: notif.createdAt,
    });

    return notif;
  } catch (err) {
    console.error('pushNotification error:', err);
    return null;
  }
}

(global as any).pushNotification = pushNotification;
(global as any).sendToUser = sendToUser;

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
  app.get("/api/health", async (_req, res) => {
    try {
      await db.execute(sql`SELECT 1`);
      res.json({ status: "ok", timestamp: new Date().toISOString() });
    } catch {
      res.status(503).json({ status: "degraded", timestamp: new Date().toISOString() });
    }
  });

  // Create DB indexes for performance
  try {
    await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_tequila_reviews_tequila_id ON tequila_reviews(tequila_id)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_community_posts_user_id ON community_posts(user_id)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_community_posts_created_at ON community_posts(created_at DESC)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_user_follows_follower ON user_follows(follower_id)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_user_follows_following ON user_follows(following_id)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_scan_history_user_id ON scan_history(user_id)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_tequilas_type ON tequilas(type)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_tequilas_brand_id ON tequilas(brand_id)`);
  } catch (e) {
    console.log('Index creation skipped (some may already exist)');
  }

  // Feature flags
  app.get("/api/feature-flags", async (_req, res) => {
    try {
      const flags = await db.execute(sql`
        SELECT key, value, description FROM feature_flags WHERE is_active = true
      `);
      const flagMap: Record<string, boolean> = {};
      for (const row of flags.rows as any[]) {
        flagMap[row.key] = row.value === 'true' || row.value === '1';
      }
      res.json(flagMap);
    } catch {
      res.json({
        scan_enabled: true,
        masterclasses_enabled: true,
        send_shot_enabled: true,
        events_enabled: true,
        stories_enabled: true,
      });
    }
  });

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

  // Register domain-specific routes
  registerCommunityRoutes(app);
  registerStoriesRoutes(app);
  registerShotsRoutes(app);
  registerEventsRoutes(app);
  registerScanRoutes(app);
  registerGamificationRoutes(app);
  registerAdminRoutes(app);
  registerVenueRoutes(app);
  registerAdvertiserRoutes(app);
  registerLiveShoppingRoutes(app);
  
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
      const [followerResult] = await db.execute(sql`SELECT COUNT(*) as cnt FROM user_follows WHERE following_id = ${dbUser.id}`).then(r => r.rows).catch(() => [{ cnt: 0 }]);
      const [followingResult] = await db.execute(sql`SELECT COUNT(*) as cnt FROM user_follows WHERE follower_id = ${dbUser.id}`).then(r => r.rows).catch(() => [{ cnt: 0 }]);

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

      const parsed = updateProfileSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid profile data", details: parsed.error.errors });
      }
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
      const [postCountResult] = await db.select({ count: count() }).from(communityPosts).where(eq(communityPosts.userId, dbUser.id));
      const [followerResult] = await db.execute(sql`SELECT COUNT(*) as cnt FROM user_follows WHERE following_id = ${dbUser.id}`).then(r => r.rows).catch(() => [{ cnt: 0 }]);
      const [followingResult] = await db.execute(sql`SELECT COUNT(*) as cnt FROM user_follows WHERE follower_id = ${dbUser.id}`).then(r => r.rows).catch(() => [{ cnt: 0 }]);

      res.json({
        ...updatedUser,
        bio: updatedProfile?.bio || null,
        location: updatedProfile?.location || null,
        website: updatedProfile?.website || null,
        favoriteTequila: updatedProfile?.favoriteTequila || null,
        isVerified: updatedProfile?.isVerified || false,
        category: updatedProfile?.category || "Tequila Enthusiast",
        postCount: postCountResult?.count || 0,
        followerCount: Number(followerResult?.cnt) || 0,
        followingCount: Number(followingResult?.cnt) || 0,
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
      const filter = req.query.type as string;
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);

      let query = db.select({
        id: notifications.id,
        userId: notifications.userId,
        type: notifications.type,
        actorId: notifications.actorId,
        postId: notifications.postId,
        content: notifications.content,
        isRead: notifications.isRead,
        createdAt: notifications.createdAt,
        fromUsername: users.username,
        fromAvatar: users.avatar,
      }).from(notifications)
        .leftJoin(users, eq(notifications.actorId, users.id))
        .where(eq(notifications.userId, dbUser.id))
        .orderBy(desc(notifications.createdAt))
        .limit(limit);

      const results = await query;
      
      const filtered = filter && filter !== 'all'
        ? results.filter(n => {
            if (filter === 'likes') return n.type === 'like';
            if (filter === 'comments') return n.type === 'comment';
            if (filter === 'follows') return n.type === 'follow';
            if (filter === 'mentions') return n.type === 'mention';
            return true;
          })
        : results;

      res.json(filtered);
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
  app.get("/api/tequilas", cacheMiddleware, async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 100, 500);
      const offset = parseInt(req.query.offset as string) || 0;
      const tequilaList = await storage.getTequilas();
      res.json(tequilaList.slice(offset, offset + limit));
    } catch (error) {
      console.error("Error fetching tequilas:", error);
      res.status(500).json({ message: "Failed to fetch tequilas" });
    }
  });

  app.get("/api/tequilas/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });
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

  app.get("/api/brands", cacheMiddleware, async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 100, 500);
      const offset = parseInt(req.query.offset as string) || 0;
      const brandList = await storage.getBrands();
      res.json(brandList.slice(offset, offset + limit));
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
      if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });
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
      if (isNaN(brandId)) return res.status(400).json({ message: "Invalid ID" });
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
      if (isNaN(userId)) return res.status(400).json({ error: "Invalid ID" });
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
      if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });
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
      if (isNaN(distilleryId)) return res.status(400).json({ message: "Invalid ID" });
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
      const parsed = partnershipInquirySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid inquiry data", details: parsed.error.errors });
      }
      const { distilleryNom, distilleryName, inquiryType, name, email, phone, company, message, userId, distilleryId } = req.body;
      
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

  app.get("/api/masterclasses/progress", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const progress = await db.execute(sql`
        SELECT masterclass_id, progress, completed, updated_at FROM masterclass_progress
        WHERE user_id = ${dbUser.id}
      `);
      res.json(progress.rows);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/masterclasses/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });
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
  app.post("/api/users/:username/follow", isAuthenticated, async (req, res) => {
    try {
      const { username } = req.params;
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const result = await storage.toggleFollow(dbUser.id, username);
      res.json(result);
    } catch (error) {
      console.error("Error toggling follow:", error);
      res.status(500).json({ message: "Failed to follow/unfollow user" });
    }
  });

  // Like a community post

  // Create tequila review/rating
  const reviewSchema = z.object({
    aromaRating: z.number().min(1).max(10),
    flavorRating: z.number().min(1).max(10),
    finishRating: z.number().min(1).max(10),
    recommendRating: z.number().min(1).max(10),
    valueRating: z.number().min(1).max(10),
    totalRating: z.number().min(5).max(50),
    title: z.string().max(200).nullable().optional(),
    content: z.string().max(2000).nullable().optional(),
  });

  app.post("/api/tequilas/:id/reviews", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const tequilaId = parseInt(req.params.id);
      if (isNaN(tequilaId)) return res.status(400).json({ error: "Invalid tequila ID" });

      const parsed = reviewSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid review data", details: parsed.error.errors });
      }
      
      const userId = dbUser.id;
      const reviewData = {
        userId,
        tequilaId,
        ...parsed.data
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

  // Get tequila reviews (supports ?sort=newest|highest|helpful)
  app.get("/api/tequilas/:id/reviews", async (req, res) => {
    try {
      const tequilaId = parseInt(req.params.id);
      if (isNaN(tequilaId)) return res.status(400).json({ error: "Invalid ID" });
      const sort = (req.query.sort as string) || 'newest';
      
      let reviews;
      if (sort === 'highest') {
        reviews = await db.execute(sql`
          SELECT r.*, u.username, u.avatar
          FROM tequila_reviews r
          LEFT JOIN users u ON r.user_id = u.id
          WHERE r.tequila_id = ${tequilaId}
          ORDER BY r.total_rating DESC
        `);
      } else if (sort === 'helpful') {
        reviews = await db.execute(sql`
          SELECT r.*, u.username, u.avatar
          FROM tequila_reviews r
          LEFT JOIN users u ON r.user_id = u.id
          WHERE r.tequila_id = ${tequilaId}
          ORDER BY r.helpful_count DESC NULLS LAST, r.created_at DESC
        `);
      } else {
        reviews = await db.execute(sql`
          SELECT r.*, u.username, u.avatar
          FROM tequila_reviews r
          LEFT JOIN users u ON r.user_id = u.id
          WHERE r.tequila_id = ${tequilaId}
          ORDER BY r.created_at DESC
        `);
      }
      res.json(reviews.rows);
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

  // POST /api/reviews/:reviewId/helpful - Toggle helpful vote
  app.post("/api/reviews/:reviewId/helpful", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const reviewId = parseInt(req.params.reviewId);
      if (isNaN(reviewId)) return res.status(400).json({ error: "Invalid review ID" });

      const existing = await db.execute(sql`
        SELECT id FROM review_helpful_votes WHERE review_id = ${reviewId} AND user_id = ${dbUser.id}
      `);

      if (existing.rows.length > 0) {
        await db.execute(sql`DELETE FROM review_helpful_votes WHERE review_id = ${reviewId} AND user_id = ${dbUser.id}`);
        await db.execute(sql`UPDATE tequila_reviews SET helpful_count = GREATEST(0, helpful_count - 1) WHERE id = ${reviewId}`);
        res.json({ helpful: false });
      } else {
        await db.execute(sql`INSERT INTO review_helpful_votes (review_id, user_id) VALUES (${reviewId}, ${dbUser.id}) ON CONFLICT DO NOTHING`);
        await db.execute(sql`UPDATE tequila_reviews SET helpful_count = COALESCE(helpful_count, 0) + 1 WHERE id = ${reviewId}`);
        res.json({ helpful: true });
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message });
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


  // ============================================
  // NOTIFICATIONS ROUTES  
  // ============================================
  // Duplicate GET /api/notifications removed — canonical handler is above (line ~498) with fromUsername/fromAvatar joins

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

  app.post("/api/notifications/:id/read", isAuthenticated, async (req, res) => {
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

  // Duplicate registration removed — /api/notifications/read-all is already registered above (line ~516)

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
      const parsed = sendMessageSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid message data", details: parsed.error.errors });
      }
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
  
  app.post("/api/analytics/track", async (req, res) => {
    try {
      const parsed = analyticsTrackSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid analytics data" });
      }
      const { event, properties } = parsed.data;
      const safeProps = properties && typeof properties === 'object' ? 
        JSON.stringify(properties).slice(0, 1000) : '{}';
      console.log(`[Analytics] ${event}`, safeProps);
      res.json({ tracked: true });
    } catch {
      res.json({ tracked: false });
    }
  });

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

  // Venue routes

  // Shot gift routes

  // Payment method routes
  app.get("/api/users/:id/payment-methods", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      if (isNaN(userId)) return res.status(400).json({ error: "Invalid ID" });
      const methods = await storage.getUserPaymentMethods(userId);
      res.json(methods);
    } catch (error) {
      console.error("Error fetching payment methods:", error);
      res.status(500).json({ error: "Failed to fetch payment methods" });
    }
  });

  app.post("/api/payment-methods", isAuthenticated, async (req, res) => {
    try {
      const method = await storage.createPaymentMethod(req.body);
      res.json(method);
    } catch (error) {
      console.error("Error creating payment method:", error);
      res.status(500).json({ error: "Failed to create payment method" });
    }
  });

  app.put("/api/users/:userId/payment-methods/:methodId/default", isAuthenticated, async (req, res) => {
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
      const userId = feedUser?.id || 0;
      const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 10, 1), 50);
      const offset = Math.max(parseInt(req.query.offset as string) || 0, 0);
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
  const engagementTrackSchema = z.object({
    action: z.string().min(1).max(50),
    targetType: z.string().min(1).max(50),
    targetId: z.coerce.number().int().finite(),
    metadata: z.record(z.any()).optional(),
  });

  app.post("/api/engagement/track", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const parsed = engagementTrackSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid tracking data" });
      const { action, targetType, targetId, metadata } = parsed.data;
      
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
  const negativeFeedbackSchema = z.object({
    targetType: z.string().min(1).max(50),
    targetId: z.number(),
    feedbackType: z.string().min(1).max(50),
    reason: z.string().max(500).optional(),
  });

  app.post("/api/feedback/negative", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const parsed = negativeFeedbackSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid feedback data" });
      const { targetType, targetId, feedbackType, reason } = parsed.data;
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
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ message: "User not found" });
      const userId = dbUser.id;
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
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ message: "User not found" });
      const userId = dbUser.id;
      const { id, userId: _uid, ...safeUpdates } = req.body;
      const updates = { ...safeUpdates, updatedAt: new Date() };
      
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

  app.post("/api/collections/:collectionId/posts", isAuthenticated, async (req, res) => {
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

  app.delete("/api/collections/:collectionId/posts/:postId", isAuthenticated, async (req, res) => {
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

  app.delete("/api/collections/:collectionId", isAuthenticated, async (req, res) => {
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
      if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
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

  app.post("/api/live-streams/:id/start", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const stream = await storage.startLiveStream(id);
      res.json(stream);

      try {
        const [sellerRecord] = await db.select({
          sellerId: liveShoppingSellers.id,
          userId: liveShoppingSellers.userId,
          businessName: liveShoppingSellers.businessName,
        }).from(liveShoppingSellers)
          .where(eq(liveShoppingSellers.userId, (stream as any).userId))
          .limit(1);

        if (sellerRecord) {
          const followers = await db.select({ followerId: userFollows.followerId })
            .from(userFollows)
            .where(eq(userFollows.followingId, sellerRecord.userId));

          for (const f of followers) {
            try {
              await db.insert(inAppNotifications).values({
                userId: f.followerId,
                type: "live_now",
                title: `${sellerRecord.businessName} is LIVE!`,
                body: (stream as any).title || "Tune in now to watch and shop",
                data: { streamId: id, sellerId: sellerRecord.sellerId, businessName: sellerRecord.businessName },
              });
              sendToUser(f.followerId, {
                type: "notification",
                notificationType: "live_now",
                title: `${sellerRecord.businessName} is LIVE!`,
                body: (stream as any).title || "Tune in now",
                streamId: id,
              });
            } catch {}
          }
        }
      } catch (notifErr) {
        console.error("Error sending live notifications:", notifErr);
      }
    } catch (error) {
      console.error("Error starting live stream:", error);
      res.status(500).json({ error: "Failed to start live stream" });
    }
  });

  app.post("/api/live-streams/:id/end", isAuthenticated, async (req, res) => {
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
      if (isNaN(streamId)) return res.status(400).json({ error: "Invalid ID" });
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

  app.put("/api/users/:userId/preferences", isAuthenticated, async (req, res) => {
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

  app.post("/api/users/:userId/recommendations/generate", isAuthenticated, async (req, res) => {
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

  app.put("/api/creators/:userId", isAuthenticated, async (req, res) => {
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

  app.post("/api/creators/:creatorId/subscribe", isAuthenticated, async (req, res) => {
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

  app.post("/api/creators/:creatorId/unsubscribe", isAuthenticated, async (req, res) => {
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

  app.post("/api/creators/:creatorId/tip", isAuthenticated, async (req, res) => {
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

  app.post("/api/creators/:creatorId/content", isAuthenticated, async (req, res) => {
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

  app.post("/api/content/:contentId/purchase", isAuthenticated, async (req, res) => {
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
  app.post("/api/users/:userId/follow", isAuthenticated, async (req, res) => {
    try {
      const followingId = parseInt(req.params.userId);
      if (isNaN(followingId)) return res.status(400).json({ error: "Invalid user ID" });
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const follow = await storage.followUser(dbUser.id, followingId);
      if (follow && dbUser.id !== followingId) {
        await pushNotification(followingId, {
          type: 'follow',
          actorId: dbUser.id,
          content: 'started following you',
        });
      }
      res.json(follow);
    } catch (error) {
      console.error("Error following user:", error);
      res.status(500).json({ error: "Failed to follow user" });
    }
  });

  app.post("/api/users/:userId/unfollow", isAuthenticated, async (req, res) => {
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

  // Venue Connect onboarding
  app.post("/api/stripe/venue-onboarding", isAuthenticated, async (req, res) => {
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

  // ============================================
  // SEND A SHOT PAYMENT ROUTES
  // ============================================

  // Create shot purchase (with Stripe checkout) - supports multi-item cart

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

  // Admin: 7-day revenue aggregation (real data)

  // Cleanup abandoned pending_payment gifts (older than 1 hour without payment)

  // ============================================
  // NOTIFICATION ROUTES
  // ============================================

  app.get("/api/notifications/:userId", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      const userId = parseInt(req.params.userId);
      if (isNaN(userId)) return res.status(400).json({ error: "Invalid user ID" });
      if (!dbUser || dbUser.id !== userId) return res.status(403).json({ error: "Access denied" });
      const notifications = await storage.getUserNotifications(userId);
      res.json(notifications);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  app.get("/api/notifications/:userId/unread-count", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      const userId = parseInt(req.params.userId);
      if (isNaN(userId)) return res.status(400).json({ error: "Invalid user ID" });
      if (!dbUser || dbUser.id !== userId) return res.status(403).json({ error: "Access denied" });
      const count = await storage.getUnreadNotificationCount(userId);
      res.json({ count });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch count" });
    }
  });

  app.post("/api/notifications/:id/read-v2", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid notification ID" });
      const notif = await db.select({ userId: notifications.userId }).from(notifications).where(eq(notifications.id, id)).limit(1);
      if (notif.length === 0) return res.status(404).json({ error: "Notification not found" });
      if (notif[0].userId !== dbUser.id) return res.status(403).json({ error: "Access denied" });
      await storage.markNotificationRead(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to mark as read" });
    }
  });

  // Read receipt endpoints for messaging
  app.patch("/api/messages/:id/read", isAuthenticated, async (req, res) => {
    try {
      const messageId = parseInt(req.params.id);
      await db.update(messages).set({ isRead: true }).where(eq(messages.id, messageId));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to mark as read" });
    }
  });

  app.patch("/api/conversations/:id/read", isAuthenticated, async (req, res) => {
    try {
      const conversationId = parseInt(req.params.id);
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      await db.update(messages)
        .set({ isRead: true })
        .where(and(
          eq(messages.conversationId, conversationId),
          not(eq(messages.senderId, dbUser.id)),
          eq(messages.isRead, false)
        ));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to mark as read" });
    }
  });

  // Admin shot refund

  // User-facing refund request

  // Admin: list refund requests

  // ============================================
  // VENUE PORTAL ROUTES
  // ============================================

  // Get venue for authenticated owner (links venue to user account)


  // ============= EVENTS API =============
  
  // Get all events

  // Admin: Create event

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

  // ============================================
  // ENSURE REQUIRED TABLES EXIST
  // ============================================
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS review_helpful_votes (
        id SERIAL PRIMARY KEY,
        review_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(review_id, user_id)
      )
    `);
    await db.execute(sql`
      ALTER TABLE tequila_reviews ADD COLUMN IF NOT EXISTS helpful_count INTEGER DEFAULT 0
    `);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS masterclass_progress (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        masterclass_id INTEGER NOT NULL,
        progress INTEGER NOT NULL DEFAULT 0,
        completed BOOLEAN NOT NULL DEFAULT FALSE,
        updated_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(user_id, masterclass_id)
      )
    `);
  } catch (tableErr) {
    console.error('Error ensuring tables exist:', tableErr);
  }

  // ============================================
  // SCAN HISTORY ENDPOINT (Phase 6)
  // ============================================
  app.get("/api/scan/history", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const history = await db.execute(sql`
        SELECT sh.*, t.name as tequila_name, t.type as tequila_type, t.image_url as tequila_image
        FROM scan_history sh
        LEFT JOIN tequilas t ON sh.matched_tequila_id = t.id
        WHERE sh.user_id = ${dbUser.id}
        ORDER BY sh.created_at DESC
        LIMIT 50
      `);
      res.json(history.rows);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ============================================
  // EVENTS ICS CALENDAR DOWNLOAD (Phase 5)
  // ============================================
  app.get("/api/events/:id/calendar", async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      if (isNaN(eventId)) return res.status(400).json({ error: "Invalid event ID" });
      const [event] = await db.select().from(events).where(eq(events.id, eventId));
      if (!event) return res.status(404).json({ error: "Event not found" });

      const formatICSDate = (date: Date | string) => {
        const d = new Date(date);
        return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
      };

      const startDate = event.eventDate ? formatICSDate(event.eventDate) : formatICSDate(new Date());
      const endDate = event.endTime ? formatICSDate(event.endTime) : formatICSDate(new Date(new Date(event.eventDate || Date.now()).getTime() + 2 * 60 * 60 * 1000));
      const location = [event.venueName, event.venueAddress, event.city].filter(Boolean).join(', ');

      const ics = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Tequila High Club//Events//EN',
        'BEGIN:VEVENT',
        `DTSTART:${startDate}`,
        `DTEND:${endDate}`,
        `SUMMARY:${(event.title || 'Tequila Event').replace(/,/g, '\\,')}`,
        `DESCRIPTION:${(event.description || '').replace(/\n/g, '\\n').replace(/,/g, '\\,')}`,
        `LOCATION:${location.replace(/,/g, '\\,')}`,
        `UID:event-${eventId}@tequilahighclub.com`,
        'END:VEVENT',
        'END:VCALENDAR'
      ].join('\r\n');

      res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="tequila-event-${eventId}.ics"`);
      res.send(ics);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ============================================
  // GDPR ENDPOINTS (Phase 13)
  // ============================================
  app.delete("/api/users/me/account", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      await db.execute(sql`
        UPDATE users SET
          username = ${'deleted_' + dbUser.id},
          display_name = 'Deleted User',
          email = NULL,
          avatar = NULL,
          auth_id = ${'deleted_' + Date.now()}
        WHERE id = ${dbUser.id}
      `);
      await db.execute(sql`DELETE FROM user_profiles WHERE user_id = ${dbUser.id}`);
      try {
        await db.execute(sql`DELETE FROM sessions WHERE user_id = ${dbUser.id}`);
      } catch { /* sessions table may not exist */ }

      res.json({ success: true, message: "Account deleted successfully" });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/users/me/data-export", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const [userData, profileData, reviewsData, postsData] = await Promise.all([
        db.execute(sql`SELECT id, username, display_name, email, created_at FROM users WHERE id = ${dbUser.id}`),
        db.execute(sql`SELECT * FROM user_profiles WHERE user_id = ${dbUser.id}`),
        db.execute(sql`SELECT * FROM tequila_reviews WHERE user_id = ${dbUser.id}`),
        db.execute(sql`SELECT id, content, created_at FROM community_posts WHERE user_id = ${dbUser.id}`),
      ]);

      const exportData = {
        exportDate: new Date().toISOString(),
        user: userData.rows[0] || null,
        profile: profileData.rows[0] || null,
        reviews: reviewsData.rows,
        posts: postsData.rows,
      };

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="tequila-high-club-data-export-${dbUser.id}.json"`);
      res.json(exportData);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ============================================
  // MASTERCLASS PROGRESS TRACKING (Phase 4)
  // ============================================
  app.post("/api/masterclasses/:id/progress", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });
      const masterclassId = parseInt(req.params.id);
      if (isNaN(masterclassId)) return res.status(400).json({ error: "Invalid ID" });
      const { progress, completed } = req.body;
      const progressVal = Math.min(100, Math.max(0, parseInt(progress) || 0));

      await db.execute(sql`
        INSERT INTO masterclass_progress (user_id, masterclass_id, progress, completed, updated_at)
        VALUES (${dbUser.id}, ${masterclassId}, ${progressVal}, ${completed ? true : false}, NOW())
        ON CONFLICT (user_id, masterclass_id)
        DO UPDATE SET progress = ${progressVal}, completed = ${completed ? true : false}, updated_at = NOW()
      `);

      res.json({ progress: progressVal, completed: !!completed });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ============================================
  // USER ACTIVITY HISTORY (Phase 8)
  // ============================================
  app.get("/api/users/:username/activity", async (req, res) => {
    try {
      const user = await storage.getUserByUsername(req.params.username);
      if (!user) return res.status(404).json({ error: "User not found" });

      const [reviews, posts] = await Promise.all([
        db.execute(sql`
          SELECT r.id, r.total_rating, r.created_at, t.name as tequila_name, 'review' as type
          FROM tequila_reviews r
          JOIN tequilas t ON r.tequila_id = t.id
          WHERE r.user_id = ${user.id}
          ORDER BY r.created_at DESC LIMIT 10
        `),
        db.execute(sql`
          SELECT id, content, created_at, 'post' as type
          FROM community_posts
          WHERE user_id = ${user.id}
          ORDER BY created_at DESC LIMIT 10
        `),
      ]);

      const activity = [...reviews.rows, ...posts.rows]
        .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 20);

      res.json(activity);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  const httpServer = createServer(app);
  
  // WebSocket server for real-time messaging (noServer to avoid conflicting with Vite HMR)
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (request, socket, head) => {
    const { pathname } = new URL(request.url || '/', `http://${request.headers.host}`);
    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  function broadcastUpdate(type: string, data: any) {
    const message = JSON.stringify({ type, data, timestamp: Date.now() });
    wsClients.forEach((sockets) => {
      for (const client of sockets) {
        if (client.readyState === WebSocket.OPEN) {
          client.send(message);
        }
      }
    });
  }
  (global as any).broadcastUpdate = broadcastUpdate;
  
  const heartbeatInterval = setInterval(() => {
    wss.clients.forEach((ws) => {
      if ((ws as any).isAlive === false) {
        return ws.terminate();
      }
      (ws as any).isAlive = false;
      ws.ping();
    });
  }, 30000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  wss.on('connection', (ws, req) => {
    (ws as any).isAlive = true;
    ws.on('pong', () => { (ws as any).isAlive = true; });
    let userId: number | null = null;
    
    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        switch (data.type) {
          case 'auth':
            userId = data.userId;
            if (userId) {
              if (!wsClients.has(userId)) wsClients.set(userId, new Set());
              wsClients.get(userId)!.add(ws);
              try {
                await db.insert(userPresence)
                  .values({ userId, isOnline: true, lastSeen: new Date() })
                  .onConflictDoUpdate({
                    target: userPresence.userId,
                    set: { isOnline: true, lastSeen: new Date() }
                  });
              } catch {}
              ws.send(JSON.stringify({ type: 'auth_success', userId }));

              try {
                const followers = await storage.getFollowers(userId);
                for (const f of followers) {
                  sendToUser(f.id, { type: 'presence_update', userId, isOnline: true });
                }
              } catch {}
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

              const participants = await storage.getConversationParticipants(data.conversationId);
              for (const p of participants) {
                if (p.userId !== userId) {
                  const unread = await storage.getUnreadMessageCount(p.userId);
                  sendToUser(p.userId, { type: 'unread_count', count: unread });
                }
              }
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
            
          case 'live_join':
            if (userId && data.streamId) {
              const sid = data.streamId;
              if (!streamViewers.has(sid)) streamViewers.set(sid, new Set());
              streamViewers.get(sid)!.add(userId);
              const currentCount = streamViewers.get(sid)!.size;
              try {
                await db.insert(liveStreamViewers).values({ streamId: sid, userId });
                await db.update(liveStreams).set({
                  viewerCount: currentCount,
                  peakViewers: sql`GREATEST(${liveStreams.peakViewers}, ${currentCount})`,
                }).where(eq(liveStreams.id, sid));
              } catch {}
              const [joiner] = await db.select({ username: users.username, avatar: users.avatar }).from(users).where(eq(users.id, userId)).limit(1);
              broadcastToStream(sid, {
                type: 'live_join',
                userId,
                username: joiner?.username || 'Guest',
                avatar: joiner?.avatar,
                viewerCount: currentCount,
                streamId: sid,
              });
            }
            break;
            
          case 'live_leave':
            if (userId && data.streamId) {
              const sid = data.streamId;
              const viewers = streamViewers.get(sid);
              if (viewers && viewers.has(userId)) {
                viewers.delete(userId);
                const currentCount = viewers.size;
                try {
                  await db.update(liveStreamViewers)
                    .set({ leftAt: new Date(), watchTime: sql`EXTRACT(EPOCH FROM (NOW() - ${liveStreamViewers.joinedAt}))::int` })
                    .where(and(eq(liveStreamViewers.streamId, sid), eq(liveStreamViewers.userId, userId)));
                  await db.update(liveStreams).set({ viewerCount: currentCount }).where(eq(liveStreams.id, sid));
                } catch {}
                broadcastToStream(sid, {
                  type: 'live_leave',
                  userId,
                  viewerCount: currentCount,
                  streamId: sid,
                });
                if (currentCount === 0) streamViewers.delete(sid);
              }
            }
            break;
            
          case 'live_chat':
            if (userId && data.streamId && data.message) {
              const sid = data.streamId;
              try {
                const [chatMsg] = await db.insert(liveStreamChat).values({
                  streamId: sid,
                  userId,
                  message: data.message,
                  giftAmount: data.giftAmount || null,
                }).returning();
                const [sender] = await db.select({ username: users.username, avatar: users.avatar }).from(users).where(eq(users.id, userId)).limit(1);
                broadcastToStream(sid, {
                  type: 'live_chat',
                  id: chatMsg.id,
                  streamId: sid,
                  userId,
                  username: sender?.username || 'Guest',
                  avatar: sender?.avatar,
                  message: data.message,
                  giftAmount: data.giftAmount || null,
                  createdAt: chatMsg.createdAt,
                });
              } catch (err) {
                console.error('Live chat error:', err);
              }
            }
            break;
            
          case 'live_reaction':
            if (userId && data.streamId && data.emoji) {
              const sid = data.streamId;
              broadcastToStream(sid, {
                type: 'live_reaction',
                userId,
                emoji: data.emoji,
                streamId: sid,
              });
            }
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });
    
    ws.on('close', async () => {
      if (userId) {
        const sockets = wsClients.get(userId);
        if (sockets) {
          sockets.delete(ws);
          if (sockets.size === 0) wsClients.delete(userId);
        }
        const isStillOnline = wsClients.has(userId);
        for (const [sid, viewers] of streamViewers.entries()) {
          if (viewers.has(userId)) {
            viewers.delete(userId);
            const currentCount = viewers.size;
            try {
              await db.update(liveStreamViewers)
                .set({ leftAt: new Date() })
                .where(and(eq(liveStreamViewers.streamId, sid), eq(liveStreamViewers.userId, userId)));
              await db.update(liveStreams).set({ viewerCount: currentCount }).where(eq(liveStreams.id, sid));
            } catch {}
            broadcastToStream(sid, { type: 'live_leave', userId, viewerCount: currentCount, streamId: sid });
            if (currentCount === 0) streamViewers.delete(sid);
          }
        }
        if (!isStillOnline) {
          try {
            await db.update(userPresence)
              .set({ isOnline: false, lastSeen: new Date(), typingInConversation: null })
              .where(eq(userPresence.userId, userId));
            const followers = await storage.getFollowers(userId);
            for (const f of followers) {
              sendToUser(f.id, { type: 'presence_update', userId, isOnline: false, lastSeen: new Date().toISOString() });
            }
          } catch {}
        }
      }
    });
  });

  return httpServer;
}
