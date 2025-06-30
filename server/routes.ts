import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

export async function registerRoutes(app: Express): Promise<Server> {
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

  // Get all tequilas
  app.get("/api/tequilas", async (req, res) => {
    try {
      const tequilas = await storage.getTequilas();
      res.json(tequilas);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch tequilas" });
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

  // Get community posts
  app.get("/api/community/posts", async (req, res) => {
    try {
      const posts = await storage.getCommunityPosts();
      res.json(posts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch community posts" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
