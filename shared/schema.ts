import { pgTable, text, serial, integer, boolean, timestamp, real, json, unique } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  avatar: text("avatar"),
  subscriptionTier: text("subscription_tier").notNull().default("free"), // free, premium, pro
  // Gamification fields
  xp: integer("xp").notNull().default(0),
  level: integer("level").notNull().default(1),
  streakDays: integer("streak_days").notNull().default(0),
  lastCheckIn: timestamp("last_check_in"),
});

// Achievements table for gamification badges
export const achievements = pgTable("achievements", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(), // Icon name or emoji
  xpReward: integer("xp_reward").notNull().default(0),
  category: text("category").notNull(), // scanning, rating, social, collection, etc.
  requirement: integer("requirement").default(1), // Number needed to unlock
  createdAt: timestamp("created_at").defaultNow(),
});

// User achievements tracking
export const userAchievements = pgTable("user_achievements", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  achievementId: integer("achievement_id").notNull().references(() => achievements.id),
  unlockedAt: timestamp("unlocked_at").defaultNow(),
  progress: integer("progress").notNull().default(0), // Progress towards achievement
}, (table) => {
  return {
    userAchievementUnique: unique().on(table.userId, table.achievementId),
  };
});

// Distilleries table
export const distilleries = pgTable("distilleries", {
  id: serial("id").primaryKey(),
  nom: text("nom").notNull().unique(), // Official Mexican Standard number
  name: text("name").notNull(),
  region: text("region").notNull(),
  city: text("city").default("Tequila"),
  state: text("state").default("Jalisco"),
  activeBrands: integer("active_brands").notNull().default(0),
  status: text("status").notNull().default("Active"), // Active or Non Active
  ranking: integer("ranking"), // e.g., 50 of top 139 distilleries
  latitude: real("latitude"),
  longitude: real("longitude"),
  heroImageUrl: text("hero_image_url"),
  galleryImages: text("gallery_images").array().default([]),
  privateLabelsAvailable: boolean("private_labels_available").default(false),
  toursAvailable: boolean("tours_available").default(false),
  favorites: integer("favorites").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Brands table for organizing tequilas by brand
export const brands = pgTable("brands", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  region: text("region").notNull(), // e.g., "Jalisco (Los Valles)"
  nom: text("nom").notNull(), // Official Mexican Standard number
  distilleryId: integer("distillery_id").references(() => distilleries.id),
  status: text("status").notNull().default("In Production"), // Production status
  imageUrl: text("image_url"),
  description: text("description"),
  likes: integer("likes").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const tequilas = pgTable("tequilas", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  brandId: integer("brand_id").references(() => brands.id),
  brand: text("brand").notNull(), // Keep for backward compatibility
  type: text("type").notNull(), // Blanco, Reposado, Añejo, Extra Añejo, Rosa, Cristalino
  category: text("category").notNull().default("Tequila"),
  description: text("description"),
  panelRating: real("panel_rating").default(0), // Expert panel rating
  communityRating: real("community_rating").default(0), // Community average rating
  rating: real("rating").notNull().default(0), // Keep for backward compatibility
  totalRatings: integer("total_ratings").default(0),
  priceRange: text("price_range"),
  imageUrl: text("image_url"),
  isFeatured: boolean("is_featured").default(false),
  
  // Production details
  nom: text("nom"),
  agaveType: text("agave_type").default("Tequilana Weber"),
  agaveRegion: text("agave_region"),
  region: text("region"),
  cooking: text("cooking"), // e.g., "Autoclave (low pressure)"
  extraction: text("extraction"), // e.g., "Roller Mill"
  waterSource: text("water_source"), // e.g., "Deep well water"
  fermentation: text("fermentation"),
  distillation: text("distillation"), // e.g., "2x distilled"
  still: text("still"), // e.g., "Stainless Steel Pot"
  aging: text("aging"),
  abv: real("abv"), // Alcohol by volume
  proof: integer("proof"),
  other: text("other"), // Additional production notes
  
  // Aroma and flavor profiles (stored as JSON arrays)
  aromas: json("aromas").$type<string[]>().default([]),
  flavors: json("flavors").$type<string[]>().default([]),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// User collections to track owned tequilas
export const userCollections = pgTable("user_collections", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  tequilaId: integer("tequila_id").references(() => tequilas.id).notNull(),
  userRating: integer("user_rating"), // Personal rating 1-100
  notes: text("notes"),
  purchasePrice: real("purchase_price"),
  purchaseLocation: text("purchase_location"),
  addedAt: timestamp("added_at").defaultNow(),
});

// User wishlists
export const userWishlists = pgTable("user_wishlists", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  tequilaId: integer("tequila_id").references(() => tequilas.id).notNull(),
  addedAt: timestamp("added_at").defaultNow(),
});

export const masterclasses = pgTable("masterclasses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  instructor: text("instructor").notNull(),
  duration: text("duration").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  tier: text("tier").notNull().default("free"), // free, premium, pro
  category: text("category"), // e.g., "Basics", "Advanced", "Pairing"
  isNew: boolean("is_new").default(false), // Flag for new content
  createdAt: timestamp("created_at").defaultNow(),
});

// User progress tracking for masterclasses
export const userMasterclassProgress = pgTable("user_masterclass_progress", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  masterclassId: integer("masterclass_id").references(() => masterclasses.id).notNull(),
  progress: integer("progress").notNull().default(0), // 0-100 percentage
  lastWatchedAt: timestamp("last_watched_at").defaultNow(),
  completedAt: timestamp("completed_at"),
}, (table) => ({
  // Ensure a user can only have one progress record per masterclass
  userMasterclassUnique: unique().on(table.userId, table.masterclassId),
}));

export const communityPosts = pgTable("community_posts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  content: text("content").notNull(),
  imageUrl: text("image_url"), // Keep for backward compatibility
  rating: real("rating"),
  likes: integer("likes").default(0),
  comments: integer("comments").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Media items for community posts (supports carousel)
export const communityPostMedia = pgTable("community_post_media", {
  id: serial("id").primaryKey(),
  postId: integer("post_id").references(() => communityPosts.id).notNull(),
  mediaUrl: text("media_url").notNull(),
  mediaType: text("media_type").notNull(), // "image" or "video"
  aspectRatio: text("aspect_ratio").notNull(), // "1:1", "4:5", "16:9", "9:16"
  width: integer("width"), // Original width for responsive display
  height: integer("height"), // Original height for responsive display
  orderIndex: integer("order_index").default(0), // For carousel ordering
  createdAt: timestamp("created_at").defaultNow(),
});

// Tequila reviews/ratings from users
export const tequilaReviews = pgTable("tequila_reviews", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  tequilaId: integer("tequila_id").references(() => tequilas.id).notNull(),
  
  // 5-category rating system (total = 100 points)
  aromaRating: integer("aroma_rating").notNull(), // max 20 points
  flavorRating: integer("flavor_rating").notNull(), // max 25 points
  finishRating: integer("finish_rating").notNull(), // max 20 points
  recommendRating: integer("recommend_rating").notNull(), // max 20 points
  valueRating: integer("value_rating").notNull(), // max 15 points
  
  totalRating: integer("total_rating").notNull(), // sum of all 5 categories (out of 100)
  
  title: text("title"),
  content: text("content"),
  createdAt: timestamp("created_at").defaultNow(),
});

// User likes for tequilas
export const tequilaLikes = pgTable("tequila_likes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  tequilaId: integer("tequila_id").references(() => tequilas.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  // Ensure a user can only like a tequila once
  userTequilaUnique: unique().on(table.userId, table.tequilaId),
}));

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  avatar: true,
  subscriptionTier: true,
});

export const insertDistillerySchema = createInsertSchema(distilleries).pick({
  nom: true,
  name: true,
  region: true,
  city: true,
  state: true,
  activeBrands: true,
  status: true,
  ranking: true,
  latitude: true,
  longitude: true,
  heroImageUrl: true,
  galleryImages: true,
  privateLabelsAvailable: true,
  toursAvailable: true,
  favorites: true,
});

export const insertBrandSchema = createInsertSchema(brands).pick({
  name: true,
  region: true,
  nom: true,
  distilleryId: true,
  status: true,
  imageUrl: true,
  description: true,
});

export const insertTequilaSchema = createInsertSchema(tequilas).pick({
  name: true,
  brandId: true,
  brand: true,
  type: true,
  category: true,
  description: true,
  panelRating: true,
  communityRating: true,
  rating: true,
  priceRange: true,
  imageUrl: true,
  isFeatured: true,
  nom: true,
  agaveType: true,
  agaveRegion: true,
  region: true,
  cooking: true,
  extraction: true,
  waterSource: true,
  fermentation: true,
  distillation: true,
  still: true,
  aging: true,
  abv: true,
  proof: true,
  other: true,
  aromas: true,
  flavors: true,
});

export const insertUserCollectionSchema = createInsertSchema(userCollections).pick({
  userId: true,
  tequilaId: true,
  userRating: true,
  notes: true,
  purchasePrice: true,
  purchaseLocation: true,
});

export const insertUserWishlistSchema = createInsertSchema(userWishlists).pick({
  userId: true,
  tequilaId: true,
});

export const insertMasterclassSchema = createInsertSchema(masterclasses).pick({
  title: true,
  instructor: true,
  duration: true,
  description: true,
  imageUrl: true,
  tier: true,
  category: true,
  isNew: true,
});

export const insertUserMasterclassProgressSchema = createInsertSchema(userMasterclassProgress).pick({
  userId: true,
  masterclassId: true,
  progress: true,
});

export const insertCommunityPostSchema = createInsertSchema(communityPosts).pick({
  userId: true,
  content: true,
  imageUrl: true,
  rating: true,
});

export const insertCommunityPostMediaSchema = createInsertSchema(communityPostMedia).pick({
  postId: true,
  mediaUrl: true,
  mediaType: true,
  aspectRatio: true,
  width: true,
  height: true,
  orderIndex: true,
});

export const insertTequilaReviewSchema = createInsertSchema(tequilaReviews).omit({
  id: true,
  createdAt: true,
});

export const insertAchievementSchema = createInsertSchema(achievements).pick({
  name: true,
  description: true,
  icon: true,
  xpReward: true,
  category: true,
  requirement: true,
});

export const insertUserAchievementSchema = createInsertSchema(userAchievements).pick({
  userId: true,
  achievementId: true,
  progress: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertDistillery = z.infer<typeof insertDistillerySchema>;
export type Distillery = typeof distilleries.$inferSelect;

export type InsertBrand = z.infer<typeof insertBrandSchema>;
export type Brand = typeof brands.$inferSelect;

export type InsertTequila = z.infer<typeof insertTequilaSchema>;
export type Tequila = typeof tequilas.$inferSelect;

export type InsertUserCollection = z.infer<typeof insertUserCollectionSchema>;
export type UserCollection = typeof userCollections.$inferSelect;

export type InsertUserWishlist = z.infer<typeof insertUserWishlistSchema>;
export type UserWishlist = typeof userWishlists.$inferSelect;

export type InsertMasterclass = z.infer<typeof insertMasterclassSchema>;
export type Masterclass = typeof masterclasses.$inferSelect;

export type InsertUserMasterclassProgress = z.infer<typeof insertUserMasterclassProgressSchema>;
export type UserMasterclassProgress = typeof userMasterclassProgress.$inferSelect;

export type InsertCommunityPost = z.infer<typeof insertCommunityPostSchema>;
export type CommunityPost = typeof communityPosts.$inferSelect;

export type InsertCommunityPostMedia = z.infer<typeof insertCommunityPostMediaSchema>;
export type CommunityPostMedia = typeof communityPostMedia.$inferSelect;

export type InsertTequilaReview = z.infer<typeof insertTequilaReviewSchema>;
export type TequilaReview = typeof tequilaReviews.$inferSelect;

export type InsertAchievement = z.infer<typeof insertAchievementSchema>;
export type Achievement = typeof achievements.$inferSelect;

export type InsertUserAchievement = z.infer<typeof insertUserAchievementSchema>;
export type UserAchievement = typeof userAchievements.$inferSelect;

// Messages
export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const conversationParticipants = pgTable("conversation_participants", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull().references(() => conversations.id),
  userId: integer("user_id").notNull().references(() => users.id),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
  lastReadAt: timestamp("last_read_at"),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull().references(() => conversations.id),
  senderId: integer("sender_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  imageUrl: text("image_url"),
  isRead: boolean("is_read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const conversationsRelations = relations(conversations, ({ many }) => ({
  participants: many(conversationParticipants),
  messages: many(messages),
}));

export const conversationParticipantsRelations = relations(conversationParticipants, ({ one }) => ({
  conversation: one(conversations, {
    fields: [conversationParticipants.conversationId],
    references: [conversations.id],
  }),
  user: one(users, {
    fields: [conversationParticipants.userId],
    references: [users.id],
  }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId],
    references: [conversations.id],
  }),
  sender: one(users, {
    fields: [messages.senderId],
    references: [users.id],
  }),
}));

export const insertConversationSchema = createInsertSchema(conversations);
export const insertConversationParticipantSchema = createInsertSchema(conversationParticipants).pick({
  conversationId: true,
  userId: true,
});
export const insertMessageSchema = createInsertSchema(messages).pick({
  conversationId: true,
  senderId: true,
  content: true,
  imageUrl: true,
});

export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Conversation = typeof conversations.$inferSelect;

export type InsertConversationParticipant = z.infer<typeof insertConversationParticipantSchema>;
export type ConversationParticipant = typeof conversationParticipants.$inferSelect;

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;
