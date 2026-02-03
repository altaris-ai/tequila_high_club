import MobileLayout from "@/components/mobile-layout";
import { ArrowLeft, Grid3X3, Bookmark, Heart, Wine, MapPin, MoreHorizontal, Edit2, Trash2, X, Check, Plus, Play, Image as ImageIcon, Link as LinkIcon, BadgeCheck, Crown, Share2, QrCode, MessageCircle, UserPlus, Sparkles, Trophy, Star, Award, Flame, Zap, Users } from "lucide-react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { ProfileEditor } from "@/components/profile-editor";
import CreatePostModal from "@/components/create-post-modal";
import MediaFullscreenModal from "@/components/media-fullscreen-modal";
import QRCode from "react-qr-code";

type ProfileHighlight = {
  id: number;
  title: string;
  coverImageUrl: string | null;
  storyIds: number[];
  orderIndex: number;
};

type UserProfileData = {
  id: number;
  userId: number;
  isVerified: boolean;
  category: string | null;
  bio: string | null;
  bottlesScanned: number;
  reviewsWritten: number;
  favoritesCount: number;
  completionPercentage: number;
  hasActiveStory: boolean;
};

const DEFAULT_PROFILE = {
  displayName: 'Tequila Enthusiast',
  username: 'agavelover',
  bio: 'Exploring the world of fine tequilas one sip at a time.',
  location: 'Los Angeles, CA',
  website: '',
  favoriteTequila: 'Fortaleza Still Strength',
  avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=tequila&backgroundColor=amber',
};

const PROFILE_STORAGE_KEY = 'thc_user_profile';

type Post = {
  id: number;
  content?: string;
  imageUrl?: string;
  likes: number;
  comments: number;
  createdAt?: string;
};

export default function ClubProfilePreview() {
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState<'posts' | 'saved' | 'liked'>('posts');
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [editCaption, setEditCaption] = useState('');
  const [postMenuOpen, setPostMenuOpen] = useState<number | null>(null);
  const [isProfileEditing, setIsProfileEditing] = useState(false);
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [fullscreenMedia, setFullscreenMedia] = useState<{
    media: Array<{ id: number; mediaUrl: string; mediaType: string; aspectRatio: string; orderIndex: number | null }>;
    initialIndex: number;
  } | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const { toast } = useToast();
  
  const userId = 1; // TODO: Get from auth context
  
  // Fetch user profile extended data from backend
  const { data: userProfileData } = useQuery<UserProfileData | null>({
    queryKey: ['/api/profile', userId, 'data'],
    queryFn: async () => {
      const res = await fetch(`/api/profile/${userId}/data`);
      return res.json();
    },
  });

  // Fetch profile highlights from backend
  const { data: backendHighlights = [] } = useQuery<ProfileHighlight[]>({
    queryKey: ['/api/profile', userId, 'highlights'],
    queryFn: async () => {
      const res = await fetch(`/api/profile/${userId}/highlights`);
      return res.json();
    },
  });

  // Fetch user achievements
  const { data: userAchievements = [] } = useQuery<{ achievementId: number; unlockedAt: string; achievement: { id: number; name: string; icon: string } }[]>({
    queryKey: ['/api/gamification/achievements/user', userId],
  });

  // Track profile view on mount
  const recordViewMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', `/api/profile/${userId}/view`, { source: 'direct' });
    },
  });

  // Record share
  const recordShareMutation = useMutation({
    mutationFn: async (shareType: string) => {
      return apiRequest('POST', `/api/profile/${userId}/share`, { shareType });
    },
  });

  useEffect(() => {
    // Track profile view when component mounts
    recordViewMutation.mutate();
  }, []);

  const hasActiveStory = userProfileData?.hasActiveStory ?? true;
  const isVerified = userProfileData?.isVerified ?? true;
  const isPro = true; // From user subscription
  const userCategory = userProfileData?.category ?? "Tequila Enthusiast";
  
  // Use backend highlights if available, otherwise fallback to demo
  const highlights = backendHighlights.length > 0 ? backendHighlights.map(h => ({
    id: h.id,
    title: h.title,
    cover: h.coverImageUrl || "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=100&h=100&fit=crop",
    count: h.storyIds?.length || 0
  })) : [
    { id: 1, title: "Collection", cover: "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=100&h=100&fit=crop", count: 12 },
    { id: 2, title: "Tastings", cover: "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=100&h=100&fit=crop", count: 8 },
    { id: 3, title: "Events", cover: "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=100&h=100&fit=crop", count: 5 },
    { id: 4, title: "Recipes", cover: "https://images.unsplash.com/photo-1560512823-829485b8bf24?w=100&h=100&fit=crop", count: 15 },
  ];
  
  // Use backend achievements if available, otherwise fallback to demo
  const achievements = userAchievements.length > 0 ? userAchievements.slice(0, 4).map(a => ({
    id: a.achievementId,
    icon: a.achievement?.icon || "🏆",
    name: a.achievement?.name || "Achievement",
    unlocked: true
  })) : [
    { id: 1, icon: "🏆", name: "Top Reviewer", unlocked: true },
    { id: 2, icon: "⭐", name: "100 Bottles", unlocked: true },
    { id: 3, icon: "🔥", name: "30 Day Streak", unlocked: true },
    { id: 4, icon: "👑", name: "Ambassador", unlocked: false },
  ];
  
  const mutualFollowers = [
    { id: 1, name: "mezcal_mike", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=mike" },
    { id: 2, name: "tequila_queen", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=queen" },
    { id: 3, name: "agave_lover", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=agave" },
  ];
  
  // Use backend stats if available, otherwise fallback to demo
  const tequilaStats = {
    bottlesScanned: userProfileData?.bottlesScanned ?? 47,
    reviewsWritten: userProfileData?.reviewsWritten ?? 23,
    favorites: userProfileData?.favoritesCount ?? 12,
  };

  const getStoredProfile = () => {
    const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return DEFAULT_PROFILE;
      }
    }
    return DEFAULT_PROFILE;
  };

  const profileData = getStoredProfile();
  const profileUrl = `https://tequilahigh.club/@${profileData.username}`;

  const { data: userPosts = [], isLoading } = useQuery<Post[]>({
    queryKey: ['/api/community/posts/user', profileData.username],
  });
  
  const { data: savedPosts = [], isLoading: isSavedLoading } = useQuery<Post[]>({
    queryKey: ['/api/community/saved/posts'],
    enabled: activeTab === 'saved',
  });
  
  const { data: likedPosts = [], isLoading: isLikedLoading } = useQuery<Post[]>({
    queryKey: ['/api/community/liked/posts'],
    enabled: activeTab === 'liked',
  });
  
  const isTabLoading = (activeTab === 'saved' && isSavedLoading) || 
                       (activeTab === 'liked' && isLikedLoading) ||
                       (activeTab === 'posts' && isLoading);

  const stats = {
    posts: userPosts.length || 3,
    followers: 87,
    following: 43,
  };

  const demoPosts: Post[] = userPosts.length > 0 ? userPosts : [
    { id: 1, imageUrl: 'https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=400&h=400&fit=crop', likes: 24, comments: 3, content: 'Amazing tasting experience!' },
    { id: 2, imageUrl: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400&h=400&fit=crop', likes: 18, comments: 5, content: 'Found this gem at the local bar' },
    { id: 3, imageUrl: 'https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=400&h=400&fit=crop', likes: 32, comments: 8, content: 'Weekend vibes with my favorite tequila' },
  ];
  
  const getDisplayPosts = () => {
    switch (activeTab) {
      case 'saved':
        return savedPosts;
      case 'liked':
        return likedPosts;
      case 'posts':
      default:
        return userPosts.length > 0 ? userPosts : demoPosts;
    }
  };
  
  const displayPosts = getDisplayPosts();
  
  const openPostFullscreen = (post: Post) => {
    hapticFeedback('light');
    const isVideo = post.imageUrl?.match(/\.(mp4|mov|webm)$/i);
    setFullscreenMedia({
      media: [{
        id: post.id,
        mediaUrl: post.imageUrl || '',
        mediaType: isVideo ? 'video' : 'image',
        aspectRatio: '4:5',
        orderIndex: 0
      }],
      initialIndex: 0
    });
  };

  const updatePostMutation = useMutation({
    mutationFn: async ({ id, content }: { id: number; content: string }) => {
      return apiRequest('PATCH', `/api/community/posts/${id}`, { content });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts/user'] });
      toast({ title: 'Post updated!', description: 'Your caption has been saved.' });
      hapticSuccess();
      setIsEditModalOpen(false);
      setSelectedPost(null);
    },
    onError: () => {
      toast({ title: 'Update failed', description: 'Could not update your post.', variant: 'destructive' });
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest('DELETE', `/api/community/posts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts/user'] });
      toast({ title: 'Post deleted', description: 'Your post has been removed.' });
      hapticSuccess();
      setIsDeleteModalOpen(false);
      setSelectedPost(null);
    },
    onError: () => {
      toast({ title: 'Delete failed', description: 'Could not delete your post.', variant: 'destructive' });
    },
  });

  const handleEditClick = (post: Post) => {
    setSelectedPost(post);
    setEditCaption(post.content || '');
    setPostMenuOpen(null);
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (post: Post) => {
    setSelectedPost(post);
    setPostMenuOpen(null);
    setIsDeleteModalOpen(true);
  };

  const handleSaveEdit = () => {
    if (selectedPost) {
      updatePostMutation.mutate({ id: selectedPost.id, content: editCaption });
    }
  };

  const handleConfirmDelete = () => {
    if (selectedPost) {
      deletePostMutation.mutate(selectedPost.id);
    }
  };

  const isOwnProfile = true;

  return (
    <MobileLayout>
      <main className="pb-20 bg-white dark:bg-gray-900 min-h-screen">
        <div className="sticky top-0 z-10 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center justify-between px-4 py-3">
            <Link href="/club">
              <motion.button whileTap={{ scale: 0.9 }} className="p-1">
                <ArrowLeft className="w-6 h-6 text-gray-900 dark:text-white" />
              </motion.button>
            </Link>
            <h1 className="font-bold text-gray-900 dark:text-white">@{profileData.username}</h1>
            {isOwnProfile ? (
              <Link href="/profile">
                <motion.button whileTap={{ scale: 0.9 }} className="p-1">
                  <Edit2 className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                </motion.button>
              </Link>
            ) : (
              <div className="w-6" />
            )}
          </div>
        </div>

        {isOwnProfile && (
          <div className="bg-gradient-to-b from-red-50 to-white dark:from-gray-800 dark:to-gray-900 px-4 py-2">
            <p className="text-center text-xs text-brand-red font-medium">
              Your Profile - Tap posts to edit or delete
            </p>
          </div>
        )}

        <section className="px-4 py-6">
          <div className="flex items-center gap-6 mb-6">
            <div className="relative">
              {hasActiveStory ? (
                <div className="p-[3px] rounded-full bg-gradient-to-tr from-[#e05841] via-[#f59e0b] to-[#e05841]">
                  <img
                    src={profileData.avatar}
                    alt={profileData.displayName}
                    className="w-20 h-20 rounded-full object-cover border-2 border-white dark:border-gray-900"
                  />
                </div>
              ) : (
                <img
                  src={profileData.avatar}
                  alt={profileData.displayName}
                  className="w-20 h-20 rounded-full object-cover border-2 border-gray-100 dark:border-gray-700"
                />
              )}
              {isPro && (
                <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-gradient-to-r from-amber-400 to-amber-600 rounded-full flex items-center justify-center border-2 border-white dark:border-gray-900">
                  <Crown className="w-3 h-3 text-white" />
                </div>
              )}
            </div>
            <div className="flex-1 flex justify-around">
              <div className="text-center">
                <p className="text-xl font-bold text-gray-900 dark:text-white">{stats.posts}</p>
                <p className="text-xs text-gray-500">Posts</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-gray-900 dark:text-white">{stats.followers}</p>
                <p className="text-xs text-gray-500">Followers</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-gray-900 dark:text-white">{stats.following}</p>
                <p className="text-xs text-gray-500">Following</p>
              </div>
            </div>
          </div>

          <div className="mb-2">
            <div className="flex items-center gap-1.5">
              <h2 className="font-bold text-gray-900 dark:text-white">{profileData.displayName}</h2>
              {isVerified && (
                <BadgeCheck className="w-5 h-5 text-[#e05841] fill-[#e05841]/20" />
              )}
            </div>
            <p className="text-sm text-gray-500">@{profileData.username}</p>
            <p className="text-xs text-[#e05841] font-medium mt-0.5">{userCategory}</p>
          </div>

          {profileData.bio && (
            <p className="text-gray-700 dark:text-gray-300 text-sm mb-3">{profileData.bio}</p>
          )}

          <div className="flex flex-wrap gap-3 text-sm text-gray-500 dark:text-gray-400 mb-3">
            {profileData.favoriteTequila && (
              <div className="flex items-center gap-1">
                <Wine className="w-4 h-4 text-brand-red" />
                <span>{profileData.favoriteTequila}</span>
              </div>
            )}
            {profileData.location && (
              <div className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                <span>{profileData.location}</span>
              </div>
            )}
            {profileData.website && (
              <a 
                href={profileData.website.startsWith('http') ? profileData.website : `https://${profileData.website}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-brand-red hover:underline"
              >
                <LinkIcon className="w-4 h-4" />
                <span>{profileData.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
              </a>
            )}
          </div>

          {/* Enhanced Gamification Stats */}
          <div className="grid grid-cols-4 gap-2 mb-4">
            <div className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/20 rounded-xl p-2.5 text-center">
              <Trophy className="w-5 h-5 text-amber-600 mx-auto mb-1" />
              <p className="text-lg font-bold text-gray-900 dark:text-white">5</p>
              <p className="text-[10px] text-gray-500">Level</p>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-xl p-2.5 text-center">
              <Zap className="w-5 h-5 text-purple-600 mx-auto mb-1" />
              <p className="text-lg font-bold text-gray-900 dark:text-white">2,450</p>
              <p className="text-[10px] text-gray-500">XP</p>
            </div>
            <div className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 rounded-xl p-2.5 text-center">
              <Flame className="w-5 h-5 text-orange-600 mx-auto mb-1" />
              <p className="text-lg font-bold text-gray-900 dark:text-white">14</p>
              <p className="text-[10px] text-gray-500">Streak</p>
            </div>
            <div className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 rounded-xl p-2.5 text-center">
              <Wine className="w-5 h-5 text-[#e05841] mx-auto mb-1" />
              <p className="text-lg font-bold text-gray-900 dark:text-white">{tequilaStats.bottlesScanned}</p>
              <p className="text-[10px] text-gray-500">Bottles</p>
            </div>
          </div>

          {/* Tequila Collection Stats */}
          <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-800 rounded-xl p-3 mb-4">
            <div className="flex items-center gap-2">
              <Wine className="w-4 h-4 text-[#e05841]" />
              <span className="text-sm text-gray-700 dark:text-gray-300">Collection</span>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <span><strong>{tequilaStats.bottlesScanned}</strong> scanned</span>
              <span><strong>{tequilaStats.reviewsWritten}</strong> reviews</span>
              <span><strong>{tequilaStats.favorites}</strong> favorites</span>
            </div>
          </div>

          {/* Mutual Followers (for other profiles) */}
          {!isOwnProfile && mutualFollowers.length > 0 && (
            <div className="flex items-center gap-2 mb-4">
              <div className="flex -space-x-2">
                {mutualFollowers.slice(0, 3).map((follower) => (
                  <img
                    key={follower.id}
                    src={follower.avatar}
                    alt={follower.name}
                    className="w-6 h-6 rounded-full border-2 border-white dark:border-gray-900"
                  />
                ))}
              </div>
              <p className="text-xs text-gray-500">
                Followed by <span className="font-medium text-gray-700 dark:text-gray-300">{mutualFollowers[0].name}</span>
                {mutualFollowers.length > 1 && <span> + {mutualFollowers.length - 1} more you follow</span>}
              </p>
            </div>
          )}

          {isOwnProfile ? (
            <div className="flex gap-2">
              <button 
                onClick={() => {
                  hapticFeedback('light');
                  setIsProfileEditing(true);
                }}
                className="flex-1 py-2.5 border border-gray-200 dark:border-gray-700 rounded-lg font-medium text-gray-700 dark:text-gray-300 flex items-center justify-center gap-2"
              >
                <Edit2 className="w-4 h-4" />
                Edit Profile
              </button>
              <button 
                onClick={() => {
                  hapticFeedback('medium');
                  setIsShareModalOpen(true);
                }}
                className="py-2.5 px-4 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300"
              >
                <Share2 className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button className="flex-1 py-2.5 bg-brand-red text-white rounded-lg font-medium flex items-center justify-center gap-2">
                <UserPlus className="w-4 h-4" />
                Follow
              </button>
              <button className="flex-1 py-2.5 border border-gray-200 dark:border-gray-700 rounded-lg font-medium text-gray-700 dark:text-gray-300 flex items-center justify-center gap-2">
                <MessageCircle className="w-4 h-4" />
                Message
              </button>
            </div>
          )}
        </section>

        {/* Story Highlights */}
        <section className="px-4 pb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900 dark:text-white">Story Highlights</h3>
            {isOwnProfile && (
              <button className="text-xs text-[#e05841] font-medium">Manage</button>
            )}
          </div>
          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
            {isOwnProfile && (
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 rounded-full border-2 border-dashed border-gray-300 dark:border-gray-600 flex items-center justify-center mb-1">
                  <Plus className="w-6 h-6 text-gray-400" />
                </div>
                <span className="text-xs text-gray-500">New</span>
              </div>
            )}
            {highlights.map((highlight) => (
              <motion.div
                key={highlight.id}
                className="flex flex-col items-center cursor-pointer"
                whileTap={{ scale: 0.95 }}
              >
                <div className="w-16 h-16 rounded-full p-[2px] bg-gradient-to-tr from-gray-200 to-gray-400 dark:from-gray-600 dark:to-gray-500 mb-1">
                  <img
                    src={highlight.cover}
                    alt={highlight.title}
                    className="w-full h-full rounded-full object-cover border-2 border-white dark:border-gray-900"
                  />
                </div>
                <span className="text-xs text-gray-600 dark:text-gray-400 truncate w-16 text-center">{highlight.title}</span>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Achievements Showcase */}
        <section className="px-4 pb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              Achievements
            </h3>
            <Link href="/gamification">
              <span className="text-xs text-[#e05841] font-medium">View All</span>
            </Link>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {achievements.map((achievement) => (
              <motion.div
                key={achievement.id}
                className={`flex flex-col items-center min-w-[70px] ${!achievement.unlocked ? 'opacity-40' : ''}`}
                whileTap={{ scale: 0.95 }}
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-1 ${
                  achievement.unlocked 
                    ? 'bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-900/30 dark:to-amber-800/30' 
                    : 'bg-gray-100 dark:bg-gray-800'
                }`}>
                  <span className="text-xl">{achievement.icon}</span>
                </div>
                <span className="text-[10px] text-gray-600 dark:text-gray-400 text-center leading-tight">{achievement.name}</span>
              </motion.div>
            ))}
          </div>
        </section>

        <div className="border-t border-gray-100 dark:border-gray-800">
          <div className="flex">
            <button
              onClick={() => setActiveTab('posts')}
              className={`flex-1 py-3 flex flex-col items-center justify-center gap-0.5 border-b-2 transition-colors ${
                activeTab === 'posts'
                  ? 'border-brand-red text-brand-red'
                  : 'border-transparent text-gray-500'
              }`}
            >
              <Grid3X3 className="w-5 h-5" />
              <span className="text-[10px] font-medium">Posts</span>
            </button>
            <button
              onClick={() => setActiveTab('saved')}
              className={`flex-1 py-3 flex flex-col items-center justify-center gap-0.5 border-b-2 transition-colors ${
                activeTab === 'saved'
                  ? 'border-brand-red text-brand-red'
                  : 'border-transparent text-gray-500'
              }`}
            >
              <Bookmark className="w-5 h-5" />
              <span className="text-[10px] font-medium">Saved</span>
            </button>
            <button
              onClick={() => setActiveTab('liked')}
              className={`flex-1 py-3 flex flex-col items-center justify-center gap-0.5 border-b-2 transition-colors ${
                activeTab === 'liked'
                  ? 'border-brand-red text-brand-red'
                  : 'border-transparent text-gray-500'
              }`}
            >
              <Heart className="w-5 h-5" />
              <span className="text-[10px] font-medium">Liked</span>
            </button>
          </div>
        </div>

        {isTabLoading ? (
          <div className="grid grid-cols-3 gap-0.5">
            {[1,2,3,4,5,6].map((i) => (
              <div key={i} className="aspect-square bg-gray-100 dark:bg-gray-800 animate-pulse" />
            ))}
          </div>
        ) : displayPosts.length === 0 ? (
          <div className="py-16 text-center">
            <ImageIcon className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
            <p className="text-gray-500 dark:text-gray-400">
              {activeTab === 'saved' ? 'No saved posts yet' : activeTab === 'liked' ? 'No liked posts yet' : 'No posts yet'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-0.5">
            {displayPosts.map((post) => (
              <motion.div 
                key={post.id} 
                className="aspect-square relative group cursor-pointer"
                onClick={() => openPostFullscreen(post)}
                whileTap={{ scale: 0.98 }}
              >
                {post.imageUrl?.match(/\.(mp4|mov|webm)$/i) ? (
                  <>
                    <video
                      src={post.imageUrl}
                      className="w-full h-full object-cover"
                      muted
                    />
                    <div className="absolute top-2 right-2">
                      <Play className="w-5 h-5 text-white drop-shadow-lg fill-white" />
                    </div>
                  </>
                ) : (
                  <img
                    src={post.imageUrl || 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400&h=400&fit=crop'}
                    alt="Post"
                    className="w-full h-full object-cover"
                  />
                )}
                
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                  <div className="flex items-center gap-1 text-white">
                    <Heart className="w-5 h-5 fill-white" />
                    <span className="font-semibold">{post.likes}</span>
                  </div>
                </div>

                {isOwnProfile && activeTab === 'posts' && (
                  <div className="absolute top-2 right-2 z-10">
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        hapticFeedback('light');
                        setPostMenuOpen(postMenuOpen === post.id ? null : post.id);
                      }}
                      className="w-8 h-8 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center"
                    >
                      <MoreHorizontal className="w-4 h-4 text-white" />
                    </motion.button>

                    <AnimatePresence>
                      {postMenuOpen === post.id && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.9, y: -10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.9, y: -10 }}
                          className="absolute top-10 right-0 bg-white dark:bg-gray-800 rounded-xl shadow-xl overflow-hidden min-w-[140px] z-20"
                        >
                          <button
                            onClick={(e) => { e.stopPropagation(); handleEditClick(post); }}
                            className="w-full px-4 py-3 flex items-center gap-3 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                            <span className="text-sm font-medium">Edit Caption</span>
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDeleteClick(post); }}
                            className="w-full px-4 py-3 flex items-center gap-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span className="text-sm font-medium">Delete Post</span>
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}


        <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
          <DialogContent className="max-w-sm mx-auto">
            <DialogHeader>
              <DialogTitle>Edit Caption</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {selectedPost?.imageUrl && (
                <img
                  src={selectedPost.imageUrl}
                  alt="Post preview"
                  className="w-full aspect-square object-cover rounded-lg"
                />
              )}
              <Textarea
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                placeholder="Write a caption..."
                className="min-h-[100px] resize-none"
              />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setIsEditModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1 bg-brand-red hover:bg-brand-red/90"
                  onClick={handleSaveEdit}
                  disabled={updatePostMutation.isPending}
                >
                  {updatePostMutation.isPending ? 'Saving...' : 'Save'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
          <DialogContent className="max-w-sm mx-auto">
            <DialogHeader>
              <DialogTitle className="text-center">Delete Post?</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-center text-gray-500 dark:text-gray-400">
                This action cannot be undone. Your post will be permanently deleted.
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setIsDeleteModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={handleConfirmDelete}
                  disabled={deletePostMutation.isPending}
                >
                  {deletePostMutation.isPending ? 'Deleting...' : 'Delete'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={isShareModalOpen} onOpenChange={setIsShareModalOpen}>
          <DialogContent className="max-w-sm mx-auto">
            <DialogHeader>
              <DialogTitle className="text-center flex items-center justify-center gap-2">
                <Share2 className="w-5 h-5 text-[#e05841]" />
                Share Profile
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-6 py-4">
              <div className="flex flex-col items-center">
                <div className="bg-white p-4 rounded-2xl shadow-lg border">
                  <QRCode
                    value={profileUrl}
                    size={180}
                    level="H"
                    fgColor="#e05841"
                  />
                </div>
                <p className="text-sm text-gray-500 mt-3">Scan to view profile</p>
              </div>
              
              <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 rounded-xl p-3">
                <input
                  type="text"
                  value={profileUrl}
                  readOnly
                  className="flex-1 bg-transparent text-sm text-gray-600 dark:text-gray-300 outline-none"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(profileUrl);
                    hapticSuccess();
                    recordShareMutation.mutate('link_copy');
                    toast({ title: 'Link copied!', description: 'Profile link copied to clipboard' });
                  }}
                  className="text-[#e05841] hover:text-[#e05841]/80"
                >
                  Copy
                </Button>
              </div>
              
              <div className="grid grid-cols-4 gap-3">
                <button
                  onClick={() => {
                    hapticFeedback('light');
                    recordShareMutation.mutate('whatsapp');
                    window.open(`https://wa.me/?text=${encodeURIComponent(`Check out my Tequila High Club profile! ${profileUrl}`)}`, '_blank');
                  }}
                  className="flex flex-col items-center gap-1 p-3 rounded-xl bg-green-50 dark:bg-green-900/20 hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors"
                >
                  <span className="text-2xl">💬</span>
                  <span className="text-[10px] text-gray-600 dark:text-gray-400">WhatsApp</span>
                </button>
                <button
                  onClick={() => {
                    hapticFeedback('light');
                    recordShareMutation.mutate('twitter');
                    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Check out my Tequila High Club profile! ${profileUrl}`)}`, '_blank');
                  }}
                  className="flex flex-col items-center gap-1 p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                >
                  <span className="text-2xl">𝕏</span>
                  <span className="text-[10px] text-gray-600 dark:text-gray-400">Twitter</span>
                </button>
                <button
                  onClick={() => {
                    hapticFeedback('light');
                    recordShareMutation.mutate('sms');
                    window.open(`sms:?body=${encodeURIComponent(`Check out my Tequila High Club profile! ${profileUrl}`)}`, '_blank');
                  }}
                  className="flex flex-col items-center gap-1 p-3 rounded-xl bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <span className="text-2xl">📱</span>
                  <span className="text-[10px] text-gray-600 dark:text-gray-400">SMS</span>
                </button>
                <button
                  onClick={() => {
                    hapticFeedback('light');
                    recordShareMutation.mutate('email');
                    window.open(`mailto:?subject=${encodeURIComponent('Check out my Tequila High Club profile!')}&body=${encodeURIComponent(profileUrl)}`, '_blank');
                  }}
                  className="flex flex-col items-center gap-1 p-3 rounded-xl bg-purple-50 dark:bg-purple-900/20 hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors"
                >
                  <span className="text-2xl">✉️</span>
                  <span className="text-[10px] text-gray-600 dark:text-gray-400">Email</span>
                </button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </main>
      
      <ProfileEditor
        isOpen={isProfileEditing}
        onClose={() => setIsProfileEditing(false)}
        onSave={(data) => {
          localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(data));
          setIsProfileEditing(false);
          window.location.reload();
        }}
        initialData={profileData}
      />
      
      <CreatePostModal
        isOpen={isCreatePostOpen}
        onClose={() => setIsCreatePostOpen(false)}
      />
      
      <MediaFullscreenModal
        isOpen={!!fullscreenMedia}
        onClose={() => setFullscreenMedia(null)}
        media={fullscreenMedia?.media || []}
        initialIndex={fullscreenMedia?.initialIndex || 0}
      />
    </MobileLayout>
  );
}
