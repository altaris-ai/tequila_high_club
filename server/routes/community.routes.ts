import type { Express } from "express";
import { isAuthenticated } from "../replit_integrations/auth";
import { db } from "../db";
import { storage } from "../storage";
import { saveMediaFile } from "../media";
import { getDbUser } from "../routes";
import { notifications, contentReports, analyticsEvents, commentLikes, postLikes, postComments, communityPosts, communityPostMedia, postReactions, users } from "@shared/schema";
import { eq, desc, and, sql, count } from "drizzle-orm";
import { z } from "zod";

const createPostSchema = z.object({
  content: z.string().max(2000).optional(),
  imageUrl: z.string().optional(),
  mediaUrl: z.string().optional(),
  rating: z.number().optional(),
  publishAt: z.string().optional(),
});

export function registerCommunityRoutes(app: Express) {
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
        const pushNotification = (global as any).pushNotification;
        if (pushNotification) {
          await pushNotification(post.userId, {
            type: 'like',
            actorId: dbUser.id,
            postId,
            content: 'liked your post',
          });
        }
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

  app.post("/api/community/posts/:postId/like", isAuthenticated, async (req, res) => {
    try {
      const postId = parseInt(req.params.postId);
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ message: "Authentication required" });
      const currentUserId = dbUser.id;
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
  app.post("/api/community/posts/:postId/save", isAuthenticated, async (req, res) => {
    try {
      const postId = parseInt(req.params.postId);
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ message: "Authentication required" });
      const currentUserId = dbUser.id;
      const result = await storage.toggleSavedPost(currentUserId, postId);
      res.json(result);
    } catch (error) {
      console.error("Error toggling save:", error);
      res.status(500).json({ message: "Failed to save/unsave post" });
    }
  });

  // Get user's saved posts
  app.get("/api/community/saved", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ message: "Authentication required" });
      const currentUserId = dbUser.id;
      const savedPostIds = await storage.getSavedPosts(currentUserId);
      res.json({ savedPostIds });
    } catch (error) {
      console.error("Error fetching saved posts:", error);
      res.status(500).json({ message: "Failed to fetch saved posts" });
    }
  });
  
  // Get user's saved posts with full post data
  app.get("/api/community/saved/posts", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ message: "Authentication required" });
      const currentUserId = dbUser.id;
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
  app.get("/api/community/liked/posts", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ message: "Authentication required" });
      const currentUserId = dbUser.id;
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
      const parsed = createPostSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid post data", details: parsed.error.errors });
      }
      let imageUrl = req.body.imageUrl || null;
      
      if (imageUrl && imageUrl.startsWith('blob:')) {
        imageUrl = null;
      }
      if (imageUrl && imageUrl.startsWith('data:')) {
        imageUrl = await saveMediaFile(imageUrl, 'image');
      }
      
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

      const publishAt = req.body.publishAt ? new Date(req.body.publishAt) : null;

      const postData = {
        userId: dbUser.id,
        content: content || '',
        imageUrl: imageUrl,
        rating: req.body.rating || null,
        likes: 0,
        comments: 0,
        createdAt: publishAt && publishAt > new Date() ? publishAt : new Date()
      };

      const post = await storage.createCommunityPost(postData);
      res.json(post);
    } catch (error) {
      console.error('Community post creation error:', error);
      res.status(500).json({ message: "Failed to create community post" });
    }
  });

  // Upload media for community post
  app.post("/api/community/posts/media", isAuthenticated, async (req, res) => {
    try {
      const { postId, mediaType, mediaUrl, aspectRatio, orderIndex, width, height } = req.body;
      
      let finalMediaUrl = mediaUrl;
      if (mediaUrl && mediaUrl.startsWith('blob:')) {
        return res.status(400).json({ message: "Invalid media URL. Please upload the file first." });
      }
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
  app.patch("/api/community/posts/:postId", isAuthenticated, async (req, res) => {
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
  app.delete("/api/community/posts/:postId", isAuthenticated, async (req, res) => {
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
  app.post("/api/community/posts/:postId/pin", isAuthenticated, async (req, res) => {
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
  app.post("/api/community/posts/:postId/archive", isAuthenticated, async (req, res) => {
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
  app.post("/api/community/posts/:postId/hide-likes", isAuthenticated, async (req, res) => {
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
  app.post("/api/community/posts/:postId/comments-toggle", isAuthenticated, async (req, res) => {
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
  app.post("/api/community/posts/:postId/report", isAuthenticated, async (req, res) => {
    try {
      const postId = parseInt(req.params.postId);
      if (isNaN(postId)) {
        return res.status(400).json({ message: "Invalid post ID" });
      }
      const { reason, description } = req.body;
      if (!reason) {
        return res.status(400).json({ message: "Report reason is required" });
      }
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ message: "Authentication required" });
      const currentUserId = dbUser.id;
      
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

  app.get("/api/tags/trending", async (_req, res) => {
    try {
      const result = await db.execute(sql`
        SELECT unnest(tags) as tag, COUNT(*) as usage_count
        FROM community_posts
        WHERE tags IS NOT NULL AND array_length(tags, 1) > 0
        AND created_at > NOW() - INTERVAL '30 days'
        GROUP BY tag
        ORDER BY usage_count DESC
        LIMIT 20
      `);
      const tags = result.rows.map((r: any) => r.tag as string);
      if (tags.length === 0) {
        res.json(["tequila", "mezcal", "agave", "cocktails", "reposado", "anejo", "blanco", "shots", "cheers", "fiesta"]);
        return;
      }
      res.json(tags);
    } catch (error) {
      console.error('Trending tags error:', error);
      res.json(["tequila", "mezcal", "agave", "cocktails", "reposado", "anejo", "blanco", "shots", "cheers", "fiesta"]);
    }
  });

  app.get("/api/explore/feed", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 30;
      const offset = parseInt(req.query.offset as string) || 0;

      const posts = await db
        .select({
          id: communityPosts.id,
          userId: communityPosts.userId,
          content: communityPosts.content,
          imageUrl: communityPosts.imageUrl,
          likes: communityPosts.likes,
          comments: communityPosts.comments,
          tags: communityPosts.tags,
          location: communityPosts.location,
          createdAt: communityPosts.createdAt,
          username: users.username,
          displayName: users.displayName,
          avatar: users.avatar,
        })
        .from(communityPosts)
        .innerJoin(users, eq(communityPosts.userId, users.id))
        .where(eq(communityPosts.isArchived, false))
        .orderBy(
          sql`(COALESCE(${communityPosts.likes}, 0) * 3 + COALESCE(${communityPosts.comments}, 0) * 5 + CASE WHEN ${communityPosts.createdAt} > NOW() - INTERVAL '24 hours' THEN 50 WHEN ${communityPosts.createdAt} > NOW() - INTERVAL '7 days' THEN 20 ELSE 0 END) DESC`
        )
        .limit(limit)
        .offset(offset);

      const postIds = posts.map(p => p.id);
      let mediaMap: Record<number, any[]> = {};
      if (postIds.length > 0) {
        const media = await db
          .select()
          .from(communityPostMedia)
          .where(sql`${communityPostMedia.postId} IN (${sql.join(postIds.map(id => sql`${id}`), sql`, `)})`)
          .orderBy(communityPostMedia.orderIndex);
        for (const m of media) {
          if (!mediaMap[m.postId]) mediaMap[m.postId] = [];
          mediaMap[m.postId].push(m);
        }
      }

      const enriched = posts.map(p => ({
        ...p,
        media: mediaMap[p.id] || [],
      }));

      const totalResult = await db.select({ count: sql<number>`count(*)::int` }).from(communityPosts).where(eq(communityPosts.isArchived, false));
      const total = totalResult[0]?.count || 0;

      res.json({ posts: enriched, hasMore: offset + limit < total, total });
    } catch (error) {
      console.error("Explore feed error:", error);
      res.status(500).json({ message: "Failed to fetch explore feed" });
    }
  });
}
