import { pgTable, text, serial, integer, boolean, timestamp, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  avatar: text("avatar"),
  subscriptionTier: text("subscription_tier").notNull().default("free"), // free, premium, pro
});

export const tequilas = pgTable("tequilas", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // blanco, reposado, añejo, extra añejo
  brand: text("brand").notNull(),
  description: text("description"),
  rating: real("rating").notNull().default(0),
  priceRange: text("price_range"),
  imageUrl: text("image_url"),
  isFeatured: boolean("is_featured").default(false),
});

export const masterclasses = pgTable("masterclasses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  instructor: text("instructor").notNull(),
  duration: text("duration").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  tier: text("tier").notNull().default("free"), // free, premium, pro
});

export const communityPosts = pgTable("community_posts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  content: text("content").notNull(),
  imageUrl: text("image_url"),
  rating: real("rating"),
  likes: integer("likes").default(0),
  comments: integer("comments").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  avatar: true,
  subscriptionTier: true,
});

export const insertTequilaSchema = createInsertSchema(tequilas).pick({
  name: true,
  type: true,
  brand: true,
  description: true,
  rating: true,
  priceRange: true,
  imageUrl: true,
  isFeatured: true,
});

export const insertMasterclassSchema = createInsertSchema(masterclasses).pick({
  title: true,
  instructor: true,
  duration: true,
  description: true,
  imageUrl: true,
  tier: true,
});

export const insertCommunityPostSchema = createInsertSchema(communityPosts).pick({
  userId: true,
  content: true,
  imageUrl: true,
  rating: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertTequila = z.infer<typeof insertTequilaSchema>;
export type Tequila = typeof tequilas.$inferSelect;

export type InsertMasterclass = z.infer<typeof insertMasterclassSchema>;
export type Masterclass = typeof masterclasses.$inferSelect;

export type InsertCommunityPost = z.infer<typeof insertCommunityPostSchema>;
export type CommunityPost = typeof communityPosts.$inferSelect;
