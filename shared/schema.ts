import { pgTable, text, serial, integer, boolean, timestamp, real, json, unique, date, varchar, decimal, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email"),
  authId: text("auth_id"), // OAuth provider user ID (claims.sub)
  displayName: text("display_name"),
  avatar: text("avatar"),
  subscriptionTier: text("subscription_tier").notNull().default("free"), // free, premium, aficionado, collector
  // Stripe integration fields
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  // Gamification fields
  xp: integer("xp").notNull().default(0),
  level: integer("level").notNull().default(1),
  streakDays: integer("streak_days").notNull().default(0),
  lastCheckIn: timestamp("last_check_in"),
  // Security fields
  twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
  twoFactorSecret: text("two_factor_secret"),
  backupCodes: text("backup_codes").array(),
  lastPasswordChange: timestamp("last_password_change"),
  failedLoginAttempts: integer("failed_login_attempts").notNull().default(0),
  lockedUntil: timestamp("locked_until"),
  // Admin role
  isAdmin: boolean("is_admin").notNull().default(false),
  adminRole: text("admin_role"), // 'super_admin', 'admin', 'moderator', 'viewer'
});

// App subscriptions table - tracks subscriptions across all platforms (iOS, Android, Web)
export const appSubscriptions = pgTable("app_subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  platform: text("platform").notNull(), // 'ios', 'android', 'stripe'
  productId: text("product_id").notNull(),
  transactionId: text("transaction_id"), // iOS original_transaction_id or Android orderId
  tier: text("tier").notNull(), // 'premium', 'aficionado', 'collector'
  status: text("status").notNull().default("active"), // 'active', 'expired', 'cancelled', 'refunded'
  expiresAt: timestamp("expires_at"),
  rawReceipt: text("raw_receipt"), // iOS receipt data
  purchaseToken: text("purchase_token"), // Google Play purchase token
  stripeSubscriptionId: text("stripe_subscription_id"), // For web subscriptions
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  userPlatformUnique: unique().on(table.userId, table.platform),
}));

// B2B payments table - tracks payments from brands and venues
export const b2bPayments = pgTable("b2b_payments", {
  id: serial("id").primaryKey(),
  entityType: text("entity_type").notNull(), // 'brand', 'venue'
  entityId: integer("entity_id").notNull(),
  paymentType: text("payment_type").notNull(), // 'featured_hero', 'sponsored_post', 'top_10', 'advertising'
  amount: integer("amount").notNull(), // Amount in cents
  currency: text("currency").default("usd"),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  status: text("status").notNull().default("pending"), // 'pending', 'paid', 'failed', 'refunded'
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Venue payouts table - tracks commission payouts to venues for shot gifts
export const venuePayouts = pgTable("venue_payouts", {
  id: serial("id").primaryKey(),
  venueId: integer("venue_id").notNull(),
  periodStart: date("period_start").notNull(),
  periodEnd: date("period_end").notNull(),
  shotCount: integer("shot_count").notNull().default(0),
  grossAmount: integer("gross_amount").notNull(), // Total shot value in cents
  platformFee: integer("platform_fee").notNull(), // 30% commission in cents
  netPayout: integer("net_payout").notNull(), // Amount to venue in cents
  stripeTransferId: text("stripe_transfer_id"),
  status: text("status").notNull().default("pending"), // 'pending', 'processing', 'paid', 'failed'
  createdAt: timestamp("created_at").defaultNow(),
  paidAt: timestamp("paid_at"),
});

// Insert schemas for payment tables
export const insertAppSubscriptionSchema = createInsertSchema(appSubscriptions).omit({ id: true, createdAt: true, updatedAt: true });
export const insertB2bPaymentSchema = createInsertSchema(b2bPayments).omit({ id: true, createdAt: true });
export const insertVenuePayoutSchema = createInsertSchema(venuePayouts).omit({ id: true, createdAt: true });

// Types for payment tables
export type InsertAppSubscription = z.infer<typeof insertAppSubscriptionSchema>;
export type AppSubscription = typeof appSubscriptions.$inferSelect;
export type InsertB2bPayment = z.infer<typeof insertB2bPaymentSchema>;
export type B2bPayment = typeof b2bPayments.$inferSelect;
export type InsertVenuePayout = z.infer<typeof insertVenuePayoutSchema>;
export type VenuePayout = typeof venuePayouts.$inferSelect;

// Refresh tokens table for secure session management
export const refreshTokens = pgTable("refresh_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  tokenHash: text("token_hash").notNull().unique(),
  deviceInfo: text("device_info"),
  ipAddress: text("ip_address"),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  revokedAt: timestamp("revoked_at"),
});

export const insertRefreshTokenSchema = createInsertSchema(refreshTokens).omit({ id: true, createdAt: true });
export type InsertRefreshToken = z.infer<typeof insertRefreshTokenSchema>;
export type RefreshToken = typeof refreshTokens.$inferSelect;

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

// Partnership inquiries from users interested in private labels or tours
export const partnershipInquiries = pgTable("partnership_inquiries", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  distilleryId: integer("distillery_id").references(() => distilleries.id),
  distilleryNom: text("distillery_nom").notNull(),
  distilleryName: text("distillery_name").notNull(),
  inquiryType: text("inquiry_type").notNull(), // "private_label", "tour", "both"
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  company: text("company"),
  message: text("message"),
  status: text("status").notNull().default("pending"), // pending, contacted, closed
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPartnershipInquirySchema = createInsertSchema(partnershipInquiries).omit({ id: true, createdAt: true });
export type InsertPartnershipInquiry = z.infer<typeof insertPartnershipInquirySchema>;
export type PartnershipInquiry = typeof partnershipInquiries.$inferSelect;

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
  location: text("location"),
  latitude: real("latitude"),
  longitude: real("longitude"),
  musicTrack: text("music_track"),
  musicArtist: text("music_artist"),
  tags: text("tags").array(),
  tequilaId: integer("tequila_id").references(() => tequilas.id),
  isPinned: boolean("is_pinned").default(false),
  isArchived: boolean("is_archived").default(false),
  hideLikeCount: boolean("hide_like_count").default(false),
  commentsDisabled: boolean("comments_disabled").default(false),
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

// Comments on community posts
export const postComments = pgTable("post_comments", {
  id: serial("id").primaryKey(),
  postId: integer("post_id").references(() => communityPosts.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  parentId: integer("parent_id"), // For nested replies
  content: text("content").notNull(),
  likes: integer("likes").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Post reactions (emoji reactions beyond simple likes)
export const postReactions = pgTable("post_reactions", {
  id: serial("id").primaryKey(),
  postId: integer("post_id").references(() => communityPosts.id, { onDelete: 'cascade' }).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  emoji: text("emoji").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userPostEmojiUnique: unique().on(table.userId, table.postId, table.emoji),
}));

export type PostReaction = typeof postReactions.$inferSelect;

// Saved/bookmarked posts
export const savedPosts = pgTable("saved_posts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  postId: integer("post_id").references(() => communityPosts.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userPostUnique: unique().on(table.userId, table.postId),
}));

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

// User likes for community posts
export const postLikes = pgTable("post_likes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  postId: integer("post_id").references(() => communityPosts.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  // Ensure a user can only like a post once
  userPostUnique: unique().on(table.userId, table.postId),
}));

// User taste profiles for personalized recommendations
export const userTasteProfiles = pgTable("user_taste_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull().unique(),
  // Flavor preference scores (0-100, calculated from ratings/scans)
  agaveForward: integer("agave_forward").default(50),
  oak: integer("oak").default(50),
  vanilla: integer("vanilla").default(50),
  citrus: integer("citrus").default(50),
  pepper: integer("pepper").default(50),
  caramel: integer("caramel").default(50),
  chocolate: integer("chocolate").default(50),
  earthy: integer("earthy").default(50),
  floral: integer("floral").default(50),
  herbal: integer("herbal").default(50),
  // Type preferences (derived from ratings)
  preferredTypes: json("preferred_types").$type<string[]>().default([]),
  // Price range preference
  preferredPriceRange: text("preferred_price_range"),
  // Total interactions for weighting
  totalRatings: integer("total_ratings").default(0),
  totalScans: integer("total_scans").default(0),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Analytics events for dashboard
export const analyticsEvents = pgTable("analytics_events", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  eventType: text("event_type").notNull(), // scan, rating, view, search, purchase
  eventData: json("event_data").$type<Record<string, any>>(),
  tequilaId: integer("tequila_id").references(() => tequilas.id),
  brandId: integer("brand_id").references(() => brands.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Scan history for analytics
export const scanHistory = pgTable("scan_history", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  matchedTequilaId: integer("matched_tequila_id").references(() => tequilas.id),
  matchedBrandId: integer("matched_brand_id").references(() => brands.id),
  confidence: real("confidence"),
  wasConfirmed: boolean("was_confirmed"),
  imageQuality: real("image_quality"),
  detectedBrand: text("detected_brand"),
  detectedType: text("detected_type"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  avatar: true,
  subscriptionTier: true,
});

export const insertOAuthUserSchema = createInsertSchema(users).pick({
  username: true,
  authId: true,
  email: true,
  displayName: true,
  avatar: true,
}).extend({
  username: z.string().min(3, "Username must be at least 3 characters").max(20, "Username must be 20 characters or less").regex(/^[a-z0-9_]+$/, "Username can only contain lowercase letters, numbers, and underscores"),
  displayName: z.string().optional(),
});

export const profileSetupSchema = insertOAuthUserSchema.pick({
  username: true,
  displayName: true,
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
  location: true,
  musicTrack: true,
  musicArtist: true,
  tags: true,
  tequilaId: true,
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

export const insertPostCommentSchema = createInsertSchema(postComments).pick({
  postId: true,
  userId: true,
  parentId: true,
  content: true,
});

export const insertSavedPostSchema = createInsertSchema(savedPosts).pick({
  userId: true,
  postId: true,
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

export const insertUserTasteProfileSchema = createInsertSchema(userTasteProfiles).omit({
  id: true,
  updatedAt: true,
});

export const insertAnalyticsEventSchema = createInsertSchema(analyticsEvents).omit({
  id: true,
  createdAt: true,
});

export const insertScanHistorySchema = createInsertSchema(scanHistory).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertOAuthUser = z.infer<typeof insertOAuthUserSchema>;
export type ProfileSetup = z.infer<typeof profileSetupSchema>;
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

export type InsertPostComment = z.infer<typeof insertPostCommentSchema>;
export type PostComment = typeof postComments.$inferSelect;

export type InsertSavedPost = z.infer<typeof insertSavedPostSchema>;
export type SavedPost = typeof savedPosts.$inferSelect;

export type InsertTequilaReview = z.infer<typeof insertTequilaReviewSchema>;
export type TequilaReview = typeof tequilaReviews.$inferSelect;

export type InsertAchievement = z.infer<typeof insertAchievementSchema>;
export type Achievement = typeof achievements.$inferSelect;

export type InsertUserAchievement = z.infer<typeof insertUserAchievementSchema>;
export type UserAchievement = typeof userAchievements.$inferSelect;

export type InsertUserTasteProfile = z.infer<typeof insertUserTasteProfileSchema>;
export type UserTasteProfile = typeof userTasteProfiles.$inferSelect;

export type InsertAnalyticsEvent = z.infer<typeof insertAnalyticsEventSchema>;
export type AnalyticsEvent = typeof analyticsEvents.$inferSelect;

export type InsertScanHistory = z.infer<typeof insertScanHistorySchema>;
export type ScanHistory = typeof scanHistory.$inferSelect;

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

// Message Reactions
export const messageReactions = pgTable("message_reactions", {
  id: serial("id").primaryKey(),
  messageId: integer("message_id").notNull().references(() => messages.id),
  userId: integer("user_id").notNull().references(() => users.id),
  emoji: text("emoji").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Message Media (for images, videos, voice in DMs)
export const messageMedia = pgTable("message_media", {
  id: serial("id").primaryKey(),
  messageId: integer("message_id").notNull().references(() => messages.id),
  mediaType: text("media_type").notNull(), // image, video, voice, gif
  mediaUrl: text("media_url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  duration: integer("duration"), // for voice/video in seconds
  width: integer("width"),
  height: integer("height"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// User Presence (online status)
export const userPresence = pgTable("user_presence", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id).unique(),
  isOnline: boolean("is_online").default(false).notNull(),
  lastSeen: timestamp("last_seen").defaultNow().notNull(),
  typingInConversation: integer("typing_in_conversation"),
});

// Story Replies
export const storyReplies = pgTable("story_replies", {
  id: serial("id").primaryKey(),
  storyId: integer("story_id").notNull().references(() => stories.id),
  userId: integer("user_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  emoji: text("emoji"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Post Locations
export const postLocations = pgTable("post_locations", {
  id: serial("id").primaryKey(),
  postId: integer("post_id").notNull().references(() => communityPosts.id),
  name: text("name").notNull(),
  latitude: real("latitude"),
  longitude: real("longitude"),
  address: text("address"),
});

// Post Tags (tag users in posts)
export const postTags = pgTable("post_tags", {
  id: serial("id").primaryKey(),
  postId: integer("post_id").notNull().references(() => communityPosts.id),
  userId: integer("user_id").notNull().references(() => users.id),
  x: real("x"), // position in image (0-1)
  y: real("y"),
});

// Post Music
export const postMusic = pgTable("post_music", {
  id: serial("id").primaryKey(),
  postId: integer("post_id").notNull().references(() => communityPosts.id),
  trackName: text("track_name").notNull(),
  artistName: text("artist_name").notNull(),
  previewUrl: text("preview_url"),
  albumArt: text("album_art"),
  durationMs: integer("duration_ms"),
});

// Comment Replies (nested comments)
export const commentReplies = pgTable("comment_replies", {
  id: serial("id").primaryKey(),
  commentId: integer("comment_id").notNull().references(() => postComments.id),
  userId: integer("user_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  likes: integer("likes").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Saved Post Collections
export const savedCollections = pgTable("saved_collections", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  coverImage: text("cover_image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const savedCollectionPosts = pgTable("saved_collection_posts", {
  id: serial("id").primaryKey(),
  collectionId: integer("collection_id").notNull().references(() => savedCollections.id),
  postId: integer("post_id").notNull().references(() => communityPosts.id),
  addedAt: timestamp("added_at").defaultNow().notNull(),
});

// Notifications
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  type: text("type").notNull(), // like, comment, follow, mention, story_reply
  actorId: integer("actor_id").references(() => users.id),
  postId: integer("post_id").references(() => communityPosts.id),
  storyId: integer("story_id").references(() => stories.id),
  commentId: integer("comment_id").references(() => postComments.id),
  content: text("content"),
  isRead: boolean("is_read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Schemas and Types for new tables
export const insertMessageReactionSchema = createInsertSchema(messageReactions).pick({
  messageId: true,
  userId: true,
  emoji: true,
});
export type InsertMessageReaction = z.infer<typeof insertMessageReactionSchema>;
export type MessageReaction = typeof messageReactions.$inferSelect;

export const insertMessageMediaSchema = createInsertSchema(messageMedia).pick({
  messageId: true,
  mediaType: true,
  mediaUrl: true,
  thumbnailUrl: true,
  duration: true,
});
export type InsertMessageMedia = z.infer<typeof insertMessageMediaSchema>;
export type MessageMedia = typeof messageMedia.$inferSelect;

export const insertUserPresenceSchema = createInsertSchema(userPresence).pick({
  userId: true,
  isOnline: true,
  typingInConversation: true,
});
export type InsertUserPresence = z.infer<typeof insertUserPresenceSchema>;
export type UserPresence = typeof userPresence.$inferSelect;


export const insertStoryReplySchema = createInsertSchema(storyReplies).pick({
  storyId: true,
  userId: true,
  content: true,
  emoji: true,
});
export type InsertStoryReply = z.infer<typeof insertStoryReplySchema>;
export type StoryReply = typeof storyReplies.$inferSelect;

export const insertPostLocationSchema = createInsertSchema(postLocations).pick({
  postId: true,
  name: true,
  latitude: true,
  longitude: true,
  address: true,
});
export type InsertPostLocation = z.infer<typeof insertPostLocationSchema>;
export type PostLocation = typeof postLocations.$inferSelect;

export const insertNotificationSchema = createInsertSchema(notifications).pick({
  userId: true,
  type: true,
  actorId: true,
  postId: true,
  storyId: true,
  content: true,
});
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

// Advertising system tables
export const advertisers = pgTable("advertisers", {
  id: serial("id").primaryKey(),
  companyName: text("company_name").notNull(),
  contactEmail: text("contact_email").notNull(),
  contactPhone: text("contact_phone"),
  billingAddress: text("billing_address"),
  stripeCustomerId: text("stripe_customer_id"),
  status: text("status").notNull().default("active"), // active, suspended, cancelled
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const adCampaigns = pgTable("ad_campaigns", {
  id: serial("id").primaryKey(),
  advertiserId: integer("advertiser_id").references(() => advertisers.id).notNull(),
  name: text("name").notNull(),
  type: text("type").notNull(), // featured_post, top10_placement, review_promotion, sponsored_content
  status: text("status").notNull().default("draft"), // draft, pending, active, paused, completed
  budget: real("budget").notNull(),
  dailyBudget: real("daily_budget"),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  targeting: json("targeting").$type<{
    regions?: string[];
    subscriptionTiers?: string[];
    ageGroups?: string[];
    interests?: string[];
  }>(),
  impressions: integer("impressions").default(0),
  clicks: integer("clicks").default(0),
  conversions: integer("conversions").default(0),
  spent: real("spent").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const sponsoredPosts = pgTable("sponsored_posts", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id").references(() => adCampaigns.id).notNull(),
  postId: integer("post_id").references(() => communityPosts.id),
  title: text("title").notNull(),
  content: text("content").notNull(),
  imageUrl: text("image_url"),
  ctaText: text("cta_text"),
  ctaUrl: text("cta_url"),
  position: text("position").notNull(), // feed, story, discovery
  priority: integer("priority").default(0), // Higher priority shows first
  createdAt: timestamp("created_at").defaultNow(),
});

export const sponsoredTequilas = pgTable("sponsored_tequilas", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id").references(() => adCampaigns.id).notNull(),
  tequilaId: integer("tequila_id").references(() => tequilas.id).notNull(),
  placement: text("placement").notNull(), // top10_weekly, featured_home, discovery_boost
  boostPercentage: integer("boost_percentage").default(0), // Ranking boost %
  customDescription: text("custom_description"),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const sponsoredReviews = pgTable("sponsored_reviews", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id").references(() => adCampaigns.id).notNull(),
  reviewId: integer("review_id").references(() => tequilaReviews.id),
  tequilaId: integer("tequila_id").references(() => tequilas.id).notNull(),
  reviewerName: text("reviewer_name").notNull(),
  reviewerTitle: text("reviewer_title"), // e.g., "Tequila Expert", "Master Distiller"
  reviewContent: text("review_content").notNull(),
  rating: integer("rating").notNull(), // 1-100
  highlights: json("highlights").$type<string[]>(), // Key points to emphasize
  priority: integer("priority").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const contentCreations = pgTable("content_creations", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id").references(() => adCampaigns.id).notNull(),
  type: text("type").notNull(), // blog, youtube_video, instagram_reel, tiktok
  title: text("title").notNull(),
  description: text("description"),
  contentUrl: text("content_url"),
  platform: text("platform").notNull(), // internal, youtube, instagram, tiktok
  status: text("status").notNull().default("planning"), // planning, production, published
  publishDate: timestamp("publish_date"),
  metrics: json("metrics").$type<{
    views?: number;
    likes?: number;
    shares?: number;
    engagement?: number;
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const adAnalytics = pgTable("ad_analytics", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id").references(() => adCampaigns.id).notNull(),
  date: date("date").notNull(),
  impressions: integer("impressions").default(0),
  clicks: integer("clicks").default(0),
  conversions: integer("conversions").default(0),
  spent: real("spent").default(0),
  ctr: real("ctr"), // Click-through rate
  cpc: real("cpc"), // Cost per click
  cpm: real("cpm"), // Cost per thousand impressions
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas for advertising
export const insertAdvertiserSchema = createInsertSchema(advertisers).pick({
  companyName: true,
  contactEmail: true,
  contactPhone: true,
  billingAddress: true,
  stripeCustomerId: true,
  status: true,
});

export const insertAdCampaignSchema = createInsertSchema(adCampaigns).pick({
  advertiserId: true,
  name: true,
  type: true,
  status: true,
  budget: true,
  dailyBudget: true,
  startDate: true,
  endDate: true,
  targeting: true,
});

export const insertSponsoredPostSchema = createInsertSchema(sponsoredPosts).pick({
  campaignId: true,
  postId: true,
  title: true,
  content: true,
  imageUrl: true,
  ctaText: true,
  ctaUrl: true,
  position: true,
  priority: true,
});

export const insertSponsoredTequilaSchema = createInsertSchema(sponsoredTequilas).pick({
  campaignId: true,
  tequilaId: true,
  placement: true,
  boostPercentage: true,
  customDescription: true,
  startDate: true,
  endDate: true,
});

export const insertSponsoredReviewSchema = createInsertSchema(sponsoredReviews).pick({
  campaignId: true,
  reviewId: true,
  tequilaId: true,
  reviewerName: true,
  reviewerTitle: true,
  reviewContent: true,
  rating: true,
  highlights: true,
  priority: true,
});

export const insertContentCreationSchema = createInsertSchema(contentCreations).pick({
  campaignId: true,
  type: true,
  title: true,
  description: true,
  contentUrl: true,
  platform: true,
  status: true,
  publishDate: true,
  metrics: true,
});

export const insertAdAnalyticsSchema = createInsertSchema(adAnalytics).pick({
  campaignId: true,
  date: true,
  impressions: true,
  clicks: true,
  conversions: true,
  spent: true,
  ctr: true,
  cpc: true,
  cpm: true,
});

// Type exports for advertising
export type Advertiser = typeof advertisers.$inferSelect;
export type InsertAdvertiser = z.infer<typeof insertAdvertiserSchema>;

export type AdCampaign = typeof adCampaigns.$inferSelect;
export type InsertAdCampaign = z.infer<typeof insertAdCampaignSchema>;

export type SponsoredPost = typeof sponsoredPosts.$inferSelect;
export type InsertSponsoredPost = z.infer<typeof insertSponsoredPostSchema>;

export type SponsoredTequila = typeof sponsoredTequilas.$inferSelect;
export type InsertSponsoredTequila = z.infer<typeof insertSponsoredTequilaSchema>;

export type SponsoredReview = typeof sponsoredReviews.$inferSelect;
export type InsertSponsoredReview = z.infer<typeof insertSponsoredReviewSchema>;

export type ContentCreation = typeof contentCreations.$inferSelect;
export type InsertContentCreation = z.infer<typeof insertContentCreationSchema>;

export type AdAnalytics = typeof adAnalytics.$inferSelect;
export type InsertAdAnalytics = z.infer<typeof insertAdAnalyticsSchema>;

// Venues
export const venues = pgTable("venues", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  address: text("address").notNull(),
  city: varchar("city", { length: 100 }).notNull(),
  state: varchar("state", { length: 100 }),
  country: varchar("country", { length: 100 }).notNull(),
  countryCode: varchar("country_code", { length: 5 }), // ISO 3166-1 alpha-2
  regionId: varchar("region_id", { length: 50 }), // e.g., "north-america", "southeast-asia"
  postalCode: varchar("postal_code", { length: 20 }),
  latitude: decimal("latitude", { precision: 10, scale: 8 }),
  longitude: decimal("longitude", { precision: 11, scale: 8 }),
  phone: varchar("phone", { length: 50 }),
  email: varchar("email", { length: 255 }),
  website: varchar("website", { length: 255 }),
  logo: text("logo"),
  photos: text("photos").array(),
  description: text("description"),
  openingHours: jsonb("opening_hours"),
  features: text("features").array(),
  partnerSince: timestamp("partner_since"),
  stripeAccountId: varchar("stripe_account_id", { length: 255 }),
  commissionRate: decimal("commission_rate", { precision: 5, scale: 2 }).default("20.00"), // Platform commission %
  ownerUserId: integer("owner_user_id").references(() => users.id),
  isActive: boolean("is_active").default(true),
  isFeatured: boolean("is_featured").default(false),
  featuredUntil: timestamp("featured_until"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Rate Limits (DB-backed, survives restarts)
export const rateLimits = pgTable("rate_limits", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Shot Gifts
export const shotGifts = pgTable("shot_gifts", {
  id: serial("id").primaryKey(),
  senderId: integer("sender_id").notNull().references(() => users.id),
  recipientId: integer("recipient_id").notNull().references(() => users.id),
  venueId: integer("venue_id").notNull().references(() => venues.id),
  tequilaId: integer("tequila_id").references(() => tequilas.id),
  message: text("message"),
  occasion: varchar("occasion", { length: 50 }),
  tipAmount: decimal("tip_amount", { precision: 10, scale: 2 }).default("0"),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(), // Price in USD
  platformFee: decimal("platform_fee", { precision: 10, scale: 2 }).notNull(),
  venuePayout: decimal("venue_payout", { precision: 10, scale: 2 }).notNull(),
  status: varchar("status", { length: 50 }).notNull().default("pending"), // pending_payment, pending, paid, partially_redeemed, redeemed, expired, refunded
  stripePaymentIntentId: varchar("stripe_payment_intent_id", { length: 255 }),
  redemptionCode: varchar("redemption_code", { length: 50 }).unique(),
  idempotencyKey: varchar("idempotency_key", { length: 100 }),
  redeemedAt: timestamp("redeemed_at"),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow()
});

// Shot Gift Items (individual items in a multi-item order)
export const shotGiftItems = pgTable("shot_gift_items", {
  id: serial("id").primaryKey(),
  shotGiftId: integer("shot_gift_id").notNull().references(() => shotGifts.id),
  itemName: varchar("item_name", { length: 255 }).notNull(),
  itemCategory: varchar("item_category", { length: 50 }).notNull(),
  quantity: integer("quantity").notNull().default(1),
  redeemedQuantity: integer("redeemed_quantity").notNull().default(0),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull(),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow()
});

// In-App Notifications
export const inAppNotifications = pgTable("in_app_notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  type: varchar("type", { length: 50 }).notNull(), // shot_received, shot_redeemed, shot_expired, refund
  title: varchar("title", { length: 255 }).notNull(),
  body: text("body"),
  data: jsonb("data").$type<Record<string, any>>(),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow()
});

// Venue Menu Items (available shots/tequilas at each venue)
export const venueMenuItems = pgTable("venue_menu_items", {
  id: serial("id").primaryKey(),
  venueId: integer("venue_id").notNull().references(() => venues.id),
  tequilaId: integer("tequila_id").references(() => tequilas.id),
  customName: varchar("custom_name", { length: 255 }), // If venue has custom item not in our DB
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  isAvailable: boolean("is_available").default(true),
  category: varchar("category", { length: 50 }), // shot, cocktail, flight
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow()
});

// Payment Methods
export const paymentMethods = pgTable("payment_methods", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  type: varchar("type", { length: 50 }).notNull(), // card, apple_pay, google_pay
  stripePaymentMethodId: varchar("stripe_payment_method_id", { length: 255 }).notNull(),
  last4: varchar("last4", { length: 4 }),
  brand: varchar("brand", { length: 50 }),
  expiryMonth: integer("expiry_month"),
  expiryYear: integer("expiry_year"),
  isDefault: boolean("is_default").default(false),
  createdAt: timestamp("created_at").defaultNow()
});

// Venue Analytics
export const venueAnalytics = pgTable("venue_analytics", {
  id: serial("id").primaryKey(),
  venueId: integer("venue_id").notNull().references(() => venues.id),
  date: date("date").notNull(),
  shotsReceived: integer("shots_received").default(0),
  shotsRedeemed: integer("shots_redeemed").default(0),
  revenue: decimal("revenue", { precision: 10, scale: 2 }).default("0"),
  uniqueCustomers: integer("unique_customers").default(0),
  avgRedemptionTime: integer("avg_redemption_time"), // in minutes
  topTequila: integer("top_tequila").references(() => tequilas.id),
  createdAt: timestamp("created_at").defaultNow()
});

// ============================================
// VENUE USERS (Portal Access)
// ============================================
export const venueUsers = pgTable("venue_users", {
  id: serial("id").primaryKey(),
  venueId: integer("venue_id").notNull().references(() => venues.id),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: text("password").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  role: varchar("role", { length: 50 }).notNull().default("staff"), // owner, manager, staff
  phone: varchar("phone", { length: 50 }),
  avatar: text("avatar"),
  isActive: boolean("is_active").default(true),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ============================================
// ADMIN USERS (Internal Dashboard Access)
// ============================================
export const adminUsers = pgTable("admin_users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: text("password").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  role: varchar("role", { length: 50 }).notNull().default("admin"), // super_admin, admin, support, marketing
  avatar: text("avatar"),
  permissions: jsonb("permissions").$type<string[]>().default([]), // granular permissions
  isActive: boolean("is_active").default(true),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});


// Payout line items (individual shots in a payout)
export const venuePayoutItems = pgTable("venue_payout_items", {
  id: serial("id").primaryKey(),
  payoutId: integer("payout_id").notNull().references(() => venuePayouts.id),
  shotGiftId: integer("shot_gift_id").notNull().references(() => shotGifts.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// ============================================
// AD PLACEMENTS (Home Page Featured/Top 10)
// ============================================
export const adPlacements = pgTable("ad_placements", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(), // "Featured Tequila Slot 1", "Top 10 Position 1"
  slotType: varchar("slot_type", { length: 50 }).notNull(), // featured_hero, featured_carousel, top_10, sponsored_post
  position: integer("position").notNull().default(1), // Position in the list/carousel
  pageLocation: varchar("page_location", { length: 100 }).notNull().default("home"), // home, discover, brands, search
  isActive: boolean("is_active").default(true),
  pricePerDay: decimal("price_per_day", { precision: 10, scale: 2 }),
  pricePerWeek: decimal("price_per_week", { precision: 10, scale: 2 }),
  pricePerMonth: decimal("price_per_month", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow(),
});

// Ad slot bookings (which tequila/brand is in which placement)
export const adSlotBookings = pgTable("ad_slot_bookings", {
  id: serial("id").primaryKey(),
  placementId: integer("placement_id").notNull().references(() => adPlacements.id),
  campaignId: integer("campaign_id").references(() => adCampaigns.id),
  tequilaId: integer("tequila_id").references(() => tequilas.id),
  brandId: integer("brand_id").references(() => brands.id),
  advertiserId: integer("advertiser_id").references(() => advertisers.id),
  customTitle: varchar("custom_title", { length: 255 }),
  customDescription: text("custom_description"),
  customImageUrl: text("custom_image_url"),
  linkUrl: text("link_url"),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  status: varchar("status", { length: 50 }).notNull().default("pending"), // pending, active, completed, cancelled
  impressions: integer("impressions").default(0),
  clicks: integer("clicks").default(0),
  revenue: decimal("revenue", { precision: 10, scale: 2 }).default("0"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});



// ============================================
// APP METRICS (For Admin Dashboard)
// ============================================
export const appMetrics = pgTable("app_metrics", {
  id: serial("id").primaryKey(),
  metricDate: date("metric_date").notNull(),
  totalUsers: integer("total_users").default(0),
  newUsers: integer("new_users").default(0),
  activeUsers: integer("active_users").default(0), // DAU
  totalScans: integer("total_scans").default(0),
  totalRatings: integer("total_ratings").default(0),
  totalPosts: integer("total_posts").default(0),
  totalShotsPurchased: integer("total_shots_purchased").default(0),
  totalShotsRedeemed: integer("total_shots_redeemed").default(0),
  totalRevenue: decimal("total_revenue", { precision: 12, scale: 2 }).default("0"),
  adRevenue: decimal("ad_revenue", { precision: 12, scale: 2 }).default("0"),
  subscriptionRevenue: decimal("subscription_revenue", { precision: 12, scale: 2 }).default("0"),
  shotRevenue: decimal("shot_revenue", { precision: 12, scale: 2 }).default("0"),
  freeUsers: integer("free_users").default(0),
  premiumUsers: integer("premium_users").default(0),
  proUsers: integer("pro_users").default(0),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  dateUnique: unique().on(table.metricDate),
}));

// Zod schemas for venues and shot gifts
export const insertVenueSchema = createInsertSchema(venues).pick({
  name: true,
  address: true,
  city: true,
  state: true,
  country: true,
  countryCode: true,
  regionId: true,
  postalCode: true,
  latitude: true,
  longitude: true,
  phone: true,
  email: true,
  website: true,
  logo: true,
  photos: true,
  description: true,
  openingHours: true,
  features: true,
  stripeAccountId: true,
  commissionRate: true,
});

export const insertShotGiftSchema = createInsertSchema(shotGifts).pick({
  senderId: true,
  recipientId: true,
  venueId: true,
  tequilaId: true,
  message: true,
  occasion: true,
  tipAmount: true,
  amount: true,
  platformFee: true,
  venuePayout: true,
  expiresAt: true,
});

export const insertShotGiftItemSchema = createInsertSchema(shotGiftItems).pick({
  shotGiftId: true,
  itemName: true,
  itemCategory: true,
  quantity: true,
  unitPrice: true,
  totalPrice: true,
  description: true,
});

export const insertInAppNotificationSchema = createInsertSchema(inAppNotifications).pick({
  userId: true,
  type: true,
  title: true,
  body: true,
  data: true,
});

export const insertVenueMenuItemSchema = createInsertSchema(venueMenuItems).pick({
  venueId: true,
  tequilaId: true,
  customName: true,
  price: true,
  category: true,
  description: true,
});

export const insertPaymentMethodSchema = createInsertSchema(paymentMethods).pick({
  userId: true,
  type: true,
  stripePaymentMethodId: true,
  last4: true,
  brand: true,
  expiryMonth: true,
  expiryYear: true,
});

export const insertVenueAnalyticsSchema = createInsertSchema(venueAnalytics).pick({
  venueId: true,
  date: true,
  shotsReceived: true,
  shotsRedeemed: true,
  revenue: true,
  uniqueCustomers: true,
  avgRedemptionTime: true,
  topTequila: true,
});

// Type exports for venues and shot gifts
export type Venue = typeof venues.$inferSelect;
export type InsertVenue = z.infer<typeof insertVenueSchema>;

export type ShotGift = typeof shotGifts.$inferSelect;
export type InsertShotGift = z.infer<typeof insertShotGiftSchema>;

export type ShotGiftItem = typeof shotGiftItems.$inferSelect;
export type InsertShotGiftItem = z.infer<typeof insertShotGiftItemSchema>;

export type InAppNotification = typeof inAppNotifications.$inferSelect;
export type InsertInAppNotification = z.infer<typeof insertInAppNotificationSchema>;

export type VenueMenuItem = typeof venueMenuItems.$inferSelect;
export type InsertVenueMenuItem = z.infer<typeof insertVenueMenuItemSchema>;

export type PaymentMethod = typeof paymentMethods.$inferSelect;
export type InsertPaymentMethod = z.infer<typeof insertPaymentMethodSchema>;

export type VenueAnalytics = typeof venueAnalytics.$inferSelect;
export type InsertVenueAnalytics = z.infer<typeof insertVenueAnalyticsSchema>;

// Payment Audit Log
export const paymentAuditLog = pgTable("payment_audit_log", {
  id: serial("id").primaryKey(),
  eventType: varchar("event_type", { length: 100 }).notNull(),
  shotGiftId: integer("shot_gift_id").references(() => shotGifts.id),
  userId: integer("user_id").references(() => users.id),
  stripeEventId: varchar("stripe_event_id", { length: 255 }),
  amount: decimal("amount", { precision: 10, scale: 2 }),
  status: varchar("status", { length: 50 }),
  errorMessage: text("error_message"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPaymentAuditLogSchema = createInsertSchema(paymentAuditLog).omit({ id: true, createdAt: true });
export type InsertPaymentAuditLog = z.infer<typeof insertPaymentAuditLogSchema>;
export type PaymentAuditLog = typeof paymentAuditLog.$inferSelect;

// Refund Requests
export const refundRequests = pgTable("refund_requests", {
  id: serial("id").primaryKey(),
  shotGiftId: integer("shot_gift_id").notNull().references(() => shotGifts.id),
  userId: integer("user_id").notNull().references(() => users.id),
  reason: text("reason").notNull(),
  status: varchar("status", { length: 50 }).notNull().default("pending"),
  adminNotes: text("admin_notes"),
  stripeRefundId: varchar("stripe_refund_id", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow(),
  resolvedAt: timestamp("resolved_at"),
});

export const insertRefundRequestSchema = createInsertSchema(refundRequests).omit({ id: true, createdAt: true, resolvedAt: true });
export type InsertRefundRequest = z.infer<typeof insertRefundRequestSchema>;
export type RefundRequest = typeof refundRequests.$inferSelect;

export const emailLog = pgTable("email_log", {
  id: serial("id").primaryKey(),
  recipientEmail: varchar("recipient_email", { length: 255 }).notNull(),
  subject: varchar("subject", { length: 500 }).notNull(),
  status: varchar("status", { length: 50 }).notNull().default("queued"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas for new admin/venue tables
export const insertVenueUserSchema = createInsertSchema(venueUsers).pick({
  venueId: true,
  email: true,
  password: true,
  name: true,
  role: true,
  phone: true,
  avatar: true,
});

export const insertAdminUserSchema = createInsertSchema(adminUsers).pick({
  email: true,
  password: true,
  name: true,
  role: true,
  avatar: true,
  permissions: true,
});


export const insertVenuePayoutItemSchema = createInsertSchema(venuePayoutItems).pick({
  payoutId: true,
  shotGiftId: true,
  amount: true,
});

export const insertAdPlacementSchema = createInsertSchema(adPlacements).pick({
  name: true,
  slotType: true,
  position: true,
  pageLocation: true,
  isActive: true,
  pricePerDay: true,
  pricePerWeek: true,
  pricePerMonth: true,
});

export const insertAdSlotBookingSchema = createInsertSchema(adSlotBookings).pick({
  placementId: true,
  campaignId: true,
  tequilaId: true,
  brandId: true,
  advertiserId: true,
  customTitle: true,
  customDescription: true,
  customImageUrl: true,
  linkUrl: true,
  startDate: true,
  endDate: true,
  status: true,
});

export const insertAppMetricsSchema = createInsertSchema(appMetrics).omit({
  id: true,
  createdAt: true,
});

// Type exports for new tables
export type VenueUser = typeof venueUsers.$inferSelect;
export type InsertVenueUser = z.infer<typeof insertVenueUserSchema>;

export type AdminUser = typeof adminUsers.$inferSelect;
export type InsertAdminUser = z.infer<typeof insertAdminUserSchema>;


export type VenuePayoutItem = typeof venuePayoutItems.$inferSelect;
export type InsertVenuePayoutItem = z.infer<typeof insertVenuePayoutItemSchema>;

export type AdPlacement = typeof adPlacements.$inferSelect;
export type InsertAdPlacement = z.infer<typeof insertAdPlacementSchema>;

export type AdSlotBooking = typeof adSlotBookings.$inferSelect;
export type InsertAdSlotBooking = z.infer<typeof insertAdSlotBookingSchema>;

export type AppMetric = typeof appMetrics.$inferSelect;
export type InsertAppMetric = z.infer<typeof insertAppMetricsSchema>;

// ============================================
// STORIES (24-hour disappearing content)
// ============================================
export const stories = pgTable("stories", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  mediaUrl: text("media_url").notNull(),
  mediaType: text("media_type").notNull(), // "image" or "video"
  duration: integer("duration").default(5), // seconds to display (for images)
  caption: text("caption"),
  location: text("location"),
  musicTrack: text("music_track"),
  stickers: json("stickers").$type<Array<{type: string; x: number; y: number; data: any}>>(),
  filters: json("filters").$type<{name: string; intensity: number}[]>(),
  viewCount: integer("view_count").default(0),
  isCloseFriends: boolean("is_close_friends").default(false), // Close friends only story
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const storyViews = pgTable("story_views", {
  id: serial("id").primaryKey(),
  storyId: integer("story_id").notNull().references(() => stories.id),
  userId: integer("user_id").notNull().references(() => users.id),
  viewedAt: timestamp("viewed_at").defaultNow(),
}, (table) => ({
  storyViewUnique: unique().on(table.storyId, table.userId),
}));

export const storyReactions = pgTable("story_reactions", {
  id: serial("id").primaryKey(),
  storyId: integer("story_id").notNull().references(() => stories.id),
  userId: integer("user_id").notNull().references(() => users.id),
  emoji: text("emoji").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const storyHighlights = pgTable("story_highlights", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  coverImageUrl: text("cover_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const storyHighlightItems = pgTable("story_highlight_items", {
  id: serial("id").primaryKey(),
  highlightId: integer("highlight_id").notNull().references(() => storyHighlights.id),
  storyId: integer("story_id").notNull().references(() => stories.id),
  orderIndex: integer("order_index").default(0),
  addedAt: timestamp("added_at").defaultNow(),
});

// ============================================
// CLOSE FRIENDS (Story privacy feature)
// ============================================
export const closeFriends = pgTable("close_friends", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  friendId: integer("friend_id").notNull().references(() => users.id),
  addedAt: timestamp("added_at").defaultNow(),
}, (table) => ({
  closeFriendUnique: unique().on(table.userId, table.friendId),
}));

// ============================================
// STORY DRAFTS (Save stories for later)
// ============================================
export const storyDrafts = pgTable("story_drafts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  mediaUrl: text("media_url").notNull(),
  mediaType: text("media_type").notNull(), // "image" or "video"
  caption: text("caption"),
  location: text("location"),
  musicTrackId: text("music_track_id"),
  musicTrackName: text("music_track_name"),
  musicArtist: text("music_artist"),
  musicPreviewUrl: text("music_preview_url"),
  elements: json("elements").$type<Array<{id: string; type: string; x: number; y: number; scale: number; rotation: number; content: any}>>(),
  drawPaths: json("draw_paths").$type<Array<{points: {x: number; y: number}[]; color: string; size: number; isEraser: boolean}>>(),
  activeFilter: text("active_filter"),
  isCloseFriends: boolean("is_close_friends").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ============================================
// SCHEDULED STORIES (Post stories later)
// ============================================
export const scheduledStories = pgTable("scheduled_stories", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  mediaUrl: text("media_url").notNull(),
  mediaType: text("media_type").notNull(),
  caption: text("caption"),
  location: text("location"),
  musicTrackId: text("music_track_id"),
  musicTrackName: text("music_track_name"),
  musicArtist: text("music_artist"),
  musicPreviewUrl: text("music_preview_url"),
  elements: json("elements").$type<Array<{id: string; type: string; x: number; y: number; scale: number; rotation: number; content: any}>>(),
  drawPaths: json("draw_paths").$type<Array<{points: {x: number; y: number}[]; color: string; size: number; isEraser: boolean}>>(),
  activeFilter: text("active_filter"),
  isCloseFriends: boolean("is_close_friends").default(false),
  scheduledFor: timestamp("scheduled_for").notNull(),
  status: text("status").notNull().default("pending"), // pending, published, cancelled
  publishedStoryId: integer("published_story_id").references(() => stories.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// ============================================
// STORY ARCHIVE (Keep expired stories)
// ============================================
export const storyArchive = pgTable("story_archive", {
  id: serial("id").primaryKey(),
  originalStoryId: integer("original_story_id").notNull(),
  userId: integer("user_id").notNull().references(() => users.id),
  mediaUrl: text("media_url").notNull(),
  mediaType: text("media_type").notNull(),
  caption: text("caption"),
  location: text("location"),
  musicTrackId: text("music_track_id"),
  musicTrackName: text("music_track_name"),
  musicArtist: text("music_artist"),
  viewCount: integer("view_count").default(0),
  reactionCount: integer("reaction_count").default(0),
  replyCount: integer("reply_count").default(0),
  originalCreatedAt: timestamp("original_created_at").notNull(),
  archivedAt: timestamp("archived_at").defaultNow(),
});

// ============================================
// STORY MUSIC LIBRARY (Searchable tracks)
// ============================================
export const storyMusicTracks = pgTable("story_music_tracks", {
  id: serial("id").primaryKey(),
  externalId: text("external_id"), // Spotify/Apple Music ID
  name: text("name").notNull(),
  artist: text("artist").notNull(),
  album: text("album"),
  albumArtUrl: text("album_art_url"),
  previewUrl: text("preview_url"), // 30-second preview
  duration: integer("duration"), // in seconds
  genre: text("genre"),
  isPopular: boolean("is_popular").default(false),
  usageCount: integer("usage_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// ============================================
// AR EFFECTS/FILTERS (Face filters, backgrounds)
// ============================================
export const storyArEffects = pgTable("story_ar_effects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(), // face, background, color, frame, overlay
  thumbnailUrl: text("thumbnail_url").notNull(),
  effectData: json("effect_data").$type<{type: string; assets: string[]; settings: Record<string, any>}>(),
  isPremium: boolean("is_premium").default(false),
  usageCount: integer("usage_count").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// ============================================
// INTERACTIVE STORY STICKERS (Polls, Quizzes, Sliders, Countdowns)
// ============================================
export const storyPolls = pgTable("story_polls", {
  id: serial("id").primaryKey(),
  storyId: integer("story_id").notNull().references(() => stories.id),
  question: text("question").notNull(),
  options: json("options").$type<string[]>().notNull(),
  votes: json("votes").$type<Record<string, number>>().default({}), // option -> count
  createdAt: timestamp("created_at").defaultNow(),
});

export const storyPollVotes = pgTable("story_poll_votes", {
  id: serial("id").primaryKey(),
  pollId: integer("poll_id").notNull().references(() => storyPolls.id),
  userId: integer("user_id").notNull().references(() => users.id),
  selectedOption: text("selected_option").notNull(),
  votedAt: timestamp("voted_at").defaultNow(),
}, (table) => ({
  uniqueVote: unique().on(table.pollId, table.userId),
}));

export const storyQuizzes = pgTable("story_quizzes", {
  id: serial("id").primaryKey(),
  storyId: integer("story_id").notNull().references(() => stories.id),
  question: text("question").notNull(),
  options: json("options").$type<string[]>().notNull(),
  correctAnswer: integer("correct_answer").notNull(), // index of correct option
  attempts: json("attempts").$type<Record<string, number>>().default({}), // option -> count
  createdAt: timestamp("created_at").defaultNow(),
});

export const storyQuizAttempts = pgTable("story_quiz_attempts", {
  id: serial("id").primaryKey(),
  quizId: integer("quiz_id").notNull().references(() => storyQuizzes.id),
  userId: integer("user_id").notNull().references(() => users.id),
  selectedOption: integer("selected_option").notNull(),
  isCorrect: boolean("is_correct").notNull(),
  attemptedAt: timestamp("attempted_at").defaultNow(),
}, (table) => ({
  uniqueAttempt: unique().on(table.quizId, table.userId),
}));

export const storySliders = pgTable("story_sliders", {
  id: serial("id").primaryKey(),
  storyId: integer("story_id").notNull().references(() => stories.id),
  question: text("question").notNull(),
  emoji: text("emoji").default("😍"), // Slider emoji indicator
  averageValue: real("average_value").default(0),
  responseCount: integer("response_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const storySliderResponses = pgTable("story_slider_responses", {
  id: serial("id").primaryKey(),
  sliderId: integer("slider_id").notNull().references(() => storySliders.id),
  userId: integer("user_id").notNull().references(() => users.id),
  value: real("value").notNull(), // 0.0 to 1.0
  respondedAt: timestamp("responded_at").defaultNow(),
}, (table) => ({
  uniqueResponse: unique().on(table.sliderId, table.userId),
}));

export const storyCountdowns = pgTable("story_countdowns", {
  id: serial("id").primaryKey(),
  storyId: integer("story_id").notNull().references(() => stories.id),
  title: text("title").notNull(),
  endTime: timestamp("end_time").notNull(),
  reminderCount: integer("reminder_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const storyCountdownReminders = pgTable("story_countdown_reminders", {
  id: serial("id").primaryKey(),
  countdownId: integer("countdown_id").notNull().references(() => storyCountdowns.id),
  userId: integer("user_id").notNull().references(() => users.id),
  setAt: timestamp("set_at").defaultNow(),
}, (table) => ({
  uniqueReminder: unique().on(table.countdownId, table.userId),
}));

// ============================================
// ADD YOURS CHAINS (Viral story stickers)
// ============================================
export const addYoursChains = pgTable("add_yours_chains", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => users.id),
  prompt: text("prompt").notNull(),
  emoji: text("emoji").default("✨"),
  participantCount: integer("participant_count").default(0),
  viewCount: integer("view_count").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const addYoursParticipations = pgTable("add_yours_participations", {
  id: serial("id").primaryKey(),
  chainId: integer("chain_id").notNull().references(() => addYoursChains.id),
  userId: integer("user_id").notNull().references(() => users.id),
  storyId: integer("story_id").notNull().references(() => stories.id),
  participatedAt: timestamp("participated_at").defaultNow(),
}, (table) => ({
  uniqueParticipation: unique().on(table.chainId, table.userId),
}));

// ============================================
// STORY LINK STICKERS (Swipe up URLs)
// ============================================
export const storyLinks = pgTable("story_links", {
  id: serial("id").primaryKey(),
  storyId: integer("story_id").notNull().references(() => stories.id),
  url: text("url").notNull(),
  title: text("title"),
  thumbnailUrl: text("thumbnail_url"),
  clickCount: integer("click_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const storyLinkClicks = pgTable("story_link_clicks", {
  id: serial("id").primaryKey(),
  linkId: integer("link_id").notNull().references(() => storyLinks.id),
  userId: integer("user_id").references(() => users.id), // nullable for anonymous clicks
  clickedAt: timestamp("clicked_at").defaultNow(),
});

// ============================================
// LIVE STREAMS (Premium feature)
// ============================================
export const liveStreams = pgTable("live_streams", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  description: text("description"),
  thumbnailUrl: text("thumbnail_url"),
  streamKey: text("stream_key").notNull().unique(),
  status: text("status").notNull().default("scheduled"), // scheduled, live, ended
  category: text("category"), // tequila_tasting, masterclass, q_and_a, behind_scenes
  scheduledAt: timestamp("scheduled_at"),
  startedAt: timestamp("started_at"),
  endedAt: timestamp("ended_at"),
  viewerCount: integer("viewer_count").default(0),
  peakViewers: integer("peak_viewers").default(0),
  requiredTier: text("required_tier").default("premium"), // premium, pro
  replayUrl: text("replay_url"),
  isFeatured: boolean("is_featured").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const liveStreamViewers = pgTable("live_stream_viewers", {
  id: serial("id").primaryKey(),
  streamId: integer("stream_id").notNull().references(() => liveStreams.id),
  userId: integer("user_id").notNull().references(() => users.id),
  joinedAt: timestamp("joined_at").defaultNow(),
  leftAt: timestamp("left_at"),
  watchTime: integer("watch_time").default(0), // seconds
});

export const liveStreamChat = pgTable("live_stream_chat", {
  id: serial("id").primaryKey(),
  streamId: integer("stream_id").notNull().references(() => liveStreams.id),
  userId: integer("user_id").notNull().references(() => users.id),
  message: text("message").notNull(),
  isPinned: boolean("is_pinned").default(false),
  giftAmount: real("gift_amount"), // if this is a gift message
  createdAt: timestamp("created_at").defaultNow(),
});

// ============================================
// USER APP SETTINGS
// ============================================
export const userAppSettings = pgTable("user_app_settings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id).unique(),
  priceAlerts: boolean("price_alerts").default(true),
  newMasterclasses: boolean("new_masterclasses").default(true),
  clubUpdates: boolean("club_updates").default(false),
  profileVisibility: text("profile_visibility").default("public"),
  dataSharing: boolean("data_sharing").default(false),
  twoFactorAuth: boolean("two_factor_auth").default(false),
  language: text("language").default("English"),
  currency: text("currency").default("USD"),
  measurementUnits: text("measurement_units").default("Imperial"),
  offlineMode: boolean("offline_mode").default(true),
  autoPlayVideos: boolean("auto_play_videos").default(true),
  reduceMotion: boolean("reduce_motion").default(false),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UserAppSetting = typeof userAppSettings.$inferSelect;

// AI RECOMMENDATIONS
// ============================================
export const userPreferences = pgTable("user_preferences", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id).unique(),
  flavorPreferences: json("flavor_preferences").$type<{sweet: number; spicy: number; smoky: number; citrus: number; oak: number}>(),
  preferredTypes: text("preferred_types").array(), // blanco, reposado, anejo, etc
  priceRange: text("price_range"), // budget, mid, premium, luxury
  favoriteNoms: text("favorite_noms").array(),
  dislikedFlavors: text("disliked_flavors").array(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const userInteractions = pgTable("user_interactions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  targetType: text("target_type").notNull(), // tequila, post, user, story
  targetId: integer("target_id").notNull(),
  interactionType: text("interaction_type").notNull(), // view, like, save, share, purchase, rating
  weight: real("weight").default(1), // interaction strength
  metadata: json("metadata").$type<Record<string, any>>(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const aiRecommendations = pgTable("ai_recommendations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  recommendationType: text("recommendation_type").notNull(), // tequila, post, user, event
  targetId: integer("target_id").notNull(),
  score: real("score").notNull(), // 0-1 relevance score
  reason: text("reason"), // "Because you liked Clase Azul"
  isViewed: boolean("is_viewed").default(false),
  isActedOn: boolean("is_acted_on").default(false),
  generatedAt: timestamp("generated_at").defaultNow(),
  expiresAt: timestamp("expires_at"),
});

// ============================================
// ALGORITHM 100/100 - PERSONALIZATION ENGINE
// ============================================

// User interest scores by category (the "interest graph")
export const userInterestScores = pgTable("user_interest_scores", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  category: text("category").notNull(), // tequila_type, brand, region, content_type, user_id
  value: text("value").notNull(), // e.g., "reposado", "Clase Azul", "jalisco", "video"
  score: real("score").notNull().default(0), // -1 to 1 (negative = disinterest)
  interactionCount: integer("interaction_count").notNull().default(0),
  lastUpdated: timestamp("last_updated").defaultNow(),
}, (table) => ({
  userCategoryValueUnique: unique().on(table.userId, table.category, table.value),
}));

// Content tags for posts (for matching with interests)
export const contentTags = pgTable("content_tags", {
  id: serial("id").primaryKey(),
  postId: integer("post_id").notNull().references(() => communityPosts.id, { onDelete: 'cascade' }),
  tagCategory: text("tag_category").notNull(), // tequila_type, brand, topic, mood
  tagValue: text("tag_value").notNull(),
  confidence: real("confidence").default(1), // AI-assigned confidence 0-1
  createdAt: timestamp("created_at").defaultNow(),
});

// Negative feedback - "not interested" tracking
export const negativeFeedback = pgTable("negative_feedback", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  targetType: text("target_type").notNull(), // post, user, topic
  targetId: integer("target_id").notNull(),
  feedbackType: text("feedback_type").notNull(), // not_interested, hide, report, mute
  reason: text("reason"), // optional reason
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userFeedbackUnique: unique().on(table.userId, table.targetType, table.targetId),
}));

// Watch time events for video ranking
export const watchTimeEvents = pgTable("watch_time_events", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  postId: integer("post_id").notNull().references(() => communityPosts.id, { onDelete: 'cascade' }),
  watchDuration: integer("watch_duration").notNull(), // seconds watched
  totalDuration: integer("total_duration").notNull(), // total video length
  completionRate: real("completion_rate").notNull(), // 0-1
  loops: integer("loops").default(0), // how many times rewatched
  createdAt: timestamp("created_at").defaultNow(),
});

// Post impressions - track what users have seen (for diversity)
export const postImpressions = pgTable("post_impressions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  postId: integer("post_id").notNull().references(() => communityPosts.id, { onDelete: 'cascade' }),
  impressionType: text("impression_type").notNull(), // feed, discover, profile
  dwellTime: integer("dwell_time"), // milliseconds on screen
  engaged: boolean("engaged").default(false), // did they like/comment/save?
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userPostImpressionUnique: unique().on(table.userId, table.postId, table.impressionType),
}));

// Share analytics - track who shares and where
export const shareAnalytics = pgTable("share_analytics", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  postId: integer("post_id").notNull().references(() => communityPosts.id, { onDelete: 'cascade' }),
  shareDestination: text("share_destination").notNull(), // native, clipboard, story, dm, twitter, instagram, whatsapp
  recipientId: integer("recipient_id").references(() => users.id), // For DM shares
  metadata: jsonb("metadata"), // Additional share context
  createdAt: timestamp("created_at").defaultNow(),
});

// Save collections/folders for bookmarks
export const saveCollections = pgTable("save_collections", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  description: text("description"),
  coverImage: text("cover_image"),
  isPrivate: boolean("is_private").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Posts in collections (many-to-many)
export const collectionPosts = pgTable("collection_posts", {
  id: serial("id").primaryKey(),
  collectionId: integer("collection_id").notNull().references(() => saveCollections.id, { onDelete: 'cascade' }),
  postId: integer("post_id").notNull().references(() => communityPosts.id, { onDelete: 'cascade' }),
  addedAt: timestamp("added_at").defaultNow(),
}, (table) => ({
  collectionPostUnique: unique().on(table.collectionId, table.postId),
}));

// Reposts/Quote posts
export const reposts = pgTable("reposts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  originalPostId: integer("original_post_id").notNull().references(() => communityPosts.id, { onDelete: 'cascade' }),
  quoteContent: text("quote_content"), // null = simple repost, text = quote post
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userRepostUnique: unique().on(table.userId, table.originalPostId),
}));

// Pinned posts on profile
export const pinnedPosts = pgTable("pinned_posts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  postId: integer("post_id").notNull().references(() => communityPosts.id, { onDelete: 'cascade' }),
  position: integer("position").notNull().default(0), // Order of pins (max 3 typically)
  pinnedAt: timestamp("pinned_at").defaultNow(),
}, (table) => ({
  userPostPinUnique: unique().on(table.userId, table.postId),
}));

// Cold start user onboarding preferences
export const onboardingPreferences = pgTable("onboarding_preferences", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id).unique(),
  favoriteTypes: text("favorite_types").array(), // blanco, reposado, anejo, etc.
  experienceLevel: text("experience_level"), // beginner, intermediate, expert
  interests: text("interests").array(), // cocktails, sipping, collecting, education
  followedTopics: text("followed_topics").array(), // brands, regions, etc.
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ============================================
// CREATOR MONETIZATION
// ============================================
export const creatorProfiles = pgTable("creator_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id).unique(),
  displayName: text("display_name").notNull(),
  bio: text("bio"),
  stripeConnectId: text("stripe_connect_id"),
  isVerified: boolean("is_verified").default(false),
  followerCount: integer("follower_count").default(0),
  totalEarnings: real("total_earnings").default(0),
  monthlyEarnings: real("monthly_earnings").default(0),
  tipEnabled: boolean("tip_enabled").default(true),
  minimumTip: real("minimum_tip").default(1),
  subscriptionEnabled: boolean("subscription_enabled").default(false),
  subscriptionPrice: real("subscription_price"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const creatorSubscribers = pgTable("creator_subscribers", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id),
  subscriberId: integer("subscriber_id").notNull().references(() => users.id),
  status: text("status").notNull().default("active"), // active, cancelled, expired
  startedAt: timestamp("started_at").defaultNow(),
  expiresAt: timestamp("expires_at"),
  stripeSubscriptionId: text("stripe_subscription_id"),
}, (table) => ({
  creatorSubscriberUnique: unique().on(table.creatorId, table.subscriberId),
}));

export const creatorTips = pgTable("creator_tips", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id),
  tipperId: integer("tipper_id").notNull().references(() => users.id),
  amount: real("amount").notNull(),
  platformFee: real("platform_fee").notNull(),
  creatorPayout: real("creator_payout").notNull(),
  message: text("message"),
  postId: integer("post_id").references(() => communityPosts.id),
  streamId: integer("stream_id").references(() => liveStreams.id),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  status: text("status").notNull().default("pending"), // pending, completed, failed
  createdAt: timestamp("created_at").defaultNow(),
});

export const paidContent = pgTable("paid_content", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id),
  title: text("title").notNull(),
  description: text("description"),
  previewUrl: text("preview_url"),
  contentUrl: text("content_url").notNull(),
  contentType: text("content_type").notNull(), // video, image_set, tutorial, recipe
  price: real("price").notNull(),
  subscriberPrice: real("subscriber_price"), // discounted price for subscribers
  purchaseCount: integer("purchase_count").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const contentPurchases = pgTable("content_purchases", {
  id: serial("id").primaryKey(),
  contentId: integer("content_id").notNull().references(() => paidContent.id),
  buyerId: integer("buyer_id").notNull().references(() => users.id),
  amount: real("amount").notNull(),
  platformFee: real("platform_fee").notNull(),
  creatorPayout: real("creator_payout").notNull(),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  contentBuyerUnique: unique().on(table.contentId, table.buyerId),
}));

export const userFollows = pgTable("user_follows", {
  id: serial("id").primaryKey(),
  followerId: integer("follower_id").notNull().references(() => users.id),
  followingId: integer("following_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  followUnique: unique().on(table.followerId, table.followingId),
}));

// ============================================
// INSERT SCHEMAS FOR NEW TABLES
// ============================================
export const insertStorySchema = createInsertSchema(stories).pick({
  userId: true,
  mediaUrl: true,
  mediaType: true,
  duration: true,
  caption: true,
  location: true,
  musicTrack: true,
  stickers: true,
  filters: true,
  expiresAt: true,
});

export const insertStoryViewSchema = createInsertSchema(storyViews).pick({
  storyId: true,
  userId: true,
});

export const insertStoryReactionSchema = createInsertSchema(storyReactions).pick({
  storyId: true,
  userId: true,
  emoji: true,
});

export const insertStoryHighlightSchema = createInsertSchema(storyHighlights).pick({
  userId: true,
  title: true,
  coverImageUrl: true,
});

export const insertStoryHighlightItemSchema = createInsertSchema(storyHighlightItems).pick({
  highlightId: true,
  storyId: true,
  orderIndex: true,
});

export const insertCloseFriendSchema = createInsertSchema(closeFriends).pick({
  userId: true,
  friendId: true,
});

export const insertStoryDraftSchema = createInsertSchema(storyDrafts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertScheduledStorySchema = createInsertSchema(scheduledStories).omit({
  id: true,
  createdAt: true,
  publishedStoryId: true,
});

export const insertStoryArchiveSchema = createInsertSchema(storyArchive).omit({
  id: true,
  archivedAt: true,
});

export const insertStoryMusicTrackSchema = createInsertSchema(storyMusicTracks).omit({
  id: true,
  createdAt: true,
});

export const insertStoryArEffectSchema = createInsertSchema(storyArEffects).omit({
  id: true,
  createdAt: true,
});

export const insertLiveStreamSchema = createInsertSchema(liveStreams).pick({
  userId: true,
  title: true,
  description: true,
  thumbnailUrl: true,
  streamKey: true,
  category: true,
  scheduledAt: true,
  requiredTier: true,
});

export const insertLiveStreamViewerSchema = createInsertSchema(liveStreamViewers).pick({
  streamId: true,
  userId: true,
});

export const insertLiveStreamChatSchema = createInsertSchema(liveStreamChat).pick({
  streamId: true,
  userId: true,
  message: true,
  giftAmount: true,
});

export const insertUserPreferencesSchema = createInsertSchema(userPreferences).pick({
  userId: true,
  flavorPreferences: true,
  preferredTypes: true,
  priceRange: true,
  favoriteNoms: true,
  dislikedFlavors: true,
});

export const insertUserInteractionSchema = createInsertSchema(userInteractions).pick({
  userId: true,
  targetType: true,
  targetId: true,
  interactionType: true,
  weight: true,
  metadata: true,
});

export const insertAiRecommendationSchema = createInsertSchema(aiRecommendations).pick({
  userId: true,
  recommendationType: true,
  targetId: true,
  score: true,
  reason: true,
  expiresAt: true,
});

// Algorithm 100/100 Insert Schemas
export const insertUserInterestScoreSchema = createInsertSchema(userInterestScores).pick({
  userId: true,
  category: true,
  value: true,
  score: true,
  interactionCount: true,
});

export const insertContentTagSchema = createInsertSchema(contentTags).pick({
  postId: true,
  tagCategory: true,
  tagValue: true,
  confidence: true,
});

export const insertNegativeFeedbackSchema = createInsertSchema(negativeFeedback).pick({
  userId: true,
  targetType: true,
  targetId: true,
  feedbackType: true,
  reason: true,
});

export const insertWatchTimeEventSchema = createInsertSchema(watchTimeEvents).pick({
  userId: true,
  postId: true,
  watchDuration: true,
  totalDuration: true,
  completionRate: true,
  loops: true,
});

export const insertPostImpressionSchema = createInsertSchema(postImpressions).pick({
  userId: true,
  postId: true,
  impressionType: true,
  dwellTime: true,
  engaged: true,
});

export const insertOnboardingPreferencesSchema = createInsertSchema(onboardingPreferences).pick({
  userId: true,
  favoriteTypes: true,
  experienceLevel: true,
  interests: true,
  followedTopics: true,
});

export const insertCreatorProfileSchema = createInsertSchema(creatorProfiles).pick({
  userId: true,
  displayName: true,
  bio: true,
  tipEnabled: true,
  minimumTip: true,
  subscriptionEnabled: true,
  subscriptionPrice: true,
});

export const insertCreatorSubscriberSchema = createInsertSchema(creatorSubscribers).pick({
  creatorId: true,
  subscriberId: true,
  expiresAt: true,
  stripeSubscriptionId: true,
});

export const insertCreatorTipSchema = createInsertSchema(creatorTips).pick({
  creatorId: true,
  tipperId: true,
  amount: true,
  platformFee: true,
  creatorPayout: true,
  message: true,
  postId: true,
  streamId: true,
});

export const insertPaidContentSchema = createInsertSchema(paidContent).pick({
  creatorId: true,
  title: true,
  description: true,
  previewUrl: true,
  contentUrl: true,
  contentType: true,
  price: true,
  subscriberPrice: true,
});

export const insertContentPurchaseSchema = createInsertSchema(contentPurchases).pick({
  contentId: true,
  buyerId: true,
  amount: true,
  platformFee: true,
  creatorPayout: true,
});

export const insertUserFollowSchema = createInsertSchema(userFollows).pick({
  followerId: true,
  followingId: true,
});

// ============================================
// TYPE EXPORTS FOR NEW TABLES
// ============================================
export type Story = typeof stories.$inferSelect;
export type InsertStory = z.infer<typeof insertStorySchema>;

export type StoryView = typeof storyViews.$inferSelect;
export type InsertStoryView = z.infer<typeof insertStoryViewSchema>;

export type StoryReaction = typeof storyReactions.$inferSelect;
export type InsertStoryReaction = z.infer<typeof insertStoryReactionSchema>;

export type StoryHighlight = typeof storyHighlights.$inferSelect;
export type InsertStoryHighlight = z.infer<typeof insertStoryHighlightSchema>;

export type StoryHighlightItem = typeof storyHighlightItems.$inferSelect;
export type InsertStoryHighlightItem = z.infer<typeof insertStoryHighlightItemSchema>;

export type CloseFriend = typeof closeFriends.$inferSelect;
export type InsertCloseFriend = z.infer<typeof insertCloseFriendSchema>;

export type StoryDraft = typeof storyDrafts.$inferSelect;
export type InsertStoryDraft = z.infer<typeof insertStoryDraftSchema>;

export type ScheduledStory = typeof scheduledStories.$inferSelect;
export type InsertScheduledStory = z.infer<typeof insertScheduledStorySchema>;

export type StoryArchiveItem = typeof storyArchive.$inferSelect;
export type InsertStoryArchive = z.infer<typeof insertStoryArchiveSchema>;

export type StoryMusicTrack = typeof storyMusicTracks.$inferSelect;
export type InsertStoryMusicTrack = z.infer<typeof insertStoryMusicTrackSchema>;

export type StoryArEffect = typeof storyArEffects.$inferSelect;
export type InsertStoryArEffect = z.infer<typeof insertStoryArEffectSchema>;

export type LiveStream = typeof liveStreams.$inferSelect;
export type InsertLiveStream = z.infer<typeof insertLiveStreamSchema>;

export type LiveStreamViewer = typeof liveStreamViewers.$inferSelect;
export type InsertLiveStreamViewer = z.infer<typeof insertLiveStreamViewerSchema>;

export type LiveStreamChatMessage = typeof liveStreamChat.$inferSelect;
export type InsertLiveStreamChat = z.infer<typeof insertLiveStreamChatSchema>;

export type UserPreference = typeof userPreferences.$inferSelect;
export type InsertUserPreference = z.infer<typeof insertUserPreferencesSchema>;

export type UserInteraction = typeof userInteractions.$inferSelect;
export type InsertUserInteraction = z.infer<typeof insertUserInteractionSchema>;

export type AiRecommendation = typeof aiRecommendations.$inferSelect;
export type InsertAiRecommendation = z.infer<typeof insertAiRecommendationSchema>;

// Algorithm 100/100 Types
export type UserInterestScore = typeof userInterestScores.$inferSelect;
export type InsertUserInterestScore = z.infer<typeof insertUserInterestScoreSchema>;

export type ContentTag = typeof contentTags.$inferSelect;
export type InsertContentTag = z.infer<typeof insertContentTagSchema>;

export type NegativeFeedback = typeof negativeFeedback.$inferSelect;
export type InsertNegativeFeedback = z.infer<typeof insertNegativeFeedbackSchema>;

export type WatchTimeEvent = typeof watchTimeEvents.$inferSelect;
export type InsertWatchTimeEvent = z.infer<typeof insertWatchTimeEventSchema>;

export type PostImpression = typeof postImpressions.$inferSelect;
export type InsertPostImpression = z.infer<typeof insertPostImpressionSchema>;

export type ShareAnalytic = typeof shareAnalytics.$inferSelect;
export const insertShareAnalyticSchema = createInsertSchema(shareAnalytics).omit({ id: true, createdAt: true });
export type InsertShareAnalytic = z.infer<typeof insertShareAnalyticSchema>;

export type SaveCollection = typeof saveCollections.$inferSelect;
export const insertSaveCollectionSchema = createInsertSchema(saveCollections).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSaveCollection = z.infer<typeof insertSaveCollectionSchema>;

export type CollectionPost = typeof collectionPosts.$inferSelect;
export const insertCollectionPostSchema = createInsertSchema(collectionPosts).omit({ id: true, addedAt: true });
export type InsertCollectionPost = z.infer<typeof insertCollectionPostSchema>;

export type Repost = typeof reposts.$inferSelect;
export const insertRepostSchema = createInsertSchema(reposts).omit({ id: true, createdAt: true });
export type InsertRepost = z.infer<typeof insertRepostSchema>;

export type PinnedPost = typeof pinnedPosts.$inferSelect;
export const insertPinnedPostSchema = createInsertSchema(pinnedPosts).omit({ id: true, pinnedAt: true });
export type InsertPinnedPost = z.infer<typeof insertPinnedPostSchema>;

export type OnboardingPreference = typeof onboardingPreferences.$inferSelect;
export type InsertOnboardingPreference = z.infer<typeof insertOnboardingPreferencesSchema>;

export type CreatorProfile = typeof creatorProfiles.$inferSelect;
export type InsertCreatorProfile = z.infer<typeof insertCreatorProfileSchema>;

export type CreatorSubscriber = typeof creatorSubscribers.$inferSelect;
export type InsertCreatorSubscriber = z.infer<typeof insertCreatorSubscriberSchema>;

export type CreatorTip = typeof creatorTips.$inferSelect;
export type InsertCreatorTip = z.infer<typeof insertCreatorTipSchema>;

export type PaidContent = typeof paidContent.$inferSelect;
export type InsertPaidContent = z.infer<typeof insertPaidContentSchema>;

export type ContentPurchase = typeof contentPurchases.$inferSelect;
export type InsertContentPurchase = z.infer<typeof insertContentPurchaseSchema>;

export type UserFollow = typeof userFollows.$inferSelect;
export type InsertUserFollow = z.infer<typeof insertUserFollowSchema>;

// ============================================
// ENHANCED GAMIFICATION SYSTEM
// ============================================

// Weekly Challenges - time-limited goals
export const weeklyChallenges = pgTable("weekly_challenges", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(),
  xpReward: integer("xp_reward").notNull().default(100),
  requirement: integer("requirement").notNull().default(1),
  challengeType: text("challenge_type").notNull(), // scan, rate, post, collect, region, type
  targetValue: text("target_value"), // e.g., "anejo" for type challenges, "jalisco" for region
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// User progress on weekly challenges
export const userChallengeProgress = pgTable("user_challenge_progress", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  challengeId: integer("challenge_id").notNull().references(() => weeklyChallenges.id),
  progress: integer("progress").notNull().default(0),
  completed: boolean("completed").notNull().default(false),
  completedAt: timestamp("completed_at"),
  xpAwarded: boolean("xp_awarded").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userChallengeUnique: unique().on(table.userId, table.challengeId),
}));

// Level unlocks - rewards at specific levels
export const levelUnlocks = pgTable("level_unlocks", {
  id: serial("id").primaryKey(),
  level: integer("level").notNull().unique(),
  unlockType: text("unlock_type").notNull(), // badge_frame, feature, title, discount, event_access
  unlockName: text("unlock_name").notNull(),
  unlockDescription: text("unlock_description").notNull(),
  unlockIcon: text("unlock_icon"),
  unlockValue: text("unlock_value"), // JSON or specific value
  createdAt: timestamp("created_at").defaultNow(),
});

// User unlocked rewards
export const userUnlocks = pgTable("user_unlocks", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  levelUnlockId: integer("level_unlock_id").notNull().references(() => levelUnlocks.id),
  unlockedAt: timestamp("unlocked_at").defaultNow(),
  equipped: boolean("equipped").notNull().default(false), // For badge frames, titles
}, (table) => ({
  userUnlockUnique: unique().on(table.userId, table.levelUnlockId),
}));

// Streak freeze inventory
export const streakFreezes = pgTable("streak_freezes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  quantity: integer("quantity").notNull().default(0),
  lastEarned: timestamp("last_earned"),
  lastUsed: timestamp("last_used"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// XP multiplier events (double XP days, etc.)
export const xpMultiplierEvents = pgTable("xp_multiplier_events", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  multiplier: real("multiplier").notNull().default(2.0),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Tequila Passport - regional exploration tracking
export const passportStamps = pgTable("passport_stamps", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  region: text("region").notNull(),
  stampType: text("stamp_type").notNull(), // region, distillery, type
  stampName: text("stamp_name").notNull(),
  stampIcon: text("stamp_icon"),
  earnedAt: timestamp("earned_at").defaultNow(),
  tequilasExplored: integer("tequilas_explored").notNull().default(1),
}, (table) => ({
  userStampUnique: unique().on(table.userId, table.region, table.stampType),
}));

// Leaderboard snapshots (cached for performance)
export const leaderboardSnapshots = pgTable("leaderboard_snapshots", {
  id: serial("id").primaryKey(),
  leaderboardType: text("leaderboard_type").notNull(), // weekly, monthly, alltime
  userId: integer("user_id").notNull().references(() => users.id),
  rank: integer("rank").notNull(),
  score: integer("score").notNull(),
  username: text("username").notNull(),
  avatar: text("avatar"),
  level: integer("level").notNull().default(1),
  snapshotDate: timestamp("snapshot_date").defaultNow(),
});

// Insert schemas
export const insertWeeklyChallengeSchema = createInsertSchema(weeklyChallenges).omit({ id: true, createdAt: true });
export const insertUserChallengeProgressSchema = createInsertSchema(userChallengeProgress).omit({ id: true, createdAt: true });
export const insertLevelUnlockSchema = createInsertSchema(levelUnlocks).omit({ id: true, createdAt: true });
export const insertUserUnlockSchema = createInsertSchema(userUnlocks).omit({ id: true, unlockedAt: true });
export const insertStreakFreezeSchema = createInsertSchema(streakFreezes).omit({ id: true, updatedAt: true });
export const insertXpMultiplierEventSchema = createInsertSchema(xpMultiplierEvents).omit({ id: true, createdAt: true });
export const insertPassportStampSchema = createInsertSchema(passportStamps).omit({ id: true, earnedAt: true });
export const insertLeaderboardSnapshotSchema = createInsertSchema(leaderboardSnapshots).omit({ id: true, snapshotDate: true });

// Types
export type WeeklyChallenge = typeof weeklyChallenges.$inferSelect;
export type InsertWeeklyChallenge = z.infer<typeof insertWeeklyChallengeSchema>;

export type UserChallengeProgress = typeof userChallengeProgress.$inferSelect;
export type InsertUserChallengeProgress = z.infer<typeof insertUserChallengeProgressSchema>;

export type LevelUnlock = typeof levelUnlocks.$inferSelect;
export type InsertLevelUnlock = z.infer<typeof insertLevelUnlockSchema>;

export type UserUnlock = typeof userUnlocks.$inferSelect;
export type InsertUserUnlock = z.infer<typeof insertUserUnlockSchema>;

export type StreakFreeze = typeof streakFreezes.$inferSelect;
export type InsertStreakFreeze = z.infer<typeof insertStreakFreezeSchema>;

export type XpMultiplierEvent = typeof xpMultiplierEvents.$inferSelect;
export type InsertXpMultiplierEvent = z.infer<typeof insertXpMultiplierEventSchema>;

export type PassportStamp = typeof passportStamps.$inferSelect;
export type InsertPassportStamp = z.infer<typeof insertPassportStampSchema>;

export type LeaderboardSnapshot = typeof leaderboardSnapshots.$inferSelect;
export type InsertLeaderboardSnapshot = z.infer<typeof insertLeaderboardSnapshotSchema>;

// Events table for launch parties and brand events (Partiful-style)
export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  shortDescription: text("short_description"), // One-line teaser
  eventType: text("event_type").notNull().default("party"), // party, masterclass, tasting, launch
  coverImage: text("cover_image"), // Main event poster/flyer image
  eventDate: timestamp("event_date").notNull(),
  endTime: timestamp("end_time"),
  timezone: text("timezone").default("UTC"),
  venueName: text("venue_name"),
  venueAddress: text("venue_address"),
  city: text("city"),
  country: text("country"),
  latitude: real("latitude"),
  longitude: real("longitude"),
  hostName: text("host_name").notNull().default("Tequila High Club"),
  hostAvatar: text("host_avatar"),
  hostId: integer("host_id").references(() => users.id), // Optional brand/user host
  maxCapacity: integer("max_capacity"),
  currentGuests: integer("current_guests").notNull().default(0),
  isPrivate: boolean("is_private").notNull().default(false),
  requiresApproval: boolean("requires_approval").notNull().default(false),
  dressCode: text("dress_code"),
  specialNotes: text("special_notes"), // e.g., "Complimentary drinks included"
  ticketPrice: decimal("ticket_price", { precision: 10, scale: 2 }),
  ticketCurrency: text("ticket_currency").default("USD"),
  isFeatured: boolean("is_featured").notNull().default(false),
  status: text("status").notNull().default("upcoming"), // upcoming, ongoing, ended, cancelled
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Event RSVPs / Guest List
export const eventRsvps = pgTable("event_rsvps", {
  id: serial("id").primaryKey(),
  eventId: integer("event_id").notNull().references(() => events.id),
  userId: integer("user_id").notNull().references(() => users.id),
  status: text("status").notNull().default("pending"), // pending, approved, on_the_list, waitlist, declined, attended
  rsvpDate: timestamp("rsvp_date").defaultNow(),
  approvedAt: timestamp("approved_at"),
  attendedAt: timestamp("attended_at"),
  plusOnes: integer("plus_ones").notNull().default(0),
  note: text("note"), // User's note when requesting access
}, (table) => ({
  eventUserUnique: unique().on(table.eventId, table.userId),
}));

// Event activity feed (comments, updates, message blasts)
export const eventActivity = pgTable("event_activity", {
  id: serial("id").primaryKey(),
  eventId: integer("event_id").notNull().references(() => events.id),
  userId: integer("user_id").references(() => users.id),
  activityType: text("activity_type").notNull(), // comment, message_blast, rsvp_update, photo_upload
  content: text("content"),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas for events
export const insertEventSchema = createInsertSchema(events).omit({ id: true, createdAt: true, updatedAt: true, currentGuests: true });
export const insertEventRsvpSchema = createInsertSchema(eventRsvps).omit({ id: true, rsvpDate: true, approvedAt: true, attendedAt: true });
export const insertEventActivitySchema = createInsertSchema(eventActivity).omit({ id: true, createdAt: true });

// Types for events
export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;

export type EventRsvp = typeof eventRsvps.$inferSelect;
export type InsertEventRsvp = z.infer<typeof insertEventRsvpSchema>;

export type EventActivity = typeof eventActivity.$inferSelect;
export type InsertEventActivity = z.infer<typeof insertEventActivitySchema>;

// ============================================
// ADMIN DASHBOARD - ENTERPRISE FEATURES
// ============================================

// Admin Roles - Role-Based Access Control (RBAC)
export const adminRoles = pgTable("admin_roles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(), // 'super_admin', 'admin', 'manager', 'support', 'finance', 'content_manager'
  displayName: text("display_name").notNull(),
  description: text("description"),
  permissions: jsonb("permissions").notNull().default([]), // Array of permission strings
  isSystem: boolean("is_system").notNull().default(false), // System roles can't be deleted
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Audit Logs - Track all admin actions
export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  action: text("action").notNull(), // 'create', 'update', 'delete', 'login', 'export', etc.
  entityType: text("entity_type").notNull(), // 'user', 'tequila', 'venue', 'payment', etc.
  entityId: integer("entity_id"),
  oldValues: jsonb("old_values"),
  newValues: jsonb("new_values"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Admin Tasks - Team task management
export const adminTasks = pgTable("admin_tasks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  priority: text("priority").notNull().default("medium"), // 'low', 'medium', 'high', 'urgent'
  status: text("status").notNull().default("pending"), // 'pending', 'in_progress', 'completed', 'cancelled'
  assignedTo: integer("assigned_to").references(() => users.id),
  createdBy: integer("created_by").notNull().references(() => users.id),
  dueDate: timestamp("due_date"),
  completedAt: timestamp("completed_at"),
  entityType: text("entity_type"), // Related entity type
  entityId: integer("entity_id"), // Related entity ID
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Admin Notes - Internal notes on entities
export const adminNotes = pgTable("admin_notes", {
  id: serial("id").primaryKey(),
  entityType: text("entity_type").notNull(), // 'user', 'venue', 'brand', etc.
  entityId: integer("entity_id").notNull(),
  content: text("content").notNull(),
  isPinned: boolean("is_pinned").notNull().default(false),
  createdBy: integer("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Admin Notifications - Real-time notification system
export const adminNotifications = pgTable("admin_notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id), // Null = broadcast to all admins
  type: text("type").notNull(), // 'alert', 'info', 'warning', 'success', 'task', 'mention'
  title: text("title").notNull(),
  message: text("message").notNull(),
  link: text("link"), // Optional link to navigate to
  isRead: boolean("is_read").notNull().default(false),
  priority: text("priority").notNull().default("normal"), // 'low', 'normal', 'high', 'critical'
  metadata: jsonb("metadata"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Dashboard Widgets - Customizable dashboard
export const dashboardWidgets = pgTable("dashboard_widgets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  widgetType: text("widget_type").notNull(), // 'stats', 'chart', 'table', 'activity', etc.
  widgetConfig: jsonb("widget_config").notNull().default({}),
  position: integer("position").notNull().default(0),
  size: text("size").notNull().default("medium"), // 'small', 'medium', 'large', 'full'
  isVisible: boolean("is_visible").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Saved Filters - Save and load filter presets
export const savedFilters = pgTable("saved_filters", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  section: text("section").notNull(), // 'users', 'venues', 'payments', etc.
  filters: jsonb("filters").notNull(),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Scheduled Reports - Automated report generation
export const scheduledReports = pgTable("scheduled_reports", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  reportType: text("report_type").notNull(), // 'users', 'revenue', 'analytics', 'custom'
  schedule: text("schedule").notNull(), // 'daily', 'weekly', 'monthly'
  recipients: jsonb("recipients").notNull().default([]), // Array of email addresses
  filters: jsonb("filters").default({}),
  lastRunAt: timestamp("last_run_at"),
  nextRunAt: timestamp("next_run_at"),
  isActive: boolean("is_active").notNull().default(true),
  createdBy: integer("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// System Health Metrics - Performance monitoring
export const systemMetrics = pgTable("system_metrics", {
  id: serial("id").primaryKey(),
  metricType: text("metric_type").notNull(), // 'api_latency', 'error_rate', 'active_users', etc.
  value: real("value").notNull(),
  metadata: jsonb("metadata"),
  recordedAt: timestamp("recorded_at").defaultNow(),
});

// GDPR Data Requests - Compliance tracking
export const gdprRequests = pgTable("gdpr_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  requestType: text("request_type").notNull(), // 'export', 'delete', 'rectify'
  status: text("status").notNull().default("pending"), // 'pending', 'processing', 'completed', 'rejected'
  processedBy: integer("processed_by").references(() => users.id),
  notes: text("notes"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas for enterprise admin tables
export const insertAdminRoleSchema = createInsertSchema(adminRoles).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({ id: true, createdAt: true });
export const insertAdminTaskSchema = createInsertSchema(adminTasks).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAdminNoteSchema = createInsertSchema(adminNotes).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAdminNotificationSchema = createInsertSchema(adminNotifications).omit({ id: true, createdAt: true });
export const insertDashboardWidgetSchema = createInsertSchema(dashboardWidgets).omit({ id: true, createdAt: true });
export const insertSavedFilterSchema = createInsertSchema(savedFilters).omit({ id: true, createdAt: true });
export const insertScheduledReportSchema = createInsertSchema(scheduledReports).omit({ id: true, createdAt: true });
export const insertGdprRequestSchema = createInsertSchema(gdprRequests).omit({ id: true, createdAt: true });

// Types for enterprise admin tables
export type AdminRole = typeof adminRoles.$inferSelect;
export type InsertAdminRole = z.infer<typeof insertAdminRoleSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type AdminTask = typeof adminTasks.$inferSelect;
export type InsertAdminTask = z.infer<typeof insertAdminTaskSchema>;
export type AdminNote = typeof adminNotes.$inferSelect;
export type InsertAdminNote = z.infer<typeof insertAdminNoteSchema>;
export type AdminNotification = typeof adminNotifications.$inferSelect;
export type InsertAdminNotification = z.infer<typeof insertAdminNotificationSchema>;
export type DashboardWidget = typeof dashboardWidgets.$inferSelect;
export type InsertDashboardWidget = z.infer<typeof insertDashboardWidgetSchema>;
export type SavedFilter = typeof savedFilters.$inferSelect;
export type InsertSavedFilter = z.infer<typeof insertSavedFilterSchema>;
export type ScheduledReport = typeof scheduledReports.$inferSelect;
export type InsertScheduledReport = z.infer<typeof insertScheduledReportSchema>;
export type GdprRequest = typeof gdprRequests.$inferSelect;
export type InsertGdprRequest = z.infer<typeof insertGdprRequestSchema>;

// Permission constants for RBAC
export const ADMIN_PERMISSIONS = {
  // User management
  USERS_VIEW: 'users:view',
  USERS_CREATE: 'users:create',
  USERS_EDIT: 'users:edit',
  USERS_DELETE: 'users:delete',
  USERS_EXPORT: 'users:export',
  
  // Content management
  CONTENT_VIEW: 'content:view',
  CONTENT_CREATE: 'content:create',
  CONTENT_EDIT: 'content:edit',
  CONTENT_DELETE: 'content:delete',
  
  // Payments
  PAYMENTS_VIEW: 'payments:view',
  PAYMENTS_PROCESS: 'payments:process',
  PAYMENTS_REFUND: 'payments:refund',
  
  // Analytics
  ANALYTICS_VIEW: 'analytics:view',
  ANALYTICS_EXPORT: 'analytics:export',
  
  // Settings
  SETTINGS_VIEW: 'settings:view',
  SETTINGS_EDIT: 'settings:edit',
  
  // Team management
  TEAM_VIEW: 'team:view',
  TEAM_MANAGE: 'team:manage',
  
  // Audit
  AUDIT_VIEW: 'audit:view',
  
  // GDPR
  GDPR_PROCESS: 'gdpr:process',
} as const;

// ========================================
// AFFILIATE SYSTEM TABLES
// ========================================

// Affiliate tiers - defines commission levels
export const affiliateTiers = pgTable("affiliate_tiers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), // 'starter', 'bronze', 'silver', 'gold', 'platinum', 'diamond'
  minReferrals: integer("min_referrals").notNull().default(0), // Minimum referrals to qualify
  minRevenue: integer("min_revenue").notNull().default(0), // Minimum revenue generated (cents)
  commissionRate: real("commission_rate").notNull(), // Percentage (e.g., 0.20 = 20%)
  recurringCommissionRate: real("recurring_commission_rate").notNull().default(0), // For subscription renewals
  secondTierRate: real("second_tier_rate").notNull().default(0), // Commission on sub-affiliate earnings
  cookieDays: integer("cookie_days").notNull().default(30), // Attribution window
  minimumPayout: integer("minimum_payout").notNull().default(5000), // Minimum payout threshold (cents)
  benefits: jsonb("benefits"), // Additional perks (early access, badges, etc.)
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Main affiliates table
export const affiliates = pgTable("affiliates", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id).unique(),
  affiliateCode: text("affiliate_code").notNull().unique(), // Unique referral code
  tierId: integer("tier_id").references(() => affiliateTiers.id),
  parentAffiliateId: integer("parent_affiliate_id"), // For multi-tier (who referred this affiliate)
  status: text("status").notNull().default("pending"), // 'pending', 'active', 'suspended', 'banned'
  paypalEmail: text("paypal_email"), // For payouts
  stripeAccountId: text("stripe_account_id"), // Stripe Connect account
  payoutMethod: text("payout_method").default("paypal"), // 'paypal', 'stripe', 'bank'
  bankDetails: jsonb("bank_details"), // Encrypted bank info
  taxInfo: jsonb("tax_info"), // Tax form data (W-9, etc.)
  // Stats (denormalized for performance)
  totalReferrals: integer("total_referrals").notNull().default(0),
  activeReferrals: integer("active_referrals").notNull().default(0),
  totalEarnings: integer("total_earnings").notNull().default(0), // Lifetime earnings (cents)
  pendingEarnings: integer("pending_earnings").notNull().default(0), // Awaiting payout (cents)
  paidEarnings: integer("paid_earnings").notNull().default(0), // Already paid out (cents)
  conversionRate: real("conversion_rate").notNull().default(0), // Clicks to signups
  // Metadata
  website: text("website"),
  socialMedia: jsonb("social_media"), // { instagram, twitter, youtube, tiktok }
  promotionMethods: text("promotion_methods").array(), // How they plan to promote
  notes: text("notes"), // Admin notes
  approvedAt: timestamp("approved_at"),
  approvedBy: integer("approved_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Affiliate tracking links
export const affiliateLinks = pgTable("affiliate_links", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliates.id),
  name: text("name").notNull(), // e.g., "Instagram Bio", "YouTube Description"
  slug: text("slug").notNull().unique(), // Custom URL slug
  destinationUrl: text("destination_url").notNull().default("/"), // Where to redirect
  // Tracking stats
  clicks: integer("clicks").notNull().default(0),
  uniqueClicks: integer("unique_clicks").notNull().default(0),
  conversions: integer("conversions").notNull().default(0),
  revenue: integer("revenue").notNull().default(0), // Revenue generated (cents)
  // UTM parameters
  utmSource: text("utm_source"),
  utmMedium: text("utm_medium"),
  utmCampaign: text("utm_campaign"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Track individual clicks for analytics
export const affiliateClicks = pgTable("affiliate_clicks", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliates.id),
  linkId: integer("link_id").references(() => affiliateLinks.id),
  visitorId: text("visitor_id"), // Cookie-based visitor ID
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  referrer: text("referrer"),
  country: text("country"),
  city: text("city"),
  device: text("device"), // 'mobile', 'tablet', 'desktop'
  browser: text("browser"),
  converted: boolean("converted").notNull().default(false),
  convertedAt: timestamp("converted_at"),
  convertedUserId: integer("converted_user_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Referral tracking - when someone signs up via affiliate
export const affiliateReferrals = pgTable("affiliate_referrals", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliates.id),
  referredUserId: integer("referred_user_id").notNull().references(() => users.id).unique(),
  clickId: integer("click_id").references(() => affiliateClicks.id),
  status: text("status").notNull().default("pending"), // 'pending', 'qualified', 'converted', 'refunded', 'expired'
  qualifiedAt: timestamp("qualified_at"), // When they became a paying user
  // Attribution
  attributionType: text("attribution_type").default("first_click"), // 'first_click', 'last_click'
  attributionExpiresAt: timestamp("attribution_expires_at"), // Cookie expiry
  // Lifetime value tracking
  lifetimeValue: integer("lifetime_value").notNull().default(0), // Total revenue from this user (cents)
  commissionsGenerated: integer("commissions_generated").notNull().default(0), // Total commissions paid (cents)
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Commissions earned by affiliates
export const affiliateCommissions = pgTable("affiliate_commissions", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliates.id),
  referralId: integer("referral_id").references(() => affiliateReferrals.id),
  parentAffiliateId: integer("parent_affiliate_id").references(() => affiliates.id), // For 2nd tier
  type: text("type").notNull(), // 'signup', 'subscription', 'renewal', 'shot_gift', 'second_tier'
  orderId: text("order_id"), // Related order/subscription ID
  orderAmount: integer("order_amount").notNull(), // Original transaction amount (cents)
  commissionRate: real("commission_rate").notNull(), // Rate applied
  commissionAmount: integer("commission_amount").notNull(), // Earned amount (cents)
  currency: text("currency").default("usd"),
  status: text("status").notNull().default("pending"), // 'pending', 'approved', 'paid', 'reversed'
  holdUntil: timestamp("hold_until"), // For refund period
  approvedAt: timestamp("approved_at"),
  paidAt: timestamp("paid_at"),
  payoutId: integer("payout_id"), // Reference to payout batch
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Payout batches
export const affiliatePayouts = pgTable("affiliate_payouts", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliates.id),
  amount: integer("amount").notNull(), // Payout amount (cents)
  currency: text("currency").default("usd"),
  method: text("method").notNull(), // 'paypal', 'stripe', 'bank'
  status: text("status").notNull().default("pending"), // 'pending', 'processing', 'completed', 'failed'
  // Payment details
  paypalTransactionId: text("paypal_transaction_id"),
  stripeTransferId: text("stripe_transfer_id"),
  bankReference: text("bank_reference"),
  // Period
  periodStart: date("period_start"),
  periodEnd: date("period_end"),
  commissionsCount: integer("commissions_count").notNull().default(0),
  // Admin
  processedBy: integer("processed_by"),
  processedAt: timestamp("processed_at"),
  failureReason: text("failure_reason"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Promotional assets for affiliates
export const affiliateAssets = pgTable("affiliate_assets", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type").notNull(), // 'banner', 'logo', 'video', 'copy', 'email_template'
  category: text("category"), // 'social', 'email', 'blog', 'video'
  fileUrl: text("file_url"),
  thumbnailUrl: text("thumbnail_url"),
  dimensions: text("dimensions"), // e.g., "300x250", "728x90"
  copyText: text("copy_text"), // Pre-written promotional copy
  htmlCode: text("html_code"), // Embed code
  minTier: text("min_tier").default("starter"), // Minimum tier to access
  downloads: integer("downloads").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Affiliate leaderboards (monthly snapshots)
export const affiliateLeaderboards = pgTable("affiliate_leaderboards", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliates.id),
  period: text("period").notNull(), // e.g., "2026-01" for January 2026
  periodType: text("period_type").notNull().default("monthly"), // 'weekly', 'monthly', 'yearly', 'all_time'
  rank: integer("rank").notNull(),
  referrals: integer("referrals").notNull().default(0),
  conversions: integer("conversions").notNull().default(0),
  revenue: integer("revenue").notNull().default(0), // Revenue generated (cents)
  earnings: integer("earnings").notNull().default(0), // Commissions earned (cents)
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  periodAffiliateUnique: unique().on(table.period, table.affiliateId, table.periodType),
}));

// Affiliate bonuses and incentives
export const affiliateBonuses = pgTable("affiliate_bonuses", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type").notNull(), // 'milestone', 'contest', 'seasonal', 'one_time'
  bonusAmount: integer("bonus_amount").notNull(), // Bonus value (cents)
  requirement: jsonb("requirement"), // { type: 'referrals', count: 10 } or { type: 'revenue', amount: 100000 }
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  maxRedemptions: integer("max_redemptions"), // Limit total claims
  currentRedemptions: integer("current_redemptions").notNull().default(0),
  minTier: text("min_tier"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Track bonus claims
export const affiliateBonusClaims = pgTable("affiliate_bonus_claims", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliates.id),
  bonusId: integer("bonus_id").notNull().references(() => affiliateBonuses.id),
  amount: integer("amount").notNull(),
  status: text("status").notNull().default("pending"), // 'pending', 'approved', 'paid', 'rejected'
  claimedAt: timestamp("claimed_at").defaultNow(),
  paidAt: timestamp("paid_at"),
}, (table) => ({
  affiliateBonusUnique: unique().on(table.affiliateId, table.bonusId),
}));

// Promo codes for affiliates (custom discount codes)
export const affiliatePromoCodes = pgTable("affiliate_promo_codes", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliates.id),
  code: text("code").notNull().unique(), // e.g., "JOHN20" for 20% off
  discountType: text("discount_type").notNull().default("percentage"), // 'percentage', 'fixed'
  discountValue: integer("discount_value").notNull(), // percentage or cents
  maxUses: integer("max_uses"), // null = unlimited
  usedCount: integer("used_count").notNull().default(0),
  minPurchase: integer("min_purchase"), // minimum purchase in cents
  validFrom: timestamp("valid_from"),
  validUntil: timestamp("valid_until"),
  applicableProducts: text("applicable_products").array(), // product IDs or 'all'
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Affiliate achievements/badges
export const affiliateAchievements = pgTable("affiliate_achievements", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(), // emoji or icon name
  category: text("category").notNull(), // 'milestone', 'engagement', 'streak', 'special'
  requirement: jsonb("requirement").notNull(), // e.g., { type: 'referrals', count: 100 }
  xpReward: integer("xp_reward").notNull().default(0),
  bonusAmount: integer("bonus_amount"), // cents
  badgeColor: text("badge_color").default("#e05841"),
  isSecret: boolean("is_secret").notNull().default(false), // hidden until unlocked
  createdAt: timestamp("created_at").defaultNow(),
});

// Affiliate achievement unlocks
export const affiliateAchievementUnlocks = pgTable("affiliate_achievement_unlocks", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliates.id),
  achievementId: integer("achievement_id").notNull().references(() => affiliateAchievements.id),
  unlockedAt: timestamp("unlocked_at").defaultNow(),
  notified: boolean("notified").notNull().default(false),
}, (table) => ({
  affiliateAchievementUnique: unique().on(table.affiliateId, table.achievementId),
}));

// Affiliate webhooks for power users
export const affiliateWebhooks = pgTable("affiliate_webhooks", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliates.id),
  url: text("url").notNull(),
  secret: text("secret").notNull(), // for signature verification
  events: text("events").array().notNull(), // ['click', 'conversion', 'commission', 'payout']
  isActive: boolean("is_active").notNull().default(true),
  failureCount: integer("failure_count").notNull().default(0),
  lastTriggeredAt: timestamp("last_triggered_at"),
  lastError: text("last_error"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Commission disputes
export const affiliateDisputes = pgTable("affiliate_disputes", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliates.id),
  commissionId: integer("commission_id").references(() => affiliateCommissions.id),
  type: text("type").notNull(), // 'missing_commission', 'incorrect_amount', 'delayed_payout', 'other'
  description: text("description").notNull(),
  evidence: jsonb("evidence"), // screenshots, transaction IDs, etc.
  status: text("status").notNull().default("open"), // 'open', 'investigating', 'resolved', 'rejected'
  resolution: text("resolution"),
  resolvedBy: integer("resolved_by").references(() => users.id),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Daily analytics snapshots for performance tracking
export const affiliateAnalytics = pgTable("affiliate_analytics", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliates.id),
  date: date("date").notNull(),
  clicks: integer("clicks").notNull().default(0),
  uniqueVisitors: integer("unique_visitors").notNull().default(0),
  signups: integer("signups").notNull().default(0),
  conversions: integer("conversions").notNull().default(0),
  revenue: integer("revenue").notNull().default(0), // cents
  commissions: integer("commissions").notNull().default(0), // cents
  conversionRate: real("conversion_rate").notNull().default(0),
  avgOrderValue: integer("avg_order_value").notNull().default(0),
  topReferrer: text("top_referrer"), // top traffic source
  topProduct: text("top_product"), // best selling product
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  affiliateDateUnique: unique().on(table.affiliateId, table.date),
}));

// Affiliate currency preferences
export const affiliateCurrencies = pgTable("affiliate_currencies", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliates.id).unique(),
  preferredCurrency: text("preferred_currency").notNull().default("USD"),
  payoutCurrency: text("payout_currency").notNull().default("USD"),
  autoConvert: boolean("auto_convert").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Affiliate API keys for programmatic access
export const affiliateApiKeys = pgTable("affiliate_api_keys", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliates.id),
  name: text("name").notNull(),
  keyHash: text("key_hash").notNull(), // hashed API key
  keyPrefix: text("key_prefix").notNull(), // first 8 chars for identification
  permissions: text("permissions").array().notNull(), // ['read', 'write', 'webhooks']
  lastUsedAt: timestamp("last_used_at"),
  expiresAt: timestamp("expires_at"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas for affiliate tables
export const insertAffiliateTierSchema = createInsertSchema(affiliateTiers).omit({ id: true, createdAt: true });
export const insertAffiliateSchema = createInsertSchema(affiliates).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAffiliateLinkSchema = createInsertSchema(affiliateLinks).omit({ id: true, createdAt: true });
export const insertAffiliateClickSchema = createInsertSchema(affiliateClicks).omit({ id: true, createdAt: true });
export const insertAffiliateReferralSchema = createInsertSchema(affiliateReferrals).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAffiliateCommissionSchema = createInsertSchema(affiliateCommissions).omit({ id: true, createdAt: true });
export const insertAffiliatePayoutSchema = createInsertSchema(affiliatePayouts).omit({ id: true, createdAt: true });
export const insertAffiliateAssetSchema = createInsertSchema(affiliateAssets).omit({ id: true, createdAt: true });
export const insertAffiliateLeaderboardSchema = createInsertSchema(affiliateLeaderboards).omit({ id: true, createdAt: true });
export const insertAffiliateBonusSchema = createInsertSchema(affiliateBonuses).omit({ id: true, createdAt: true });
export const insertAffiliateBonusClaimSchema = createInsertSchema(affiliateBonusClaims).omit({ id: true });

// Types for affiliate tables
export type AffiliateTier = typeof affiliateTiers.$inferSelect;
export type InsertAffiliateTier = z.infer<typeof insertAffiliateTierSchema>;
export type Affiliate = typeof affiliates.$inferSelect;
export type InsertAffiliate = z.infer<typeof insertAffiliateSchema>;
export type AffiliateLink = typeof affiliateLinks.$inferSelect;
export type InsertAffiliateLink = z.infer<typeof insertAffiliateLinkSchema>;
export type AffiliateClick = typeof affiliateClicks.$inferSelect;
export type InsertAffiliateClick = z.infer<typeof insertAffiliateClickSchema>;
export type AffiliateReferral = typeof affiliateReferrals.$inferSelect;
export type InsertAffiliateReferral = z.infer<typeof insertAffiliateReferralSchema>;
export type AffiliateCommission = typeof affiliateCommissions.$inferSelect;
export type InsertAffiliateCommission = z.infer<typeof insertAffiliateCommissionSchema>;
export type AffiliatePayout = typeof affiliatePayouts.$inferSelect;
export type InsertAffiliatePayout = z.infer<typeof insertAffiliatePayoutSchema>;
export type AffiliateAsset = typeof affiliateAssets.$inferSelect;
export type InsertAffiliateAsset = z.infer<typeof insertAffiliateAssetSchema>;
export type AffiliateLeaderboard = typeof affiliateLeaderboards.$inferSelect;
export type InsertAffiliateLeaderboard = z.infer<typeof insertAffiliateLeaderboardSchema>;
export type AffiliateBonus = typeof affiliateBonuses.$inferSelect;
export type InsertAffiliateBonus = z.infer<typeof insertAffiliateBonusSchema>;
export type AffiliateBonusClaim = typeof affiliateBonusClaims.$inferSelect;
export type InsertAffiliateBonusClaim = z.infer<typeof insertAffiliateBonusClaimSchema>;

// Insert schemas for new affiliate tables
export const insertAffiliatePromoCodeSchema = createInsertSchema(affiliatePromoCodes).omit({ id: true, createdAt: true });
export const insertAffiliateAchievementSchema = createInsertSchema(affiliateAchievements).omit({ id: true, createdAt: true });
export const insertAffiliateAchievementUnlockSchema = createInsertSchema(affiliateAchievementUnlocks).omit({ id: true, unlockedAt: true });
export const insertAffiliateWebhookSchema = createInsertSchema(affiliateWebhooks).omit({ id: true, createdAt: true });
export const insertAffiliateDisputeSchema = createInsertSchema(affiliateDisputes).omit({ id: true, createdAt: true });
export const insertAffiliateAnalyticsSchema = createInsertSchema(affiliateAnalytics).omit({ id: true, createdAt: true });
export const insertAffiliateCurrencySchema = createInsertSchema(affiliateCurrencies).omit({ id: true, createdAt: true });
export const insertAffiliateApiKeySchema = createInsertSchema(affiliateApiKeys).omit({ id: true, createdAt: true });

// Types for new affiliate tables
export type AffiliatePromoCode = typeof affiliatePromoCodes.$inferSelect;
export type InsertAffiliatePromoCode = z.infer<typeof insertAffiliatePromoCodeSchema>;
export type AffiliateAchievement = typeof affiliateAchievements.$inferSelect;
export type InsertAffiliateAchievement = z.infer<typeof insertAffiliateAchievementSchema>;
export type AffiliateAchievementUnlock = typeof affiliateAchievementUnlocks.$inferSelect;
export type InsertAffiliateAchievementUnlock = z.infer<typeof insertAffiliateAchievementUnlockSchema>;
export type AffiliateWebhook = typeof affiliateWebhooks.$inferSelect;
export type InsertAffiliateWebhook = z.infer<typeof insertAffiliateWebhookSchema>;
export type AffiliateDispute = typeof affiliateDisputes.$inferSelect;
export type InsertAffiliateDispute = z.infer<typeof insertAffiliateDisputeSchema>;
export type AffiliateAnalyticsEntry = typeof affiliateAnalytics.$inferSelect;
export type InsertAffiliateAnalyticsEntry = z.infer<typeof insertAffiliateAnalyticsSchema>;
export type AffiliateCurrency = typeof affiliateCurrencies.$inferSelect;
export type InsertAffiliateCurrency = z.infer<typeof insertAffiliateCurrencySchema>;
export type AffiliateApiKey = typeof affiliateApiKeys.$inferSelect;
export type InsertAffiliateApiKey = z.infer<typeof insertAffiliateApiKeySchema>;

// ========================================
// CONTENT MODERATION SYSTEM
// ========================================

// Content reports from users
export const contentReports = pgTable("content_reports", {
  id: serial("id").primaryKey(),
  reporterId: integer("reporter_id").notNull().references(() => users.id),
  contentType: text("content_type").notNull(), // 'post', 'comment', 'story', 'message', 'user'
  contentId: integer("content_id").notNull(), // ID of the reported content
  reportedUserId: integer("reported_user_id").references(() => users.id), // User who created the content
  reason: text("reason").notNull(), // 'illegal', 'csam', 'violence', 'hate_speech', 'harassment', 'spam', 'misinformation', 'nudity', 'other'
  description: text("description"), // Optional details from reporter
  status: text("status").notNull().default("pending"), // 'pending', 'reviewing', 'resolved', 'dismissed'
  priority: text("priority").notNull().default("normal"), // 'low', 'normal', 'high', 'critical'
  reviewedBy: integer("reviewed_by").references(() => users.id),
  reviewedAt: timestamp("reviewed_at"),
  resolution: text("resolution"), // 'removed', 'warning_issued', 'no_violation', 'user_banned'
  notes: text("notes"), // Admin notes
  createdAt: timestamp("created_at").defaultNow(),
});

// Content violations (confirmed violations after review)
export const contentViolations = pgTable("content_violations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  reportId: integer("report_id").references(() => contentReports.id),
  contentType: text("content_type").notNull(),
  contentId: integer("content_id").notNull(),
  violationType: text("violation_type").notNull(), // 'illegal', 'csam', 'violence', 'hate_speech', etc.
  severity: text("severity").notNull(), // 'minor', 'moderate', 'severe', 'critical'
  action: text("action").notNull(), // 'warning', 'content_removed', 'temp_ban', 'permanent_ban'
  originalContent: text("original_content"), // Snapshot of removed content
  issuedBy: integer("issued_by").references(() => users.id),
  appealed: boolean("appealed").notNull().default(false),
  appealStatus: text("appeal_status"), // 'pending', 'approved', 'rejected'
  appealReason: text("appeal_reason"),
  appealReviewedBy: integer("appeal_reviewed_by").references(() => users.id),
  appealReviewedAt: timestamp("appeal_reviewed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// User warnings (strike system)
export const userWarnings = pgTable("user_warnings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  violationId: integer("violation_id").references(() => contentViolations.id),
  warningType: text("warning_type").notNull(), // 'strike_1', 'strike_2', 'strike_3', 'final_warning'
  reason: text("reason").notNull(),
  expiresAt: timestamp("expires_at"), // Strikes expire after 90 days
  issuedBy: integer("issued_by").references(() => users.id),
  acknowledged: boolean("acknowledged").notNull().default(false),
  acknowledgedAt: timestamp("acknowledged_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// User bans
export const userBans = pgTable("user_bans", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  banType: text("ban_type").notNull(), // 'posting', 'commenting', 'messaging', 'full'
  reason: text("reason").notNull(),
  violationId: integer("violation_id").references(() => contentViolations.id),
  duration: text("duration"), // 'temporary', 'permanent'
  expiresAt: timestamp("expires_at"), // null for permanent bans
  issuedBy: integer("issued_by").references(() => users.id),
  liftedBy: integer("lifted_by").references(() => users.id),
  liftedAt: timestamp("lifted_at"),
  liftReason: text("lift_reason"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Automated moderation logs (AI detection)
export const automatedModerationLogs = pgTable("automated_moderation_logs", {
  id: serial("id").primaryKey(),
  contentType: text("content_type").notNull(),
  contentId: integer("content_id").notNull(),
  userId: integer("user_id").references(() => users.id),
  detectionType: text("detection_type").notNull(), // 'text_analysis', 'image_analysis', 'keyword_match'
  flaggedCategories: text("flagged_categories").array(), // ['violence', 'hate', 'sexual', etc.]
  confidenceScores: jsonb("confidence_scores"), // { 'violence': 0.95, 'hate': 0.12 }
  action: text("action").notNull(), // 'auto_removed', 'flagged_review', 'allowed'
  rawResponse: jsonb("raw_response"), // Full API response for debugging
  reviewedBy: integer("reviewed_by").references(() => users.id),
  reviewOutcome: text("review_outcome"), // 'confirmed', 'false_positive'
  createdAt: timestamp("created_at").defaultNow(),
});

// Banned words/phrases for keyword filtering
export const bannedKeywords = pgTable("banned_keywords", {
  id: serial("id").primaryKey(),
  keyword: text("keyword").notNull(),
  category: text("category").notNull(), // 'illegal', 'csam', 'violence', 'hate_speech', 'spam'
  matchType: text("match_type").notNull().default("exact"), // 'exact', 'contains', 'regex'
  severity: text("severity").notNull().default("high"), // 'low', 'medium', 'high', 'critical'
  action: text("action").notNull().default("flag"), // 'flag', 'block', 'shadow_ban'
  isActive: boolean("is_active").notNull().default(true),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Moderation queue for pending reviews
export const moderationQueue = pgTable("moderation_queue", {
  id: serial("id").primaryKey(),
  contentType: text("content_type").notNull(),
  contentId: integer("content_id").notNull(),
  userId: integer("user_id").references(() => users.id),
  source: text("source").notNull(), // 'user_report', 'auto_detection', 'appeal'
  reportId: integer("report_id").references(() => contentReports.id),
  autoModLogId: integer("auto_mod_log_id").references(() => automatedModerationLogs.id),
  priority: text("priority").notNull().default("normal"),
  status: text("status").notNull().default("pending"), // 'pending', 'in_review', 'completed'
  assignedTo: integer("assigned_to").references(() => users.id),
  assignedAt: timestamp("assigned_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas for content moderation
export const insertContentReportSchema = createInsertSchema(contentReports).omit({ id: true, createdAt: true });
export const insertContentViolationSchema = createInsertSchema(contentViolations).omit({ id: true, createdAt: true });
export const insertUserWarningSchema = createInsertSchema(userWarnings).omit({ id: true, createdAt: true });
export const insertUserBanSchema = createInsertSchema(userBans).omit({ id: true, createdAt: true });
export const insertAutomatedModerationLogSchema = createInsertSchema(automatedModerationLogs).omit({ id: true, createdAt: true });
export const insertBannedKeywordSchema = createInsertSchema(bannedKeywords).omit({ id: true, createdAt: true });
export const insertModerationQueueSchema = createInsertSchema(moderationQueue).omit({ id: true, createdAt: true });

// Types for content moderation
export type ContentReport = typeof contentReports.$inferSelect;
export type InsertContentReport = z.infer<typeof insertContentReportSchema>;
export type ContentViolation = typeof contentViolations.$inferSelect;
export type InsertContentViolation = z.infer<typeof insertContentViolationSchema>;
export type UserWarning = typeof userWarnings.$inferSelect;
export type InsertUserWarning = z.infer<typeof insertUserWarningSchema>;
export type UserBan = typeof userBans.$inferSelect;
export type InsertUserBan = z.infer<typeof insertUserBanSchema>;
export type AutomatedModerationLog = typeof automatedModerationLogs.$inferSelect;
export type InsertAutomatedModerationLog = z.infer<typeof insertAutomatedModerationLogSchema>;
export type BannedKeyword = typeof bannedKeywords.$inferSelect;
export type InsertBannedKeyword = z.infer<typeof insertBannedKeywordSchema>;
export type ModerationQueueItem = typeof moderationQueue.$inferSelect;
export type InsertModerationQueueItem = z.infer<typeof insertModerationQueueSchema>;

// ==========================================
// PROFILE ANALYTICS TABLES
// ==========================================

// Profile views tracking
export const profileViews = pgTable("profile_views", {
  id: serial("id").primaryKey(),
  viewedUserId: integer("viewed_user_id").notNull().references(() => users.id),
  viewerUserId: integer("viewer_user_id").references(() => users.id), // null for anonymous views
  viewerIp: text("viewer_ip"), // For anonymous view deduplication
  source: text("source").notNull().default("direct"), // 'direct', 'search', 'feed', 'share', 'qr_scan'
  createdAt: timestamp("created_at").defaultNow(),
});

// Profile shares tracking
export const profileShares = pgTable("profile_shares", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  shareType: text("share_type").notNull(), // 'qr_scan', 'link_copy', 'whatsapp', 'twitter', 'sms', 'email'
  referralCode: text("referral_code"),
  clickCount: integer("click_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// User profile highlights (story highlights collections)
export const profileHighlights = pgTable("profile_highlights", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  coverImageUrl: text("cover_image_url"),
  storyIds: integer("story_ids").array().default([]),
  orderIndex: integer("order_index").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User profile extended data (verification, category, badges)
export const userProfiles = pgTable("user_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id).unique(),
  isVerified: boolean("is_verified").notNull().default(false),
  verifiedAt: timestamp("verified_at"),
  category: text("category").default("Tequila Enthusiast"), // User's category/title
  bio: text("bio"),
  location: text("location"),
  website: text("website"),
  favoriteTequila: text("favorite_tequila"),
  // Stats
  bottlesScanned: integer("bottles_scanned").notNull().default(0),
  reviewsWritten: integer("reviews_written").notNull().default(0),
  favoritesCount: integer("favorites_count").notNull().default(0),
  // Profile completion
  completionPercentage: integer("completion_percentage").notNull().default(0),
  hasActiveStory: boolean("has_active_story").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Daily profile analytics snapshots (for admin dashboard)
export const profileAnalyticsDaily = pgTable("profile_analytics_daily", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  totalProfileViews: integer("total_profile_views").notNull().default(0),
  uniqueProfileViews: integer("unique_profile_views").notNull().default(0),
  totalShares: integer("total_shares").notNull().default(0),
  qrScans: integer("qr_scans").notNull().default(0),
  linkCopies: integer("link_copies").notNull().default(0),
  socialShares: integer("social_shares").notNull().default(0),
  newVerifiedProfiles: integer("new_verified_profiles").notNull().default(0),
  profileCompletionAvg: real("profile_completion_avg").default(0),
  highlightsCreated: integer("highlights_created").notNull().default(0),
  achievementsUnlocked: integer("achievements_unlocked").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas for profile analytics
export const insertProfileViewSchema = createInsertSchema(profileViews).omit({ id: true, createdAt: true });
export const insertProfileShareSchema = createInsertSchema(profileShares).omit({ id: true, createdAt: true });
export const insertProfileHighlightSchema = createInsertSchema(profileHighlights).omit({ id: true, createdAt: true, updatedAt: true });
export const insertUserProfileSchema = createInsertSchema(userProfiles).omit({ id: true, createdAt: true, updatedAt: true });
export const insertProfileAnalyticsDailySchema = createInsertSchema(profileAnalyticsDaily).omit({ id: true, createdAt: true });

// Types for profile analytics
export type ProfileView = typeof profileViews.$inferSelect;
export type InsertProfileView = z.infer<typeof insertProfileViewSchema>;
export type ProfileShare = typeof profileShares.$inferSelect;
export type InsertProfileShare = z.infer<typeof insertProfileShareSchema>;
export type ProfileHighlight = typeof profileHighlights.$inferSelect;
export type InsertProfileHighlight = z.infer<typeof insertProfileHighlightSchema>;
export type UserProfile = typeof userProfiles.$inferSelect;
export type InsertUserProfile = z.infer<typeof insertUserProfileSchema>;
export type ProfileAnalyticsDaily = typeof profileAnalyticsDaily.$inferSelect;
export type InsertProfileAnalyticsDaily = z.infer<typeof insertProfileAnalyticsDailySchema>;

// Stripe Webhook Events (for idempotency)
export const stripeWebhookEvents = pgTable("stripe_webhook_events", {
  id: serial("id").primaryKey(),
  eventId: varchar("event_id", { length: 255 }).notNull().unique(),
  eventType: varchar("event_type", { length: 100 }).notNull(),
  processedAt: timestamp("processed_at").defaultNow(),
});

export const insertStripeWebhookEventSchema = createInsertSchema(stripeWebhookEvents).omit({ id: true, processedAt: true });
export type InsertStripeWebhookEvent = z.infer<typeof insertStripeWebhookEventSchema>;
export type StripeWebhookEvent = typeof stripeWebhookEvents.$inferSelect;

// User blocks
export const userBlocks = pgTable("user_blocks", {
  id: serial("id").primaryKey(),
  blockerId: integer("blocker_id").notNull().references(() => users.id),
  blockedId: integer("blocked_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  blockerBlockedUnique: unique().on(table.blockerId, table.blockedId),
}));

export const insertUserBlockSchema = createInsertSchema(userBlocks).omit({ id: true, createdAt: true });
export type InsertUserBlock = z.infer<typeof insertUserBlockSchema>;
export type UserBlock = typeof userBlocks.$inferSelect;

// Comment likes
export const commentLikes = pgTable("comment_likes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  commentId: integer("comment_id").notNull().references(() => postComments.id),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userCommentUnique: unique().on(table.userId, table.commentId),
}));

export const insertCommentLikeSchema = createInsertSchema(commentLikes).omit({ id: true, createdAt: true });
export type InsertCommentLike = z.infer<typeof insertCommentLikeSchema>;
export type CommentLike = typeof commentLikes.$inferSelect;

// ============================================
// LIVE SHOPPING - MARKETPLACE INFRASTRUCTURE
// ============================================

export const liveShoppingSellers = pgTable("live_shopping_sellers", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id).unique(),
  businessName: text("business_name").notNull(),
  businessType: text("business_type").notNull(),
  description: text("description"),
  logoUrl: text("logo_url"),
  websiteUrl: text("website_url"),
  status: text("status").notNull().default("pending"),
  adminNotes: text("admin_notes"),
  stripeConnectAccountId: text("stripe_connect_account_id"),
  stripeConnectOnboarded: boolean("stripe_connect_onboarded").default(false),
  verifiedAt: timestamp("verified_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const liveShoppingProducts = pgTable("live_shopping_products", {
  id: serial("id").primaryKey(),
  sellerId: integer("seller_id").notNull().references(() => liveShoppingSellers.id),
  tequilaId: integer("tequila_id").references(() => tequilas.id),
  name: text("name").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  price: real("price").notNull(),
  compareAtPrice: real("compare_at_price"),
  stock: integer("stock").default(0),
  category: text("category"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const liveStreamProducts = pgTable("live_stream_products", {
  id: serial("id").primaryKey(),
  streamId: integer("stream_id").notNull().references(() => liveStreams.id),
  productId: integer("product_id").notNull().references(() => liveShoppingProducts.id),
  displayOrder: integer("display_order").default(0),
  specialPrice: real("special_price"),
  isFlashDeal: boolean("is_flash_deal").default(false),
  flashDealEndsAt: timestamp("flash_deal_ends_at"),
});

export const liveShoppingOrders = pgTable("live_shopping_orders", {
  id: serial("id").primaryKey(),
  buyerId: integer("buyer_id").notNull().references(() => users.id),
  sellerId: integer("seller_id").notNull().references(() => liveShoppingSellers.id),
  streamId: integer("stream_id").references(() => liveStreams.id),
  status: text("status").notNull().default("pending"),
  totalAmount: real("total_amount").notNull(),
  platformFee: real("platform_fee").notNull(),
  sellerPayout: real("seller_payout").notNull(),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  stripeCheckoutSessionId: text("stripe_checkout_session_id"),
  shippingName: text("shipping_name"),
  shippingAddress: text("shipping_address"),
  shippingCity: text("shipping_city"),
  shippingState: text("shipping_state"),
  shippingZip: text("shipping_zip"),
  shippingCountry: text("shipping_country"),
  trackingNumber: text("tracking_number"),
  trackingUrl: text("tracking_url"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  paidAt: timestamp("paid_at"),
  shippedAt: timestamp("shipped_at"),
  deliveredAt: timestamp("delivered_at"),
});

export const liveShoppingOrderItems = pgTable("live_shopping_order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => liveShoppingOrders.id),
  productId: integer("product_id").notNull().references(() => liveShoppingProducts.id),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull().default(1),
  unitPrice: real("unit_price").notNull(),
  totalPrice: real("total_price").notNull(),
  specialPrice: real("special_price"),
});

export const liveShoppingCart = pgTable("live_shopping_cart", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id).unique(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const liveShoppingCartItems = pgTable("live_shopping_cart_items", {
  id: serial("id").primaryKey(),
  cartId: integer("cart_id").notNull().references(() => liveShoppingCart.id),
  productId: integer("product_id").notNull().references(() => liveShoppingProducts.id),
  streamId: integer("stream_id").references(() => liveStreams.id),
  quantity: integer("quantity").notNull().default(1),
  addedAt: timestamp("added_at").defaultNow(),
});

export const insertLiveShoppingSellerSchema = createInsertSchema(liveShoppingSellers).omit({ id: true, createdAt: true, verifiedAt: true });
export type InsertLiveShoppingSeller = z.infer<typeof insertLiveShoppingSellerSchema>;
export type LiveShoppingSeller = typeof liveShoppingSellers.$inferSelect;

export const insertLiveShoppingProductSchema = createInsertSchema(liveShoppingProducts).omit({ id: true, createdAt: true });
export type InsertLiveShoppingProduct = z.infer<typeof insertLiveShoppingProductSchema>;
export type LiveShoppingProduct = typeof liveShoppingProducts.$inferSelect;

export const insertLiveStreamProductSchema = createInsertSchema(liveStreamProducts).omit({ id: true });
export type InsertLiveStreamProduct = z.infer<typeof insertLiveStreamProductSchema>;
export type LiveStreamProduct = typeof liveStreamProducts.$inferSelect;

export const insertLiveShoppingOrderSchema = createInsertSchema(liveShoppingOrders).omit({ id: true, createdAt: true, updatedAt: true, paidAt: true, shippedAt: true, deliveredAt: true });
export type InsertLiveShoppingOrder = z.infer<typeof insertLiveShoppingOrderSchema>;
export type LiveShoppingOrder = typeof liveShoppingOrders.$inferSelect;

export const insertLiveShoppingOrderItemSchema = createInsertSchema(liveShoppingOrderItems).omit({ id: true });
export type InsertLiveShoppingOrderItem = z.infer<typeof insertLiveShoppingOrderItemSchema>;
export type LiveShoppingOrderItem = typeof liveShoppingOrderItems.$inferSelect;

export const insertLiveShoppingCartSchema = createInsertSchema(liveShoppingCart).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertLiveShoppingCart = z.infer<typeof insertLiveShoppingCartSchema>;
export type LiveShoppingCart = typeof liveShoppingCart.$inferSelect;

export const insertLiveShoppingCartItemSchema = createInsertSchema(liveShoppingCartItems).omit({ id: true, addedAt: true });
export type InsertLiveShoppingCartItem = z.infer<typeof insertLiveShoppingCartItemSchema>;
export type LiveShoppingCartItem = typeof liveShoppingCartItems.$inferSelect;

// Re-export auth models for Replit Auth integration
export * from "./models/auth";
