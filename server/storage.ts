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
  postLikes,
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
  userTasteProfiles,
  analyticsEvents,
  scanHistory,
  weeklyChallenges,
  userChallengeProgress,
  levelUnlocks,
  userUnlocks,
  streakFreezes,
  xpMultiplierEvents,
  passportStamps,
  leaderboardSnapshots,
  venueUsers,
  adminUsers,
  venuePayouts,
  venuePayoutItems,
  adPlacements,
  adSlotBookings,
  appMetrics,
  shotGiftItems,
  inAppNotifications,
  type User, 
  type InsertUser,
  type UserTasteProfile,
  type InsertUserTasteProfile,
  type AnalyticsEvent,
  type InsertAnalyticsEvent,
  type ScanHistory,
  type InsertScanHistory,
  type WeeklyChallenge,
  type UserChallengeProgress,
  type LevelUnlock,
  type UserUnlock,
  type StreakFreeze,
  type XpMultiplierEvent,
  type PassportStamp,
  type LeaderboardSnapshot,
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
  type InsertVenueAnalytics,
  type VenueUser,
  type InsertVenueUser,
  type AdminUser,
  type InsertAdminUser,
  type VenuePayout,
  type InsertVenuePayout,
  type VenuePayoutItem,
  type InsertVenuePayoutItem,
  type AdPlacement,
  type InsertAdPlacement,
  type AdSlotBooking,
  type InsertAdSlotBooking,
  type AppMetric,
  type InsertAppMetric,
  type ShotGiftItem,
  type InsertShotGiftItem,
  type InAppNotification,
  type InsertInAppNotification,
  profileViews,
  profileShares,
  profileHighlights,
  userProfiles,
  profileAnalyticsDaily,
  type ProfileView,
  type InsertProfileView,
  type ProfileShare,
  type InsertProfileShare,
  type ProfileHighlight,
  type InsertProfileHighlight,
  type UserProfile,
  type InsertUserProfile,
  type ProfileAnalyticsDaily,
  type InsertProfileAnalyticsDaily,
  stories,
  storyViews,
  storyReactions,
  storyHighlights,
  storyHighlightItems,
  closeFriends,
  storyPolls,
  storyPollVotes,
  storyQuizzes,
  storyQuizAttempts,
  storySliders,
  storySliderResponses,
  storyCountdowns,
  storyCountdownReminders,
  addYoursChains,
  addYoursParticipations,
  storyLinks,
  storyLinkClicks,
  scheduledStories,
  liveStreams,
  liveStreamViewers,
  liveStreamChat,
  userPreferences,
  userInteractions,
  aiRecommendations,
  userInterestScores,
  contentTags,
  negativeFeedback,
  watchTimeEvents,
  postImpressions,
  onboardingPreferences,
  shareAnalytics,
  saveCollections,
  collectionPosts,
  reposts,
  pinnedPosts,
  creatorProfiles,
  creatorSubscribers,
  creatorTips,
  paidContent,
  contentPurchases,
  userFollows,
  type Story,
  type InsertStory,
  type StoryView,
  type InsertStoryView,
  type StoryReaction,
  type InsertStoryReaction,
  type StoryHighlight,
  type InsertStoryHighlight,
  type StoryHighlightItem,
  type InsertStoryHighlightItem,
  type LiveStream,
  type InsertLiveStream,
  type LiveStreamViewer,
  type InsertLiveStreamViewer,
  type LiveStreamChatMessage,
  type InsertLiveStreamChat,
  type UserPreference,
  type InsertUserPreference,
  type UserInteraction,
  type InsertUserInteraction,
  type AiRecommendation,
  type InsertAiRecommendation,
  type UserInterestScore,
  type InsertUserInterestScore,
  type ContentTag,
  type InsertContentTag,
  type NegativeFeedback,
  type InsertNegativeFeedback,
  type WatchTimeEvent,
  type InsertWatchTimeEvent,
  type PostImpression,
  type InsertPostImpression,
  type OnboardingPreference,
  type InsertOnboardingPreference,
  type ShareAnalytic,
  type InsertShareAnalytic,
  type SaveCollection,
  type InsertSaveCollection,
  type CollectionPost,
  type InsertCollectionPost,
  type Repost,
  type InsertRepost,
  type PinnedPost,
  type InsertPinnedPost,
  type CreatorProfile,
  type InsertCreatorProfile,
  type CreatorSubscriber,
  type InsertCreatorSubscriber,
  type CreatorTip,
  type InsertCreatorTip,
  type PaidContent,
  type InsertPaidContent,
  type ContentPurchase,
  type InsertContentPurchase,
  type UserFollow,
  type InsertUserFollow,
  contentReports,
  affiliates,
  events,
  appSubscriptions,
  liveShoppingOrders,
  liveShoppingSellers,
  liveShoppingProducts,
  userBans,
  userWarnings,
  contentViolations,
  automatedModerationLogs
} from "@shared/schema";
import { db } from "./db";
import { pool } from "./db";
import { eq, desc, asc, and, sql, like, or, ilike, isNull, lte, gte, inArray } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByAuthId(authId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  createUserFromAuth(data: { username: string; displayName?: string; email?: string | null; authId: string; avatar?: string | null }): Promise<User>;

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
  getCommunityPosts(options?: { limit?: number; offset?: number; sortBy?: 'latest' | 'popular' | 'reviews' | 'trending' }): Promise<{ posts: (CommunityPost & { username: string; avatar?: string | null; media?: CommunityPostMedia[]; topComments?: (PostComment & { username: string; avatar?: string | null })[] })[]; hasMore: boolean }>;
  createCommunityPost(post: InsertCommunityPost): Promise<CommunityPost>;
  updateCommunityPost(postId: number, updates: { content?: string; isPinned?: boolean; isArchived?: boolean; hideLikeCount?: boolean; commentsDisabled?: boolean }): Promise<CommunityPost | null>;
  deleteCommunityPost(postId: number): Promise<void>;
  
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
  
  // Liked Posts
  getLikedPosts(userId: number): Promise<number[]>;
  
  // Get single community post
  getCommunityPost(postId: number): Promise<CommunityPost | null>;
  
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
  getConversationParticipants(conversationId: number): Promise<ConversationParticipant[]>;
  getMessage(messageId: number): Promise<Message | undefined>;
  getMessages(conversationId: number, userId: number): Promise<(Message & { sender: User })[]>;
  sendMessage(message: InsertMessage): Promise<Message>;
  markMessagesAsRead(conversationId: number, userId: number): Promise<void>;
  getUnreadMessageCount(userId: number): Promise<number>;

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

  // Shot gift items
  createShotGiftItems(items: InsertShotGiftItem[]): Promise<ShotGiftItem[]>;
  getShotGiftItems(shotGiftId: number): Promise<ShotGiftItem[]>;

  // In-app notifications
  createNotification(notification: InsertInAppNotification): Promise<InAppNotification>;
  getUserNotifications(userId: number, limit?: number): Promise<InAppNotification[]>;
  markNotificationRead(id: number): Promise<void>;
  getUnreadNotificationCount(userId: number): Promise<number>;

  // Venue menu management
  updateVenueMenuItem(id: number, data: Partial<VenueMenuItem>): Promise<VenueMenuItem>;
  deleteVenueMenuItem(id: number): Promise<void>;

  // User search
  searchUsers(query: string, limit?: number): Promise<{ id: number; username: string; firstName: string; profileImage: string | null }[]>;

  // Shot analytics for admin
  getShotAnalytics(): Promise<{
    totalOrders: number;
    totalRevenue: number;
    totalPlatformFees: number;
    totalVenuePayouts: number;
    pendingOrders: number;
    redeemedOrders: number;
    expiredOrders: number;
    refundedOrders: number;
    avgOrderValue: number;
    topVenues: { venueId: number; venueName: string; orderCount: number; revenue: number }[];
  }>;

  // Refund
  refundShotGift(id: number): Promise<ShotGift>;

  // Stories
  createStory(story: InsertStory): Promise<Story>;
  getStories(userId?: number): Promise<(Story & { user: User; viewCount: number; isViewed?: boolean })[]>;
  getStory(id: number): Promise<Story | undefined>;
  viewStory(storyId: number, userId: number): Promise<void>;
  reactToStory(storyId: number, userId: number, emoji: string): Promise<StoryReaction>;
  createStoryReply(storyId: number, userId: number, content: string): Promise<any>;
  getStoryAnalytics(storyId: number): Promise<{ viewCount: number; reactionCount: number; replyCount: number; views: any[] }>;
  deleteExpiredStories(): Promise<void>;
  createStoryHighlight(highlight: InsertStoryHighlight): Promise<StoryHighlight>;
  addStoryToHighlight(highlightId: number, storyId: number): Promise<void>;
  getUserHighlights(userId: number): Promise<(StoryHighlight & { stories: Story[] })[]>;

  // Live Streams
  createLiveStream(stream: InsertLiveStream): Promise<LiveStream>;
  getLiveStreams(status?: string): Promise<(LiveStream & { user: User })[]>;
  getLiveStream(id: number): Promise<(LiveStream & { user: User }) | undefined>;
  startLiveStream(id: number): Promise<LiveStream>;
  endLiveStream(id: number): Promise<LiveStream>;
  joinLiveStream(streamId: number, userId: number): Promise<void>;
  leaveLiveStream(streamId: number, userId: number): Promise<void>;
  sendLiveStreamChat(chat: InsertLiveStreamChat): Promise<LiveStreamChatMessage>;
  getLiveStreamChat(streamId: number, limit?: number): Promise<(LiveStreamChatMessage & { user: User })[]>;

  // AI Recommendations
  getUserPreferences(userId: number): Promise<UserPreference | undefined>;
  updateUserPreferences(userId: number, prefs: Partial<InsertUserPreference>): Promise<UserPreference>;
  recordInteraction(interaction: InsertUserInteraction): Promise<UserInteraction>;
  getRecommendations(userId: number, type?: string): Promise<AiRecommendation[]>;
  generateRecommendations(userId: number): Promise<AiRecommendation[]>;

  // Algorithm 100/100 - Personalization Engine
  updateInterestScore(userId: number, category: string, value: string, delta: number): Promise<UserInterestScore>;
  getUserInterestProfile(userId: number): Promise<UserInterestScore[]>;
  getPersonalizedFeed(userId: number, options?: { limit?: number; offset?: number; feedType?: 'for_you' | 'following' }): Promise<{ posts: (CommunityPost & { username: string; avatar?: string | null; media?: CommunityPostMedia[]; personalScore?: number })[]; hasMore: boolean }>;
  recordNegativeFeedback(feedback: InsertNegativeFeedback): Promise<NegativeFeedback>;
  getNegativeFeedback(userId: number): Promise<NegativeFeedback[]>;
  recordWatchTime(event: InsertWatchTimeEvent): Promise<WatchTimeEvent>;
  recordImpression(impression: InsertPostImpression): Promise<PostImpression>;
  getSeenPostIds(userId: number, limit?: number): Promise<number[]>;
  saveOnboardingPreferences(prefs: InsertOnboardingPreference): Promise<OnboardingPreference>;
  getOnboardingPreferences(userId: number): Promise<OnboardingPreference | undefined>;
  tagContent(tag: InsertContentTag): Promise<ContentTag>;
  getContentTags(postId: number): Promise<ContentTag[]>;

  // Creator Monetization
  getCreatorProfile(userId: number): Promise<CreatorProfile | undefined>;
  createCreatorProfile(profile: InsertCreatorProfile): Promise<CreatorProfile>;
  updateCreatorProfile(userId: number, updates: Partial<InsertCreatorProfile>): Promise<CreatorProfile>;
  subscribeToCreator(creatorId: number, subscriberId: number): Promise<CreatorSubscriber>;
  unsubscribeFromCreator(creatorId: number, subscriberId: number): Promise<void>;
  isSubscribedToCreator(creatorId: number, subscriberId: number): Promise<boolean>;
  tipCreator(tip: InsertCreatorTip): Promise<CreatorTip>;
  getCreatorTips(creatorId: number): Promise<CreatorTip[]>;
  createPaidContent(content: InsertPaidContent): Promise<PaidContent>;
  getPaidContent(creatorId: number): Promise<PaidContent[]>;
  purchaseContent(purchase: InsertContentPurchase): Promise<ContentPurchase>;
  hasUserPurchasedContent(userId: number, contentId: number): Promise<boolean>;

  // User Follows
  followUser(followerId: number, followingId: number): Promise<UserFollow>;
  unfollowUser(followerId: number, followingId: number): Promise<void>;
  isFollowingUser(followerId: number, followingId: number): Promise<boolean>;
  getFollowers(userId: number): Promise<User[]>;
  getFollowing(userId: number): Promise<User[]>;

  // Taste Profiles & Personalized Recommendations
  getUserTasteProfile(userId: number): Promise<UserTasteProfile | null>;
  updateTasteProfileFromRating(userId: number, tequilaId: number, rating: number, type: string): Promise<UserTasteProfile>;
  updateTasteProfileFromScan(userId: number, tequilaId: number, type: string): Promise<UserTasteProfile>;
  getPersonalizedRecommendations(userId: number, limit?: number): Promise<Tequila[]>;
  logScanHistory(data: InsertScanHistory): Promise<ScanHistory>;

  // Analytics Dashboard
  logAnalyticsEvent(event: InsertAnalyticsEvent): Promise<AnalyticsEvent>;
  getAnalyticsDashboard(): Promise<{
    totalScans: number;
    totalRatings: number;
    totalUsers: number;
    activeUsers24h: number;
    topTequilasByScans: { tequilaId: number; name: string; scanCount: number }[];
    topBrandsByEngagement: { brandId: number; name: string; engagementCount: number }[];
    recentEvents: AnalyticsEvent[];
  }>;
  getUserAnalytics(userId: number): Promise<{
    totalScans: number;
    totalRatings: number;
    totalPosts: number;
    favoriteType: string | null;
    recentActivity: AnalyticsEvent[];
  }>;

  // Enhanced Gamification
  getActiveWeeklyChallenges(): Promise<WeeklyChallenge[]>;
  getUserChallengeProgress(userId: number): Promise<(UserChallengeProgress & { challenge: WeeklyChallenge })[]>;
  updateChallengeProgress(userId: number, challengeType: string, targetValue?: string): Promise<void>;
  getLevelUnlocks(): Promise<LevelUnlock[]>;
  getUserUnlocks(userId: number): Promise<(UserUnlock & { unlock: LevelUnlock })[]>;
  checkAndAwardLevelUnlocks(userId: number, level: number): Promise<LevelUnlock[]>;
  getActiveXpMultiplier(): Promise<number>;
  addXpWithMultiplier(userId: number, baseXp: number, source: string): Promise<{ xpAwarded: number; multiplier: number; newLevel: number; leveledUp: boolean }>;
  getUserStreakFreeze(userId: number): Promise<StreakFreeze | null>;
  useStreakFreeze(userId: number): Promise<boolean>;
  awardStreakFreeze(userId: number): Promise<void>;
  getPassportStamps(userId: number): Promise<PassportStamp[]>;
  awardPassportStamp(userId: number, region: string, stampType: string, stampName: string): Promise<PassportStamp>;
  getLeaderboard(type: 'weekly' | 'monthly' | 'alltime', limit?: number): Promise<LeaderboardSnapshot[]>;
  calculateExponentialLevelXp(level: number): number;
  getUserLevelFromXp(xp: number): number;

  // Reward claiming & XP history
  claimReward(userId: number, rewardName: string): Promise<void>;
  getClaimedRewards(userId: number): Promise<string[]>;
  getXpHistory(userId: number): Promise<{ action: string; xp: number; createdAt: string }[]>;

  // Admin Dashboard
  getAdminStats(): Promise<{
    totalUsers: number;
    newUsersToday: number;
    newUsersWeek: number;
    newUsersMonth: number;
    totalTequilas: number;
    totalBrands: number;
    totalVenues: number;
    activeVenues: number;
    totalTransactions: number;
    pendingTransactions: number;
    totalRevenue: number;
    monthlyRevenue: number;
    totalAdRevenue: number;
    monthlyAdRevenue: number;
    totalPosts: number;
    totalComments: number;
    totalEvents: number;
    totalMasterclasses: number;
    totalLiveStreams: number;
    activeLiveStreams: number;
    totalAffiliates: number;
    pendingReports: number;
    totalScans: number;
    totalDistilleries: number;
    totalSellers: number;
    pendingSellerApprovals: number;
    activeSellers: number;
    liveShoppingRevenue: number;
    liveShoppingOrders: number;
    activeSubscriptions: number;
    totalStories: number;
    totalNotifications: number;
    activeBans: number;
    totalViolations: number;
  }>;
  getAdminUsers(page: number, limit: number, search?: string, tier?: string): Promise<{ users: User[]; total: number }>;
  getAdminTransactions(page: number, limit: number, status?: string): Promise<{ transactions: ShotGift[]; total: number }>;
  getAdminVenues(page: number, limit: number, status?: string): Promise<{ venues: Venue[]; total: number }>;
  updateVenue(id: number, data: Partial<InsertVenue>): Promise<Venue>;
  updateTequila(id: number, data: Partial<InsertTequila>): Promise<Tequila>;
  deleteTequila(id: number): Promise<void>;
  updateBrand(id: number, data: Partial<InsertBrand>): Promise<Brand>;

  // Ad Placements
  getAdPlacements(): Promise<AdPlacement[]>;
  createAdPlacement(placement: InsertAdPlacement): Promise<AdPlacement>;
  updateAdPlacement(id: number, data: Partial<InsertAdPlacement>): Promise<AdPlacement>;
  getAdSlotBookings(status?: string): Promise<(AdSlotBooking & { placement?: AdPlacement; tequila?: Tequila; brand?: Brand })[]>;
  createAdSlotBooking(booking: InsertAdSlotBooking): Promise<AdSlotBooking>;
  updateAdSlotBooking(id: number, data: Partial<InsertAdSlotBooking>): Promise<AdSlotBooking>;

  // Venue Payouts
  getVenuePayouts(venueId?: number, status?: string): Promise<VenuePayout[]>;
  getVenuePayout(id: number): Promise<VenuePayout | undefined>;
  createVenuePayout(payout: InsertVenuePayout): Promise<VenuePayout>;
  updateVenuePayout(id: number, data: Partial<InsertVenuePayout>): Promise<VenuePayout>;
  
  // App Metrics
  getAppMetrics(days: number): Promise<AppMetric[]>;

  // Shot Gift Management
  createShotGift(gift: InsertShotGift): Promise<ShotGift>;
  updateShotGift(id: number, data: Partial<ShotGift>): Promise<ShotGift>;
  getSentShots(userId: number): Promise<ShotGift[]>;
  getReceivedShots(userId: number): Promise<ShotGift[]>;
  getShotByRedemptionCode(code: string): Promise<ShotGift | undefined>;

  // Venue Portal
  authenticateVenueUser(email: string, password: string): Promise<VenueUser | null>;
  getVenueDashboard(venueId: number): Promise<{
    pendingShots: number;
    todayRedemptions: number;
    weeklyRevenue: number;
    pendingPayout: number;
  }>;
  getVenueRedemptions(venueId: number, page: number, limit: number): Promise<{ redemptions: ShotGift[]; total: number }>;

  // Close Friends
  getCloseFriends(userId: number): Promise<User[]>;
  addCloseFriend(userId: number, friendId: number): Promise<void>;
  removeCloseFriend(userId: number, friendId: number): Promise<void>;

  // Story Drafts
  getStoryDrafts(userId: number): Promise<any[]>;
  createStoryDraft(draft: any): Promise<any>;
  updateStoryDraft(id: number, updates: any): Promise<any>;
  deleteStoryDraft(id: number): Promise<void>;

  // Scheduled Stories
  getScheduledStories(userId: number): Promise<any[]>;
  createScheduledStory(scheduled: any): Promise<any>;
  cancelScheduledStory(id: number): Promise<void>;

  // Story Archive
  getStoryArchive(userId: number): Promise<any[]>;

  // Music Tracks
  searchMusicTracks(query: string): Promise<any[]>;
  getPopularMusicTracks(): Promise<any[]>;

  // AR Effects
  getStoryArEffects(category?: string): Promise<any[]>;

  // Story Replies Inbox
  getStoryRepliesInbox(userId: number): Promise<any[]>;
  markStoryReplyRead(replyId: number): Promise<void>;

  // Profile Analytics
  recordProfileView(data: InsertProfileView): Promise<ProfileView>;
  getProfileViews(userId: number, days?: number): Promise<ProfileView[]>;
  getProfileViewCount(userId: number, days?: number): Promise<number>;
  
  recordProfileShare(data: InsertProfileShare): Promise<ProfileShare>;
  getProfileShares(userId: number): Promise<ProfileShare[]>;
  incrementShareClickCount(shareId: number): Promise<void>;
  
  createProfileHighlight(data: InsertProfileHighlight): Promise<ProfileHighlight>;
  getProfileHighlights(userId: number): Promise<ProfileHighlight[]>;
  updateProfileHighlight(id: number, data: Partial<InsertProfileHighlight>): Promise<ProfileHighlight>;
  deleteProfileHighlight(id: number): Promise<void>;
  
  getUserProfileData(userId: number): Promise<UserProfile | undefined>;
  upsertUserProfile(data: InsertUserProfile): Promise<UserProfile>;
  updateUserProfile(userId: number, data: Partial<InsertUserProfile>): Promise<UserProfile>;
  
  getProfileAnalytics(startDate?: Date, endDate?: Date): Promise<ProfileAnalyticsDaily[]>;
  updateDailyProfileAnalytics(date: Date, metrics: Partial<InsertProfileAnalyticsDaily>): Promise<ProfileAnalyticsDaily>;
  
  getProfileDashboardStats(): Promise<{
    totalViews: number;
    totalShares: number;
    completedProfiles: number;
    verifiedProfiles: number;
    avgCompletionRate: number;
    topProfiles: { userId: number; username: string; views: number; shares: number }[];
    featureUsage: { feature: string; count: number }[];
    subscriptionDistribution: { tier: string; count: number }[];
  }>;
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
    // Seed Blake Colman - Founder profile
    const sampleUser: User = {
      id: this.currentUserId++,
      username: "tequilahighclub",
      password: "password123",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&h=150",
      subscriptionTier: "pro"
    };
    this.users.set(sampleUser.id, sampleUser);
    
    // Additional community users for realistic feed
    const communityUsers: User[] = [
      { id: this.currentUserId++, username: "agave_lover", password: "pass", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop", subscriptionTier: "premium" },
      { id: this.currentUserId++, username: "mezcal_mike", password: "pass", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop", subscriptionTier: "free" },
      { id: this.currentUserId++, username: "tequila_queen", password: "pass", avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop", subscriptionTier: "premium" },
      { id: this.currentUserId++, username: "blanco_boss", password: "pass", avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop", subscriptionTier: "pro" },
      { id: this.currentUserId++, username: "anejo_aficionado", password: "pass", avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop", subscriptionTier: "free" },
    ];
    communityUsers.forEach(u => this.users.set(u.id, u));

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

    // Seed community posts from Blake and community
    const samplePosts: Partial<CommunityPost>[] = [
      {
        id: this.currentPostId++,
        userId: 1,
        content: "Exploring the world of fine tequilas one sip at a time. Tonight's choice: Fortaleza Still Strength. The agave notes are incredible! 🥃✨",
        imageUrl: "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=600&h=750&fit=crop",
        rating: 4.9,
        likes: 127,
        comments: 23,
        location: "Los Angeles, CA",
        latitude: 34.0522,
        longitude: -118.2437,
        tags: ["fortaleza", "tequila", "agave"],
        musicTrack: null,
        musicArtist: null,
        tequilaId: null,
        createdAt: new Date(Date.now() - 1000 * 60 * 30)
      },
      {
        id: this.currentPostId++,
        userId: 1,
        content: "Just visited the Don Julio distillery in Jalisco. The craftsmanship behind every bottle is truly remarkable. This is where legends are made! 🇲🇽",
        imageUrl: "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=600&h=750&fit=crop",
        rating: 5.0,
        likes: 342,
        comments: 56,
        location: "Jalisco, Mexico",
        latitude: 20.6597,
        longitude: -103.3496,
        tags: ["donjulio", "distillery", "jalisco"],
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5)
      },
      {
        id: this.currentPostId++,
        userId: 1,
        content: "Clase Azul tasting night with the crew. The reposado is smooth as silk with hints of vanilla and caramel. Perfection in a bottle! 🔥",
        imageUrl: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=600&h=750&fit=crop",
        rating: 4.8,
        likes: 89,
        comments: 14,
        location: "Miami, FL",
        latitude: 25.7617,
        longitude: -80.1918,
        tags: ["claseazul", "reposado", "tastingnight"],
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24)
      },
      {
        id: this.currentPostId++,
        userId: 2,
        content: "Found this hidden gem at a local bar - Tapatio Excelencia. Aged 4 years, complex flavors of oak and dried fruit. A must try! 🌟",
        imageUrl: "https://images.unsplash.com/photo-1516997121675-4c2d1684aa3e?w=600&h=750&fit=crop",
        rating: 4.7,
        likes: 67,
        comments: 12,
        location: "Austin, TX",
        latitude: 30.2672,
        longitude: -97.7431,
        tags: ["tapatio", "anejo", "hiddengem"],
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48)
      },
      {
        id: this.currentPostId++,
        userId: 3,
        content: "Mezcal vs Tequila tasting - both are amazing in their own way. The smoky notes of mezcal hit different! Who's team mezcal? 🌵",
        imageUrl: "https://images.unsplash.com/photo-1560512823-829485b8bf24?w=600&h=750&fit=crop",
        rating: 4.6,
        likes: 156,
        comments: 34,
        location: "Oaxaca, Mexico",
        latitude: 17.0732,
        longitude: -96.7266,
        tags: ["mezcal", "tequila", "oaxaca"],
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72)
      },
      {
        id: this.currentPostId++,
        userId: 4,
        content: "Birthday celebration with Don Julio 1942! There's a reason this is everyone's favorite celebration tequila. Cheers! 🎂🥃",
        imageUrl: "https://images.unsplash.com/photo-1574126154517-d1e0d89ef734?w=600&h=750&fit=crop",
        rating: 4.9,
        likes: 234,
        comments: 45,
        location: "New York, NY",
        latitude: 40.7128,
        longitude: -74.0060,
        tags: ["donjulio1942", "birthday", "celebration"],
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 96)
      },
      {
        id: this.currentPostId++,
        userId: 5,
        content: "Blanco appreciation post! Sometimes the purest expression of agave is all you need. Herradura Silver never disappoints. 💎",
        imageUrl: "https://images.unsplash.com/photo-1582819509237-d5b75f20ff7a?w=600&h=750&fit=crop",
        rating: 4.5,
        likes: 78,
        comments: 9,
        location: "San Diego, CA",
        latitude: 32.7157,
        longitude: -117.1611,
        tags: ["blanco", "herradura", "pureagave"],
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 120)
      },
      {
        id: this.currentPostId++,
        userId: 6,
        content: "Extra añejo flight at the tequila bar tonight. G4, Tears of Llorona, and El Tesoro. All absolutely stunning! 👑",
        imageUrl: "https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=600&h=750&fit=crop",
        rating: 5.0,
        likes: 189,
        comments: 28,
        location: "Chicago, IL",
        latitude: 41.8781,
        longitude: -87.6298,
        tags: ["extraanejo", "flight", "premium"],
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 144)
      },
    ];

    samplePosts.forEach(post => this.communityPosts.set(post.id!, post as CommunityPost));
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async getUserByAuthId(authId: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.authId === authId);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createUserFromAuth(data: { username: string; displayName?: string; email?: string | null; authId: string; avatar?: string | null }): Promise<User> {
    const id = this.currentUserId++;
    const user: User = {
      id,
      username: data.username.toLowerCase(),
      displayName: data.displayName || data.username,
      email: data.email || null,
      authId: data.authId,
      avatar: data.avatar || null,
      password: "oauth_" + data.authId,
      subscriptionTier: "free",
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      xp: 20,
      level: 1,
      streakDays: 0,
      lastCheckIn: null,
      twoFactorEnabled: false,
      twoFactorSecret: null,
      backupCodes: null,
      lastPasswordChange: null,
      failedLoginAttempts: 0,
      lockedUntil: null,
      isAdmin: false,
      adminRole: null,
    };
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

  async getCommunityPosts(options?: { limit?: number; offset?: number; sortBy?: 'latest' | 'popular' | 'reviews' | 'trending' }): Promise<{ posts: (CommunityPost & { username: string; avatar?: string | null; media?: CommunityPostMedia[]; topComments?: (PostComment & { username: string; avatar?: string | null })[] })[]; hasMore: boolean }> {
    const limit = options?.limit || 10;
    const offset = options?.offset || 0;
    let posts = Array.from(this.communityPosts.values());
    const now = Date.now();
    
    // Apply sorting with time decay for trending
    if (options?.sortBy === 'trending') {
      // Time decay: score = (likes + comments*2) / (age_hours + 2)^1.5
      posts = posts.sort((a, b) => {
        const ageA = (now - new Date(a.createdAt || 0).getTime()) / (1000 * 60 * 60);
        const ageB = (now - new Date(b.createdAt || 0).getTime()) / (1000 * 60 * 60);
        const scoreA = ((a.likes || 0) + (a.comments || 0) * 2) / Math.pow(ageA + 2, 1.5);
        const scoreB = ((b.likes || 0) + (b.comments || 0) * 2) / Math.pow(ageB + 2, 1.5);
        return scoreB - scoreA;
      });
    } else if (options?.sortBy === 'popular') {
      posts = posts.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    } else if (options?.sortBy === 'reviews') {
      posts = posts.filter(p => p.rating !== null);
      posts = posts.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    } else {
      posts = posts.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    }
    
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

  async updateCommunityPost(postId: number, updates: { content?: string; isPinned?: boolean; isArchived?: boolean; hideLikeCount?: boolean; commentsDisabled?: boolean }): Promise<CommunityPost | null> {
    const post = this.communityPosts.get(postId);
    if (!post) return null;
    if (updates.content !== undefined) post.content = updates.content;
    if (updates.isPinned !== undefined) (post as any).isPinned = updates.isPinned;
    if (updates.isArchived !== undefined) (post as any).isArchived = updates.isArchived;
    if (updates.hideLikeCount !== undefined) (post as any).hideLikeCount = updates.hideLikeCount;
    if (updates.commentsDisabled !== undefined) (post as any).commentsDisabled = updates.commentsDisabled;
    this.communityPosts.set(postId, post);
    return post;
  }

  async deleteCommunityPost(postId: number): Promise<void> {
    this.communityPosts.delete(postId);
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
  async getLikedPosts(userId: number): Promise<number[]> { return []; }
  async getCommunityPost(postId: number): Promise<CommunityPost | null> {
    return this.communityPosts.get(postId) || null;
  }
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
  async getConversationParticipants(conversationId: number): Promise<ConversationParticipant[]> { return []; }
  async getMessage(messageId: number): Promise<Message | undefined> { return undefined; }
  async getMessages(conversationId: number, userId: number): Promise<(Message & { sender: User })[]> { return []; }
  async sendMessage(message: InsertMessage): Promise<Message> { throw new Error("Not implemented"); }
  async markMessagesAsRead(conversationId: number, userId: number): Promise<void> {}
  async getUnreadMessageCount(userId: number): Promise<number> { return 0; }
  
  // Stub implementations for new interface methods
  async followUser(followerId: number, followingId: number): Promise<any> { throw new Error("Not implemented"); }
  async unfollowUser(followerId: number, followingId: number): Promise<void> {}
  async isFollowingUser(followerId: number, followingId: number): Promise<boolean> { return false; }
  async getFollowers(userId: number): Promise<User[]> { return []; }
  async getFollowing(userId: number): Promise<User[]> { return []; }
  async getUserTasteProfile(userId: number): Promise<UserTasteProfile | null> { return null; }
  async updateTasteProfileFromRating(userId: number, tequilaId: number, rating: number, type: string): Promise<UserTasteProfile> { throw new Error("Not implemented"); }
  async updateTasteProfileFromScan(userId: number, tequilaId: number, type: string): Promise<UserTasteProfile> { throw new Error("Not implemented"); }
  async getPersonalizedRecommendations(userId: number, limit?: number): Promise<Tequila[]> { return []; }
  async logScanHistory(data: InsertScanHistory): Promise<ScanHistory> { throw new Error("Not implemented"); }
  async logAnalyticsEvent(event: InsertAnalyticsEvent): Promise<AnalyticsEvent> { throw new Error("Not implemented"); }
  async getAnalyticsDashboard(): Promise<any> { return { totalScans: 0, totalRatings: 0, totalUsers: 0, activeUsers24h: 0, topTequilasByScans: [], topBrandsByEngagement: [], recentEvents: [] }; }
  async getUserAnalytics(userId: number): Promise<any> { return { totalScans: 0, totalRatings: 0, totalPosts: 0, favoriteType: null, recentActivity: [] }; }
  
  // Enhanced Gamification stubs
  async getActiveWeeklyChallenges(): Promise<WeeklyChallenge[]> { return []; }
  async getUserChallengeProgress(userId: number): Promise<(UserChallengeProgress & { challenge: WeeklyChallenge })[]> { return []; }
  async updateChallengeProgress(userId: number, challengeType: string, targetValue?: string): Promise<void> {}
  async getLevelUnlocks(): Promise<LevelUnlock[]> { return []; }
  async getUserUnlocks(userId: number): Promise<(UserUnlock & { unlock: LevelUnlock })[]> { return []; }
  async checkAndAwardLevelUnlocks(userId: number, level: number): Promise<LevelUnlock[]> { return []; }
  async getActiveXpMultiplier(): Promise<number> { return 1.0; }
  async addXpWithMultiplier(userId: number, baseXp: number, source: string): Promise<{ xpAwarded: number; multiplier: number; newLevel: number; leveledUp: boolean }> { 
    return { xpAwarded: baseXp, multiplier: 1.0, newLevel: 1, leveledUp: false }; 
  }
  async getUserStreakFreeze(userId: number): Promise<StreakFreeze | null> { return null; }
  async useStreakFreeze(userId: number): Promise<boolean> { return false; }
  async awardStreakFreeze(userId: number): Promise<void> {}
  async getPassportStamps(userId: number): Promise<PassportStamp[]> { return []; }
  async awardPassportStamp(userId: number, region: string, stampType: string, stampName: string): Promise<PassportStamp> { throw new Error("Not implemented"); }
  async getLeaderboard(type: 'weekly' | 'monthly' | 'alltime', limit?: number): Promise<LeaderboardSnapshot[]> { return []; }
  calculateExponentialLevelXp(level: number): number { return level * 100; }
  getUserLevelFromXp(xp: number): number { return Math.floor(xp / 100) + 1; }
  async claimReward(userId: number, rewardName: string): Promise<void> {}
  async getClaimedRewards(userId: number): Promise<string[]> { return []; }
  async getXpHistory(userId: number): Promise<{ action: string; xp: number; createdAt: string }[]> { return []; }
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

  async getUserByAuthId(authId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.authId, authId));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async createUserFromAuth(data: { username: string; displayName?: string; email?: string | null; authId: string; avatar?: string | null }): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        username: data.username.toLowerCase(),
        displayName: data.displayName || data.username,
        email: data.email || null,
        authId: data.authId,
        avatar: data.avatar || null,
        password: "oauth_" + data.authId,
        subscriptionTier: "free",
        xp: 20,
        level: 1,
        streakDays: 0,
      })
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
      .limit(100);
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

  async getCommunityPosts(options?: { limit?: number; offset?: number; sortBy?: 'latest' | 'popular' | 'reviews' | 'trending' }): Promise<{ posts: (CommunityPost & { username: string; avatar?: string; media?: CommunityPostMedia[]; topComments?: (PostComment & { username: string; avatar?: string })[] })[]; hasMore: boolean }> {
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
        location: communityPosts.location,
        tags: communityPosts.tags,
        musicTrack: communityPosts.musicTrack,
        musicArtist: communityPosts.musicArtist,
        username: users.username,
        avatar: users.avatar,
      })
      .from(communityPosts)
      .leftJoin(users, eq(communityPosts.userId, users.id));

    // Apply sorting - trending uses time decay algorithm in SQL
    if (sortBy === 'trending') {
      // Time decay: score = (likes + comments*2) / (age_hours + 2)^1.5
      query = query.orderBy(
        sql`(COALESCE(${communityPosts.likes}, 0) + COALESCE(${communityPosts.comments}, 0) * 2) / POWER(EXTRACT(EPOCH FROM (NOW() - ${communityPosts.createdAt})) / 3600 + 2, 1.5) DESC`
      ) as typeof query;
    } else if (sortBy === 'popular') {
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

  async updateCommunityPost(postId: number, updates: { content?: string; isPinned?: boolean; isArchived?: boolean; hideLikeCount?: boolean; commentsDisabled?: boolean }): Promise<CommunityPost | null> {
    const [post] = await db
      .update(communityPosts)
      .set(updates)
      .where(eq(communityPosts.id, postId))
      .returning();
    return post || null;
  }

  async deleteCommunityPost(postId: number): Promise<void> {
    // Delete associated media first
    await db.delete(communityPostMedia).where(eq(communityPostMedia.postId, postId));
    // Delete the post
    await db.delete(communityPosts).where(eq(communityPosts.id, postId));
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

  async getPostComments(postId: number, limit?: number): Promise<(PostComment & { username: string; avatar?: string; replyCount?: number; replies?: (PostComment & { username: string; avatar?: string })[] })[]> {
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
    
    const commentsWithReplies = await Promise.all(
      results.map(async (r) => {
        const replies = await this.getCommentReplies(r.id);
        return {
          ...r,
          username: r.username || 'Unknown User',
          replyCount: replies.length,
          replies: replies.length > 0 ? replies : undefined,
        };
      })
    );
    
    return commentsWithReplies;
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
  
  async getLikedPosts(userId: number): Promise<number[]> {
    const results = await db
      .select({ postId: postLikes.postId })
      .from(postLikes)
      .where(eq(postLikes.userId, userId));
    return results.map(r => r.postId);
  }
  
  async getCommunityPost(postId: number): Promise<CommunityPost | null> {
    const [result] = await db
      .select()
      .from(communityPosts)
      .where(eq(communityPosts.id, postId));
    return result || null;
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
    
    const [followerResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(userFollows)
      .where(eq(userFollows.followingId, user.id));
    const [followingResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(userFollows)
      .where(eq(userFollows.followerId, user.id));

    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, user.id)).limit(1);
    
    return {
      id: user.id,
      username: user.username,
      avatar: user.avatar,
      level: user.level,
      xp: user.xp,
      subscriptionTier: user.subscriptionTier,
      bio: profile?.bio || undefined,
      postCount: postCountResult[0]?.count || 0,
      followerCount: followerResult?.count || 0,
      followingCount: followingResult?.count || 0,
      isFollowing: false,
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
    const [targetUser] = await db.select({ id: users.id }).from(users).where(eq(users.username, targetUsername)).limit(1);
    if (!targetUser) throw new Error("User not found");
    if (targetUser.id === followerId) throw new Error("Cannot follow yourself");

    const [existing] = await db.select().from(userFollows)
      .where(and(eq(userFollows.followerId, followerId), eq(userFollows.followingId, targetUser.id)))
      .limit(1);

    if (existing) {
      await db.delete(userFollows)
        .where(and(eq(userFollows.followerId, followerId), eq(userFollows.followingId, targetUser.id)));
      return { following: false };
    }

    await db.insert(userFollows).values({ followerId, followingId: targetUser.id });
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

  async getConversationParticipants(conversationId: number): Promise<ConversationParticipant[]> {
    return await db
      .select()
      .from(conversationParticipants)
      .where(eq(conversationParticipants.conversationId, conversationId));
  }

  async getMessage(messageId: number): Promise<Message | undefined> {
    const [message] = await db
      .select()
      .from(messages)
      .where(eq(messages.id, messageId))
      .limit(1);
    return message;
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

  async getUnreadMessageCount(userId: number): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(messages)
      .innerJoin(conversationParticipants, and(
        eq(messages.conversationId, conversationParticipants.conversationId),
        eq(conversationParticipants.userId, userId)
      ))
      .where(
        and(
          sql`${messages.senderId} != ${userId}`,
          sql`(${conversationParticipants.lastReadAt} IS NULL OR ${messages.createdAt} > ${conversationParticipants.lastReadAt})`
        )
      );
    return Number(result[0]?.count || 0);
  }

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

  // ============================================
  // STORIES METHODS
  // ============================================
  async createStory(story: InsertStory): Promise<Story> {
    const [newStory] = await db
      .insert(stories)
      .values(story)
      .returning();
    return newStory;
  }

  async getStories(viewingUserId?: number): Promise<(Story & { user: User; viewCount: number; isViewed?: boolean })[]> {
    const now = new Date();
    const results = await db
      .select({
        story: stories,
        user: users
      })
      .from(stories)
      .innerJoin(users, eq(stories.userId, users.id))
      .where(sql`${stories.expiresAt} > ${now}`)
      .orderBy(desc(stories.createdAt));
    
    const storiesWithViews = await Promise.all(results.map(async (r) => {
      const views = await db
        .select({ count: sql<number>`count(*)` })
        .from(storyViews)
        .where(eq(storyViews.storyId, r.story.id));
      
      let isViewed = false;
      if (viewingUserId) {
        const viewed = await db
          .select()
          .from(storyViews)
          .where(and(eq(storyViews.storyId, r.story.id), eq(storyViews.userId, viewingUserId)))
          .limit(1);
        isViewed = viewed.length > 0;
      }
      
      return {
        ...r.story,
        user: r.user,
        viewCount: Number(views[0]?.count || 0),
        isViewed
      };
    }));
    
    return storiesWithViews;
  }

  async getStory(id: number): Promise<Story | undefined> {
    const [story] = await db
      .select()
      .from(stories)
      .where(eq(stories.id, id))
      .limit(1);
    return story;
  }

  async viewStory(storyId: number, userId: number): Promise<void> {
    await db
      .insert(storyViews)
      .values({ storyId, userId })
      .onConflictDoNothing();
    
    await db
      .update(stories)
      .set({ viewCount: sql`${stories.viewCount} + 1` })
      .where(eq(stories.id, storyId));
  }

  async reactToStory(storyId: number, userId: number, emoji: string): Promise<StoryReaction> {
    const [reaction] = await db
      .insert(storyReactions)
      .values({ storyId, userId, emoji })
      .returning();
    return reaction;
  }

  async createStoryReply(storyId: number, userId: number, content: string): Promise<any> {
    const [reply] = await db
      .insert(storyReplies)
      .values({ storyId, userId, content })
      .returning();
    return reply;
  }

  async getStoryAnalytics(storyId: number): Promise<{ viewCount: number; reactionCount: number; replyCount: number; views: any[] }> {
    const views = await db
      .select()
      .from(storyViews)
      .leftJoin(users, eq(storyViews.userId, users.id))
      .where(eq(storyViews.storyId, storyId));

    const reactions = await db
      .select({ count: sql<number>`count(*)` })
      .from(storyReactions)
      .where(eq(storyReactions.storyId, storyId));

    const replies = await db
      .select({ count: sql<number>`count(*)` })
      .from(storyReplies)
      .where(eq(storyReplies.storyId, storyId));

    return {
      viewCount: views.length,
      reactionCount: Number(reactions[0]?.count || 0),
      replyCount: Number(replies[0]?.count || 0),
      views: views.map(v => ({
        userId: v.story_views.userId,
        viewedAt: v.story_views.viewedAt,
        user: v.users ? { id: v.users.id, username: v.users.username, avatar: v.users.avatar } : null
      }))
    };
  }

  async deleteExpiredStories(): Promise<void> {
    const now = new Date();
    await db
      .delete(stories)
      .where(sql`${stories.expiresAt} <= ${now}`);
  }

  async createStoryHighlight(highlight: InsertStoryHighlight): Promise<StoryHighlight> {
    const [newHighlight] = await db
      .insert(storyHighlights)
      .values(highlight)
      .returning();
    return newHighlight;
  }

  async addStoryToHighlight(highlightId: number, storyId: number): Promise<void> {
    const maxOrder = await db
      .select({ max: sql<number>`COALESCE(MAX(order_index), -1) + 1` })
      .from(storyHighlightItems)
      .where(eq(storyHighlightItems.highlightId, highlightId));
    
    await db
      .insert(storyHighlightItems)
      .values({
        highlightId,
        storyId,
        orderIndex: maxOrder[0]?.max || 0
      });
  }

  async getUserHighlights(userId: number): Promise<(StoryHighlight & { stories: Story[] })[]> {
    const highlights = await db
      .select()
      .from(storyHighlights)
      .where(eq(storyHighlights.userId, userId))
      .orderBy(desc(storyHighlights.createdAt));
    
    return await Promise.all(highlights.map(async (h) => {
      const items = await db
        .select({ story: stories })
        .from(storyHighlightItems)
        .innerJoin(stories, eq(storyHighlightItems.storyId, stories.id))
        .where(eq(storyHighlightItems.highlightId, h.id))
        .orderBy(storyHighlightItems.orderIndex);
      
      return {
        ...h,
        stories: items.map(i => i.story)
      };
    }));
  }

  // ============================================
  // CLOSE FRIENDS METHODS
  // ============================================
  async addCloseFriend(userId: number, friendId: number): Promise<any> {
    const [friend] = await db
      .insert(closeFriends)
      .values({ userId, friendId })
      .onConflictDoNothing()
      .returning();
    return friend;
  }

  async removeCloseFriend(userId: number, friendId: number): Promise<void> {
    await db
      .delete(closeFriends)
      .where(and(
        eq(closeFriends.userId, userId),
        eq(closeFriends.friendId, friendId)
      ));
  }

  async getCloseFriends(userId: number): Promise<User[]> {
    const friends = await db
      .select({ user: users })
      .from(closeFriends)
      .innerJoin(users, eq(closeFriends.friendId, users.id))
      .where(eq(closeFriends.userId, userId));
    return friends.map(f => f.user);
  }

  async isCloseFriend(userId: number, friendId: number): Promise<boolean> {
    const [exists] = await db
      .select()
      .from(closeFriends)
      .where(and(
        eq(closeFriends.userId, userId),
        eq(closeFriends.friendId, friendId)
      ))
      .limit(1);
    return !!exists;
  }

  // ============================================
  // STORY POLLS METHODS
  // ============================================
  async createStoryPoll(storyId: number, question: string, options: string[]): Promise<any> {
    const [poll] = await db
      .insert(storyPolls)
      .values({ storyId, question, options })
      .returning();
    return poll;
  }

  async voteOnPoll(pollId: number, userId: number, selectedOption: string): Promise<any> {
    const [vote] = await db
      .insert(storyPollVotes)
      .values({ pollId, userId, selectedOption })
      .onConflictDoUpdate({
        target: [storyPollVotes.pollId, storyPollVotes.userId],
        set: { selectedOption }
      })
      .returning();
    
    // Update vote counts
    const poll = await db.select().from(storyPolls).where(eq(storyPolls.id, pollId)).limit(1);
    if (poll[0]) {
      const votes = (poll[0].votes || {}) as Record<string, number>;
      votes[selectedOption] = (votes[selectedOption] || 0) + 1;
      await db.update(storyPolls).set({ votes }).where(eq(storyPolls.id, pollId));
    }
    
    return vote;
  }

  async getPollResults(pollId: number): Promise<{ poll: any; votes: any[]; userVote?: string }> {
    const [poll] = await db.select().from(storyPolls).where(eq(storyPolls.id, pollId)).limit(1);
    const votes = await db.select().from(storyPollVotes).where(eq(storyPollVotes.pollId, pollId));
    return { poll, votes };
  }

  // ============================================
  // STORY QUIZZES METHODS
  // ============================================
  async createStoryQuiz(storyId: number, question: string, options: string[], correctAnswer: number): Promise<any> {
    const [quiz] = await db
      .insert(storyQuizzes)
      .values({ storyId, question, options, correctAnswer })
      .returning();
    return quiz;
  }

  async attemptQuiz(quizId: number, userId: number, selectedOption: number): Promise<{ correct: boolean; attempt: any }> {
    const [quiz] = await db.select().from(storyQuizzes).where(eq(storyQuizzes.id, quizId)).limit(1);
    const isCorrect = quiz?.correctAnswer === selectedOption;
    
    const [attempt] = await db
      .insert(storyQuizAttempts)
      .values({ quizId, userId, selectedOption, isCorrect })
      .onConflictDoNothing()
      .returning();
    
    return { correct: isCorrect, attempt };
  }

  // ============================================
  // STORY SLIDERS METHODS
  // ============================================
  async createStorySlider(storyId: number, question: string, emoji: string = "😍"): Promise<any> {
    const [slider] = await db
      .insert(storySliders)
      .values({ storyId, question, emoji })
      .returning();
    return slider;
  }

  async respondToSlider(sliderId: number, userId: number, value: number): Promise<any> {
    const [response] = await db
      .insert(storySliderResponses)
      .values({ sliderId, userId, value })
      .onConflictDoUpdate({
        target: [storySliderResponses.sliderId, storySliderResponses.userId],
        set: { value }
      })
      .returning();
    
    // Update average
    const allResponses = await db.select().from(storySliderResponses).where(eq(storySliderResponses.sliderId, sliderId));
    const avg = allResponses.reduce((sum, r) => sum + (r.value || 0), 0) / allResponses.length;
    await db.update(storySliders).set({ 
      averageValue: avg,
      responseCount: allResponses.length 
    }).where(eq(storySliders.id, sliderId));
    
    return response;
  }

  // ============================================
  // STORY COUNTDOWNS METHODS
  // ============================================
  async createStoryCountdown(storyId: number, title: string, endTime: Date): Promise<any> {
    const [countdown] = await db
      .insert(storyCountdowns)
      .values({ storyId, title, endTime })
      .returning();
    return countdown;
  }

  async setCountdownReminder(countdownId: number, userId: number): Promise<any> {
    const [reminder] = await db
      .insert(storyCountdownReminders)
      .values({ countdownId, userId })
      .onConflictDoNothing()
      .returning();
    
    // Increment reminder count
    await db.update(storyCountdowns).set({ 
      reminderCount: sql`${storyCountdowns.reminderCount} + 1` 
    }).where(eq(storyCountdowns.id, countdownId));
    
    return reminder;
  }

  // ============================================
  // ADD YOURS CHAINS METHODS
  // ============================================
  async createAddYoursChain(creatorId: number, prompt: string, emoji: string = "✨"): Promise<any> {
    const [chain] = await db
      .insert(addYoursChains)
      .values({ creatorId, prompt, emoji })
      .returning();
    return chain;
  }

  async participateInChain(chainId: number, userId: number, storyId: number): Promise<any> {
    const [participation] = await db
      .insert(addYoursParticipations)
      .values({ chainId, userId, storyId })
      .onConflictDoNothing()
      .returning();
    
    // Increment participant count
    await db.update(addYoursChains).set({ 
      participantCount: sql`${addYoursChains.participantCount} + 1` 
    }).where(eq(addYoursChains.id, chainId));
    
    return participation;
  }

  async getChainParticipations(chainId: number): Promise<any[]> {
    const participations = await db
      .select({
        participation: addYoursParticipations,
        user: users,
        story: stories
      })
      .from(addYoursParticipations)
      .innerJoin(users, eq(addYoursParticipations.userId, users.id))
      .innerJoin(stories, eq(addYoursParticipations.storyId, stories.id))
      .where(eq(addYoursParticipations.chainId, chainId))
      .orderBy(desc(addYoursParticipations.participatedAt));
    
    return participations.map(p => ({
      ...p.participation,
      user: p.user,
      story: p.story
    }));
  }

  async getTrendingChains(limit: number = 10): Promise<any[]> {
    return await db
      .select()
      .from(addYoursChains)
      .where(eq(addYoursChains.isActive, true))
      .orderBy(desc(addYoursChains.participantCount))
      .limit(limit);
  }

  // ============================================
  // STORY LINKS METHODS
  // ============================================
  async createStoryLink(storyId: number, url: string, title?: string): Promise<any> {
    const [link] = await db
      .insert(storyLinks)
      .values({ storyId, url, title })
      .returning();
    return link;
  }

  async trackLinkClick(linkId: number, userId?: number): Promise<void> {
    await db.insert(storyLinkClicks).values({ linkId, userId });
    await db.update(storyLinks).set({ 
      clickCount: sql`${storyLinks.clickCount} + 1` 
    }).where(eq(storyLinks.id, linkId));
  }

  // ============================================
  // SCHEDULED STORIES METHODS
  // ============================================
  async scheduleStory(userId: number, data: {
    mediaUrl: string;
    mediaType: string;
    caption?: string;
    location?: string;
    isCloseFriends?: boolean;
    scheduledFor: Date;
    elements?: any[];
    drawPaths?: any[];
    activeFilter?: string;
  }): Promise<any> {
    const [scheduled] = await db
      .insert(scheduledStories)
      .values({
        userId,
        mediaUrl: data.mediaUrl,
        mediaType: data.mediaType,
        caption: data.caption,
        location: data.location,
        isCloseFriends: data.isCloseFriends,
        scheduledFor: data.scheduledFor,
        elements: data.elements,
        drawPaths: data.drawPaths,
        activeFilter: data.activeFilter,
        status: 'pending'
      })
      .returning();
    return scheduled;
  }

  async getScheduledStories(userId: number): Promise<any[]> {
    return await db
      .select()
      .from(scheduledStories)
      .where(and(
        eq(scheduledStories.userId, userId),
        eq(scheduledStories.status, 'pending')
      ))
      .orderBy(scheduledStories.scheduledFor);
  }

  async cancelScheduledStory(id: number, userId: number): Promise<void> {
    await db
      .update(scheduledStories)
      .set({ status: 'cancelled' })
      .where(and(
        eq(scheduledStories.id, id),
        eq(scheduledStories.userId, userId)
      ));
  }

  async publishScheduledStory(id: number): Promise<any> {
    const [scheduled] = await db
      .select()
      .from(scheduledStories)
      .where(eq(scheduledStories.id, id))
      .limit(1);
    
    if (!scheduled || scheduled.status !== 'pending') return null;
    
    // Create the actual story
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const [story] = await db
      .insert(stories)
      .values({
        userId: scheduled.userId,
        mediaUrl: scheduled.mediaUrl,
        mediaType: scheduled.mediaType,
        caption: scheduled.caption,
        location: scheduled.location,
        isCloseFriends: scheduled.isCloseFriends,
        expiresAt
      })
      .returning();
    
    // Update scheduled story status
    await db
      .update(scheduledStories)
      .set({ status: 'published', publishedStoryId: story.id })
      .where(eq(scheduledStories.id, id));
    
    return story;
  }

  async getDueScheduledStories(): Promise<any[]> {
    const now = new Date();
    return await db
      .select()
      .from(scheduledStories)
      .where(and(
        eq(scheduledStories.status, 'pending'),
        sql`${scheduledStories.scheduledFor} <= ${now}`
      ));
  }

  // ============================================
  // LIVE STREAMS METHODS
  // ============================================
  async createLiveStream(stream: InsertLiveStream): Promise<LiveStream> {
    const [newStream] = await db
      .insert(liveStreams)
      .values(stream)
      .returning();
    return newStream;
  }

  async getLiveStreams(status?: string): Promise<(LiveStream & { user: User })[]> {
    let query = db
      .select({
        stream: liveStreams,
        user: users
      })
      .from(liveStreams)
      .innerJoin(users, eq(liveStreams.userId, users.id));
    
    if (status) {
      query = query.where(eq(liveStreams.status, status)) as typeof query;
    }
    
    const results = await query.orderBy(desc(liveStreams.createdAt));
    return results.map(r => ({ ...r.stream, user: r.user }));
  }

  async getLiveStream(id: number): Promise<(LiveStream & { user: User }) | undefined> {
    const [result] = await db
      .select({
        stream: liveStreams,
        user: users
      })
      .from(liveStreams)
      .innerJoin(users, eq(liveStreams.userId, users.id))
      .where(eq(liveStreams.id, id))
      .limit(1);
    
    if (!result) return undefined;
    return { ...result.stream, user: result.user };
  }

  async startLiveStream(id: number): Promise<LiveStream> {
    const [stream] = await db
      .update(liveStreams)
      .set({ status: 'live', startedAt: new Date() })
      .where(eq(liveStreams.id, id))
      .returning();
    return stream;
  }

  async endLiveStream(id: number): Promise<LiveStream> {
    const [stream] = await db
      .update(liveStreams)
      .set({ status: 'ended', endedAt: new Date() })
      .where(eq(liveStreams.id, id))
      .returning();
    return stream;
  }

  async joinLiveStream(streamId: number, userId: number): Promise<void> {
    await db
      .insert(liveStreamViewers)
      .values({ streamId, userId });
    
    await db
      .update(liveStreams)
      .set({ viewerCount: sql`${liveStreams.viewerCount} + 1` })
      .where(eq(liveStreams.id, streamId));
  }

  async leaveLiveStream(streamId: number, userId: number): Promise<void> {
    const now = new Date();
    await db
      .update(liveStreamViewers)
      .set({ leftAt: now })
      .where(and(eq(liveStreamViewers.streamId, streamId), eq(liveStreamViewers.userId, userId)));
    
    await db
      .update(liveStreams)
      .set({ viewerCount: sql`GREATEST(${liveStreams.viewerCount} - 1, 0)` })
      .where(eq(liveStreams.id, streamId));
  }

  async sendLiveStreamChat(chat: InsertLiveStreamChat): Promise<LiveStreamChatMessage> {
    const [message] = await db
      .insert(liveStreamChat)
      .values(chat)
      .returning();
    return message;
  }

  async getLiveStreamChat(streamId: number, limit: number = 100): Promise<(LiveStreamChatMessage & { user: User })[]> {
    const results = await db
      .select({
        chat: liveStreamChat,
        user: users
      })
      .from(liveStreamChat)
      .innerJoin(users, eq(liveStreamChat.userId, users.id))
      .where(eq(liveStreamChat.streamId, streamId))
      .orderBy(desc(liveStreamChat.createdAt))
      .limit(limit);
    
    return results.map(r => ({ ...r.chat, user: r.user })).reverse();
  }

  // ============================================
  // AI RECOMMENDATIONS METHODS
  // ============================================
  async getUserPreferences(userId: number): Promise<UserPreference | undefined> {
    const [prefs] = await db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId))
      .limit(1);
    return prefs;
  }

  async updateUserPreferences(userId: number, prefs: Partial<InsertUserPreference>): Promise<UserPreference> {
    const existing = await this.getUserPreferences(userId);
    
    if (existing) {
      const [updated] = await db
        .update(userPreferences)
        .set({ ...prefs, updatedAt: new Date() })
        .where(eq(userPreferences.userId, userId))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(userPreferences)
        .values({ userId, ...prefs })
        .returning();
      return created;
    }
  }

  async recordInteraction(interaction: InsertUserInteraction): Promise<UserInteraction> {
    const [recorded] = await db
      .insert(userInteractions)
      .values(interaction)
      .returning();
    return recorded;
  }

  async getRecommendations(userId: number, type?: string): Promise<AiRecommendation[]> {
    let query = db
      .select()
      .from(aiRecommendations)
      .where(eq(aiRecommendations.userId, userId));
    
    if (type) {
      query = query.where(and(
        eq(aiRecommendations.userId, userId),
        eq(aiRecommendations.recommendationType, type)
      )) as typeof query;
    }
    
    return await query.orderBy(desc(aiRecommendations.score)).limit(20);
  }

  async generateRecommendations(userId: number): Promise<AiRecommendation[]> {
    const interactions = await db
      .select()
      .from(userInteractions)
      .where(eq(userInteractions.userId, userId))
      .orderBy(desc(userInteractions.createdAt))
      .limit(100);
    
    const likedTequilaIds = interactions
      .filter(i => i.targetType === 'tequila' && i.interactionType === 'like')
      .map(i => i.targetId);
    
    if (likedTequilaIds.length === 0) {
      const topTequilas = await this.getTopTequilas(10);
      const recommendations = topTequilas.map((t, i) => ({
        userId,
        recommendationType: 'tequila',
        targetId: t.id,
        score: 0.8 - (i * 0.05),
        reason: 'Popular in the community'
      }));
      
      await db.insert(aiRecommendations).values(recommendations);
      return await this.getRecommendations(userId);
    }
    
    const likedTequilas = await db
      .select()
      .from(tequilas)
      .where(sql`${tequilas.id} IN ${likedTequilaIds}`);
    
    const preferredTypes = [...new Set(likedTequilas.map(t => t.type))];
    const preferredBrands = [...new Set(likedTequilas.map(t => t.brandId).filter(Boolean))];
    
    const similarTequilas = await db
      .select()
      .from(tequilas)
      .where(and(
        sql`${tequilas.id} NOT IN ${likedTequilaIds}`,
        or(
          sql`${tequilas.type} IN ${preferredTypes}`,
          preferredBrands.length > 0 ? sql`${tequilas.brandId} IN ${preferredBrands}` : sql`1=0`
        )
      ))
      .orderBy(desc(tequilas.rating))
      .limit(20);
    
    const recommendations = similarTequilas.map((t, i) => ({
      userId,
      recommendationType: 'tequila' as const,
      targetId: t.id,
      score: 0.9 - (i * 0.03),
      reason: `Similar to tequilas you've liked`
    }));
    
    if (recommendations.length > 0) {
      await db.delete(aiRecommendations).where(eq(aiRecommendations.userId, userId));
      await db.insert(aiRecommendations).values(recommendations);
    }
    
    return await this.getRecommendations(userId);
  }

  // ============================================
  // ALGORITHM 100/100 - PERSONALIZATION ENGINE
  // ============================================

  async updateInterestScore(userId: number, category: string, value: string, delta: number): Promise<UserInterestScore> {
    const existing = await db
      .select()
      .from(userInterestScores)
      .where(and(
        eq(userInterestScores.userId, userId),
        eq(userInterestScores.category, category),
        eq(userInterestScores.value, value)
      ))
      .limit(1);

    if (existing.length > 0) {
      const newScore = Math.max(-1, Math.min(1, (existing[0].score || 0) + delta));
      const [updated] = await db
        .update(userInterestScores)
        .set({ 
          score: newScore, 
          interactionCount: (existing[0].interactionCount || 0) + 1,
          lastUpdated: new Date()
        })
        .where(eq(userInterestScores.id, existing[0].id))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(userInterestScores)
        .values({ userId, category, value, score: Math.max(-1, Math.min(1, delta)), interactionCount: 1 })
        .returning();
      return created;
    }
  }

  async getUserInterestProfile(userId: number): Promise<UserInterestScore[]> {
    return await db
      .select()
      .from(userInterestScores)
      .where(eq(userInterestScores.userId, userId))
      .orderBy(desc(userInterestScores.score));
  }

  async getPersonalizedFeed(userId: number, options?: { limit?: number; offset?: number; feedType?: 'for_you' | 'following' }): Promise<{ posts: (CommunityPost & { username: string; avatar?: string | null; media?: CommunityPostMedia[]; personalScore?: number })[]; hasMore: boolean }> {
    const limit = options?.limit || 10;
    const offset = options?.offset || 0;
    const feedType = options?.feedType || 'for_you';

    try {
      // For 'following' feed, get posts from followed users only
      if (feedType === 'following') {
        const following = await this.getFollowing(userId);
        const followingIds = following.map(f => f.id);
        
        if (followingIds.length === 0) {
          return { posts: [], hasMore: false };
        }

        const posts = await db
          .select({
            id: communityPosts.id,
            userId: communityPosts.userId,
            content: communityPosts.content,
            imageUrl: communityPosts.imageUrl,
            tequilaId: communityPosts.tequilaId,
            rating: communityPosts.rating,
            likes: communityPosts.likes,
            comments: communityPosts.comments,
            createdAt: communityPosts.createdAt,
            username: users.username,
            avatar: users.avatar,
          })
          .from(communityPosts)
          .leftJoin(users, eq(communityPosts.userId, users.id))
          .where(inArray(communityPosts.userId, followingIds))
          .orderBy(desc(communityPosts.createdAt))
          .limit(limit + 1)
          .offset(offset);

        const hasMore = posts.length > limit;
        const trimmedPosts = posts.slice(0, limit);
        
        const postIds = trimmedPosts.map(p => p.id);
        const media = postIds.length > 0 ? await db
          .select()
          .from(communityPostMedia)
          .where(inArray(communityPostMedia.postId, postIds)) : [];

        return {
          posts: trimmedPosts.map(post => ({
            ...post,
            media: media.filter(m => m.postId === post.id)
          })) as any,
          hasMore
        };
      }

      // ========================================
      // ALGORITHM 100/100 - FOR YOU FEED
      // ========================================
      
      // Step 1: Get user's interest profile for personalization
      const interests = await this.getUserInterestProfile(userId);
      const interestMap = new Map(interests.map(i => [`${i.category}:${i.value}`, i.score || 0]));
      
      // Step 2: Get negative feedback to filter hidden content
      const hiddenContent = await this.getNegativeFeedback(userId);
      const hiddenPostIds = new Set(hiddenContent.filter(f => f.targetType === 'post').map(f => f.targetId));
      const hiddenUserIds = new Set(hiddenContent.filter(f => f.targetType === 'user').map(f => f.targetId));
      
      // Step 3: Get following list for priority boost
      const following = await this.getFollowing(userId);
      const followingIds = new Set(following.map(f => f.id));
      
      // Step 4: Get seen posts for diversity injection
      const seenPostIds = new Set(await this.getSeenPostIds(userId, 100));
      
      // Step 5: Fetch more posts than needed for scoring (3x for ranking pool)
      const candidatePosts = await db
        .select({
          id: communityPosts.id,
          userId: communityPosts.userId,
          content: communityPosts.content,
          imageUrl: communityPosts.imageUrl,
          tequilaId: communityPosts.tequilaId,
          rating: communityPosts.rating,
          likes: communityPosts.likes,
          comments: communityPosts.comments,
          createdAt: communityPosts.createdAt,
          username: users.username,
          avatar: users.avatar,
        })
        .from(communityPosts)
        .leftJoin(users, eq(communityPosts.userId, users.id))
        .orderBy(desc(communityPosts.createdAt))
        .limit(limit * 5)
        .offset(offset);
      
      // Step 6: Filter out hidden content
      let filteredPosts = candidatePosts.filter(p => 
        !hiddenPostIds.has(p.id) && 
        !hiddenUserIds.has(p.userId!)
      );
      
      // Step 7: Calculate personalization score for each post
      const now = Date.now();
      const scoredPosts = filteredPosts.map(post => {
        let score = 0;
        const postTime = new Date(post.createdAt || 0).getTime();
        const ageHours = (now - postTime) / (1000 * 60 * 60);
        
        // Engagement score with time decay
        // Formula: (likes*1.5 + comments*2 + shares*3) / (age_hours + 2)^1.3
        const engagementRaw = (post.likes || 0) * 1.5 + (post.comments || 0) * 2;
        const engagementScore = engagementRaw / Math.pow(ageHours + 2, 1.3);
        score += engagementScore * 0.35; // 35% weight
        
        // Following boost (20% for followed users)
        if (followingIds.has(post.userId!)) {
          score += 0.20;
        }
        
        // Interest matching (up to 25% based on tracked interests)
        const userInterestScore = interestMap.get(`user_id:${post.userId}`) || 0;
        score += Math.max(-0.15, Math.min(0.25, userInterestScore * 0.25));
        
        // Recency boost (newer = higher)
        if (ageHours < 1) score += 0.15;
        else if (ageHours < 6) score += 0.12;
        else if (ageHours < 24) score += 0.08;
        else if (ageHours < 72) score += 0.04;
        
        // Diversity penalty for already-seen content
        if (seenPostIds.has(post.id)) {
          score -= 0.25;
        }
        
        // Quality signals (has media, good length content)
        if (post.imageUrl) score += 0.05;
        if (post.content && post.content.length > 50) score += 0.03;
        
        return { ...post, personalScore: score };
      });
      
      // Step 8: Sort by personal score (highest first)
      scoredPosts.sort((a, b) => b.personalScore - a.personalScore);
      
      // Step 9: Deduplicate and take top posts by score
      const seenIds = new Set<number>();
      const diverseFeed: typeof scoredPosts = [];
      
      for (const post of scoredPosts) {
        if (diverseFeed.length >= limit) break;
        if (!seenIds.has(post.id)) {
          seenIds.add(post.id);
          diverseFeed.push(post);
        }
      }
      
      // Step 10: Get media for final posts
      const finalPosts = diverseFeed.slice(0, limit);
      const postIds = finalPosts.map(p => p.id);
      const media = postIds.length > 0 ? await db
        .select()
        .from(communityPostMedia)
        .where(inArray(communityPostMedia.postId, postIds)) : [];

      return {
        posts: finalPosts.map(post => ({
          ...post,
          media: media.filter(m => m.postId === post.id)
        })) as any,
        hasMore: scoredPosts.length > limit
      };
    } catch (error) {
      console.error('Error in getPersonalizedFeed:', error);
      // Fallback to simple chronological feed
      const fallbackPosts = await db
        .select({
          id: communityPosts.id,
          userId: communityPosts.userId,
          content: communityPosts.content,
          imageUrl: communityPosts.imageUrl,
          tequilaId: communityPosts.tequilaId,
          rating: communityPosts.rating,
          likes: communityPosts.likes,
          comments: communityPosts.comments,
          createdAt: communityPosts.createdAt,
          username: users.username,
          avatar: users.avatar,
        })
        .from(communityPosts)
        .leftJoin(users, eq(communityPosts.userId, users.id))
        .orderBy(desc(communityPosts.createdAt))
        .limit(limit)
        .offset(offset);

      const postIds = fallbackPosts.map(p => p.id);
      const media = postIds.length > 0 ? await db
        .select()
        .from(communityPostMedia)
        .where(inArray(communityPostMedia.postId, postIds)) : [];

      return {
        posts: fallbackPosts.map(post => ({
          ...post,
          media: media.filter(m => m.postId === post.id)
        })) as any,
        hasMore: fallbackPosts.length === limit
      };
    }
  }

  // ============================================
  // FEED 100/100: SUGGESTED POSTS (Discovery)
  // ============================================
  async getSuggestedPosts(userId: number, limit: number = 5): Promise<(CommunityPost & { username: string; avatar?: string | null; media?: CommunityPostMedia[]; reason?: string })[]> {
    try {
      // Get users the current user follows
      const following = await this.getFollowing(userId);
      const followingIds = new Set(following.map(f => f.id));
      followingIds.add(userId); // Exclude own posts
      
      // Get negative feedback to exclude hidden users
      const hiddenContent = await this.getNegativeFeedback(userId);
      const hiddenUserIds = new Set(hiddenContent.filter(f => f.targetType === 'user').map(f => f.targetId));
      
      // Get user interests for matching
      const interests = await this.getUserInterestProfile(userId);
      const topInterests = interests.slice(0, 5).map(i => `${i.category}:${i.value}`);
      
      // Fetch top engaging posts from users not followed
      const allPosts = await db
        .select({
          id: communityPosts.id,
          userId: communityPosts.userId,
          content: communityPosts.content,
          imageUrl: communityPosts.imageUrl,
          tequilaId: communityPosts.tequilaId,
          rating: communityPosts.rating,
          likes: communityPosts.likes,
          comments: communityPosts.comments,
          createdAt: communityPosts.createdAt,
          username: users.username,
          avatar: users.avatar,
        })
        .from(communityPosts)
        .leftJoin(users, eq(communityPosts.userId, users.id))
        .where(sql`${communityPosts.createdAt} > NOW() - INTERVAL '7 days'`)
        .orderBy(desc(communityPosts.likes))
        .limit(50);
      
      // Filter out followed users and hidden users
      const filteredPosts = allPosts.filter(p => 
        !followingIds.has(p.userId) && !hiddenUserIds.has(p.userId)
      );
      
      // Score by engagement + interest matching
      const scoredPosts = filteredPosts.map(post => {
        let score = (post.likes || 0) * 1.5 + (post.comments || 0) * 2;
        
        // Boost if content matches interests
        const content = post.content.toLowerCase();
        topInterests.forEach(interest => {
          if (content.includes(interest.split(':')[1]?.toLowerCase() || '')) {
            score *= 1.5;
          }
        });
        
        return { ...post, score, reason: 'Popular in your interests' };
      });
      
      // Sort by score and return top suggestions
      scoredPosts.sort((a, b) => (b.score || 0) - (a.score || 0));
      const suggestedPosts = scoredPosts.slice(0, limit);
      
      // Get media for suggested posts
      const postIds = suggestedPosts.map(p => p.id);
      const media = postIds.length > 0 ? await db
        .select()
        .from(communityPostMedia)
        .where(inArray(communityPostMedia.postId, postIds)) : [];
      
      return suggestedPosts.map(post => ({
        ...post,
        media: media.filter(m => m.postId === post.id)
      })) as any;
    } catch (error) {
      console.error('Error getting suggested posts:', error);
      return [];
    }
  }

  async recordNegativeFeedback(feedback: InsertNegativeFeedback): Promise<NegativeFeedback> {
    const [recorded] = await db
      .insert(negativeFeedback)
      .values(feedback)
      .onConflictDoUpdate({
        target: [negativeFeedback.userId, negativeFeedback.targetType, negativeFeedback.targetId],
        set: { feedbackType: feedback.feedbackType, reason: feedback.reason }
      })
      .returning();
    
    // Update interest score negatively for this content
    if (feedback.targetType === 'user') {
      await this.updateInterestScore(feedback.userId, 'user_id', String(feedback.targetId), -0.3);
    }
    
    return recorded;
  }

  async getNegativeFeedback(userId: number): Promise<NegativeFeedback[]> {
    return await db
      .select()
      .from(negativeFeedback)
      .where(eq(negativeFeedback.userId, userId));
  }

  async recordWatchTime(event: InsertWatchTimeEvent): Promise<WatchTimeEvent> {
    const [recorded] = await db
      .insert(watchTimeEvents)
      .values(event)
      .returning();

    // Update interest scores based on watch behavior
    if (event.completionRate > 0.75) {
      // User watched most of the video - strong positive signal
      const post = await db.select().from(communityPosts).where(eq(communityPosts.id, event.postId)).limit(1);
      if (post[0]) {
        await this.updateInterestScore(event.userId, 'user_id', String(post[0].userId), 0.15);
        await this.updateInterestScore(event.userId, 'content_type', 'video', 0.05);
      }
    } else if (event.completionRate < 0.1 && event.watchDuration < 2) {
      // User skipped quickly - negative signal
      const post = await db.select().from(communityPosts).where(eq(communityPosts.id, event.postId)).limit(1);
      if (post[0]) {
        await this.updateInterestScore(event.userId, 'user_id', String(post[0].userId), -0.05);
      }
    }

    return recorded;
  }

  async recordImpression(impression: InsertPostImpression): Promise<PostImpression> {
    const [recorded] = await db
      .insert(postImpressions)
      .values(impression)
      .onConflictDoUpdate({
        target: [postImpressions.userId, postImpressions.postId, postImpressions.impressionType],
        set: { 
          dwellTime: sql`COALESCE(${postImpressions.dwellTime}, 0) + COALESCE(${impression.dwellTime}, 0)`,
          engaged: impression.engaged || sql`${postImpressions.engaged}`
        }
      })
      .returning();
    return recorded;
  }

  async getSeenPostIds(userId: number, limit: number = 100): Promise<number[]> {
    const impressions = await db
      .select({ postId: postImpressions.postId })
      .from(postImpressions)
      .where(eq(postImpressions.userId, userId))
      .orderBy(desc(postImpressions.createdAt))
      .limit(limit);
    return impressions.map(i => i.postId);
  }

  async saveOnboardingPreferences(prefs: InsertOnboardingPreference): Promise<OnboardingPreference> {
    const [saved] = await db
      .insert(onboardingPreferences)
      .values({ ...prefs, completedAt: new Date() })
      .onConflictDoUpdate({
        target: onboardingPreferences.userId,
        set: { 
          favoriteTypes: prefs.favoriteTypes,
          experienceLevel: prefs.experienceLevel,
          interests: prefs.interests,
          followedTopics: prefs.followedTopics,
          completedAt: new Date()
        }
      })
      .returning();

    // Initialize interest scores from onboarding
    if (prefs.favoriteTypes) {
      for (const type of prefs.favoriteTypes) {
        await this.updateInterestScore(prefs.userId, 'tequila_type', type, 0.5);
      }
    }
    if (prefs.interests) {
      for (const interest of prefs.interests) {
        await this.updateInterestScore(prefs.userId, 'topic', interest, 0.4);
      }
    }

    return saved;
  }

  async getOnboardingPreferences(userId: number): Promise<OnboardingPreference | undefined> {
    const [prefs] = await db
      .select()
      .from(onboardingPreferences)
      .where(eq(onboardingPreferences.userId, userId))
      .limit(1);
    return prefs;
  }

  async tagContent(tag: InsertContentTag): Promise<ContentTag> {
    const [created] = await db
      .insert(contentTags)
      .values(tag)
      .returning();
    return created;
  }

  // ============================================
  // FEED 100/100: SHARE ANALYTICS
  // ============================================

  async trackShare(shareData: InsertShareAnalytic): Promise<ShareAnalytic> {
    const [tracked] = await db
      .insert(shareAnalytics)
      .values(shareData)
      .returning();
    
    // Update share count on post
    await db
      .update(communityPosts)
      .set({ shares: sql`COALESCE(${communityPosts.shares}, 0) + 1` })
      .where(eq(communityPosts.id, shareData.postId));
    
    // Positive interest signal for sharing
    await this.updateInterestScore(shareData.userId, 'user_id', String(shareData.postId), 0.2);
    
    return tracked;
  }

  async getShareAnalytics(postId: number): Promise<{ destination: string; count: number }[]> {
    const shares = await db
      .select({
        destination: shareAnalytics.shareDestination,
        count: sql<number>`count(*)::int`
      })
      .from(shareAnalytics)
      .where(eq(shareAnalytics.postId, postId))
      .groupBy(shareAnalytics.shareDestination);
    return shares;
  }

  // ============================================
  // FEED 100/100: SAVE COLLECTIONS
  // ============================================

  async createCollection(collection: InsertSaveCollection): Promise<SaveCollection> {
    const [created] = await db
      .insert(saveCollections)
      .values(collection)
      .returning();
    return created;
  }

  async getUserCollections(userId: number): Promise<(SaveCollection & { postCount: number })[]> {
    const collections = await db
      .select({
        id: saveCollections.id,
        userId: saveCollections.userId,
        name: saveCollections.name,
        description: saveCollections.description,
        coverImage: saveCollections.coverImage,
        isPrivate: saveCollections.isPrivate,
        createdAt: saveCollections.createdAt,
        updatedAt: saveCollections.updatedAt,
        postCount: sql<number>`count(${collectionPosts.postId})::int`
      })
      .from(saveCollections)
      .leftJoin(collectionPosts, eq(collectionPosts.collectionId, saveCollections.id))
      .where(eq(saveCollections.userId, userId))
      .groupBy(saveCollections.id);
    return collections;
  }

  async addToCollection(collectionId: number, postId: number): Promise<CollectionPost> {
    const [added] = await db
      .insert(collectionPosts)
      .values({ collectionId, postId })
      .onConflictDoNothing()
      .returning();
    return added;
  }

  async removeFromCollection(collectionId: number, postId: number): Promise<void> {
    await db
      .delete(collectionPosts)
      .where(and(
        eq(collectionPosts.collectionId, collectionId),
        eq(collectionPosts.postId, postId)
      ));
  }

  async getCollectionPosts(collectionId: number): Promise<CommunityPost[]> {
    const posts = await db
      .select()
      .from(communityPosts)
      .innerJoin(collectionPosts, eq(collectionPosts.postId, communityPosts.id))
      .where(eq(collectionPosts.collectionId, collectionId))
      .orderBy(desc(collectionPosts.addedAt));
    return posts.map(r => r.community_posts);
  }

  async deleteCollection(collectionId: number, userId: number): Promise<void> {
    await db
      .delete(saveCollections)
      .where(and(
        eq(saveCollections.id, collectionId),
        eq(saveCollections.userId, userId)
      ));
  }

  // ============================================
  // FEED 100/100: REPOSTS & QUOTE POSTS
  // ============================================

  async createRepost(repost: InsertRepost): Promise<Repost> {
    const [created] = await db
      .insert(reposts)
      .values(repost)
      .onConflictDoNothing()
      .returning();
    
    // Update repost count on original post
    await db
      .update(communityPosts)
      .set({ shares: sql`COALESCE(${communityPosts.shares}, 0) + 1` })
      .where(eq(communityPosts.id, repost.originalPostId));
    
    return created;
  }

  async removeRepost(userId: number, originalPostId: number): Promise<void> {
    await db
      .delete(reposts)
      .where(and(
        eq(reposts.userId, userId),
        eq(reposts.originalPostId, originalPostId)
      ));
  }

  async getUserReposts(userId: number): Promise<(Repost & { originalPost: CommunityPost })[]> {
    const userReposts = await db
      .select()
      .from(reposts)
      .innerJoin(communityPosts, eq(communityPosts.id, reposts.originalPostId))
      .where(eq(reposts.userId, userId))
      .orderBy(desc(reposts.createdAt));
    return userReposts.map(r => ({ ...r.reposts, originalPost: r.community_posts }));
  }

  async hasReposted(userId: number, postId: number): Promise<boolean> {
    const [existing] = await db
      .select()
      .from(reposts)
      .where(and(
        eq(reposts.userId, userId),
        eq(reposts.originalPostId, postId)
      ))
      .limit(1);
    return !!existing;
  }

  // ============================================
  // FEED 100/100: PINNED POSTS
  // ============================================

  async pinPost(userId: number, postId: number): Promise<PinnedPost> {
    // Get current max position for user
    const [maxPos] = await db
      .select({ maxPosition: sql<number>`COALESCE(MAX(${pinnedPosts.position}), -1)` })
      .from(pinnedPosts)
      .where(eq(pinnedPosts.userId, userId));
    
    // Limit to 3 pinned posts
    const pinCount = maxPos?.maxPosition !== undefined ? maxPos.maxPosition + 1 : 0;
    if (pinCount >= 3) {
      throw new Error('Maximum of 3 pinned posts allowed');
    }
    
    const [pinned] = await db
      .insert(pinnedPosts)
      .values({ userId, postId, position: pinCount })
      .onConflictDoNothing()
      .returning();
    return pinned;
  }

  async unpinPost(userId: number, postId: number): Promise<void> {
    await db
      .delete(pinnedPosts)
      .where(and(
        eq(pinnedPosts.userId, userId),
        eq(pinnedPosts.postId, postId)
      ));
  }

  async getUserPinnedPosts(userId: number): Promise<(PinnedPost & { post: CommunityPost })[]> {
    const pins = await db
      .select()
      .from(pinnedPosts)
      .innerJoin(communityPosts, eq(communityPosts.id, pinnedPosts.postId))
      .where(eq(pinnedPosts.userId, userId))
      .orderBy(asc(pinnedPosts.position));
    return pins.map(r => ({ ...r.pinned_posts, post: r.community_posts }));
  }

  async isPinned(userId: number, postId: number): Promise<boolean> {
    const [existing] = await db
      .select()
      .from(pinnedPosts)
      .where(and(
        eq(pinnedPosts.userId, userId),
        eq(pinnedPosts.postId, postId)
      ))
      .limit(1);
    return !!existing;
  }

  async getContentTags(postId: number): Promise<ContentTag[]> {
    return await db
      .select()
      .from(contentTags)
      .where(eq(contentTags.postId, postId));
  }

  // ============================================
  // CREATOR MONETIZATION METHODS
  // ============================================
  async getCreatorProfile(userId: number): Promise<CreatorProfile | undefined> {
    const [profile] = await db
      .select()
      .from(creatorProfiles)
      .where(eq(creatorProfiles.userId, userId))
      .limit(1);
    return profile;
  }

  async createCreatorProfile(profile: InsertCreatorProfile): Promise<CreatorProfile> {
    const [newProfile] = await db
      .insert(creatorProfiles)
      .values(profile)
      .returning();
    return newProfile;
  }

  async updateCreatorProfile(userId: number, updates: Partial<InsertCreatorProfile>): Promise<CreatorProfile> {
    const [updated] = await db
      .update(creatorProfiles)
      .set(updates)
      .where(eq(creatorProfiles.userId, userId))
      .returning();
    return updated;
  }

  async subscribeToCreator(creatorId: number, subscriberId: number): Promise<CreatorSubscriber> {
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 1);
    
    const [subscription] = await db
      .insert(creatorSubscribers)
      .values({
        creatorId,
        subscriberId,
        expiresAt
      })
      .returning();
    return subscription;
  }

  async unsubscribeFromCreator(creatorId: number, subscriberId: number): Promise<void> {
    await db
      .update(creatorSubscribers)
      .set({ status: 'cancelled' })
      .where(and(
        eq(creatorSubscribers.creatorId, creatorId),
        eq(creatorSubscribers.subscriberId, subscriberId)
      ));
  }

  async isSubscribedToCreator(creatorId: number, subscriberId: number): Promise<boolean> {
    const [subscription] = await db
      .select()
      .from(creatorSubscribers)
      .where(and(
        eq(creatorSubscribers.creatorId, creatorId),
        eq(creatorSubscribers.subscriberId, subscriberId),
        eq(creatorSubscribers.status, 'active')
      ))
      .limit(1);
    return !!subscription;
  }

  async tipCreator(tip: InsertCreatorTip): Promise<CreatorTip> {
    const [newTip] = await db
      .insert(creatorTips)
      .values(tip)
      .returning();
    
    await db
      .update(creatorProfiles)
      .set({
        totalEarnings: sql`${creatorProfiles.totalEarnings} + ${tip.creatorPayout}`,
        monthlyEarnings: sql`${creatorProfiles.monthlyEarnings} + ${tip.creatorPayout}`
      })
      .where(eq(creatorProfiles.id, tip.creatorId));
    
    return newTip;
  }

  async getCreatorTips(creatorId: number): Promise<CreatorTip[]> {
    return await db
      .select()
      .from(creatorTips)
      .where(eq(creatorTips.creatorId, creatorId))
      .orderBy(desc(creatorTips.createdAt));
  }

  async createPaidContent(content: InsertPaidContent): Promise<PaidContent> {
    const [newContent] = await db
      .insert(paidContent)
      .values(content)
      .returning();
    return newContent;
  }

  async getPaidContent(creatorId: number): Promise<PaidContent[]> {
    return await db
      .select()
      .from(paidContent)
      .where(and(
        eq(paidContent.creatorId, creatorId),
        eq(paidContent.isActive, true)
      ))
      .orderBy(desc(paidContent.createdAt));
  }

  async purchaseContent(purchase: InsertContentPurchase): Promise<ContentPurchase> {
    const [newPurchase] = await db
      .insert(contentPurchases)
      .values(purchase)
      .returning();
    
    await db
      .update(paidContent)
      .set({ purchaseCount: sql`${paidContent.purchaseCount} + 1` })
      .where(eq(paidContent.id, purchase.contentId));
    
    return newPurchase;
  }

  async hasUserPurchasedContent(userId: number, contentId: number): Promise<boolean> {
    const [purchase] = await db
      .select()
      .from(contentPurchases)
      .where(and(
        eq(contentPurchases.buyerId, userId),
        eq(contentPurchases.contentId, contentId)
      ))
      .limit(1);
    return !!purchase;
  }

  // ============================================
  // USER FOLLOWS METHODS
  // ============================================
  async followUser(followerId: number, followingId: number): Promise<UserFollow> {
    const [follow] = await db
      .insert(userFollows)
      .values({ followerId, followingId })
      .returning();
    return follow;
  }

  async unfollowUser(followerId: number, followingId: number): Promise<void> {
    await db
      .delete(userFollows)
      .where(and(
        eq(userFollows.followerId, followerId),
        eq(userFollows.followingId, followingId)
      ));
  }

  async isFollowingUser(followerId: number, followingId: number): Promise<boolean> {
    const [follow] = await db
      .select()
      .from(userFollows)
      .where(and(
        eq(userFollows.followerId, followerId),
        eq(userFollows.followingId, followingId)
      ))
      .limit(1);
    return !!follow;
  }

  async getFollowers(userId: number): Promise<User[]> {
    const results = await db
      .select({ user: users })
      .from(userFollows)
      .innerJoin(users, eq(userFollows.followerId, users.id))
      .where(eq(userFollows.followingId, userId));
    return results.map(r => r.user);
  }

  async getFollowing(userId: number): Promise<User[]> {
    const results = await db
      .select({ user: users })
      .from(userFollows)
      .innerJoin(users, eq(userFollows.followingId, users.id))
      .where(eq(userFollows.followerId, userId));
    return results.map(r => r.user);
  }

  // ============================================
  // TASTE PROFILE & PERSONALIZED RECOMMENDATIONS
  // ============================================
  
  async getUserTasteProfile(userId: number): Promise<UserTasteProfile | null> {
    const [profile] = await db
      .select()
      .from(userTasteProfiles)
      .where(eq(userTasteProfiles.userId, userId))
      .limit(1);
    return profile || null;
  }

  async updateTasteProfileFromRating(userId: number, tequilaId: number, rating: number, type: string): Promise<UserTasteProfile> {
    // Get the tequila to extract flavor profiles
    const tequila = await this.getTequila(tequilaId);
    
    // Get or create taste profile
    let profile = await this.getUserTasteProfile(userId);
    
    if (!profile) {
      // Create new profile
      const [newProfile] = await db
        .insert(userTasteProfiles)
        .values({ userId })
        .returning();
      profile = newProfile;
    }

    // Calculate new preference scores based on rating (high rating = increase preference)
    const ratingWeight = (rating - 50) / 50; // -1 to 1 scale
    const updateAmount = Math.round(ratingWeight * 10); // -10 to +10 adjustment

    // Update flavor preferences based on tequila's flavors
    const flavors = (tequila?.flavors as string[]) || [];
    const flavorUpdates: Record<string, number> = {};
    
    // Map common flavors to profile fields
    const flavorMapping: Record<string, keyof typeof profile> = {
      'agave': 'agaveForward',
      'oak': 'oak',
      'vanilla': 'vanilla',
      'citrus': 'citrus',
      'lemon': 'citrus',
      'lime': 'citrus',
      'pepper': 'pepper',
      'spice': 'pepper',
      'caramel': 'caramel',
      'chocolate': 'chocolate',
      'cocoa': 'chocolate',
      'earth': 'earthy',
      'mineral': 'earthy',
      'floral': 'floral',
      'flower': 'floral',
      'herb': 'herbal',
      'herbal': 'herbal',
    };

    for (const flavor of flavors) {
      const lowerFlavor = flavor.toLowerCase();
      for (const [key, field] of Object.entries(flavorMapping)) {
        if (lowerFlavor.includes(key)) {
          const currentValue = (profile[field] as number) || 50;
          flavorUpdates[field] = Math.max(0, Math.min(100, currentValue + updateAmount));
        }
      }
    }

    // Update type preferences
    const currentTypes = (profile.preferredTypes as string[]) || [];
    if (rating >= 70 && !currentTypes.includes(type)) {
      flavorUpdates['preferredTypes'] = JSON.stringify([...currentTypes, type].slice(-5));
    }

    // Update the profile
    const [updatedProfile] = await db
      .update(userTasteProfiles)
      .set({
        ...flavorUpdates,
        totalRatings: sql`${userTasteProfiles.totalRatings} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(userTasteProfiles.userId, userId))
      .returning();

    return updatedProfile;
  }

  async updateTasteProfileFromScan(userId: number, tequilaId: number, type: string): Promise<UserTasteProfile> {
    // Get the tequila to extract flavor profiles
    const tequila = await this.getTequila(tequilaId);
    
    // Get or create taste profile
    let profile = await this.getUserTasteProfile(userId);
    
    if (!profile) {
      const [newProfile] = await db
        .insert(userTasteProfiles)
        .values({ userId })
        .returning();
      profile = newProfile;
    }

    // Moderate positive adjustment for scans (user showed interest)
    const updateAmount = 5;
    const flavors = (tequila?.flavors as string[]) || [];
    const flavorUpdates: Record<string, any> = {};
    
    const flavorMapping: Record<string, keyof typeof profile> = {
      'agave': 'agaveForward', 'oak': 'oak', 'vanilla': 'vanilla',
      'citrus': 'citrus', 'lemon': 'citrus', 'lime': 'citrus',
      'pepper': 'pepper', 'spice': 'pepper', 'caramel': 'caramel',
      'chocolate': 'chocolate', 'cocoa': 'chocolate',
      'earth': 'earthy', 'mineral': 'earthy', 'floral': 'floral',
      'flower': 'floral', 'herb': 'herbal', 'herbal': 'herbal',
    };

    for (const flavor of flavors) {
      const lowerFlavor = flavor.toLowerCase();
      for (const [key, field] of Object.entries(flavorMapping)) {
        if (lowerFlavor.includes(key)) {
          const currentValue = (profile[field] as number) || 50;
          flavorUpdates[field] = Math.max(0, Math.min(100, currentValue + updateAmount));
        }
      }
    }

    // Update type preferences
    const currentTypes = (profile.preferredTypes as string[]) || [];
    if (!currentTypes.includes(type)) {
      flavorUpdates['preferredTypes'] = [...currentTypes, type].slice(-5);
    }

    const [updatedProfile] = await db
      .update(userTasteProfiles)
      .set({
        ...flavorUpdates,
        totalScans: sql`${userTasteProfiles.totalScans} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(userTasteProfiles.userId, userId))
      .returning();

    return updatedProfile;
  }

  async logScanHistory(data: InsertScanHistory): Promise<ScanHistory> {
    const [entry] = await db
      .insert(scanHistory)
      .values(data)
      .returning();
    return entry;
  }

  async getPersonalizedRecommendations(userId: number, limit: number = 10): Promise<Tequila[]> {
    const profile = await this.getUserTasteProfile(userId);
    
    // If no profile, return top-rated tequilas
    if (!profile) {
      return this.getTopTequilas(limit);
    }

    // Get all tequilas
    const allTequilas = await this.getTequilas();
    
    // Score each tequila based on user's taste profile
    const scoredTequilas = allTequilas.map(tequila => {
      let score = 0;
      const flavors = (tequila.flavors as string[]) || [];
      
      // Match flavors to profile preferences
      for (const flavor of flavors) {
        const lowerFlavor = flavor.toLowerCase();
        if (lowerFlavor.includes('agave') && profile.agaveForward) score += profile.agaveForward;
        if (lowerFlavor.includes('oak') && profile.oak) score += profile.oak;
        if (lowerFlavor.includes('vanilla') && profile.vanilla) score += profile.vanilla;
        if ((lowerFlavor.includes('citrus') || lowerFlavor.includes('lemon') || lowerFlavor.includes('lime')) && profile.citrus) score += profile.citrus;
        if ((lowerFlavor.includes('pepper') || lowerFlavor.includes('spice')) && profile.pepper) score += profile.pepper;
        if (lowerFlavor.includes('caramel') && profile.caramel) score += profile.caramel;
        if ((lowerFlavor.includes('chocolate') || lowerFlavor.includes('cocoa')) && profile.chocolate) score += profile.chocolate;
        if ((lowerFlavor.includes('earth') || lowerFlavor.includes('mineral')) && profile.earthy) score += profile.earthy;
        if ((lowerFlavor.includes('floral') || lowerFlavor.includes('flower')) && profile.floral) score += profile.floral;
        if ((lowerFlavor.includes('herb') || lowerFlavor.includes('herbal')) && profile.herbal) score += profile.herbal;
      }
      
      // Bonus for preferred types
      const preferredTypes = (profile.preferredTypes as string[]) || [];
      if (preferredTypes.includes(tequila.type)) {
        score += 50;
      }
      
      // Bonus for high ratings
      score += (tequila.rating || 0) * 2;
      
      return { tequila, score };
    });

    // Sort by score and return top recommendations
    scoredTequilas.sort((a, b) => b.score - a.score);
    return scoredTequilas.slice(0, limit).map(s => s.tequila);
  }

  // ============================================
  // ANALYTICS DASHBOARD
  // ============================================

  async logAnalyticsEvent(event: InsertAnalyticsEvent): Promise<AnalyticsEvent> {
    const [newEvent] = await db
      .insert(analyticsEvents)
      .values(event)
      .returning();
    return newEvent;
  }

  async getAnalyticsDashboard(): Promise<{
    totalScans: number;
    totalRatings: number;
    totalUsers: number;
    activeUsers24h: number;
    topTequilasByScans: { tequilaId: number; name: string; scanCount: number }[];
    topBrandsByEngagement: { brandId: number; name: string; engagementCount: number }[];
    recentEvents: AnalyticsEvent[];
  }> {
    // Get total counts
    const [scanCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(scanHistory);
    
    const [ratingCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(tequilaReviews);
    
    const [userCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(users);
    
    // Active users in last 24h
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [activeCount] = await db
      .select({ count: sql<number>`count(DISTINCT user_id)` })
      .from(analyticsEvents)
      .where(sql`${analyticsEvents.createdAt} > ${yesterday}`);

    // Top tequilas by scans
    const topTequilasByScans = await db
      .select({
        tequilaId: scanHistory.matchedTequilaId,
        scanCount: sql<number>`count(*)`,
      })
      .from(scanHistory)
      .where(sql`${scanHistory.matchedTequilaId} IS NOT NULL`)
      .groupBy(scanHistory.matchedTequilaId)
      .orderBy(sql`count(*) DESC`)
      .limit(10);

    // Enrich with tequila names
    const enrichedTequilas = await Promise.all(
      topTequilasByScans.map(async (t) => {
        const tequila = await this.getTequila(t.tequilaId!);
        return {
          tequilaId: t.tequilaId!,
          name: tequila?.name || 'Unknown',
          scanCount: Number(t.scanCount),
        };
      })
    );

    // Top brands by engagement
    const topBrandsByEngagement = await db
      .select({
        brandId: analyticsEvents.brandId,
        engagementCount: sql<number>`count(*)`,
      })
      .from(analyticsEvents)
      .where(sql`${analyticsEvents.brandId} IS NOT NULL`)
      .groupBy(analyticsEvents.brandId)
      .orderBy(sql`count(*) DESC`)
      .limit(10);

    // Enrich with brand names
    const enrichedBrands = await Promise.all(
      topBrandsByEngagement.map(async (b) => {
        const brand = await this.getBrand(b.brandId!);
        return {
          brandId: b.brandId!,
          name: brand?.name || 'Unknown',
          engagementCount: Number(b.engagementCount),
        };
      })
    );

    // Recent events
    const recentEvents = await db
      .select()
      .from(analyticsEvents)
      .orderBy(desc(analyticsEvents.createdAt))
      .limit(20);

    return {
      totalScans: Number(scanCount?.count || 0),
      totalRatings: Number(ratingCount?.count || 0),
      totalUsers: Number(userCount?.count || 0),
      activeUsers24h: Number(activeCount?.count || 0),
      topTequilasByScans: enrichedTequilas,
      topBrandsByEngagement: enrichedBrands,
      recentEvents,
    };
  }

  async getUserAnalytics(userId: number): Promise<{
    totalScans: number;
    totalRatings: number;
    totalPosts: number;
    favoriteType: string | null;
    recentActivity: AnalyticsEvent[];
  }> {
    const [scanCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(scanHistory)
      .where(eq(scanHistory.userId, userId));

    const [ratingCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(tequilaReviews)
      .where(eq(tequilaReviews.userId, userId));

    const [postCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(communityPosts)
      .where(eq(communityPosts.userId, userId));

    // Get favorite type from taste profile
    const profile = await this.getUserTasteProfile(userId);
    const favoriteType = profile?.preferredTypes && (profile.preferredTypes as string[]).length > 0 
      ? (profile.preferredTypes as string[])[0] 
      : null;

    // Recent activity
    const recentActivity = await db
      .select()
      .from(analyticsEvents)
      .where(eq(analyticsEvents.userId, userId))
      .orderBy(desc(analyticsEvents.createdAt))
      .limit(10);

    return {
      totalScans: Number(scanCount?.count || 0),
      totalRatings: Number(ratingCount?.count || 0),
      totalPosts: Number(postCount?.count || 0),
      favoriteType,
      recentActivity,
    };
  }

  // ============================================
  // ENHANCED GAMIFICATION SYSTEM
  // ============================================

  // Calculate XP needed for a given level (exponential curve)
  calculateExponentialLevelXp(level: number): number {
    if (level <= 1) return 0;
    if (level <= 5) return (level - 1) * 100;
    if (level <= 10) return 400 + (level - 5) * 220;
    if (level <= 25) return 1500 + (level - 10) * 550;
    if (level <= 50) return 9750 + (level - 25) * 1600;
    return 49750 + (level - 50) * 3000;
  }

  // Get user's level from their XP
  getUserLevelFromXp(xp: number): number {
    let level = 1;
    while (this.calculateExponentialLevelXp(level + 1) <= xp) {
      level++;
    }
    return level;
  }

  async getActiveWeeklyChallenges(): Promise<WeeklyChallenge[]> {
    const now = new Date();
    return db
      .select()
      .from(weeklyChallenges)
      .where(
        and(
          eq(weeklyChallenges.isActive, true),
          lte(weeklyChallenges.startDate, now),
          gte(weeklyChallenges.endDate, now)
        )
      );
  }

  async getUserChallengeProgress(userId: number): Promise<(UserChallengeProgress & { challenge: WeeklyChallenge })[]> {
    const challenges = await this.getActiveWeeklyChallenges();
    const results: (UserChallengeProgress & { challenge: WeeklyChallenge })[] = [];

    for (const challenge of challenges) {
      const [progress] = await db
        .select()
        .from(userChallengeProgress)
        .where(
          and(
            eq(userChallengeProgress.userId, userId),
            eq(userChallengeProgress.challengeId, challenge.id)
          )
        );

      if (progress) {
        results.push({ ...progress, challenge });
      } else {
        // Create progress entry if doesn't exist
        const [newProgress] = await db
          .insert(userChallengeProgress)
          .values({ userId, challengeId: challenge.id, progress: 0 })
          .returning();
        results.push({ ...newProgress, challenge });
      }
    }

    return results;
  }

  async updateChallengeProgress(userId: number, challengeType: string, targetValue?: string): Promise<void> {
    const challenges = await this.getActiveWeeklyChallenges();
    
    for (const challenge of challenges) {
      if (challenge.challengeType !== challengeType) continue;
      if (challenge.targetValue && targetValue && 
          !targetValue.toLowerCase().includes(challenge.targetValue.toLowerCase())) continue;

      // Get or create progress
      let [progress] = await db
        .select()
        .from(userChallengeProgress)
        .where(
          and(
            eq(userChallengeProgress.userId, userId),
            eq(userChallengeProgress.challengeId, challenge.id)
          )
        );

      if (!progress) {
        [progress] = await db
          .insert(userChallengeProgress)
          .values({ userId, challengeId: challenge.id, progress: 0 })
          .returning();
      }

      if (progress.completed) continue;

      const newProgress = progress.progress + 1;
      const completed = newProgress >= challenge.requirement;

      await db
        .update(userChallengeProgress)
        .set({
          progress: newProgress,
          completed,
          completedAt: completed ? new Date() : null,
        })
        .where(eq(userChallengeProgress.id, progress.id));

      // Award XP if completed
      if (completed && !progress.xpAwarded) {
        await this.addXpWithMultiplier(userId, challenge.xpReward, 'challenge_complete');
        await db
          .update(userChallengeProgress)
          .set({ xpAwarded: true })
          .where(eq(userChallengeProgress.id, progress.id));
      }
    }
  }

  async getLevelUnlocks(): Promise<LevelUnlock[]> {
    return db.select().from(levelUnlocks).orderBy(levelUnlocks.level);
  }

  async getUserUnlocks(userId: number): Promise<(UserUnlock & { unlock: LevelUnlock })[]> {
    const unlocks = await db
      .select()
      .from(userUnlocks)
      .innerJoin(levelUnlocks, eq(userUnlocks.levelUnlockId, levelUnlocks.id))
      .where(eq(userUnlocks.userId, userId));

    return unlocks.map(row => ({
      ...row.user_unlocks,
      unlock: row.level_unlocks,
    }));
  }

  async checkAndAwardLevelUnlocks(userId: number, level: number): Promise<LevelUnlock[]> {
    const allUnlocks = await this.getLevelUnlocks();
    const newUnlocks: LevelUnlock[] = [];

    for (const unlock of allUnlocks) {
      if (unlock.level > level) continue;

      // Check if already unlocked
      const [existing] = await db
        .select()
        .from(userUnlocks)
        .where(
          and(
            eq(userUnlocks.userId, userId),
            eq(userUnlocks.levelUnlockId, unlock.id)
          )
        );

      if (!existing) {
        await db.insert(userUnlocks).values({
          userId,
          levelUnlockId: unlock.id,
        });
        newUnlocks.push(unlock);
      }
    }

    return newUnlocks;
  }

  async getActiveXpMultiplier(): Promise<number> {
    const now = new Date();
    const [event] = await db
      .select()
      .from(xpMultiplierEvents)
      .where(
        and(
          eq(xpMultiplierEvents.isActive, true),
          lte(xpMultiplierEvents.startDate, now),
          gte(xpMultiplierEvents.endDate, now)
        )
      )
      .orderBy(desc(xpMultiplierEvents.multiplier))
      .limit(1);

    return event?.multiplier || 1.0;
  }

  async addXpWithMultiplier(userId: number, baseXp: number, source: string): Promise<{ xpAwarded: number; multiplier: number; newLevel: number; leveledUp: boolean }> {
    const user = await this.getUser(userId);
    if (!user) throw new Error('User not found');

    const multiplier = await this.getActiveXpMultiplier();
    
    // Add streak multiplier
    let streakMultiplier = 1.0;
    if (user.streakDays >= 30) streakMultiplier = 1.5;
    else if (user.streakDays >= 14) streakMultiplier = 1.25;
    else if (user.streakDays >= 7) streakMultiplier = 1.1;

    const totalMultiplier = multiplier * streakMultiplier;
    const xpAwarded = Math.round(baseXp * totalMultiplier);
    
    const oldLevel = this.getUserLevelFromXp(user.xp);
    const newXp = user.xp + xpAwarded;
    const newLevel = this.getUserLevelFromXp(newXp);
    const leveledUp = newLevel > oldLevel;

    await db
      .update(users)
      .set({ xp: newXp, level: newLevel })
      .where(eq(users.id, userId));

    // Award level unlocks if leveled up
    if (leveledUp) {
      await this.checkAndAwardLevelUnlocks(userId, newLevel);
      
      // Award streak freeze at level milestones (every 7 days streak)
      if (user.streakDays > 0 && user.streakDays % 7 === 0) {
        await this.awardStreakFreeze(userId);
      }
    }

    return { xpAwarded, multiplier: totalMultiplier, newLevel, leveledUp };
  }

  async getUserStreakFreeze(userId: number): Promise<StreakFreeze | null> {
    const [freeze] = await db
      .select()
      .from(streakFreezes)
      .where(eq(streakFreezes.userId, userId));
    return freeze || null;
  }

  async useStreakFreeze(userId: number): Promise<boolean> {
    const freeze = await this.getUserStreakFreeze(userId);
    if (!freeze || freeze.quantity <= 0) return false;

    await db
      .update(streakFreezes)
      .set({
        quantity: freeze.quantity - 1,
        lastUsed: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(streakFreezes.id, freeze.id));

    return true;
  }

  async awardStreakFreeze(userId: number): Promise<void> {
    const existing = await this.getUserStreakFreeze(userId);
    
    if (existing) {
      await db
        .update(streakFreezes)
        .set({
          quantity: existing.quantity + 1,
          lastEarned: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(streakFreezes.id, existing.id));
    } else {
      await db.insert(streakFreezes).values({
        userId,
        quantity: 1,
        lastEarned: new Date(),
      });
    }
  }

  async getPassportStamps(userId: number): Promise<PassportStamp[]> {
    return db
      .select()
      .from(passportStamps)
      .where(eq(passportStamps.userId, userId))
      .orderBy(desc(passportStamps.earnedAt));
  }

  async awardPassportStamp(userId: number, region: string, stampType: string, stampName: string): Promise<PassportStamp> {
    // Check if stamp exists
    const [existing] = await db
      .select()
      .from(passportStamps)
      .where(
        and(
          eq(passportStamps.userId, userId),
          eq(passportStamps.region, region),
          eq(passportStamps.stampType, stampType)
        )
      );

    if (existing) {
      // Update exploration count
      const [updated] = await db
        .update(passportStamps)
        .set({ tequilasExplored: existing.tequilasExplored + 1 })
        .where(eq(passportStamps.id, existing.id))
        .returning();
      return updated;
    }

    // Create new stamp
    const [stamp] = await db
      .insert(passportStamps)
      .values({
        userId,
        region,
        stampType,
        stampName,
        stampIcon: this.getRegionIcon(region),
      })
      .returning();

    // Award XP for new stamp
    await this.addXpWithMultiplier(userId, 50, 'passport_stamp');

    return stamp;
  }

  private getRegionIcon(region: string): string {
    const icons: Record<string, string> = {
      'jalisco': '🌵',
      'los altos': '⛰️',
      'los valles': '🌄',
      'guanajuato': '🏛️',
      'michoacan': '🦋',
      'nayarit': '🌴',
      'tamaulipas': '🌾',
    };
    return icons[region.toLowerCase()] || '📍';
  }

  async getLeaderboard(type: 'weekly' | 'monthly' | 'alltime', limit: number = 10): Promise<LeaderboardSnapshot[]> {
    // For real-time leaderboard, calculate from users
    const topUsers = await db
      .select({
        id: users.id,
        username: users.username,
        avatar: users.avatar,
        xp: users.xp,
        level: users.level,
      })
      .from(users)
      .orderBy(desc(users.xp))
      .limit(limit);

    return topUsers.map((user, index) => ({
      id: index + 1,
      leaderboardType: type,
      userId: user.id,
      rank: index + 1,
      score: user.xp,
      username: user.username,
      avatar: user.avatar,
      level: user.level,
      snapshotDate: new Date(),
    }));
  }

  // ============================================
  // ADMIN DASHBOARD METHODS
  // ============================================

  async getAdminStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    const ct = sql<number>`count(*)`;

    const [
      totalUsersResult,
      totalTequilasResult,
      totalBrandsResult,
      totalVenuesResult,
      activeVenuesResult,
      totalTransactionsResult,
      pendingTransactionsResult,
      totalPostsResult,
      totalCommentsResult,
      totalEventsResult,
      totalMasterclassesResult,
      totalLiveStreamsResult,
      activeLiveStreamsResult,
      totalAffiliatesResult,
      pendingReportsResult,
      totalScansResult,
      totalDistilleriesResult,
      totalSellersResult,
      pendingSellerApprovalsResult,
      activeSellersResult,
      activeSubscriptionsResult,
      totalStoriesResult,
      totalNotificationsResult,
      activeBansResult,
      totalViolationsResult,
    ] = await Promise.all([
      db.select({ count: ct }).from(users),
      db.select({ count: ct }).from(tequilas),
      db.select({ count: ct }).from(brands),
      db.select({ count: ct }).from(venues),
      db.select({ count: ct }).from(venues).where(eq(venues.isActive, true)),
      db.select({ count: ct }).from(shotGifts),
      db.select({ count: ct }).from(shotGifts).where(eq(shotGifts.status, 'pending')),
      db.select({ count: ct }).from(communityPosts),
      db.select({ count: ct }).from(postComments),
      db.select({ count: ct }).from(events),
      db.select({ count: ct }).from(masterclasses),
      db.select({ count: ct }).from(liveStreams),
      db.select({ count: ct }).from(liveStreams).where(eq(liveStreams.status, 'live')),
      db.select({ count: ct }).from(affiliates),
      db.select({ count: ct }).from(contentReports).where(eq(contentReports.status, 'pending')),
      db.select({ count: ct }).from(scanHistory),
      db.select({ count: ct }).from(distilleries),
      db.select({ count: ct }).from(liveShoppingSellers),
      db.select({ count: ct }).from(liveShoppingSellers).where(eq(liveShoppingSellers.status, 'pending')),
      db.select({ count: ct }).from(liveShoppingSellers).where(eq(liveShoppingSellers.status, 'approved')),
      db.select({ count: ct }).from(appSubscriptions).where(eq(appSubscriptions.status, 'active')),
      db.select({ count: ct }).from(stories),
      db.select({ count: ct }).from(inAppNotifications),
      db.select({ count: ct }).from(userBans).where(eq(userBans.isActive, true)),
      db.select({ count: ct }).from(contentViolations),
    ]);

    const [revenueResult, monthlyRevenueResult, liveShoppingRevenueResult, liveShoppingOrdersResult, newUsersTodayResult, newUsersWeekResult, newUsersMonthResult] = await Promise.all([
      db.select({ total: sql<string>`COALESCE(SUM(CAST(platform_fee AS DECIMAL)), 0)` }).from(shotGifts).where(eq(shotGifts.status, 'redeemed')),
      db.select({ total: sql<string>`COALESCE(SUM(CAST(platform_fee AS DECIMAL)), 0)` }).from(shotGifts).where(and(eq(shotGifts.status, 'redeemed'), gte(shotGifts.createdAt, monthStart))),
      db.select({ total: sql<string>`COALESCE(SUM(platform_fee), 0)` }).from(liveShoppingOrders).where(eq(liveShoppingOrders.status, 'paid')),
      db.select({ count: ct }).from(liveShoppingOrders),
      db.select({ count: ct }).from(scanHistory).where(gte(scanHistory.createdAt, today)),
      db.select({ count: ct }).from(scanHistory).where(gte(scanHistory.createdAt, weekAgo)),
      db.select({ count: ct }).from(scanHistory).where(gte(scanHistory.createdAt, monthStart)),
    ]);

    const adRevenueResult = await db.select({
      total: sql<string>`COALESCE(SUM(spent), 0)`,
    }).from(adAnalytics);

    return {
      totalUsers: totalUsersResult[0]?.count || 0,
      newUsersToday: newUsersTodayResult[0]?.count || 0,
      newUsersWeek: newUsersWeekResult[0]?.count || 0,
      newUsersMonth: newUsersMonthResult[0]?.count || 0,
      totalTequilas: totalTequilasResult[0]?.count || 0,
      totalBrands: totalBrandsResult[0]?.count || 0,
      totalVenues: totalVenuesResult[0]?.count || 0,
      activeVenues: activeVenuesResult[0]?.count || 0,
      totalTransactions: totalTransactionsResult[0]?.count || 0,
      pendingTransactions: pendingTransactionsResult[0]?.count || 0,
      totalRevenue: parseFloat(revenueResult[0]?.total || '0'),
      monthlyRevenue: parseFloat(monthlyRevenueResult[0]?.total || '0'),
      totalAdRevenue: parseFloat(adRevenueResult[0]?.total || '0'),
      monthlyAdRevenue: 0,
      totalPosts: totalPostsResult[0]?.count || 0,
      totalComments: totalCommentsResult[0]?.count || 0,
      totalEvents: totalEventsResult[0]?.count || 0,
      totalMasterclasses: totalMasterclassesResult[0]?.count || 0,
      totalLiveStreams: totalLiveStreamsResult[0]?.count || 0,
      activeLiveStreams: activeLiveStreamsResult[0]?.count || 0,
      totalAffiliates: totalAffiliatesResult[0]?.count || 0,
      pendingReports: pendingReportsResult[0]?.count || 0,
      totalScans: totalScansResult[0]?.count || 0,
      totalDistilleries: totalDistilleriesResult[0]?.count || 0,
      totalSellers: totalSellersResult[0]?.count || 0,
      pendingSellerApprovals: pendingSellerApprovalsResult[0]?.count || 0,
      activeSellers: activeSellersResult[0]?.count || 0,
      liveShoppingRevenue: parseFloat(liveShoppingRevenueResult[0]?.total || '0'),
      liveShoppingOrders: liveShoppingOrdersResult[0]?.count || 0,
      activeSubscriptions: activeSubscriptionsResult[0]?.count || 0,
      totalStories: totalStoriesResult[0]?.count || 0,
      totalNotifications: totalNotificationsResult[0]?.count || 0,
      activeBans: activeBansResult[0]?.count || 0,
      totalViolations: totalViolationsResult[0]?.count || 0,
    };
  }

  async getAdminUsers(page: number, limit: number, search?: string, tier?: string): Promise<{ users: User[]; total: number }> {
    let query = db.select().from(users);
    let countQuery = db.select({ count: sql<number>`count(*)` }).from(users);

    if (search) {
      query = query.where(ilike(users.username, `%${search}%`)) as any;
      countQuery = countQuery.where(ilike(users.username, `%${search}%`)) as any;
    }

    if (tier) {
      query = query.where(eq(users.subscriptionTier, tier)) as any;
      countQuery = countQuery.where(eq(users.subscriptionTier, tier)) as any;
    }

    const offset = (page - 1) * limit;
    const result = await query.limit(limit).offset(offset);
    const totalResult = await countQuery;

    return {
      users: result,
      total: totalResult[0]?.count || 0,
    };
  }

  async getAdminTransactions(page: number, limit: number, status?: string): Promise<{ transactions: ShotGift[]; total: number }> {
    let query = db.select().from(shotGifts);
    let countQuery = db.select({ count: sql<number>`count(*)` }).from(shotGifts);

    if (status) {
      query = query.where(eq(shotGifts.status, status)) as any;
      countQuery = countQuery.where(eq(shotGifts.status, status)) as any;
    }

    const offset = (page - 1) * limit;
    const result = await query.orderBy(desc(shotGifts.createdAt)).limit(limit).offset(offset);
    const totalResult = await countQuery;

    return {
      transactions: result,
      total: totalResult[0]?.count || 0,
    };
  }

  async getAdminVenues(page: number, limit: number, status?: string): Promise<{ venues: Venue[]; total: number }> {
    let query = db.select().from(venues);
    let countQuery = db.select({ count: sql<number>`count(*)` }).from(venues);

    if (status === 'active') {
      query = query.where(eq(venues.isActive, true)) as any;
      countQuery = countQuery.where(eq(venues.isActive, true)) as any;
    } else if (status === 'inactive') {
      query = query.where(eq(venues.isActive, false)) as any;
      countQuery = countQuery.where(eq(venues.isActive, false)) as any;
    }

    const offset = (page - 1) * limit;
    const result = await query.limit(limit).offset(offset);
    const totalResult = await countQuery;

    return {
      venues: result,
      total: totalResult[0]?.count || 0,
    };
  }

  async updateVenue(id: number, data: Partial<InsertVenue>): Promise<Venue> {
    const [venue] = await db.update(venues).set(data).where(eq(venues.id, id)).returning();
    return venue;
  }

  async updateTequila(id: number, data: Partial<InsertTequila>): Promise<Tequila> {
    const [tequila] = await db.update(tequilas).set(data).where(eq(tequilas.id, id)).returning();
    return tequila;
  }

  async deleteTequila(id: number): Promise<void> {
    await db.delete(tequilas).where(eq(tequilas.id, id));
  }

  async updateBrand(id: number, data: Partial<InsertBrand>): Promise<Brand> {
    const [brand] = await db.update(brands).set(data).where(eq(brands.id, id)).returning();
    return brand;
  }

  // Ad Placements
  async getAdPlacements(): Promise<AdPlacement[]> {
    return await db.select().from(adPlacements).orderBy(adPlacements.position);
  }

  async createAdPlacement(placement: InsertAdPlacement): Promise<AdPlacement> {
    const [result] = await db.insert(adPlacements).values(placement).returning();
    return result;
  }

  async updateAdPlacement(id: number, data: Partial<InsertAdPlacement>): Promise<AdPlacement> {
    const [result] = await db.update(adPlacements).set(data).where(eq(adPlacements.id, id)).returning();
    return result;
  }

  async getAdSlotBookings(status?: string): Promise<(AdSlotBooking & { placement?: AdPlacement; tequila?: Tequila; brand?: Brand })[]> {
    let query = db.select().from(adSlotBookings);
    if (status) {
      query = query.where(eq(adSlotBookings.status, status)) as any;
    }
    const bookings = await query.orderBy(desc(adSlotBookings.createdAt));
    
    // Enrich with related data
    const enriched = await Promise.all(bookings.map(async (booking) => {
      let placement, tequila, brand;
      if (booking.placementId) {
        [placement] = await db.select().from(adPlacements).where(eq(adPlacements.id, booking.placementId));
      }
      if (booking.tequilaId) {
        [tequila] = await db.select().from(tequilas).where(eq(tequilas.id, booking.tequilaId));
      }
      if (booking.brandId) {
        [brand] = await db.select().from(brands).where(eq(brands.id, booking.brandId));
      }
      return { ...booking, placement, tequila, brand };
    }));
    
    return enriched;
  }

  async createAdSlotBooking(booking: InsertAdSlotBooking): Promise<AdSlotBooking> {
    const [result] = await db.insert(adSlotBookings).values(booking).returning();
    return result;
  }

  async updateAdSlotBooking(id: number, data: Partial<InsertAdSlotBooking>): Promise<AdSlotBooking> {
    const [result] = await db.update(adSlotBookings).set(data).where(eq(adSlotBookings.id, id)).returning();
    return result;
  }

  // Venue Payouts
  async getVenuePayouts(venueId?: number, status?: string): Promise<VenuePayout[]> {
    let query = db.select().from(venuePayouts);
    if (venueId) {
      query = query.where(eq(venuePayouts.venueId, venueId)) as any;
    }
    if (status) {
      query = query.where(eq(venuePayouts.status, status)) as any;
    }
    return await query.orderBy(desc(venuePayouts.createdAt));
  }

  async getVenuePayout(id: number): Promise<VenuePayout | undefined> {
    const [result] = await db.select().from(venuePayouts).where(eq(venuePayouts.id, id)).limit(1);
    return result;
  }

  async createVenuePayout(payout: InsertVenuePayout): Promise<VenuePayout> {
    const [result] = await db.insert(venuePayouts).values(payout).returning();
    return result;
  }

  async updateVenuePayout(id: number, data: Partial<InsertVenuePayout>): Promise<VenuePayout> {
    const [result] = await db.update(venuePayouts).set(data).where(eq(venuePayouts.id, id)).returning();
    return result;
  }

  // App Metrics
  async getAppMetrics(days: number): Promise<AppMetric[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    return await db.select().from(appMetrics)
      .where(gte(appMetrics.metricDate, startDate.toISOString().split('T')[0]))
      .orderBy(desc(appMetrics.metricDate));
  }

  // Shot Gift Management
  async updateShotGift(id: number, data: Partial<ShotGift>): Promise<ShotGift> {
    const [result] = await db.update(shotGifts).set(data).where(eq(shotGifts.id, id)).returning();
    return result;
  }

  async getSentShots(userId: number): Promise<ShotGift[]> {
    return await db.select().from(shotGifts)
      .where(eq(shotGifts.senderId, userId))
      .orderBy(desc(shotGifts.createdAt));
  }

  async getReceivedShots(userId: number): Promise<ShotGift[]> {
    return await db.select().from(shotGifts)
      .where(eq(shotGifts.recipientId, userId))
      .orderBy(desc(shotGifts.createdAt));
  }

  async getShotByRedemptionCode(code: string): Promise<ShotGift | undefined> {
    const [result] = await db.select().from(shotGifts).where(eq(shotGifts.redemptionCode, code));
    return result;
  }

  // Venue Portal
  async authenticateVenueUser(email: string, password: string): Promise<VenueUser | null> {
    const [user] = await db.select().from(venueUsers)
      .where(and(eq(venueUsers.email, email), eq(venueUsers.password, password)));
    return user || null;
  }

  async getVenueDashboard(venueId: number): Promise<{
    pendingShots: number;
    todayRedemptions: number;
    weeklyRevenue: number;
    pendingPayout: number;
  }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);

    const [pendingResult] = await db.select({ count: sql<number>`count(*)` })
      .from(shotGifts)
      .where(and(eq(shotGifts.venueId, venueId), eq(shotGifts.status, 'paid')));

    const [todayResult] = await db.select({ count: sql<number>`count(*)` })
      .from(shotGifts)
      .where(and(
        eq(shotGifts.venueId, venueId),
        eq(shotGifts.status, 'redeemed'),
        gte(shotGifts.redeemedAt, today)
      ));

    const [weeklyResult] = await db.select({
      total: sql<string>`COALESCE(SUM(CAST(venue_payout AS DECIMAL)), 0)`,
    }).from(shotGifts).where(and(
      eq(shotGifts.venueId, venueId),
      eq(shotGifts.status, 'redeemed'),
      gte(shotGifts.redeemedAt, weekAgo)
    ));

    const [pendingPayoutResult] = await db.select({
      total: sql<string>`COALESCE(SUM(CAST(venue_payout AS DECIMAL)), 0)`,
    }).from(shotGifts).where(and(
      eq(shotGifts.venueId, venueId),
      eq(shotGifts.status, 'redeemed')
    ));

    return {
      pendingShots: pendingResult?.count || 0,
      todayRedemptions: todayResult?.count || 0,
      weeklyRevenue: parseFloat(weeklyResult?.total || '0'),
      pendingPayout: parseFloat(pendingPayoutResult?.total || '0'),
    };
  }

  async getVenueRedemptions(venueId: number, page: number, limit: number): Promise<{ redemptions: ShotGift[]; total: number }> {
    const offset = (page - 1) * limit;
    const result = await db.select().from(shotGifts)
      .where(eq(shotGifts.venueId, venueId))
      .orderBy(desc(shotGifts.createdAt))
      .limit(limit)
      .offset(offset);

    const [totalResult] = await db.select({ count: sql<number>`count(*)` })
      .from(shotGifts)
      .where(eq(shotGifts.venueId, venueId));

    return {
      redemptions: result,
      total: totalResult?.count || 0,
    };
  }

  // Close Friends - using in-memory storage for now
  private closeFriends: Map<number, Set<number>> = new Map();

  async getCloseFriends(userId: number): Promise<User[]> {
    const friendIds = this.closeFriends.get(userId) || new Set();
    if (friendIds.size === 0) return [];
    const friendsList: User[] = [];
    for (const friendId of friendIds) {
      const [user] = await db.select().from(users).where(eq(users.id, friendId));
      if (user) friendsList.push(user);
    }
    return friendsList;
  }

  async addCloseFriend(userId: number, friendId: number): Promise<void> {
    if (!this.closeFriends.has(userId)) {
      this.closeFriends.set(userId, new Set());
    }
    this.closeFriends.get(userId)!.add(friendId);
  }

  async removeCloseFriend(userId: number, friendId: number): Promise<void> {
    this.closeFriends.get(userId)?.delete(friendId);
  }

  // Story Drafts - in-memory storage
  private storyDrafts: Map<number, any[]> = new Map();
  private draftIdCounter = 1;

  async getStoryDrafts(userId: number): Promise<any[]> {
    return this.storyDrafts.get(userId) || [];
  }

  async createStoryDraft(draft: any): Promise<any> {
    const id = this.draftIdCounter++;
    const newDraft = { ...draft, id, createdAt: new Date().toISOString() };
    const userDrafts = this.storyDrafts.get(draft.userId) || [];
    userDrafts.push(newDraft);
    this.storyDrafts.set(draft.userId, userDrafts);
    return newDraft;
  }

  async updateStoryDraft(id: number, updates: any): Promise<any> {
    for (const [userId, drafts] of this.storyDrafts.entries()) {
      const draftIndex = drafts.findIndex(d => d.id === id);
      if (draftIndex !== -1) {
        drafts[draftIndex] = { ...drafts[draftIndex], ...updates };
        return drafts[draftIndex];
      }
    }
    throw new Error('Draft not found');
  }

  async deleteStoryDraft(id: number): Promise<void> {
    for (const [userId, drafts] of this.storyDrafts.entries()) {
      const filtered = drafts.filter(d => d.id !== id);
      this.storyDrafts.set(userId, filtered);
    }
  }

  // Scheduled Stories - in-memory storage
  private scheduledStories: Map<number, any[]> = new Map();
  private scheduledIdCounter = 1;

  async getScheduledStories(userId: number): Promise<any[]> {
    return (this.scheduledStories.get(userId) || []).filter(s => s.status === 'scheduled');
  }

  async createScheduledStory(scheduled: any): Promise<any> {
    const id = this.scheduledIdCounter++;
    const newScheduled = { ...scheduled, id, status: 'scheduled', createdAt: new Date().toISOString() };
    const userScheduled = this.scheduledStories.get(scheduled.userId) || [];
    userScheduled.push(newScheduled);
    this.scheduledStories.set(scheduled.userId, userScheduled);
    return newScheduled;
  }

  async cancelScheduledStory(id: number): Promise<void> {
    for (const [userId, scheduled] of this.scheduledStories.entries()) {
      const story = scheduled.find(s => s.id === id);
      if (story) {
        story.status = 'cancelled';
        return;
      }
    }
  }

  // Story Archive - returns expired stories
  async getStoryArchive(userId: number): Promise<any[]> {
    const result = await db.select().from(stories)
      .where(and(
        eq(stories.userId, userId),
        lt(stories.expiresAt, new Date())
      ))
      .orderBy(desc(stories.createdAt));
    return result;
  }

  // Music Tracks - sample data
  private musicTracks = [
    { id: 1, name: "La Chona", artist: "Los Tucanes de Tijuana", previewUrl: "/audio/sample.mp3", duration: 30, cover: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=100&h=100&fit=crop", genre: "Regional Mexican", isPopular: true },
    { id: 2, name: "El Rey", artist: "Vicente Fernández", previewUrl: "/audio/sample.mp3", duration: 30, cover: "https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=100&h=100&fit=crop", genre: "Ranchera", isPopular: true },
    { id: 3, name: "Cielito Lindo", artist: "Mariachi Vargas", previewUrl: "/audio/sample.mp3", duration: 30, cover: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=100&h=100&fit=crop", genre: "Traditional", isPopular: true },
    { id: 4, name: "Amor Eterno", artist: "Rocío Dúrcal", previewUrl: "/audio/sample.mp3", duration: 30, cover: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=100&h=100&fit=crop", genre: "Ballad", isPopular: true },
    { id: 5, name: "Tequila", artist: "The Champs", previewUrl: "/audio/sample.mp3", duration: 30, cover: "https://images.unsplash.com/photo-1598653222000-6b7b7a552625?w=100&h=100&fit=crop", genre: "Instrumental", isPopular: true },
    { id: 6, name: "México Lindo y Querido", artist: "Jorge Negrete", previewUrl: "/audio/sample.mp3", duration: 30, cover: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=100&h=100&fit=crop", genre: "Traditional", isPopular: true },
    { id: 7, name: "Paloma Negra", artist: "Chavela Vargas", previewUrl: "/audio/sample.mp3", duration: 30, cover: "https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=100&h=100&fit=crop", genre: "Ranchera", isPopular: false },
    { id: 8, name: "Bésame Mucho", artist: "Consuelo Velázquez", previewUrl: "/audio/sample.mp3", duration: 30, cover: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=100&h=100&fit=crop", genre: "Bolero", isPopular: true },
  ];

  async searchMusicTracks(query: string): Promise<any[]> {
    const loweredQuery = query.toLowerCase();
    return this.musicTracks.filter(track => 
      track.name.toLowerCase().includes(loweredQuery) || 
      track.artist.toLowerCase().includes(loweredQuery) ||
      track.genre.toLowerCase().includes(loweredQuery)
    );
  }

  async getPopularMusicTracks(): Promise<any[]> {
    return this.musicTracks.filter(t => t.isPopular);
  }

  // AR Effects - sample data
  private arEffects = [
    { id: 1, name: "Tequila Glow", previewUrl: "https://images.unsplash.com/photo-1569517282132-25d22f4573e6?w=100&h=100&fit=crop", category: "face", type: "filter", isPopular: true },
    { id: 2, name: "Agave Crown", previewUrl: "https://images.unsplash.com/photo-1596524430615-b46475ddff6e?w=100&h=100&fit=crop", category: "face", type: "3d", isPopular: true },
    { id: 3, name: "Fiesta Mode", previewUrl: "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=100&h=100&fit=crop", category: "background", type: "animation", isPopular: true },
    { id: 4, name: "Golden Hour", previewUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop", category: "color", type: "filter", isPopular: true },
    { id: 5, name: "Mariachi Hat", previewUrl: "https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=100&h=100&fit=crop", category: "face", type: "3d", isPopular: false },
    { id: 6, name: "Neon Agave", previewUrl: "https://images.unsplash.com/photo-1557683316-973673baf926?w=100&h=100&fit=crop", category: "background", type: "filter", isPopular: true },
    { id: 7, name: "Sparkle Rain", previewUrl: "https://images.unsplash.com/photo-1501612780327-45045538702b?w=100&h=100&fit=crop", category: "overlay", type: "animation", isPopular: true },
    { id: 8, name: "Vintage Film", previewUrl: "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=100&h=100&fit=crop", category: "color", type: "filter", isPopular: true },
  ];

  async getStoryArEffects(category?: string): Promise<any[]> {
    if (category) {
      return this.arEffects.filter(e => e.category === category);
    }
    return this.arEffects;
  }

  // Story Replies Inbox
  private storyReplies: any[] = [];
  private replyIdCounter = 1;

  async getStoryRepliesInbox(userId: number): Promise<any[]> {
    const userStories = await db.select().from(stories).where(eq(stories.userId, userId));
    const storyIds = userStories.map(s => s.id);
    return this.storyReplies.filter(r => storyIds.includes(r.storyId)).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async markStoryReplyRead(replyId: number): Promise<void> {
    const reply = this.storyReplies.find(r => r.id === replyId);
    if (reply) {
      reply.isRead = true;
    }
  }

  // Profile Analytics Implementation
  async recordProfileView(data: InsertProfileView): Promise<ProfileView> {
    const [view] = await db.insert(profileViews).values(data).returning();
    return view;
  }

  async getProfileViews(userId: number, days: number = 30): Promise<ProfileView[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    return await db.select().from(profileViews)
      .where(and(
        eq(profileViews.viewedUserId, userId),
        gte(profileViews.createdAt, startDate)
      ))
      .orderBy(desc(profileViews.createdAt));
  }

  async getProfileViewCount(userId: number, days: number = 30): Promise<number> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const result = await db.select({ count: sql<number>`count(*)` })
      .from(profileViews)
      .where(and(
        eq(profileViews.viewedUserId, userId),
        gte(profileViews.createdAt, startDate)
      ));
    return Number(result[0]?.count || 0);
  }

  async recordProfileShare(data: InsertProfileShare): Promise<ProfileShare> {
    const [share] = await db.insert(profileShares).values(data).returning();
    return share;
  }

  async getProfileShares(userId: number): Promise<ProfileShare[]> {
    return await db.select().from(profileShares)
      .where(eq(profileShares.userId, userId))
      .orderBy(desc(profileShares.createdAt));
  }

  async incrementShareClickCount(shareId: number): Promise<void> {
    await db.update(profileShares)
      .set({ clickCount: sql`${profileShares.clickCount} + 1` })
      .where(eq(profileShares.id, shareId));
  }

  async createProfileHighlight(data: InsertProfileHighlight): Promise<ProfileHighlight> {
    const [highlight] = await db.insert(profileHighlights).values(data).returning();
    return highlight;
  }

  async getProfileHighlights(userId: number): Promise<ProfileHighlight[]> {
    return await db.select().from(profileHighlights)
      .where(and(
        eq(profileHighlights.userId, userId),
        eq(profileHighlights.isActive, true)
      ))
      .orderBy(profileHighlights.orderIndex);
  }

  async updateProfileHighlight(id: number, data: Partial<InsertProfileHighlight>): Promise<ProfileHighlight> {
    const [updated] = await db.update(profileHighlights)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(profileHighlights.id, id))
      .returning();
    return updated;
  }

  async deleteProfileHighlight(id: number): Promise<void> {
    await db.update(profileHighlights)
      .set({ isActive: false })
      .where(eq(profileHighlights.id, id));
  }

  async getUserProfileData(userId: number): Promise<UserProfile | undefined> {
    const [profile] = await db.select().from(userProfiles)
      .where(eq(userProfiles.userId, userId));
    return profile;
  }

  async upsertUserProfile(data: InsertUserProfile): Promise<UserProfile> {
    const existing = await this.getUserProfileData(data.userId);
    if (existing) {
      return await this.updateUserProfile(data.userId, data);
    }
    const [profile] = await db.insert(userProfiles).values(data).returning();
    return profile;
  }

  async updateUserProfile(userId: number, data: Partial<InsertUserProfile>): Promise<UserProfile> {
    const [updated] = await db.update(userProfiles)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(userProfiles.userId, userId))
      .returning();
    return updated;
  }

  async getProfileAnalytics(startDate?: Date, endDate?: Date): Promise<ProfileAnalyticsDaily[]> {
    let query = db.select().from(profileAnalyticsDaily);
    
    if (startDate && endDate) {
      query = query.where(and(
        gte(profileAnalyticsDaily.date, startDate.toISOString().split('T')[0]),
        lte(profileAnalyticsDaily.date, endDate.toISOString().split('T')[0])
      )) as any;
    }
    
    return await query.orderBy(desc(profileAnalyticsDaily.date));
  }

  async updateDailyProfileAnalytics(date: Date, metrics: Partial<InsertProfileAnalyticsDaily>): Promise<ProfileAnalyticsDaily> {
    const dateStr = date.toISOString().split('T')[0];
    
    const existing = await db.select().from(profileAnalyticsDaily)
      .where(eq(profileAnalyticsDaily.date, dateStr));
    
    if (existing.length > 0) {
      const [updated] = await db.update(profileAnalyticsDaily)
        .set(metrics)
        .where(eq(profileAnalyticsDaily.date, dateStr))
        .returning();
      return updated;
    }
    
    const [created] = await db.insert(profileAnalyticsDaily)
      .values({ date: dateStr, ...metrics } as any)
      .returning();
    return created;
  }

  async getProfileDashboardStats(): Promise<{
    totalViews: number;
    totalShares: number;
    completedProfiles: number;
    verifiedProfiles: number;
    avgCompletionRate: number;
    topProfiles: { userId: number; username: string; views: number; shares: number }[];
    featureUsage: { feature: string; count: number }[];
    subscriptionDistribution: { tier: string; count: number }[];
  }> {
    // Total views (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const viewsResult = await db.select({ count: sql<number>`count(*)` })
      .from(profileViews)
      .where(gte(profileViews.createdAt, thirtyDaysAgo));
    const totalViews = Number(viewsResult[0]?.count || 0);
    
    // Total shares
    const sharesResult = await db.select({ count: sql<number>`count(*)` })
      .from(profileShares)
      .where(gte(profileShares.createdAt, thirtyDaysAgo));
    const totalShares = Number(sharesResult[0]?.count || 0);
    
    // Profile stats
    const profileStats = await db.select({
      completedCount: sql<number>`count(*) filter (where completion_percentage >= 80)`,
      verifiedCount: sql<number>`count(*) filter (where is_verified = true)`,
      avgCompletion: sql<number>`avg(completion_percentage)`
    }).from(userProfiles);
    
    const completedProfiles = Number(profileStats[0]?.completedCount || 0);
    const verifiedProfiles = Number(profileStats[0]?.verifiedCount || 0);
    const avgCompletionRate = Number(profileStats[0]?.avgCompletion || 0);
    
    // Top profiles by views
    const topProfilesData = await db.select({
      userId: profileViews.viewedUserId,
      views: sql<number>`count(*)`
    })
    .from(profileViews)
    .where(gte(profileViews.createdAt, thirtyDaysAgo))
    .groupBy(profileViews.viewedUserId)
    .orderBy(sql`count(*) desc`)
    .limit(10);
    
    // Get usernames for top profiles
    const topProfiles = await Promise.all(
      topProfilesData.map(async (p) => {
        const [user] = await db.select({ username: users.username })
          .from(users)
          .where(eq(users.id, p.userId));
        
        const shareCount = await db.select({ count: sql<number>`count(*)` })
          .from(profileShares)
          .where(eq(profileShares.userId, p.userId));
        
        return {
          userId: p.userId,
          username: user?.username || 'Unknown',
          views: Number(p.views),
          shares: Number(shareCount[0]?.count || 0)
        };
      })
    );
    
    // Feature usage (share types)
    const shareTypesData = await db.select({
      shareType: profileShares.shareType,
      count: sql<number>`count(*)`
    })
    .from(profileShares)
    .groupBy(profileShares.shareType);
    
    const featureUsage = shareTypesData.map(s => ({
      feature: s.shareType,
      count: Number(s.count)
    }));
    
    // Subscription distribution
    const subscriptionData = await db.select({
      tier: users.subscriptionTier,
      count: sql<number>`count(*)`
    })
    .from(users)
    .groupBy(users.subscriptionTier);
    
    const subscriptionDistribution = subscriptionData.map(s => ({
      tier: s.tier,
      count: Number(s.count)
    }));
    
    return {
      totalViews,
      totalShares,
      completedProfiles,
      verifiedProfiles,
      avgCompletionRate,
      topProfiles,
      featureUsage,
      subscriptionDistribution
    };
  }

  async createShotGiftItems(items: InsertShotGiftItem[]): Promise<ShotGiftItem[]> {
    if (items.length === 0) return [];
    return await db.insert(shotGiftItems).values(items).returning();
  }

  async getShotGiftItems(shotGiftId: number): Promise<ShotGiftItem[]> {
    return await db.select().from(shotGiftItems)
      .where(eq(shotGiftItems.shotGiftId, shotGiftId))
      .orderBy(shotGiftItems.id);
  }

  async createNotification(notification: InsertInAppNotification): Promise<InAppNotification> {
    const [result] = await db.insert(inAppNotifications).values(notification).returning();
    return result;
  }

  async getUserNotifications(userId: number, limit: number = 50): Promise<InAppNotification[]> {
    return await db.select().from(inAppNotifications)
      .where(eq(inAppNotifications.userId, userId))
      .orderBy(desc(inAppNotifications.createdAt))
      .limit(limit);
  }

  async markNotificationRead(id: number): Promise<void> {
    await db.update(inAppNotifications).set({ isRead: true }).where(eq(inAppNotifications.id, id));
  }

  async getUnreadNotificationCount(userId: number): Promise<number> {
    const [result] = await db.select({ count: sql<number>`count(*)` })
      .from(inAppNotifications)
      .where(and(eq(inAppNotifications.userId, userId), eq(inAppNotifications.isRead, false)));
    return result?.count || 0;
  }

  async updateVenueMenuItem(id: number, data: Partial<VenueMenuItem>): Promise<VenueMenuItem> {
    const [result] = await db.update(venueMenuItems).set(data).where(eq(venueMenuItems.id, id)).returning();
    return result;
  }

  async deleteVenueMenuItem(id: number): Promise<void> {
    await db.delete(venueMenuItems).where(eq(venueMenuItems.id, id));
  }

  async searchUsers(query: string, limit: number = 10): Promise<{ id: number; username: string; firstName: string; profileImage: string | null }[]> {
    const results = await db.select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      avatar: users.avatar,
    }).from(users)
      .where(or(
        ilike(users.username, `%${query}%`),
        ilike(users.displayName, `%${query}%`)
      ))
      .limit(limit);
    return results.map(r => ({
      id: r.id,
      username: r.username || '',
      firstName: r.displayName || '',
      profileImage: r.avatar || null,
    }));
  }

  async getShotAnalytics(): Promise<any> {
    const [totals] = await db.select({
      totalOrders: sql<number>`count(*)`,
      totalRevenue: sql<string>`COALESCE(SUM(CAST(amount AS DECIMAL)), 0)`,
      totalPlatformFees: sql<string>`COALESCE(SUM(CAST(platform_fee AS DECIMAL)), 0)`,
      totalVenuePayouts: sql<string>`COALESCE(SUM(CAST(venue_payout AS DECIMAL)), 0)`,
      avgOrderValue: sql<string>`COALESCE(AVG(CAST(amount AS DECIMAL)), 0)`,
    }).from(shotGifts);

    const statusCounts = await db.select({
      status: shotGifts.status,
      count: sql<number>`count(*)`,
    }).from(shotGifts).groupBy(shotGifts.status);

    const statusMap: Record<string, number> = {};
    statusCounts.forEach(s => { statusMap[s.status] = s.count; });

    const topVenuesResult = await db.select({
      venueId: shotGifts.venueId,
      venueName: venues.name,
      orderCount: sql<number>`count(*)`,
      revenue: sql<string>`COALESCE(SUM(CAST(${shotGifts.amount} AS DECIMAL)), 0)`,
    }).from(shotGifts)
      .innerJoin(venues, eq(shotGifts.venueId, venues.id))
      .groupBy(shotGifts.venueId, venues.name)
      .orderBy(sql`count(*) DESC`)
      .limit(10);

    return {
      totalOrders: totals?.totalOrders || 0,
      totalRevenue: parseFloat(totals?.totalRevenue || '0'),
      totalPlatformFees: parseFloat(totals?.totalPlatformFees || '0'),
      totalVenuePayouts: parseFloat(totals?.totalVenuePayouts || '0'),
      pendingOrders: statusMap['pending'] || 0,
      redeemedOrders: statusMap['redeemed'] || 0,
      expiredOrders: statusMap['expired'] || 0,
      refundedOrders: statusMap['refunded'] || 0,
      avgOrderValue: parseFloat(totals?.avgOrderValue || '0'),
      topVenues: topVenuesResult.map(v => ({
        venueId: v.venueId,
        venueName: v.venueName,
        orderCount: v.orderCount,
        revenue: parseFloat(v.revenue || '0'),
      })),
    };
  }

  async refundShotGift(id: number): Promise<ShotGift> {
    const [result] = await db.update(shotGifts)
      .set({ status: 'refunded' })
      .where(eq(shotGifts.id, id))
      .returning();
    return result;
  }

  private claimedRewardsMap: Map<number, string[]> = new Map();

  async claimReward(userId: number, rewardName: string): Promise<void> {
    const existing = this.claimedRewardsMap.get(userId) || [];
    existing.push(rewardName);
    this.claimedRewardsMap.set(userId, existing);
  }

  async getClaimedRewards(userId: number): Promise<string[]> {
    return this.claimedRewardsMap.get(userId) || [];
  }

  async getXpHistory(userId: number): Promise<{ action: string; xp: number; createdAt: string }[]> {
    try {
      const results = await db.execute(
        sql`SELECT action, xp, created_at as "createdAt" FROM xp_history WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT 50`
      );
      if (results.rows && results.rows.length > 0) {
        return results.rows as any[];
      }
    } catch {}
    return [];
  }
}

export const storage = new DatabaseStorage();
