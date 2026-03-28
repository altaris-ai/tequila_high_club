import type { Express } from "express";
import { isAuthenticated } from "../replit_integrations/auth";
import { db } from "../db";
import { storage } from "../storage";
import { getDbUser } from "../routes";
import { stories, users } from "@shared/schema";

export function registerStoriesRoutes(app: Express) {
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
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid story ID" });
      }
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
      
      if (!mediaUrl || mediaUrl.startsWith('blob:')) {
        return res.status(400).json({ error: "Valid media URL required. Upload the file first." });
      }
      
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

  app.post("/api/users/:userId/highlights", isAuthenticated, async (req, res) => {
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

  app.post("/api/highlights/:highlightId/stories", isAuthenticated, async (req, res) => {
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

  app.post("/api/users/:userId/close-friends", isAuthenticated, async (req, res) => {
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

  app.delete("/api/users/:userId/close-friends/:friendId", isAuthenticated, async (req, res) => {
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

  app.post("/api/story-drafts", isAuthenticated, async (req, res) => {
    try {
      const draft = await storage.createStoryDraft(req.body);
      res.json(draft);
    } catch (error) {
      console.error("Error creating story draft:", error);
      res.status(500).json({ error: "Failed to create story draft" });
    }
  });

  app.put("/api/story-drafts/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const draft = await storage.updateStoryDraft(id, req.body);
      res.json(draft);
    } catch (error) {
      console.error("Error updating story draft:", error);
      res.status(500).json({ error: "Failed to update story draft" });
    }
  });

  app.delete("/api/story-drafts/:id", isAuthenticated, async (req, res) => {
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
  app.post("/api/story-polls", isAuthenticated, async (req, res) => {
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
  app.post("/api/story-quizzes", isAuthenticated, async (req, res) => {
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
  app.post("/api/story-sliders", isAuthenticated, async (req, res) => {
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
  app.post("/api/story-countdowns", isAuthenticated, async (req, res) => {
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
  app.post("/api/add-yours-chains", isAuthenticated, async (req, res) => {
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
  app.post("/api/story-links", isAuthenticated, async (req, res) => {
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

  app.post("/api/scheduled-stories", isAuthenticated, async (req, res) => {
    try {
      const scheduled = await storage.createScheduledStory(req.body);
      res.json(scheduled);
    } catch (error) {
      console.error("Error creating scheduled story:", error);
      res.status(500).json({ error: "Failed to create scheduled story" });
    }
  });

  app.delete("/api/scheduled-stories/:id", isAuthenticated, async (req, res) => {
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

  app.post("/api/story-replies/:id/read", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.markStoryReplyRead(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking reply as read:", error);
      res.status(500).json({ error: "Failed to mark reply as read" });
    }
  });
}
