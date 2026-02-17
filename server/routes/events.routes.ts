import type { Express } from "express";
import { isAuthenticated } from "../replit_integrations/auth";
import { db } from "../db";
import { storage } from "../storage";
import { getDbUser } from "../routes";
import { events, eventRsvps, eventActivity, users } from "@shared/schema";
import { eq, desc, gte, and, sql, count } from "drizzle-orm";

export function registerEventsRoutes(app: Express) {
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

  // Get attendees for an event (with user info)
  app.get("/api/events/:id/attendees", async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const attendees = await db.select({
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        avatar: users.avatar,
      })
      .from(eventRsvps)
      .innerJoin(users, eq(eventRsvps.userId, users.id))
      .where(eq(eventRsvps.eventId, eventId))
      .limit(20);
      res.json(attendees);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch attendees" });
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
}
