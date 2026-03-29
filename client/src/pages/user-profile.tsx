import MobileLayout from "@/components/mobile-layout";
import MediaFullscreenModal from "@/components/media-fullscreen-modal";
import { ProfileSkeleton } from "@/components/shimmer-skeleton";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ArrowLeft, Play, Grid3X3, Bookmark, MoreHorizontal, Share2, Flag, Ban, Crown, Sparkles, MessageCircle, Send, MapPin, Link as LinkIcon, Trophy, Zap, Flame, Plus, Check, X, Image as ImageIcon, Pin, QrCode, User as UserIcon, AlertCircle, Star, Edit3, UserPlus } from "lucide-react";
import AgaveIcon from "@/components/agave-icon";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useState } from "react";
import { Link, useParams, useLocation } from "wouter";
import { useAppUser } from "@/hooks/use-app-user";
import { motion, AnimatePresence } from "framer-motion";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { useToast } from "@/hooks/use-toast";
import QRCode from "react-qr-code";
import type { CommunityPost, CommunityPostMedia, User } from "@shared/schema";

type UserProfileData = User & {
  postCount: number;
  followerCount: number;
  followingCount: number;
  isFollowing: boolean;
  bio?: string;
  website?: string;
  location?: string;
  displayName?: string;
  firstName?: string;
  isVerified?: boolean;
  favoriteTequila?: string;
  categoryLabel?: string;
  scannedCount?: number;
  reviewCount?: number;
  favoriteCount?: number;
  createdAt?: string;
};

type UserPostWithMedia = CommunityPost & {
  username: string;
  avatar?: string;
  media?: CommunityPostMedia[];
};

type StoryHighlight = {
  id: number;
  name: string;
  coverImage: string;
};

export default function UserProfile() {
  const { username } = useParams<{ username: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'posts' | 'saved' | 'liked'>('posts');
  const [fullscreenPost, setFullscreenPost] = useState<UserPostWithMedia | null>(null);
  const [showOptions, setShowOptions] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [fullscreenMedia, setFullscreenMedia] = useState<{ media: CommunityPostMedia[]; initialIndex: number } | null>(null);
  const [isPostActionSheetOpen, setIsPostActionSheetOpen] = useState(false);
  const [isPostQRCodeModalOpen, setIsPostQRCodeModalOpen] = useState(false);
  const [isAboutAccountModalOpen, setIsAboutAccountModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState("");
  const [editBio, setEditBio] = useState("");

  const { user: appUser, userId: currentUserId } = useAppUser();

  const getTierInfo = (tier: string) => {
    switch (tier) {
      case 'extra_anejo':
        return { name: 'Extra Añejo', color: 'from-amber-600 to-amber-800', icon: Crown };
      case 'anejo':
        return { name: 'Añejo', color: 'from-amber-500 to-amber-700', icon: Crown };
      case 'reposado':
        return { name: 'Reposado', color: 'from-amber-400 to-amber-600', icon: Sparkles };
      case 'pro':
        return { name: 'Pro', color: 'from-purple-500 to-pink-500', icon: Crown };
      case 'premium':
        return { name: 'Premium', color: 'from-blue-500 to-purple-500', icon: Sparkles };
      default:
        return { name: 'Blanco', color: 'from-gray-400 to-gray-500', icon: null };
    }
  };

  const { data: profile, isLoading: profileLoading } = useQuery<UserProfileData>({
    queryKey: [`/api/users/${username}/profile`],
    enabled: !!username,
  });

  const isOwnProfile = !!(currentUserId && profile?.id && currentUserId === profile.id);

  const { data: posts = [], isLoading: postsLoading } = useQuery<UserPostWithMedia[]>({
    queryKey: [`/api/users/${username}/posts`],
    enabled: !!username,
  });

  const followMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', `/api/users/${username}/follow`);
    },
    onMutate: () => {
      hapticSuccess();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/users/${username}/profile`] });
      toast({
        title: profile?.isFollowing ? "Unfollowed" : "Following!",
        description: profile?.isFollowing ? `You unfollowed @${username}` : `You're now following @${username}`,
      });
    },
  });

  const editProfileMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("PATCH", "/api/user/profile", { displayName: editDisplayName, bio: editBio });
    },
    onSuccess: () => {
      setShowEditProfile(false);
      queryClient.invalidateQueries({ queryKey: [`/api/users/${username}/profile`] });
      toast({ title: "Profile updated!" });
    },
  });

  const { data: tasteProfile } = useQuery<any>({
    queryKey: ["/api/user", profile?.id, "taste-profile"],
    queryFn: async () => {
      const res = await fetch(`/api/user/${profile?.id}/taste-profile`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!profile?.id,
  });

  const handleInvite = async () => {
    const shareUrl = window.location.origin;
    const shareData = {
      title: "Join Tequila High Club",
      text: "Join me on Tequila High Club - the ultimate tequila community!",
      url: shareUrl,
    };
    try {
      if (typeof navigator.share === 'function' && navigator.canShare?.(shareData)) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast({ title: "Link copied!", description: "Share it with your friends." });
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        try {
          await navigator.clipboard.writeText(shareUrl);
          toast({ title: "Link copied!", description: "Share it with your friends." });
        } catch {
          toast({ title: "Share this link", description: shareUrl, duration: 8000 });
        }
      }
    }
  };

  const formatCount = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  const { data: activity = [] } = useQuery<any[]>({
    queryKey: [`/api/users/${username}/activity`],
    queryFn: async () => {
      const res = await fetch(`/api/users/${username}/activity`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!username,
  });

  if (profileLoading) {
    return (
      <MobileLayout>
        <main className="pb-20 bg-white min-h-screen">
          <ProfileSkeleton />
        </main>
      </MobileLayout>
    );
  }

  if (!profile) {
    return (
      <MobileLayout>
        <main className="pb-20 bg-white min-h-screen flex items-center justify-center">
          <div className="text-center px-4">
            <h2 className="text-xl font-bold text-gray-900 mb-2">User not found</h2>
            <p className="text-gray-600 mb-4">@{username} doesn't exist</p>
            <Link href="/club">
              <button className="bg-[#e05841] text-white px-6 py-2 rounded-full font-medium">
                Back to Club
              </button>
            </Link>
          </div>
        </main>
      </MobileLayout>
    );
  }

  const tierInfo = getTierInfo(profile.subscriptionTier);

  const getTabPosts = () => {
    switch (activeTab) {
      case 'posts':
        return posts;
      case 'saved':
        return [];
      case 'liked':
        return [];
      default:
        return posts;
    }
  };

  const tabPosts = getTabPosts();

  const openPostFullscreen = (post: UserPostWithMedia) => {
    setFullscreenPost(post);
  };

  return (
    <MobileLayout>
      <main className="pb-20 bg-white dark:bg-gray-900 min-h-screen">
        {/* Profile Header */}
        <header className="sticky top-0 z-20 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center justify-between px-4 py-3">
            <button 
              onClick={() => setLocation('/club')}
              className="p-1"
            >
              <ArrowLeft className="w-6 h-6 text-gray-900 dark:text-white" />
            </button>
            <h1 className="text-base font-semibold text-gray-900 dark:text-white">{username}</h1>
            <Sheet open={showOptions} onOpenChange={setShowOptions}>
              <SheetTrigger asChild>
                <button className="p-1">
                  <MoreHorizontal className="w-6 h-6 text-gray-900 dark:text-white" />
                </button>
              </SheetTrigger>
              <SheetContent side="bottom" className="rounded-t-2xl">
                <div className="space-y-1 py-2">
                  <button 
                    onClick={() => {
                      setIsShareModalOpen(true);
                      setShowOptions(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
                  >
                    <Share2 className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    <span className="text-gray-900 dark:text-white">Share Profile</span>
                  </button>
                  <button 
                    onClick={async () => {
                      try {
                        await apiRequest('POST', '/api/report', {
                          contentType: 'user',
                          contentId: profile?.id,
                          reason: 'inappropriate',
                        });
                        hapticSuccess();
                        toast({ title: "Report submitted", description: "We'll review this profile." });
                      } catch {
                        toast({ title: "Failed to report", variant: "destructive" });
                      }
                      setShowOptions(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
                  >
                    <Flag className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    <span className="text-gray-900 dark:text-white">Report User</span>
                  </button>
                  <button 
                    onClick={async () => {
                      try {
                        if (profile?.id) {
                          await apiRequest('POST', `/api/users/${profile.id}/block`);
                        }
                        hapticSuccess();
                        toast({ title: "User blocked", description: `You won't see posts from @${username}` });
                      } catch {
                        toast({ title: "Failed to block user", variant: "destructive" });
                      }
                      setShowOptions(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
                  >
                    <Ban className="w-5 h-5 text-red-500" />
                    <span className="text-red-500">Block User</span>
                  </button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </header>

        {/* Profile Section */}
        <section className="px-4 pt-4 pb-2">
          {/* Avatar + Stats Row */}
          <div className="flex items-center gap-6 mb-4">
            {/* Avatar with Story Ring */}
            <div className="relative">
              <div className={`w-20 h-20 rounded-full p-[2px] bg-gradient-to-tr ${tierInfo.color}`}>
                <div className="w-full h-full rounded-full bg-white p-[2px]">
                  <img 
                    src={profile.avatar || `https://ui-avatars.com/api/?name=${username}&background=e05841&color=fff&size=80`}
                    alt={`@${username}`}
                    className="w-full h-full rounded-full object-cover"
                  />
                </div>
              </div>
              {/* Tier Badge */}
              {tierInfo.icon && (
                <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-[#e05841] rounded-full flex items-center justify-center border-2 border-white">
                  <tierInfo.icon className="w-3 h-3 text-white" />
                </div>
              )}
            </div>

            {/* Stats */}
            <div className="flex-1 flex justify-around">
              <div className="text-center">
                <div className="text-lg font-bold text-gray-900 dark:text-white">{profile.postCount || posts.length}</div>
                <div className="text-xs text-gray-500">Posts</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-gray-900 dark:text-white">{formatCount(profile.followerCount || 0)}</div>
                <div className="text-xs text-gray-500">Followers</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-gray-900 dark:text-white">{formatCount(profile.followingCount || 0)}</div>
                <div className="text-xs text-gray-500">Following</div>
              </div>
            </div>
          </div>

          {/* Name, Username, Tier Badge */}
          <div className="mb-2">
            <div className="flex items-center gap-2 mb-0.5">
              <h1 className="text-lg font-bold text-gray-900 dark:text-white">
                {profile.displayName || profile.firstName || username}
              </h1>
              {profile.isVerified && (
                <div className="w-4 h-4 bg-[#e05841] rounded-full flex items-center justify-center">
                  <Check className="w-2.5 h-2.5 text-white" />
                </div>
              )}
              {tierInfo.icon && (
                <div className={`flex items-center gap-1 text-xs bg-gradient-to-r ${tierInfo.color} text-white px-2 py-0.5 rounded-full`}>
                  <tierInfo.icon className="w-3 h-3" />
                  <span className="font-medium">{tierInfo.name}</span>
                </div>
              )}
            </div>
            <p className="text-sm text-gray-500">@{username}</p>
            {profile.categoryLabel && (
              <p className="text-sm text-[#e05841] font-medium">{profile.categoryLabel}</p>
            )}
          </div>

          {/* Bio */}
          {profile.bio && (
            <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">{profile.bio}</p>
          )}

          {/* Location, Website, Favorite Tequila */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500 mb-3">
            {profile.favoriteTequila && (
              <span className="flex items-center gap-1">
                <span className="text-[#e05841]">🍾</span> {profile.favoriteTequila}
              </span>
            )}
            {profile.location && (
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> {profile.location}
              </span>
            )}
            {profile.website && (
              <a 
                href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-[#e05841]"
              >
                <LinkIcon className="w-3.5 h-3.5" /> {profile.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
              </a>
            )}
          </div>

          {/* Gamification Stats Row */}
          <div className="flex items-center gap-4 py-2 mb-3">
            <div className="flex items-center gap-1.5">
              <span className="text-[#e05841]">●</span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">{profile.level || 1}</span>
              <span className="text-xs text-gray-500">Level</span>
            </div>
            <div className="text-gray-300">|</div>
            <div className="flex items-center gap-1.5">
              <span className="text-[#e05841]">●</span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">{(profile.xp || 0).toLocaleString()}</span>
              <span className="text-xs text-gray-500">XP</span>
            </div>
            <div className="text-gray-300">|</div>
            <div className="flex items-center gap-1.5">
              <span className="text-[#e05841]">●</span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">{profile.streakDays || 0}</span>
              <span className="text-xs text-gray-500">Streak</span>
            </div>
          </div>

          {/* Collection Stats */}
          <div className="flex items-center gap-2 py-2 px-3 bg-gray-50 dark:bg-gray-800 rounded-lg mb-4">
            <div className="flex items-center gap-1">
              <span className="text-[#e05841]">🍾</span>
              <span className="text-xs text-gray-500">Collection</span>
            </div>
            <div className="flex-1 flex items-center justify-around text-sm">
              <span><strong>{profile.scannedCount || 0}</strong> scanned</span>
              <span><strong>{profile.reviewCount || 0}</strong> reviews</span>
              <span><strong>{profile.favoriteCount || 0}</strong> favorites</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 mb-2">
            {isOwnProfile ? (
              <>
                <motion.button
                  onClick={() => {
                    hapticFeedback('medium');
                    setEditDisplayName(profile.displayName || profile.firstName || username || '');
                    setEditBio(profile.bio || '');
                    setShowEditProfile(true);
                  }}
                  className="flex-1 h-9 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg font-semibold text-sm flex items-center justify-center gap-1.5"
                  whileTap={{ scale: 0.97 }}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit Profile
                </motion.button>
                <motion.button
                  onClick={() => {
                    hapticFeedback('light');
                    handleInvite();
                  }}
                  className="flex-1 h-9 bg-[#e05841] text-white rounded-lg font-semibold text-sm flex items-center justify-center gap-1.5"
                  whileTap={{ scale: 0.97 }}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Invite Friends
                </motion.button>
              </>
            ) : (
              <>
                <motion.button
                  onClick={() => {
                    hapticFeedback('medium');
                    followMutation.mutate();
                  }}
                  disabled={followMutation.isPending}
                  className={`flex-1 h-9 rounded-lg font-semibold text-sm transition-colors flex items-center justify-center ${
                    profile.isFollowing
                      ? 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white'
                      : 'bg-[#e05841] text-white'
                  }`}
                  whileTap={{ scale: 0.97 }}
                >
                  {followMutation.isPending ? '...' : profile.isFollowing ? 'Following' : 'Follow'}
                </motion.button>
                <Link href={`/messages/new?to=${username}`} className="flex-1">
                  <motion.button
                    className="w-full h-9 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg font-semibold text-sm flex items-center justify-center"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => hapticFeedback('light')}
                  >
                    Message
                  </motion.button>
                </Link>
                <Link href={`/send-shot?to=${username}`}>
                  <motion.button
                    className="h-9 w-9 bg-[#e05841] rounded-lg flex items-center justify-center"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => hapticFeedback('light')}
                  >
                    <span className="text-white text-base">🥃</span>
                  </motion.button>
                </Link>
              </>
            )}
          </div>

          {isOwnProfile && (
            <div className="flex gap-2 mt-2">
              <Link href="/affiliate" className="flex-1">
                <div className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg border border-amber-200 dark:border-amber-700">
                  <LinkIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span className="text-xs font-medium text-amber-700 dark:text-amber-300">Affiliate Program</span>
                </div>
              </Link>
              <Link href="/seller-dashboard" className="flex-1">
                <div className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-red-50 to-pink-50 dark:from-red-900/20 dark:to-pink-900/20 rounded-lg border border-red-200 dark:border-red-700">
                  <Play className="w-4 h-4 text-red-600 dark:text-red-400" />
                  <span className="text-xs font-medium text-red-700 dark:text-red-300">Live Shopping</span>
                </div>
              </Link>
            </div>
          )}
        </section>

        {tasteProfile && (tasteProfile.favoriteTypes?.length > 0 || tasteProfile.preferredFlavors?.length > 0) && (
          <section className="px-4 py-3 border-t border-gray-100 dark:border-gray-800">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Taste Profile</h3>
            <div className="flex flex-wrap gap-2">
              {(tasteProfile.favoriteTypes || []).map((type: string) => (
                <span key={type} className="px-3 py-1.5 bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 text-xs font-medium rounded-full border border-amber-200 dark:border-amber-700">
                  🍾 {type}
                </span>
              ))}
              {(tasteProfile.preferredFlavors || []).map((flavor: string) => (
                <span key={flavor} className="px-3 py-1.5 bg-[#e05841]/10 text-[#e05841] text-xs font-medium rounded-full border border-[#e05841]/20">
                  ✨ {flavor}
                </span>
              ))}
            </div>
          </section>
        )}

        {activity.length > 0 && (
          <section className="px-4 py-3 border-t border-gray-100 dark:border-gray-800">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Recent Activity</h3>
            <div className="space-y-2">
              {activity.slice(0, 5).map((item: any, i: number) => (
                <div key={`${item.type}-${item.id}-${i}`} className="flex items-center gap-3 py-1.5">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    item.type === 'review' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'
                  }`}>
                    {item.type === 'review' ? <Star className="w-4 h-4" /> : <MessageCircle className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900 dark:text-white truncate">
                      {item.type === 'review' 
                        ? `Rated ${item.tequila_name} — ${item.total_rating}/100`
                        : (item.content?.slice(0, 60) || 'Shared a post')}
                    </p>
                    <p className="text-xs text-gray-400">
                      {item.created_at ? new Date(item.created_at).toLocaleDateString() : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Content Tabs */}
        <section className="border-t border-gray-100 dark:border-gray-800">
          <div className="flex">
            <button
              onClick={() => setActiveTab('posts')}
              className={`flex-1 py-3 flex justify-center border-b-2 transition-colors ${
                activeTab === 'posts'
                  ? 'border-[#e05841] text-[#e05841]'
                  : 'border-transparent text-gray-400'
              }`}
            >
              <Grid3X3 className="w-6 h-6" />
            </button>
            <button
              onClick={() => setActiveTab('saved')}
              className={`flex-1 py-3 flex justify-center border-b-2 transition-colors ${
                activeTab === 'saved'
                  ? 'border-[#e05841] text-[#e05841]'
                  : 'border-transparent text-gray-400'
              }`}
            >
              <Bookmark className="w-6 h-6" />
            </button>
            <button
              onClick={() => setActiveTab('liked')}
              className={`flex-1 py-3 flex justify-center border-b-2 transition-colors ${
                activeTab === 'liked'
                  ? 'border-[#e05841] text-[#e05841]'
                  : 'border-transparent text-gray-400'
              }`}
            >
              <AgaveIcon className="w-6 h-6" />
            </button>
          </div>
        </section>

        {/* Posts Grid - 4:5 Aspect Ratio */}
        <section>
          {postsLoading ? (
            <div className="grid grid-cols-3 gap-0.5">
              {[...Array(9)].map((_, i) => (
                <div key={i} className="aspect-[4/5] bg-gray-100 dark:bg-gray-800 animate-pulse" />
              ))}
            </div>
          ) : tabPosts.length > 0 ? (
            <div className="grid grid-cols-3 gap-0.5">
              {tabPosts.map((post) => {
                const thumbnail = post.media?.[0]?.mediaUrl || post.imageUrl || '';
                const isVideo = post.media?.[0]?.mediaType === 'video' || post.imageUrl?.match(/\.(mp4|mov|webm)$/i);
                const hasMultiple = (post.media?.length || 0) > 1;
                const isPinned = (post as any).isPinned;
                
                return (
                  <motion.div
                    key={post.id}
                    className="aspect-[4/5] relative cursor-pointer group"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => openPostFullscreen(post)}
                  >
                    {isVideo ? (
                      <video
                        src={post.imageUrl || thumbnail}
                        className="w-full h-full object-cover"
                        muted
                      />
                    ) : (
                      <img 
                        src={thumbnail}
                        alt=""
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400&h=500&fit=crop';
                        }}
                      />
                    )}
                    
                    {/* Pinned indicator - top left */}
                    {isPinned && (
                      <div className="absolute top-2 left-2">
                        <Pin className="w-4 h-4 text-white drop-shadow-lg" />
                      </div>
                    )}
                    
                    {/* Type indicator - top right */}
                    <div className="absolute top-2 right-2">
                      {isVideo ? (
                        <Play className="w-4 h-4 text-white drop-shadow-lg" fill="white" />
                      ) : hasMultiple ? (
                        <svg viewBox="0 0 24 24" className="w-4 h-4 text-white drop-shadow-lg" fill="currentColor">
                          <path d="M4 6h12a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2zm0 2v12h12V8H4zm16-6v14h-2V4H6V2h14a2 2 0 012 2z" />
                        </svg>
                      ) : (
                        <ImageIcon className="w-4 h-4 text-white drop-shadow-lg" />
                      )}
                    </div>
                    
                    {/* Hover overlay with stats */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                      <div className="flex items-center gap-1 text-white">
                        <AgaveIcon filled className="w-5 h-5" />
                        <span className="font-semibold">{post.likes || 0}</span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="py-16 text-center">
              {activeTab === 'posts' && (
                <>
                  <Grid3X3 className="w-16 h-16 mx-auto text-gray-200 mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-1">No Posts Yet</h3>
                  <p className="text-gray-500 text-sm">When {username} shares photos, you'll see them here.</p>
                </>
              )}
              {activeTab === 'saved' && (
                <>
                  <Bookmark className="w-16 h-16 mx-auto text-gray-200 mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-1">No Saved Posts</h3>
                  <p className="text-gray-500 text-sm">Saved posts are private.</p>
                </>
              )}
              {activeTab === 'liked' && (
                <>
                  <AgaveIcon className="w-16 h-16 mx-auto text-gray-200 mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-1">No Liked Posts</h3>
                  <p className="text-gray-500 text-sm">Posts they like will appear here.</p>
                </>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Share Profile Modal */}
      <Dialog open={isShareModalOpen} onOpenChange={setIsShareModalOpen}>
        <DialogContent className="max-w-[320px] mx-auto p-0 overflow-hidden rounded-2xl">
          <div className="bg-gradient-to-b from-[#e05841] to-[#c04a35] p-4 text-center">
            <div className="flex items-center justify-center gap-3">
              <img 
                src={profile.avatar || `https://ui-avatars.com/api/?name=${username}&background=e05841&color=fff&size=48`}
                alt=""
                className="w-12 h-12 rounded-full border-2 border-white/30"
              />
              <div className="text-left">
                <h3 className="text-white font-semibold">{profile.displayName || username}</h3>
                <p className="text-white/70 text-sm">@{username}</p>
              </div>
            </div>
          </div>
          <div className="p-6 flex flex-col items-center gap-4">
            <div className="bg-white p-3 rounded-xl shadow-sm">
              <QRCode
                value={`https://tequilahigh.club/user/${username}`}
                size={120}
                level="H"
                fgColor="#e05841"
              />
            </div>
            <div className="flex gap-3 w-full">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(`https://tequilahigh.club/user/${username}`);
                  hapticSuccess();
                  toast({ title: 'Copied!', description: 'Profile link copied to clipboard' });
                }}
                className="flex-1 py-2.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-white rounded-lg font-medium text-sm"
              >
                Copy Link
              </button>
              <button
                onClick={() => {
                  if (navigator.share) {
                    navigator.share({
                      title: `${username} on Tequila High Club`,
                      url: `https://tequilahigh.club/user/${username}`
                    });
                  }
                }}
                className="flex-1 py-2.5 bg-[#e05841] text-white rounded-lg font-medium text-sm"
              >
                Share
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Fullscreen Post Viewer */}
      <AnimatePresence>
        {fullscreenPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black flex flex-col"
          >
            {/* Header */}
            <header className="flex items-center gap-3 px-4 py-3 bg-black/80">
              <button onClick={() => setFullscreenPost(null)}>
                <ArrowLeft className="w-6 h-6 text-white" />
              </button>
              <img 
                src={profile.avatar || `https://ui-avatars.com/api/?name=${username}&background=e05841&color=fff&size=32`}
                alt=""
                className="w-8 h-8 rounded-full"
              />
              <span className="text-white font-semibold text-sm flex-1">{username}</span>
              <button 
                onClick={() => {
                  hapticFeedback('light');
                  setIsPostActionSheetOpen(true);
                }}
                className="p-2"
              >
                <MoreHorizontal className="w-6 h-6 text-white" />
              </button>
            </header>

            {/* Post Content */}
            <div className="flex-1 flex items-center justify-center">
              {fullscreenPost.imageUrl?.match(/\.(mp4|mov|webm)$/i) || fullscreenPost.media?.[0]?.mediaType === 'video' ? (
                <video 
                  src={fullscreenPost.media?.[0]?.mediaUrl || fullscreenPost.imageUrl || ''}
                  className="w-full max-h-[70vh] object-contain"
                  controls
                  autoPlay
                  playsInline
                />
              ) : (
                <img 
                  src={fullscreenPost.media?.[0]?.mediaUrl || fullscreenPost.imageUrl || ''}
                  alt=""
                  className="w-full max-h-[70vh] object-contain"
                />
              )}
            </div>

            {/* Action Bar */}
            <div className="bg-black px-4 py-3">
              <div className="flex items-center gap-4 mb-3">
                <AgaveIcon className="w-7 h-7 text-white" />
                <MessageCircle className="w-7 h-7 text-white" />
                <Send className="w-7 h-7 text-white" />
                <div className="flex-1" />
                <Bookmark className="w-7 h-7 text-white" />
              </div>
              <div className="text-white font-semibold text-sm mb-1">{formatCount(fullscreenPost.likes || 0)} likes</div>
              {fullscreenPost.content && (
                <p className="text-white text-sm">
                  <span className="font-semibold">{username}</span>{' '}
                  {fullscreenPost.content}
                </p>
              )}
              <p className="text-gray-400 text-xs mt-1">Recently</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Post Action Sheet for other users' posts */}
      <AnimatePresence>
        {isPostActionSheetOpen && fullscreenPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/60"
            onClick={() => setIsPostActionSheetOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="absolute bottom-0 left-0 right-0 bg-[#262626] rounded-t-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Handle bar */}
              <div className="flex justify-center py-3">
                <div className="w-10 h-1 bg-gray-600 rounded-full" />
              </div>

              {/* Icon buttons row */}
              <div className="flex justify-center gap-6 px-6 pb-4">
                <button
                  onClick={async () => {
                    hapticFeedback('light');
                    try {
                      await apiRequest('POST', `/api/community/posts/${fullscreenPost?.id}/save`);
                      hapticSuccess();
                      toast({ title: 'Saved!', description: 'Post saved to your collection' });
                    } catch (error) {
                      toast({ title: 'Failed to save', variant: 'destructive' });
                    }
                    setIsPostActionSheetOpen(false);
                  }}
                  className="flex flex-col items-center gap-1.5"
                >
                  <div className="w-14 h-14 bg-gray-800 rounded-full flex items-center justify-center">
                    <Bookmark className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-xs text-white">Save</span>
                </button>
                <button
                  onClick={() => {
                    hapticFeedback('light');
                    setIsPostQRCodeModalOpen(true);
                    setIsPostActionSheetOpen(false);
                  }}
                  className="flex flex-col items-center gap-1.5"
                >
                  <div className="w-14 h-14 bg-gray-800 rounded-full flex items-center justify-center">
                    <QrCode className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-xs text-white">QR code</span>
                </button>
              </div>

              {/* Menu Options */}
              <div className="border-t border-gray-800">
                <button
                  onClick={() => {
                    hapticFeedback('light');
                    setIsAboutAccountModalOpen(true);
                    setIsPostActionSheetOpen(false);
                  }}
                  className="w-full px-4 py-4 flex items-center gap-4 text-white hover:bg-gray-800 transition-colors"
                >
                  <UserIcon className="w-5 h-5" />
                  <span className="text-sm">About this account</span>
                </button>
                <button
                  onClick={() => {
                    hapticFeedback('light');
                    setIsReportModalOpen(true);
                    setIsPostActionSheetOpen(false);
                  }}
                  className="w-full px-4 py-4 flex items-center gap-4 text-[#e05841] hover:bg-gray-800 transition-colors"
                >
                  <AlertCircle className="w-5 h-5" />
                  <span className="text-sm">Report</span>
                </button>
              </div>

              {/* Bottom safe area */}
              <div className="h-8" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Post QR Code Modal */}
      <Dialog open={isPostQRCodeModalOpen} onOpenChange={setIsPostQRCodeModalOpen}>
        <DialogContent className="max-w-[320px] mx-auto p-0 overflow-hidden rounded-2xl">
          <div className="bg-gradient-to-b from-[#e05841] to-[#c04a35] p-4 text-center">
            <div className="flex items-center justify-center gap-3">
              <img 
                src={profile.avatar || `https://ui-avatars.com/api/?name=${username}&background=e05841&color=fff&size=48`}
                alt=""
                className="w-12 h-12 rounded-full border-2 border-white/30"
              />
              <div className="text-left">
                <h3 className="text-white font-semibold">{profile.displayName || username}</h3>
                <p className="text-white/70 text-sm">Post by @{username}</p>
              </div>
            </div>
          </div>
          <div className="p-6 flex flex-col items-center gap-4">
            <div className="bg-white p-3 rounded-xl shadow-sm">
              <QRCode
                value={`https://tequilahigh.club/post/${fullscreenPost?.id}`}
                size={120}
                level="H"
                fgColor="#e05841"
              />
            </div>
            <button
              onClick={() => {
                navigator.clipboard.writeText(`https://tequilahigh.club/post/${fullscreenPost?.id}`);
                hapticSuccess();
                toast({ title: 'Copied!', description: 'Post link copied to clipboard' });
              }}
              className="w-full py-2.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-white rounded-lg font-medium text-sm"
            >
              Copy Link
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* About This Account Modal */}
      <Dialog open={isAboutAccountModalOpen} onOpenChange={setIsAboutAccountModalOpen}>
        <DialogContent className="max-w-[340px] mx-auto p-0 overflow-hidden rounded-2xl">
          <div className="p-6">
            <div className="flex flex-col items-center mb-6">
              <img 
                src={profile.avatar || `https://ui-avatars.com/api/?name=${username}&background=e05841&color=fff&size=80`}
                alt=""
                className="w-20 h-20 rounded-full mb-3"
              />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{profile.displayName || username}</h3>
              <p className="text-gray-500 text-sm">@{username}</p>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <UserIcon className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Date joined</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {profile.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'January 2025'}
                  </p>
                </div>
              </div>
              
              {profile.location && (
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Based in</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{profile.location}</p>
                  </div>
                </div>
              )}
              
              <div className="flex items-center gap-3">
                <Grid3X3 className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Posts</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{formatCount(profile.postCount || 0)}</p>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Report Modal */}
      <Dialog open={isReportModalOpen} onOpenChange={setIsReportModalOpen}>
        <DialogContent className="max-w-[340px] mx-auto p-0 overflow-hidden rounded-2xl">
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white text-center mb-4">Report</h3>
            <p className="text-sm text-gray-500 text-center mb-6">Why are you reporting this post?</p>
            
            <div className="space-y-2">
              {['Spam', 'Nudity or sexual activity', 'Hate speech or symbols', 'Violence or dangerous organizations', 'Bullying or harassment', 'False information', 'Scam or fraud', 'I just don\'t like it'].map((reason) => (
                <button
                  key={reason}
                  onClick={async () => {
                    try {
                      // Map display text to backend reason codes
                      const reasonMap: Record<string, string> = {
                        'Spam': 'spam',
                        'Nudity or sexual activity': 'nudity',
                        'Hate speech or symbols': 'hate_speech',
                        'Violence or dangerous organizations': 'violence',
                        'Bullying or harassment': 'harassment',
                        'False information': 'misinformation',
                        'Scam or fraud': 'spam',
                        'I just don\'t like it': 'other',
                      };
                      await apiRequest('POST', `/api/community/posts/${fullscreenPost?.id}/report`, {
                        reason: reasonMap[reason] || 'other',
                        description: reason,
                      });
                      hapticSuccess();
                      toast({ title: 'Report submitted', description: 'Thanks for letting us know' });
                    } catch (error) {
                      toast({ title: 'Failed to submit report', variant: 'destructive' });
                    }
                    setIsReportModalOpen(false);
                  }}
                  className="w-full px-4 py-3 text-left text-sm text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Profile Modal */}
      {showEditProfile && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end">
          <div className="bg-white dark:bg-gray-900 w-full rounded-t-2xl p-4 pb-8 animate-in slide-in-from-bottom">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Edit Profile</h3>
              <button onClick={() => setShowEditProfile(false)} className="p-2"><X className="w-5 h-5 text-gray-600 dark:text-gray-400" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Display Name</label>
                <input
                  type="text"
                  value={editDisplayName}
                  onChange={(e) => setEditDisplayName(e.target.value)}
                  className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#e05841] bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  maxLength={50}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Bio</label>
                <textarea
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Tell us about yourself..."
                  className="w-full h-24 p-3 border border-gray-200 dark:border-gray-700 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-[#e05841] bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  maxLength={160}
                />
                <span className="text-xs text-gray-400 mt-1 block text-right">{editBio.length}/160</span>
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => setShowEditProfile(false)}
                className="flex-1 py-2.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-white rounded-lg font-medium text-sm"
              >
                Cancel
              </button>
              <button
                onClick={() => editProfileMutation.mutate()}
                disabled={editProfileMutation.isPending}
                className="flex-1 py-2.5 bg-[#e05841] text-white rounded-lg font-medium text-sm disabled:opacity-50"
              >
                {editProfileMutation.isPending ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      <MediaFullscreenModal
        isOpen={!!fullscreenMedia}
        onClose={() => setFullscreenMedia(null)}
        media={fullscreenMedia?.media || []}
        initialIndex={fullscreenMedia?.initialIndex || 0}
      />
    </MobileLayout>
  );
}
