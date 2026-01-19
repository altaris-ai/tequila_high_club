import { 
  users, 
  brands,
  tequilas, 
  masterclasses, 
  userMasterclassProgress,
  communityPosts,
  communityPostMedia,
  postComments,
  savedPosts,
  tequilaReviews,
  achievements,
  userAchievements,
  distilleries,
  conversations,
  conversationParticipants,
  messages,
  advertisers,
  adCampaigns,
  sponsoredPosts,
  sponsoredTequilas,
  sponsoredReviews,
  contentCreations,
  adAnalytics,
  venues,
  shotGifts,
  venueMenuItems,
  paymentMethods,
  venueAnalytics,
  type User, 
  type InsertUser,
  type Brand,
  type InsertBrand,
  type Tequila,
  type InsertTequila,
  type Masterclass,
  type InsertMasterclass,
  type UserMasterclassProgress,
  type InsertUserMasterclassProgress,
  type CommunityPost,
  type InsertCommunityPost,
  type CommunityPostMedia,
  type InsertCommunityPostMedia,
  type PostComment,
  type InsertPostComment,
  type TequilaReview,
  type InsertTequilaReview,
  type Achievement,
  type InsertAchievement,
  type UserAchievement,
  type InsertUserAchievement,
  type Distillery,
  type InsertDistillery,
  type Conversation,
  type InsertConversation,
  type ConversationParticipant,
  type InsertConversationParticipant,
  type Message,
  type InsertMessage,
  type Advertiser,
  type InsertAdvertiser,
  type AdCampaign,
  type InsertAdCampaign,
  type SponsoredPost,
  type InsertSponsoredPost,
  type SponsoredTequila,
  type InsertSponsoredTequila,
  type SponsoredReview,
  type InsertSponsoredReview,
  type ContentCreation,
  type InsertContentCreation,
  type AdAnalytics,
  type InsertAdAnalytics,
  type Venue,
  type InsertVenue,
  type ShotGift,
  type InsertShotGift,
  type VenueMenuItem,
  type InsertVenueMenuItem,
  type PaymentMethod,
  type InsertPaymentMethod,
  type VenueAnalytics,
  type InsertVenueAnalytics
} from "@shared/schema";
import { db } from "./db";
import { pool } from "./db";
import { eq, desc, and, sql, like, or, ilike, isNull } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Brands
  getBrands(): Promise<Brand[]>;
  getTopBrands(limit?: number): Promise<Brand[]>;
  searchBrands(query: string): Promise<Brand[]>;
  getBrand(id: number): Promise<Brand | undefined>;
  createBrand(brand: InsertBrand): Promise<Brand>;

  // Distilleries
  getDistilleries(): Promise<Distillery[]>;
  searchDistilleries(query: string): Promise<Distillery[]>;
  getDistillery(id: number): Promise<Distillery | undefined>;
  getDistilleryByNom(nom: string): Promise<Distillery | undefined>;
  getBrandsByDistillery(distilleryId: number): Promise<Brand[]>;

  // Tequilas
  getTequilas(): Promise<Tequila[]>;
  getTequila(id: number): Promise<Tequila | undefined>;
  getTequilasByBrand(brandId: number): Promise<Tequila[]>;
  getFeaturedTequila(): Promise<Tequila | undefined>;
  getTopTequilas(limit?: number): Promise<Tequila[]>;
  createTequila(tequila: InsertTequila): Promise<Tequila>;

  // Masterclasses
  getMasterclasses(): Promise<Masterclass[]>;
  createMasterclass(masterclass: InsertMasterclass): Promise<Masterclass>;
  getUserMasterclassProgress(userId: number): Promise<(UserMasterclassProgress & { masterclass: Masterclass })[]>;
  updateMasterclassProgress(userId: number, masterclassId: number, progress: number): Promise<UserMasterclassProgress>;

  // Community Posts
  getCommunityPosts(options?: { limit?: number; offset?: number; sortBy?: 'latest' | 'popular' | 'reviews' }): Promise<{ posts: (CommunityPost & { username: string; avatar?: string | null; media?: CommunityPostMedia[]; topComments?: (PostComment & { username: string; avatar?: string | null })[] })[]; hasMore: boolean }>;
  createCommunityPost(post: InsertCommunityPost): Promise<CommunityPost>;
  
  // Community Post Media
  createCommunityPostMedia(media: InsertCommunityPostMedia): Promise<CommunityPostMedia>;
  getCommunityPostMedia(postId: number): Promise<CommunityPostMedia[]>;
  
  // Post Comments
  getPostComments(postId: number, limit?: number): Promise<(PostComment & { username: string; avatar?: string | null; replies?: (PostComment & { username: string; avatar?: string | null })[] })[]>;
  getCommentReplies(commentId: number): Promise<(PostComment & { username: string; avatar?: string | null })[]>;
  createPostComment(comment: InsertPostComment): Promise<PostComment>;
  
  // Saved Posts (Bookmarks)
  toggleSavedPost(userId: number, postId: number): Promise<{ saved: boolean }>;
  getSavedPosts(userId: number): Promise<number[]>;
  isPostSaved(userId: number, postId: number): Promise<boolean>;
  
  // User Profiles
  getUserProfile(username: string): Promise<{
    id: number;
    username: string;
    avatar?: string | null;
    level: number;
    xp: number;
    subscriptionTier: string;
    bio?: string;
    postCount: number;
    followerCount: number;
    followingCount: number;
    isFollowing: boolean;
  } | null>;
  getUserPosts(username: string): Promise<(CommunityPost & { username: string; avatar?: string; media?: CommunityPostMedia[] })[]>;
  toggleFollow(followerId: number, targetUsername: string): Promise<{ following: boolean }>;
  togglePostLike(userId: number, postId: number): Promise<{ liked: boolean; likes: number }>;

  // Tequila Reviews/Ratings
  createTequilaReview(review: InsertTequilaReview): Promise<TequilaReview>;
  getTequilaReviews(tequilaId: number): Promise<(TequilaReview & { username: string; avatar?: string })[]>;
  getUserTequilaReview(userId: number, tequilaId: number): Promise<TequilaReview | undefined>;

  // Tequila Likes
  likeTequila(userId: number, tequilaId: number): Promise<void>;

  // Gamification
  addUserXP(userId: number, xp: number): Promise<User>;
  getUserLevel(xp: number): number;
  checkAndUpdateStreak(userId: number): Promise<User>;
  getAchievements(): Promise<Achievement[]>;
  getUserAchievements(userId: number): Promise<(UserAchievement & { achievement: Achievement })[]>;
  updateAchievementProgress(userId: number, category: string, increment?: number): Promise<void>;
  unlockAchievement(userId: number, achievementId: number): Promise<void>;

  // Messages
  canUserMessage(senderId: number, recipientId: number): Promise<boolean>;
  getConversations(userId: number): Promise<(Conversation & { 
    participants: (ConversationParticipant & { user: User })[];
    lastMessage?: Message;
    unreadCount: number;
  })[]>;
  getOrCreateConversation(userId1: number, userId2: number): Promise<Conversation>;
  getMessages(conversationId: number, userId: number): Promise<(Message & { sender: User })[]>;
  sendMessage(message: InsertMessage): Promise<Message>;
  markMessagesAsRead(conversationId: number, userId: number): Promise<void>;

  // Advertising
  createAdvertiser(advertiser: InsertAdvertiser): Promise<Advertiser>;
  getAdvertiser(id: number): Promise<Advertiser | undefined>;
  getAdvertiserByEmail(email: string): Promise<Advertiser | undefined>;
  
  createAdCampaign(campaign: InsertAdCampaign): Promise<AdCampaign>;
  getAdCampaign(id: number): Promise<AdCampaign | undefined>;
  getActiveCampaigns(): Promise<AdCampaign[]>;
  getAdvertiserCampaigns(advertiserId: number): Promise<AdCampaign[]>;
  updateCampaignMetrics(campaignId: number, metrics: { impressions?: number; clicks?: number; conversions?: number; spent?: number }): Promise<void>;
  
  createSponsoredPost(post: InsertSponsoredPost): Promise<SponsoredPost>;
  getSponsoredPosts(position: string): Promise<(SponsoredPost & { campaign: AdCampaign })[]>;
  
  createSponsoredTequila(tequila: InsertSponsoredTequila): Promise<SponsoredTequila>;
  getActiveSponsoredTequilas(placement: string): Promise<(SponsoredTequila & { tequila: Tequila; campaign: AdCampaign })[]>;
  
  createSponsoredReview(review: InsertSponsoredReview): Promise<SponsoredReview>;
  getSponsoredReviews(tequilaId: number): Promise<(SponsoredReview & { campaign: AdCampaign })[]>;
  
  createContentCreation(content: InsertContentCreation): Promise<ContentCreation>;
  getContentCreations(campaignId: number): Promise<ContentCreation[]>;
  
  createAdAnalytics(analytics: InsertAdAnalytics): Promise<AdAnalytics>;
  getAdAnalytics(campaignId: number, startDate?: Date, endDate?: Date): Promise<AdAnalytics[]>;

  // Venues & Shot Gifts
  createVenue(venue: InsertVenue): Promise<Venue>;
  getVenue(id: number): Promise<Venue | undefined>;
  getVenues(filters?: { city?: string; country?: string; isActive?: boolean }): Promise<Venue[]>;
  getFeaturedVenues(): Promise<Venue[]>;
  
  createShotGift(gift: InsertShotGift): Promise<ShotGift>;
  getShotGift(id: number): Promise<ShotGift | undefined>;
  getShotGiftByRedemptionCode(code: string): Promise<ShotGift | undefined>;
  getUserSentGifts(userId: number): Promise<(ShotGift & { recipient: User; venue: Venue; tequila?: Tequila })[]>;
  getUserReceivedGifts(userId: number): Promise<(ShotGift & { sender: User; venue: Venue; tequila?: Tequila })[]>;
  redeemShotGift(redemptionCode: string): Promise<ShotGift>;
  
  createVenueMenuItem(item: InsertVenueMenuItem): Promise<VenueMenuItem>;
  getVenueMenuItems(venueId: number): Promise<(VenueMenuItem & { tequila?: Tequila })[]>;
  
  createPaymentMethod(method: InsertPaymentMethod): Promise<PaymentMethod>;
  getUserPaymentMethods(userId: number): Promise<PaymentMethod[]>;
  setDefaultPaymentMethod(userId: number, paymentMethodId: number): Promise<void>;
  
  createVenueAnalytics(analytics: InsertVenueAnalytics): Promise<VenueAnalytics>;
  getVenueAnalytics(venueId: number, startDate?: Date, endDate?: Date): Promise<VenueAnalytics[]>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private tequilas: Map<number, Tequila>;
  private masterclasses: Map<number, Masterclass>;
  private communityPosts: Map<number, CommunityPost>;
  private currentUserId: number;
  private currentTequilaId: number;
  private currentMasterclassId: number;
  private currentPostId: number;

  constructor() {
    this.users = new Map();
    this.tequilas = new Map();
    this.masterclasses = new Map();
    this.communityPosts = new Map();
    this.currentUserId = 1;
    this.currentTequilaId = 1;
    this.currentMasterclassId = 1;
    this.currentPostId = 1;

    this.seedData();
  }

  private seedData() {
    // Seed sample user
    const sampleUser: User = {
      id: this.currentUserId++,
      username: "tequila_mike",
      password: "password123",
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=60&h=60",
      subscriptionTier: "premium"
    };
    this.users.set(sampleUser.id, sampleUser);

    // Seed tequilas
    const sampleTequilas: Tequila[] = [
      {
        id: this.currentTequilaId++,
        name: "Don Julio 1942",
        type: "Añejo",
        brand: "Don Julio",
        description: "Aged añejo with notes of vanilla and caramel",
        rating: 4.8,
        priceRange: "$150 - $180",
        imageUrl: "https://images.unsplash.com/photo-1613743983303-b3e89f8a2b80?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=300",
        isFeatured: true
      },
      {
        id: this.currentTequilaId++,
        name: "Clase Azul Reposado",
        type: "Reposado",
        brand: "Clase Azul",
        description: "Premium Reposado",
        rating: 4.9,
        priceRange: "$180 - $220",
        imageUrl: "https://pixabay.com/get/g4bd2d6f359f032a6f93f030e7913e8e214adcf8fa78bc9975d7bddf4e2c942a62ec72462a3d93e0e64a377ea08243ec45204cf464155677a590e8986acc38dc6_1280.jpg",
        isFeatured: false
      },
      {
        id: this.currentTequilaId++,
        name: "Don Julio Real",
        type: "Extra Añejo",
        brand: "Don Julio",
        description: "Extra Añejo",
        rating: 4.8,
        priceRange: "$400 - $450",
        imageUrl: "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?ixlib=rb-4.0.3&auto=format&fit=crop&w=80&h=80",
        isFeatured: false
      },
      {
        id: this.currentTequilaId++,
        name: "Fortaleza Blanco",
        type: "Blanco",
        brand: "Fortaleza",
        description: "100% Agave Blanco",
        rating: 4.7,
        priceRange: "$45 - $55",
        imageUrl: "https://pixabay.com/get/ge011567b5cb4cb0738f66eae7d01e9d2cfb433c15dab0f00fb72d32a88c3908b808704c5019557244472fb4759c62fcd5393b5ecb1974c6f534bc6cae53141b8_1280.jpg",
        isFeatured: false
      }
    ];

    sampleTequilas.forEach(tequila => this.tequilas.set(tequila.id, tequila));

    // Seed masterclasses
    const sampleMasterclasses: Masterclass[] = [
      {
        id: this.currentMasterclassId++,
        title: "Tequila Tasting Fundamentals",
        instructor: "Carlos Mendoza",
        duration: "45 min",
        description: "Learn the basics of tequila tasting",
        imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200",
        tier: "premium"
      },
      {
        id: this.currentMasterclassId++,
        title: "From Agave to Bottle",
        instructor: "Maria Rodriguez",
        duration: "60 min",
        description: "The complete tequila production process",
        imageUrl: "https://pixabay.com/get/gbb9a1e5c8ab6b2cb59d5f105c4424532b050214e8646c52c92360f9b803e918b919a935c680d4b9949a7cdc4a9cb1af561a052a1fbfd616a7c7f7d90d781c6ce_1280.jpg",
        tier: "free"
      },
      {
        id: this.currentMasterclassId++,
        title: "The Art of Tequila Tasting",
        instructor: "Elena Vasquez",
        duration: "35 min",
        description: "Master the five senses approach to tequila evaluation",
        imageUrl: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200",
        tier: "free"
      },
      {
        id: this.currentMasterclassId++,
        title: "Highlands vs Lowlands",
        instructor: "Roberto Sanchez",
        duration: "50 min",
        description: "Understanding terroir in Mexican tequila regions",
        imageUrl: "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200",
        tier: "premium"
      },
      {
        id: this.currentMasterclassId++,
        title: "Barrel Aging Secrets",
        instructor: "Master Distiller Juan Torres",
        duration: "55 min",
        description: "How oak transforms blanco into añejo perfection",
        imageUrl: "https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200",
        tier: "premium"
      },
      {
        id: this.currentMasterclassId++,
        title: "Cooking the Piña",
        instructor: "Isabella Morales",
        duration: "40 min",
        description: "Traditional vs modern agave cooking methods",
        imageUrl: "https://images.unsplash.com/photo-1516684669134-de6f7c473a2a?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200",
        tier: "free"
      },
      {
        id: this.currentMasterclassId++,
        title: "Building Your Collection",
        instructor: "Sofia Ramirez",
        duration: "30 min",
        description: "Expert tips on curating a world-class tequila cabinet",
        imageUrl: "https://images.unsplash.com/photo-1470337458703-46ad1756a187?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200",
        tier: "premium"
      },
      {
        id: this.currentMasterclassId++,
        title: "NOM Codes Decoded",
        instructor: "Dr. Miguel Fernandez",
        duration: "25 min",
        description: "Understanding distillery identification and what it means for quality",
        imageUrl: "https://images.unsplash.com/photo-1584225064785-c62a8b43d148?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=200",
        tier: "free"
      }
    ];

    sampleMasterclasses.forEach(masterclass => this.masterclasses.set(masterclass.id, masterclass));

    // Seed community post
    const samplePost: CommunityPost = {
      id: this.currentPostId++,
      userId: sampleUser.id,
      content: "Just tried the new Herradura Ultra - absolutely incredible! The smoothness is unmatched. Perfect for sipping neat. What's everyone else trying this week? 🥃",
      imageUrl: "https://images.unsplash.com/photo-1559827260-dc66d52bef19?ixlib=rb-4.0.3&auto=format&fit=crop&w=350&h=200",
      rating: 4.9,
      likes: 24,
      comments: 8,
      createdAt: new Date()
    };

    this.communityPosts.set(samplePost.id, samplePost);
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getTequilas(): Promise<Tequila[]> {
    return Array.from(this.tequilas.values());
  }

  async getFeaturedTequila(): Promise<Tequila | undefined> {
    return Array.from(this.tequilas.values()).find(tequila => tequila.isFeatured);
  }

  async getTopTequilas(limit = 10): Promise<Tequila[]> {
    return Array.from(this.tequilas.values())
      .sort((a, b) => (b.rating || 0) - (a.rating || 0))
      .slice(0, limit);
  }

  async createTequila(insertTequila: InsertTequila): Promise<Tequila> {
    const id = this.currentTequilaId++;
    const tequila: Tequila = { ...insertTequila, id };
    this.tequilas.set(id, tequila);
    return tequila;
  }

  async getMasterclasses(): Promise<Masterclass[]> {
    return Array.from(this.masterclasses.values());
  }

  async createMasterclass(insertMasterclass: InsertMasterclass): Promise<Masterclass> {
    const id = this.currentMasterclassId++;
    const masterclass: Masterclass = { ...insertMasterclass, id };
    this.masterclasses.set(id, masterclass);
    return masterclass;
  }

  async getCommunityPosts(options?: { limit?: number; offset?: number; sortBy?: 'latest' | 'popular' | 'reviews' }): Promise<{ posts: (CommunityPost & { username: string; avatar?: string | null; media?: CommunityPostMedia[]; topComments?: (PostComment & { username: string; avatar?: string | null })[] })[]; hasMore: boolean }> {
    const limit = options?.limit || 10;
    const offset = options?.offset || 0;
    let posts = Array.from(this.communityPosts.values());
    
    // Apply sorting
    if (options?.sortBy === 'popular') {
      posts = posts.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    } else if (options?.sortBy === 'reviews') {
      posts = posts.filter(p => p.rating !== null);
    }
    posts = posts.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    
    const paginatedPosts = posts.slice(offset, offset + limit);
    const hasMore = posts.length > offset + limit;
    
    return {
      posts: paginatedPosts.map(post => {
        const user = this.users.get(post.userId);
        return {
          ...post,
          username: user?.username || 'Unknown User',
          avatar: user?.avatar || null
        };
      }),
      hasMore
    };
  }

  async createCommunityPost(insertPost: InsertCommunityPost): Promise<CommunityPost> {
    const id = this.currentPostId++;
    const post: CommunityPost = { 
      ...insertPost, 
      id,
      likes: 0,
      comments: 0,
      createdAt: new Date()
    };
    this.communityPosts.set(id, post);
    return post;
  }

  // Stub implementations for new methods
  async getUserMasterclassProgress(userId: number): Promise<(UserMasterclassProgress & { masterclass: Masterclass })[]> {
    return [];
  }

  async updateMasterclassProgress(userId: number, masterclassId: number, progress: number): Promise<UserMasterclassProgress> {
    return {
      id: 1,
      userId,
      masterclassId,
      progress,
      lastWatchedAt: new Date(),
      completedAt: progress >= 100 ? new Date() : null
    };
  }

  async getBrands(): Promise<Brand[]> { return []; }
  async getTopBrands(limit?: number): Promise<Brand[]> { return []; }
  async searchBrands(query: string): Promise<Brand[]> { return []; }
  async getBrand(id: number): Promise<Brand | undefined> { return undefined; }
  async createBrand(brand: InsertBrand): Promise<Brand> { throw new Error("Not implemented"); }
  async getDistilleries(): Promise<Distillery[]> { return []; }
  async searchDistilleries(query: string): Promise<Distillery[]> { return []; }
  async getDistillery(id: number): Promise<Distillery | undefined> { return undefined; }
  async getDistilleryByNom(nom: string): Promise<Distillery | undefined> { return undefined; }
  async getBrandsByDistillery(distilleryId: number): Promise<Brand[]> { return []; }
  async getTequila(id: number): Promise<Tequila | undefined> { return undefined; }
  async getTequilasByBrand(brandId: number): Promise<Tequila[]> { return []; }
  async createCommunityPostMedia(media: InsertCommunityPostMedia): Promise<CommunityPostMedia> { throw new Error("Not implemented"); }
  async getCommunityPostMedia(postId: number): Promise<CommunityPostMedia[]> { return []; }
  async getPostComments(postId: number, limit?: number): Promise<(PostComment & { username: string; avatar?: string | null })[]> { return []; }
  async getCommentReplies(commentId: number): Promise<(PostComment & { username: string; avatar?: string | null })[]> { return []; }
  async toggleSavedPost(userId: number, postId: number): Promise<{ saved: boolean }> { return { saved: false }; }
  async getSavedPosts(userId: number): Promise<number[]> { return []; }
  async isPostSaved(userId: number, postId: number): Promise<boolean> { return false; }
  async createPostComment(comment: InsertPostComment): Promise<PostComment> { throw new Error("Not implemented"); }
  async getUserProfile(username: string): Promise<any> { return null; }
  async getUserPosts(username: string): Promise<any[]> { return []; }
  async toggleFollow(followerId: number, targetUsername: string): Promise<{ following: boolean }> { return { following: true }; }
  async togglePostLike(userId: number, postId: number): Promise<{ liked: boolean; likes: number }> { return { liked: true, likes: 1 }; }
  async createTequilaReview(review: InsertTequilaReview): Promise<TequilaReview> { throw new Error("Not implemented"); }
  async getTequilaReviews(tequilaId: number): Promise<(TequilaReview & { username: string; avatar?: string })[]> { return []; }
  async getUserTequilaReview(userId: number, tequilaId: number): Promise<TequilaReview | undefined> { return undefined; }
  async likeTequila(userId: number, tequilaId: number): Promise<void> {}
  async addUserXP(userId: number, xp: number): Promise<User> { throw new Error("Not implemented"); }
  getUserLevel(xp: number): number { return 1; }
  async checkAndUpdateStreak(userId: number): Promise<User> { throw new Error("Not implemented"); }
  async getAchievements(): Promise<Achievement[]> { return []; }
  async getUserAchievements(userId: number): Promise<(UserAchievement & { achievement: Achievement })[]> { return []; }
  async updateAchievementProgress(userId: number, category: string, increment?: number): Promise<void> {}
  async unlockAchievement(userId: number, achievementId: number): Promise<void> {}
  
  // Messages methods (stub implementations)
  async canUserMessage(senderId: number, recipientId: number): Promise<boolean> { return false; }
  async getConversations(userId: number): Promise<(Conversation & { 
    participants: (ConversationParticipant & { user: User })[];
    lastMessage?: Message;
    unreadCount: number;
  })[]> { return []; }
  async getOrCreateConversation(userId1: number, userId2: number): Promise<Conversation> { 
    throw new Error("Not implemented"); 
  }
  async getMessages(conversationId: number, userId: number): Promise<(Message & { sender: User })[]> { return []; }
  async sendMessage(message: InsertMessage): Promise<Message> { throw new Error("Not implemented"); }
  async markMessagesAsRead(conversationId: number, userId: number): Promise<void> {}
}

// DatabaseStorage implementation
export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async getBrands(): Promise<Brand[]> {
    return await db.select().from(brands).orderBy(brands.name);
  }

  async getTopBrands(limit = 100): Promise<Brand[]> {
    return await db.select().from(brands)
      .where(eq(brands.status, 'In Production'))
      .orderBy(desc(brands.likes), brands.name)
      .limit(limit);
  }

  async searchBrands(query: string): Promise<Brand[]> {
    const searchTerm = `%${query.toLowerCase()}%`;
    return await db.select().from(brands)
      .where(
        and(
          eq(brands.status, 'In Production'),
          or(
            ilike(brands.name, searchTerm),
            ilike(brands.region, searchTerm),
            ilike(brands.nom, searchTerm)
          )
        )
      )
      .orderBy(desc(brands.likes), brands.name)
      .limit(50);
  }

  async getBrand(id: number): Promise<Brand | undefined> {
    const [brand] = await db.select().from(brands).where(eq(brands.id, id));
    return brand || undefined;
  }

  async createBrand(insertBrand: InsertBrand): Promise<Brand> {
    const [brand] = await db
      .insert(brands)
      .values(insertBrand)
      .returning();
    return brand;
  }

  async getDistilleries(): Promise<Distillery[]> {
    return await db.select().from(distilleries).orderBy(distilleries.nom);
  }

  async searchDistilleries(query: string): Promise<Distillery[]> {
    const searchTerm = `%${query.toLowerCase()}%`;
    return await db.select().from(distilleries)
      .where(
        or(
          ilike(distilleries.nom, searchTerm),
          ilike(distilleries.name, searchTerm),
          ilike(distilleries.region, searchTerm),
          ilike(distilleries.city, searchTerm)
        )
      )
      .orderBy(distilleries.nom)
      .limit(50);
  }

  async getDistillery(id: number): Promise<Distillery | undefined> {
    const [distillery] = await db.select().from(distilleries).where(eq(distilleries.id, id));
    return distillery || undefined;
  }

  async getDistilleryByNom(nom: string): Promise<Distillery | undefined> {
    const [distillery] = await db.select().from(distilleries).where(eq(distilleries.nom, nom));
    return distillery || undefined;
  }

  async getBrandsByDistillery(distilleryId: number): Promise<Brand[]> {
    return await db.select().from(brands).where(eq(brands.distilleryId, distilleryId)).orderBy(brands.name);
  }

  async getTequilas(): Promise<Tequila[]> {
    return await db.select().from(tequilas);
  }

  async getTequila(id: number): Promise<Tequila | undefined> {
    const [tequila] = await db.select().from(tequilas).where(eq(tequilas.id, id));
    return tequila || undefined;
  }

  async getTequilasByBrand(brandId: number): Promise<Tequila[]> {
    return await db.select().from(tequilas).where(eq(tequilas.brandId, brandId)).orderBy(tequilas.type, tequilas.name);
  }

  async getFeaturedTequila(): Promise<Tequila | undefined> {
    const [featured] = await db.select().from(tequilas).where(eq(tequilas.isFeatured, true));
    return featured || undefined;
  }

  async getTopTequilas(limit = 10): Promise<Tequila[]> {
    return await db.select().from(tequilas).orderBy(desc(tequilas.rating)).limit(limit);
  }

  async createTequila(insertTequila: InsertTequila): Promise<Tequila> {
    const [tequila] = await db
      .insert(tequilas)
      .values(insertTequila)
      .returning();
    return tequila;
  }

  async getMasterclasses(): Promise<Masterclass[]> {
    return await db.select().from(masterclasses);
  }

  async createMasterclass(insertMasterclass: InsertMasterclass): Promise<Masterclass> {
    const [masterclass] = await db
      .insert(masterclasses)
      .values(insertMasterclass)
      .returning();
    return masterclass;
  }

  async getUserMasterclassProgress(userId: number): Promise<(UserMasterclassProgress & { masterclass: Masterclass })[]> {
    const results = await db
      .select({
        progress: userMasterclassProgress,
        masterclass: masterclasses,
      })
      .from(userMasterclassProgress)
      .innerJoin(masterclasses, eq(userMasterclassProgress.masterclassId, masterclasses.id))
      .where(eq(userMasterclassProgress.userId, userId))
      .orderBy(desc(userMasterclassProgress.lastWatchedAt));

    return results.map(r => ({
      ...r.progress,
      masterclass: r.masterclass,
    }));
  }

  async updateMasterclassProgress(userId: number, masterclassId: number, progress: number): Promise<UserMasterclassProgress> {
    const completedAt = progress >= 100 ? new Date() : null;
    
    const [updated] = await db
      .insert(userMasterclassProgress)
      .values({
        userId,
        masterclassId,
        progress,
        completedAt,
      })
      .onConflictDoUpdate({
        target: [userMasterclassProgress.userId, userMasterclassProgress.masterclassId],
        set: {
          progress,
          lastWatchedAt: new Date(),
          completedAt,
        },
      })
      .returning();
      
    return updated;
  }

  async getCommunityPosts(options?: { limit?: number; offset?: number; sortBy?: 'latest' | 'popular' | 'reviews' }): Promise<{ posts: (CommunityPost & { username: string; avatar?: string; media?: CommunityPostMedia[]; topComments?: (PostComment & { username: string; avatar?: string })[] })[]; hasMore: boolean }> {
    const limit = options?.limit || 10;
    const offset = options?.offset || 0;
    const sortBy = options?.sortBy || 'latest';

    let query = db
      .select({
        id: communityPosts.id,
        userId: communityPosts.userId,
        content: communityPosts.content,
        imageUrl: communityPosts.imageUrl,
        rating: communityPosts.rating,
        likes: communityPosts.likes,
        comments: communityPosts.comments,
        createdAt: communityPosts.createdAt,
        username: users.username,
        avatar: users.avatar,
      })
      .from(communityPosts)
      .leftJoin(users, eq(communityPosts.userId, users.id));

    // Apply sorting
    if (sortBy === 'popular') {
      query = query.orderBy(desc(communityPosts.likes), desc(communityPosts.createdAt)) as typeof query;
    } else if (sortBy === 'reviews') {
      query = query.where(sql`${communityPosts.rating} IS NOT NULL`).orderBy(desc(communityPosts.createdAt)) as typeof query;
    } else {
      query = query.orderBy(desc(communityPosts.createdAt)) as typeof query;
    }

    // Fetch one extra to check if there's more
    const posts = await query.limit(limit + 1).offset(offset);
    const hasMore = posts.length > limit;
    const postsToReturn = hasMore ? posts.slice(0, limit) : posts;
    
    // Fetch media and top 2 comments for each post
    const postsWithMediaAndComments = await Promise.all(
      postsToReturn.map(async (post) => {
        const [media, topComments] = await Promise.all([
          this.getCommunityPostMedia(post.id),
          this.getPostComments(post.id, 2)
        ]);
        return {
          ...post,
          username: post.username || 'Unknown User',
          media: media.length > 0 ? media : undefined,
          topComments: topComments.length > 0 ? topComments : undefined
        };
      })
    );
    
    return { posts: postsWithMediaAndComments, hasMore };
  }

  async createCommunityPost(insertPost: InsertCommunityPost): Promise<CommunityPost> {
    const [post] = await db
      .insert(communityPosts)
      .values(insertPost)
      .returning();
    return post;
  }

  async createCommunityPostMedia(insertMedia: InsertCommunityPostMedia): Promise<CommunityPostMedia> {
    const [media] = await db
      .insert(communityPostMedia)
      .values(insertMedia)
      .returning();
    return media;
  }

  async getCommunityPostMedia(postId: number): Promise<CommunityPostMedia[]> {
    return await db
      .select()
      .from(communityPostMedia)
      .where(eq(communityPostMedia.postId, postId))
      .orderBy(communityPostMedia.orderIndex);
  }

  async getPostComments(postId: number, limit?: number): Promise<(PostComment & { username: string; avatar?: string })[]> {
    const query = db
      .select({
        id: postComments.id,
        postId: postComments.postId,
        userId: postComments.userId,
        parentId: postComments.parentId,
        content: postComments.content,
        likes: postComments.likes,
        createdAt: postComments.createdAt,
        username: users.username,
        avatar: users.avatar,
      })
      .from(postComments)
      .leftJoin(users, eq(postComments.userId, users.id))
      .where(and(eq(postComments.postId, postId), isNull(postComments.parentId)))
      .orderBy(desc(postComments.likes), desc(postComments.createdAt));
    
    const results = limit ? await query.limit(limit) : await query;
    return results.map(r => ({
      ...r,
      username: r.username || 'Unknown User',
    }));
  }

  async getCommentReplies(commentId: number): Promise<(PostComment & { username: string; avatar?: string | null })[]> {
    const results = await db
      .select({
        id: postComments.id,
        postId: postComments.postId,
        userId: postComments.userId,
        parentId: postComments.parentId,
        content: postComments.content,
        likes: postComments.likes,
        createdAt: postComments.createdAt,
        username: users.username,
        avatar: users.avatar,
      })
      .from(postComments)
      .leftJoin(users, eq(postComments.userId, users.id))
      .where(eq(postComments.parentId, commentId))
      .orderBy(postComments.createdAt);
    
    return results.map(r => ({
      ...r,
      username: r.username || 'Unknown User',
    }));
  }

  async createPostComment(insertComment: InsertPostComment): Promise<PostComment> {
    const [comment] = await db
      .insert(postComments)
      .values(insertComment)
      .returning();
    
    // Update comment count on post
    await db
      .update(communityPosts)
      .set({ comments: sql`${communityPosts.comments} + 1` })
      .where(eq(communityPosts.id, insertComment.postId));
    
    return comment;
  }

  async toggleSavedPost(userId: number, postId: number): Promise<{ saved: boolean }> {
    const [existing] = await db
      .select()
      .from(savedPosts)
      .where(and(eq(savedPosts.userId, userId), eq(savedPosts.postId, postId)));
    
    if (existing) {
      await db
        .delete(savedPosts)
        .where(and(eq(savedPosts.userId, userId), eq(savedPosts.postId, postId)));
      return { saved: false };
    } else {
      await db
        .insert(savedPosts)
        .values({ userId, postId });
      return { saved: true };
    }
  }

  async getSavedPosts(userId: number): Promise<number[]> {
    const results = await db
      .select({ postId: savedPosts.postId })
      .from(savedPosts)
      .where(eq(savedPosts.userId, userId));
    return results.map(r => r.postId);
  }

  async isPostSaved(userId: number, postId: number): Promise<boolean> {
    const [result] = await db
      .select()
      .from(savedPosts)
      .where(and(eq(savedPosts.userId, userId), eq(savedPosts.postId, postId)));
    return !!result;
  }

  async getUserProfile(username: string): Promise<{
    id: number;
    username: string;
    avatar?: string | null;
    level: number;
    xp: number;
    subscriptionTier: string;
    bio?: string;
    postCount: number;
    followerCount: number;
    followingCount: number;
    isFollowing: boolean;
  } | null> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.username, username));
    
    if (!user) return null;
    
    // Get post count
    const postCountResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(communityPosts)
      .where(eq(communityPosts.userId, user.id));
    
    // Use deterministic values based on user ID for consistent mock data
    // Later: replace with actual follows table queries
    const baseFollowers = (user.id * 37) % 500 + 50;
    const baseFollowing = (user.id * 23) % 200 + 20;
    
    return {
      id: user.id,
      username: user.username,
      avatar: user.avatar,
      level: user.level,
      xp: user.xp,
      subscriptionTier: user.subscriptionTier,
      bio: undefined, // Add bio field to users table later
      postCount: postCountResult[0]?.count || 0,
      followerCount: baseFollowers,
      followingCount: baseFollowing,
      isFollowing: false, // Would check follows table
    };
  }

  async getUserPosts(username: string): Promise<(CommunityPost & { username: string; avatar?: string; media?: CommunityPostMedia[] })[]> {
    const posts = await db
      .select({
        id: communityPosts.id,
        userId: communityPosts.userId,
        content: communityPosts.content,
        imageUrl: communityPosts.imageUrl,
        rating: communityPosts.rating,
        likes: communityPosts.likes,
        comments: communityPosts.comments,
        createdAt: communityPosts.createdAt,
        username: users.username,
        avatar: users.avatar,
      })
      .from(communityPosts)
      .leftJoin(users, eq(communityPosts.userId, users.id))
      .where(eq(users.username, username))
      .orderBy(desc(communityPosts.createdAt));
    
    // Fetch media for each post
    const postsWithMedia = await Promise.all(
      posts.map(async (post) => {
        const media = await this.getCommunityPostMedia(post.id);
        return {
          ...post,
          username: post.username || 'Unknown User',
          media: media.length > 0 ? media : undefined
        };
      })
    );
    
    return postsWithMedia;
  }

  async toggleFollow(followerId: number, targetUsername: string): Promise<{ following: boolean }> {
    // For now, just return a toggle response since we don't have a follows table yet
    // Would implement proper follow/unfollow logic with a follows table
    return { following: true };
  }

  async togglePostLike(userId: number, postId: number): Promise<{ liked: boolean; likes: number }> {
    // Increment the likes count on the post
    const [post] = await db
      .update(communityPosts)
      .set({ likes: sql`${communityPosts.likes} + 1` })
      .where(eq(communityPosts.id, postId))
      .returning();
    
    return { liked: true, likes: post?.likes || 0 };
  }

  async createTequilaReview(insertReview: InsertTequilaReview): Promise<TequilaReview> {
    const [review] = await db
      .insert(tequilaReviews)
      .values(insertReview)
      .returning();
    return review;
  }

  async getTequilaReviews(tequilaId: number): Promise<(TequilaReview & { username: string; avatar?: string })[]> {
    const reviews = await db
      .select({
        id: tequilaReviews.id,
        userId: tequilaReviews.userId,
        tequilaId: tequilaReviews.tequilaId,
        aromaRating: tequilaReviews.aromaRating,
        flavorRating: tequilaReviews.flavorRating,
        finishRating: tequilaReviews.finishRating,
        recommendRating: tequilaReviews.recommendRating,
        valueRating: tequilaReviews.valueRating,
        totalRating: tequilaReviews.totalRating,
        title: tequilaReviews.title,
        content: tequilaReviews.content,
        createdAt: tequilaReviews.createdAt,
        username: users.username,
        avatar: users.avatar,
      })
      .from(tequilaReviews)
      .leftJoin(users, eq(tequilaReviews.userId, users.id))
      .where(eq(tequilaReviews.tequilaId, tequilaId))
      .orderBy(desc(tequilaReviews.createdAt));
    
    return reviews
      .filter(review => review.username !== null)
      .map(review => ({
        ...review,
        username: review.username!,
        avatar: review.avatar ?? undefined
      }));
  }

  async getUserTequilaReview(userId: number, tequilaId: number): Promise<TequilaReview | undefined> {
    const [review] = await db
      .select()
      .from(tequilaReviews)
      .where(and(eq(tequilaReviews.userId, userId), eq(tequilaReviews.tequilaId, tequilaId)));
    return review;
  }

  async likeTequila(userId: number, tequilaId: number): Promise<void> {
    // Insert into tequila_likes with conflict handling
    const query = `
      INSERT INTO tequila_likes (user_id, tequila_id, created_at)
      VALUES ($1, $2, NOW())
      ON CONFLICT (user_id, tequila_id) DO NOTHING
    `;
    const client = await pool.connect();
    try {
      await client.query(query, [userId, tequilaId]);
    } finally {
      client.release();
    }
  }

  // Gamification methods
  async addUserXP(userId: number, xp: number): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        xp: sql`${users.xp} + ${xp}`,
        level: sql`GREATEST(1, FLOOR((${users.xp} + ${xp}) / 100) + 1)`
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  getUserLevel(xp: number): number {
    // Every 100 XP = 1 level
    return Math.max(1, Math.floor(xp / 100) + 1);
  }

  async checkAndUpdateStreak(userId: number): Promise<User> {
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) throw new Error("User not found");

    const now = new Date();
    const lastCheckIn = user.lastCheckIn ? new Date(user.lastCheckIn) : null;
    
    let streakDays = user.streakDays || 0;
    let shouldUpdate = false;

    if (!lastCheckIn) {
      // First check-in
      streakDays = 1;
      shouldUpdate = true;
    } else {
      const hoursSinceLastCheckIn = (now.getTime() - lastCheckIn.getTime()) / (1000 * 60 * 60);
      
      if (hoursSinceLastCheckIn >= 24 && hoursSinceLastCheckIn < 48) {
        // Checked in within 24-48 hours, continue streak
        streakDays += 1;
        shouldUpdate = true;
      } else if (hoursSinceLastCheckIn >= 48) {
        // Streak broken, reset to 1
        streakDays = 1;
        shouldUpdate = true;
      }
      // If less than 24 hours, don't update (already checked in today)
    }

    if (shouldUpdate) {
      const [updatedUser] = await db
        .update(users)
        .set({ 
          streakDays,
          lastCheckIn: now,
          xp: sql`${users.xp} + ${Math.min(streakDays * 5, 50)}` // Bonus XP for streaks
        })
        .where(eq(users.id, userId))
        .returning();
      return updatedUser;
    }

    return user;
  }

  async getAchievements(): Promise<Achievement[]> {
    return await db.select().from(achievements);
  }

  async getUserAchievements(userId: number): Promise<(UserAchievement & { achievement: Achievement })[]> {
    const results = await db
      .select({
        userAchievement: userAchievements,
        achievement: achievements,
      })
      .from(userAchievements)
      .innerJoin(achievements, eq(userAchievements.achievementId, achievements.id))
      .where(eq(userAchievements.userId, userId));

    return results.map(r => ({
      ...r.userAchievement,
      achievement: r.achievement,
    }));
  }

  async updateAchievementProgress(userId: number, category: string, increment: number = 1): Promise<void> {
    // Get all achievements in this category
    const categoryAchievements = await db
      .select()
      .from(achievements)
      .where(eq(achievements.category, category));

    for (const achievement of categoryAchievements) {
      // Check if user already has this achievement
      const [existing] = await db
        .select()
        .from(userAchievements)
        .where(
          and(
            eq(userAchievements.userId, userId),
            eq(userAchievements.achievementId, achievement.id)
          )
        );

      if (existing && existing.unlockedAt) {
        // Already unlocked, skip
        continue;
      }

      const newProgress = (existing?.progress || 0) + increment;

      if (existing) {
        // Update progress
        if (newProgress >= (achievement.requirement || 1)) {
          // Achievement unlocked!
          await db
            .update(userAchievements)
            .set({ 
              progress: newProgress,
              unlockedAt: new Date()
            })
            .where(eq(userAchievements.id, existing.id));

          // Add XP reward
          await this.addUserXP(userId, achievement.xpReward || 0);
        } else {
          // Just update progress
          await db
            .update(userAchievements)
            .set({ progress: newProgress })
            .where(eq(userAchievements.id, existing.id));
        }
      } else {
        // Create new user achievement record
        if (newProgress >= (achievement.requirement || 1)) {
          // Instantly unlocked
          await db.insert(userAchievements).values({
            userId,
            achievementId: achievement.id,
            progress: newProgress,
            unlockedAt: new Date(),
          });

          // Add XP reward
          await this.addUserXP(userId, achievement.xpReward || 0);
        } else {
          // Create with progress
          await db.insert(userAchievements).values({
            userId,
            achievementId: achievement.id,
            progress: newProgress,
          });
        }
      }
    }
  }

  async unlockAchievement(userId: number, achievementId: number): Promise<void> {
    const [achievement] = await db
      .select()
      .from(achievements)
      .where(eq(achievements.id, achievementId));

    if (!achievement) return;

    await db
      .insert(userAchievements)
      .values({
        userId,
        achievementId,
        progress: achievement.requirement || 1,
        unlockedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [userAchievements.userId, userAchievements.achievementId],
        set: {
          progress: achievement.requirement || 1,
          unlockedAt: new Date(),
        },
      });

    // Add XP reward
    await this.addUserXP(userId, achievement.xpReward || 0);
  }

  // Messages methods
  async canUserMessage(senderId: number, recipientId: number): Promise<boolean> {
    const [sender] = await db.select().from(users).where(eq(users.id, senderId));
    const [recipient] = await db.select().from(users).where(eq(users.id, recipientId));
    
    if (!sender || !recipient) return false;
    
    const senderTier = sender.subscriptionTier || 'free';
    const recipientTier = recipient.subscriptionTier || 'free';
    
    // Tier 3 ($999) can message everyone
    if (senderTier === 'pro') return true;
    
    // Check if recipient has previously messaged sender (allowing reply)
    const existingConversation = await db
      .select()
      .from(messages)
      .innerJoin(conversations, eq(messages.conversationId, conversations.id))
      .innerJoin(conversationParticipants, eq(conversationParticipants.conversationId, conversations.id))
      .where(
        and(
          eq(messages.senderId, recipientId),
          eq(conversationParticipants.userId, senderId)
        )
      )
      .limit(1);
    
    if (existingConversation.length > 0) return true;
    
    // Tier 2 ($99) can message Tier 2 and below
    if (senderTier === 'premium') {
      return recipientTier !== 'pro';
    }
    
    // Tier 1 ($9) can message Tier 1 and free
    if (senderTier === 'basic') {
      return recipientTier === 'free' || recipientTier === 'basic';
    }
    
    // Free tier can only message other free tier users
    return recipientTier === 'free';
  }
  
  async getConversations(userId: number): Promise<(Conversation & { 
    participants: (ConversationParticipant & { user: User })[];
    lastMessage?: Message;
    unreadCount: number;
  })[]> {
    // Get all conversations for the user
    const userConversations = await db
      .select({
        conversation: conversations,
        participant: conversationParticipants,
      })
      .from(conversationParticipants)
      .innerJoin(conversations, eq(conversationParticipants.conversationId, conversations.id))
      .where(eq(conversationParticipants.userId, userId));
    
    const results = [];
    
    for (const { conversation } of userConversations) {
      // Get all participants
      const participants = await db
        .select({
          participant: conversationParticipants,
          user: users,
        })
        .from(conversationParticipants)
        .innerJoin(users, eq(conversationParticipants.userId, users.id))
        .where(eq(conversationParticipants.conversationId, conversation.id));
      
      // Get last message
      const [lastMessage] = await db
        .select()
        .from(messages)
        .where(eq(messages.conversationId, conversation.id))
        .orderBy(desc(messages.createdAt))
        .limit(1);
      
      // Get unread count
      const userParticipant = participants.find(p => p.participant.userId === userId);
      const unreadMessages = await db
        .select({ count: sql<number>`count(*)` })
        .from(messages)
        .where(
          and(
            eq(messages.conversationId, conversation.id),
            eq(messages.isRead, false),
            sql`${messages.senderId} != ${userId}`,
            userParticipant?.participant.lastReadAt 
              ? sql`${messages.createdAt} > ${userParticipant.participant.lastReadAt}`
              : sql`true`
          )
        );
      
      results.push({
        ...conversation,
        participants: participants.map(p => ({
          ...p.participant,
          user: p.user,
        })),
        lastMessage,
        unreadCount: Number(unreadMessages[0]?.count || 0),
      });
    }
    
    // Sort by last message date
    return results.sort((a, b) => {
      const aDate = a.lastMessage?.createdAt || a.createdAt;
      const bDate = b.lastMessage?.createdAt || b.createdAt;
      return bDate.getTime() - aDate.getTime();
    });
  }
  
  async getOrCreateConversation(userId1: number, userId2: number): Promise<Conversation> {
    // Check if conversation already exists
    const existing = await db
      .select({
        conversation: conversations,
      })
      .from(conversations)
      .innerJoin(conversationParticipants as any, sql`${conversationParticipants.conversationId} = ${conversations.id}`)
      .where(sql`
        ${conversations.id} IN (
          SELECT conversation_id 
          FROM ${conversationParticipants} p1
          INNER JOIN ${conversationParticipants} p2 ON p1.conversation_id = p2.conversation_id
          WHERE p1.user_id = ${userId1} AND p2.user_id = ${userId2}
        )
      `)
      .limit(1);
    
    if (existing.length > 0) {
      return existing[0].conversation;
    }
    
    // Create new conversation
    const [conversation] = await db
      .insert(conversations)
      .values({})
      .returning();
    
    // Add participants
    await db.insert(conversationParticipants).values([
      { conversationId: conversation.id, userId: userId1 },
      { conversationId: conversation.id, userId: userId2 },
    ]);
    
    return conversation;
  }
  
  async getMessages(conversationId: number, userId: number): Promise<(Message & { sender: User })[]> {
    // Mark messages as read
    await this.markMessagesAsRead(conversationId, userId);
    
    const results = await db
      .select({
        message: messages,
        sender: users,
      })
      .from(messages)
      .innerJoin(users, eq(messages.senderId, users.id))
      .where(eq(messages.conversationId, conversationId))
      .orderBy(messages.createdAt);
    
    return results.map(r => ({
      ...r.message,
      sender: r.sender,
    }));
  }
  
  async sendMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db
      .insert(messages)
      .values(insertMessage)
      .returning();
    
    // Update conversation timestamp
    await db
      .update(conversations)
      .set({ updatedAt: new Date() })
      .where(eq(conversations.id, insertMessage.conversationId));
    
    return message;
  }
  
  async markMessagesAsRead(conversationId: number, userId: number): Promise<void> {
    // Mark all messages in conversation as read (except own messages)
    await db
      .update(messages)
      .set({ isRead: true })
      .where(
        and(
          eq(messages.conversationId, conversationId),
          sql`${messages.senderId} != ${userId}`
        )
      );
    
    // Update last read timestamp
    await db
      .update(conversationParticipants)
      .set({ lastReadAt: new Date() })
      .where(
        and(
          eq(conversationParticipants.conversationId, conversationId),
          eq(conversationParticipants.userId, userId)
        )
      );
  }

  // Advertising implementations
  async createAdvertiser(advertiser: InsertAdvertiser): Promise<Advertiser> {
    const [newAdvertiser] = await db
      .insert(advertisers)
      .values(advertiser)
      .returning();
    return newAdvertiser;
  }

  async getAdvertiser(id: number): Promise<Advertiser | undefined> {
    const [advertiser] = await db
      .select()
      .from(advertisers)
      .where(eq(advertisers.id, id));
    return advertiser || undefined;
  }

  async getAdvertiserByEmail(email: string): Promise<Advertiser | undefined> {
    const [advertiser] = await db
      .select()
      .from(advertisers)
      .where(eq(advertisers.contactEmail, email));
    return advertiser || undefined;
  }

  async createAdCampaign(campaign: InsertAdCampaign): Promise<AdCampaign> {
    const [newCampaign] = await db
      .insert(adCampaigns)
      .values(campaign)
      .returning();
    return newCampaign;
  }

  async getAdCampaign(id: number): Promise<AdCampaign | undefined> {
    const [campaign] = await db
      .select()
      .from(adCampaigns)
      .where(eq(adCampaigns.id, id));
    return campaign || undefined;
  }

  async getActiveCampaigns(): Promise<AdCampaign[]> {
    const now = new Date();
    return await db
      .select()
      .from(adCampaigns)
      .where(
        and(
          eq(adCampaigns.status, 'active'),
          sql`${adCampaigns.startDate} <= ${now}`,
          sql`${adCampaigns.endDate} >= ${now}`
        )
      );
  }

  async getAdvertiserCampaigns(advertiserId: number): Promise<AdCampaign[]> {
    return await db
      .select()
      .from(adCampaigns)
      .where(eq(adCampaigns.advertiserId, advertiserId))
      .orderBy(desc(adCampaigns.createdAt));
  }

  async updateCampaignMetrics(campaignId: number, metrics: { impressions?: number; clicks?: number; conversions?: number; spent?: number }): Promise<void> {
    await db
      .update(adCampaigns)
      .set({
        impressions: sql`${adCampaigns.impressions} + ${metrics.impressions || 0}`,
        clicks: sql`${adCampaigns.clicks} + ${metrics.clicks || 0}`,
        conversions: sql`${adCampaigns.conversions} + ${metrics.conversions || 0}`,
        spent: sql`${adCampaigns.spent} + ${metrics.spent || 0}`,
        updatedAt: new Date()
      })
      .where(eq(adCampaigns.id, campaignId));
  }

  async createSponsoredPost(post: InsertSponsoredPost): Promise<SponsoredPost> {
    const [newPost] = await db
      .insert(sponsoredPosts)
      .values(post)
      .returning();
    return newPost;
  }

  async getSponsoredPosts(position: string): Promise<(SponsoredPost & { campaign: AdCampaign })[]> {
    const results = await db
      .select({
        post: sponsoredPosts,
        campaign: adCampaigns
      })
      .from(sponsoredPosts)
      .innerJoin(adCampaigns, eq(sponsoredPosts.campaignId, adCampaigns.id))
      .where(
        and(
          eq(sponsoredPosts.position, position),
          eq(adCampaigns.status, 'active')
        )
      )
      .orderBy(desc(sponsoredPosts.priority));
    
    return results.map(r => ({
      ...r.post,
      campaign: r.campaign
    }));
  }

  async createSponsoredTequila(tequila: InsertSponsoredTequila): Promise<SponsoredTequila> {
    const [newTequila] = await db
      .insert(sponsoredTequilas)
      .values(tequila)
      .returning();
    return newTequila;
  }

  async getActiveSponsoredTequilas(placement: string): Promise<(SponsoredTequila & { tequila: Tequila; campaign: AdCampaign })[]> {
    const now = new Date();
    const results = await db
      .select({
        sponsored: sponsoredTequilas,
        tequila: tequilas,
        campaign: adCampaigns
      })
      .from(sponsoredTequilas)
      .innerJoin(tequilas, eq(sponsoredTequilas.tequilaId, tequilas.id))
      .innerJoin(adCampaigns, eq(sponsoredTequilas.campaignId, adCampaigns.id))
      .where(
        and(
          eq(sponsoredTequilas.placement, placement),
          eq(adCampaigns.status, 'active'),
          sql`${sponsoredTequilas.startDate} <= ${now}`,
          sql`${sponsoredTequilas.endDate} >= ${now}`
        )
      );
    
    return results.map(r => ({
      ...r.sponsored,
      tequila: r.tequila,
      campaign: r.campaign
    }));
  }

  async createSponsoredReview(review: InsertSponsoredReview): Promise<SponsoredReview> {
    const [newReview] = await db
      .insert(sponsoredReviews)
      .values(review)
      .returning();
    return newReview;
  }

  async getSponsoredReviews(tequilaId: number): Promise<(SponsoredReview & { campaign: AdCampaign })[]> {
    const results = await db
      .select({
        review: sponsoredReviews,
        campaign: adCampaigns
      })
      .from(sponsoredReviews)
      .innerJoin(adCampaigns, eq(sponsoredReviews.campaignId, adCampaigns.id))
      .where(
        and(
          eq(sponsoredReviews.tequilaId, tequilaId),
          eq(adCampaigns.status, 'active')
        )
      )
      .orderBy(desc(sponsoredReviews.priority));
    
    return results.map(r => ({
      ...r.review,
      campaign: r.campaign
    }));
  }

  async createContentCreation(content: InsertContentCreation): Promise<ContentCreation> {
    const [newContent] = await db
      .insert(contentCreations)
      .values(content)
      .returning();
    return newContent;
  }

  async getContentCreations(campaignId: number): Promise<ContentCreation[]> {
    return await db
      .select()
      .from(contentCreations)
      .where(eq(contentCreations.campaignId, campaignId))
      .orderBy(desc(contentCreations.createdAt));
  }

  async createAdAnalytics(analytics: InsertAdAnalytics): Promise<AdAnalytics> {
    const [newAnalytics] = await db
      .insert(adAnalytics)
      .values(analytics)
      .returning();
    return newAnalytics;
  }

  async getAdAnalytics(campaignId: number, startDate?: Date, endDate?: Date): Promise<AdAnalytics[]> {
    let query = db
      .select()
      .from(adAnalytics)
      .where(eq(adAnalytics.campaignId, campaignId));
    
    if (startDate && endDate) {
      query = query.where(
        and(
          eq(adAnalytics.campaignId, campaignId),
          sql`${adAnalytics.date} >= ${startDate}`,
          sql`${adAnalytics.date} <= ${endDate}`
        )
      );
    }
    
    return await query.orderBy(desc(adAnalytics.date));
  }

  // Venue methods
  async createVenue(venue: InsertVenue): Promise<Venue> {
    const [newVenue] = await db
      .insert(venues)
      .values(venue)
      .returning();
    return newVenue;
  }

  async getVenue(id: number): Promise<Venue | undefined> {
    const [venue] = await db.select().from(venues).where(eq(venues.id, id));
    return venue || undefined;
  }

  async getVenues(filters?: { city?: string; country?: string; isActive?: boolean }): Promise<Venue[]> {
    let query = db.select().from(venues);
    
    if (filters) {
      const conditions = [];
      if (filters.city) conditions.push(eq(venues.city, filters.city));
      if (filters.country) conditions.push(eq(venues.country, filters.country));
      if (filters.isActive !== undefined) conditions.push(eq(venues.isActive, filters.isActive));
      
      if (conditions.length > 0) {
        query = query.where(and(...conditions));
      }
    }
    
    return await query.orderBy(venues.name);
  }

  async getFeaturedVenues(): Promise<Venue[]> {
    const now = new Date();
    return await db
      .select()
      .from(venues)
      .where(
        and(
          eq(venues.isFeatured, true),
          eq(venues.isActive, true),
          sql`${venues.featuredUntil} IS NULL OR ${venues.featuredUntil} > ${now}`
        )
      )
      .orderBy(venues.name);
  }

  // Shot gift methods
  async createShotGift(gift: InsertShotGift): Promise<ShotGift> {
    // Generate redemption code
    const code = `THC-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    
    const [newGift] = await db
      .insert(shotGifts)
      .values({
        ...gift,
        redemptionCode: code,
        status: 'paid'
      })
      .returning();
    return newGift;
  }

  async getShotGift(id: number): Promise<ShotGift | undefined> {
    const [gift] = await db.select().from(shotGifts).where(eq(shotGifts.id, id));
    return gift || undefined;
  }

  async getShotGiftByRedemptionCode(code: string): Promise<ShotGift | undefined> {
    const [gift] = await db.select().from(shotGifts).where(eq(shotGifts.redemptionCode, code));
    return gift || undefined;
  }

  async getUserSentGifts(userId: number): Promise<(ShotGift & { recipient: User; venue: Venue; tequila?: Tequila })[]> {
    const results = await db
      .select({
        gift: shotGifts,
        recipient: users,
        venue: venues,
        tequila: tequilas
      })
      .from(shotGifts)
      .innerJoin(users, eq(shotGifts.recipientId, users.id))
      .innerJoin(venues, eq(shotGifts.venueId, venues.id))
      .leftJoin(tequilas, eq(shotGifts.tequilaId, tequilas.id))
      .where(eq(shotGifts.senderId, userId))
      .orderBy(desc(shotGifts.createdAt));
    
    return results.map(r => ({
      ...r.gift,
      recipient: r.recipient,
      venue: r.venue,
      tequila: r.tequila || undefined
    }));
  }

  async getUserReceivedGifts(userId: number): Promise<(ShotGift & { sender: User; venue: Venue; tequila?: Tequila })[]> {
    const results = await db
      .select({
        gift: shotGifts,
        sender: users,
        venue: venues,
        tequila: tequilas
      })
      .from(shotGifts)
      .innerJoin(users, eq(shotGifts.senderId, users.id))
      .innerJoin(venues, eq(shotGifts.venueId, venues.id))
      .leftJoin(tequilas, eq(shotGifts.tequilaId, tequilas.id))
      .where(eq(shotGifts.recipientId, userId))
      .orderBy(desc(shotGifts.createdAt));
    
    return results.map(r => ({
      ...r.gift,
      sender: r.sender,
      venue: r.venue,
      tequila: r.tequila || undefined
    }));
  }

  async redeemShotGift(redemptionCode: string): Promise<ShotGift> {
    const gift = await this.getShotGiftByRedemptionCode(redemptionCode);
    if (!gift) {
      throw new Error("Invalid redemption code");
    }
    
    if (gift.status === 'redeemed') {
      throw new Error("Gift already redeemed");
    }
    
    if (new Date() > new Date(gift.expiresAt)) {
      throw new Error("Gift has expired");
    }
    
    const [updatedGift] = await db
      .update(shotGifts)
      .set({
        status: 'redeemed',
        redeemedAt: new Date()
      })
      .where(eq(shotGifts.id, gift.id))
      .returning();
    
    return updatedGift;
  }

  // Venue menu item methods
  async createVenueMenuItem(item: InsertVenueMenuItem): Promise<VenueMenuItem> {
    const [newItem] = await db
      .insert(venueMenuItems)
      .values(item)
      .returning();
    return newItem;
  }

  async getVenueMenuItems(venueId: number): Promise<(VenueMenuItem & { tequila?: Tequila })[]> {
    const results = await db
      .select({
        menuItem: venueMenuItems,
        tequila: tequilas
      })
      .from(venueMenuItems)
      .leftJoin(tequilas, eq(venueMenuItems.tequilaId, tequilas.id))
      .where(
        and(
          eq(venueMenuItems.venueId, venueId),
          eq(venueMenuItems.isAvailable, true)
        )
      )
      .orderBy(venueMenuItems.category, venueMenuItems.price);
    
    return results.map(r => ({
      ...r.menuItem,
      tequila: r.tequila || undefined
    }));
  }

  // Payment method methods
  async createPaymentMethod(method: InsertPaymentMethod): Promise<PaymentMethod> {
    const [newMethod] = await db
      .insert(paymentMethods)
      .values(method)
      .returning();
    return newMethod;
  }

  async getUserPaymentMethods(userId: number): Promise<PaymentMethod[]> {
    return await db
      .select()
      .from(paymentMethods)
      .where(eq(paymentMethods.userId, userId))
      .orderBy(desc(paymentMethods.isDefault), desc(paymentMethods.createdAt));
  }

  async setDefaultPaymentMethod(userId: number, paymentMethodId: number): Promise<void> {
    await db.transaction(async (tx) => {
      // Clear existing default
      await tx
        .update(paymentMethods)
        .set({ isDefault: false })
        .where(eq(paymentMethods.userId, userId));
      
      // Set new default
      await tx
        .update(paymentMethods)
        .set({ isDefault: true })
        .where(
          and(
            eq(paymentMethods.userId, userId),
            eq(paymentMethods.id, paymentMethodId)
          )
        );
    });
  }

  // Venue analytics methods
  async createVenueAnalytics(analytics: InsertVenueAnalytics): Promise<VenueAnalytics> {
    const [newAnalytics] = await db
      .insert(venueAnalytics)
      .values(analytics)
      .returning();
    return newAnalytics;
  }

  async getVenueAnalytics(venueId: number, startDate?: Date, endDate?: Date): Promise<VenueAnalytics[]> {
    let query = db
      .select()
      .from(venueAnalytics)
      .where(eq(venueAnalytics.venueId, venueId));
    
    if (startDate && endDate) {
      query = query.where(
        and(
          eq(venueAnalytics.venueId, venueId),
          sql`${venueAnalytics.date} >= ${startDate}`,
          sql`${venueAnalytics.date} <= ${endDate}`
        )
      );
    }
    
    return await query.orderBy(desc(venueAnalytics.date));
  }
}

export const storage = new DatabaseStorage();
