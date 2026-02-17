import MobileLayout from "@/components/mobile-layout";
import { ArrowLeft, Grid3X3, Bookmark, Wine, MapPin, MoreHorizontal, Edit2, Trash2, X, Check, Plus, Play, Image as ImageIcon, Link as LinkIcon, BadgeCheck, Crown, Share2, QrCode, MessageCircle, UserPlus, Mail, Pin, Archive, EyeOff, MessageSquareOff, Pencil, Move, Users, Volume2, VolumeX, ChevronLeft, ChevronRight, Gift } from "lucide-react";
import AgaveIcon from "@/components/agave-icon";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { ProfileEditor } from "@/components/profile-editor";
import CreatePostModal from "@/components/create-post-modal";
import { useAppUser } from "@/hooks/use-app-user";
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
  const [fullscreenPost, setFullscreenPost] = useState<Post | null>(null);
  const [isPostActionSheetOpen, setIsPostActionSheetOpen] = useState(false);
  const { toast } = useToast();
  
  const { user: appUser, userId } = useAppUser();
  
  // Fetch user profile extended data from backend
  const { data: userProfileData, isLoading: profileDataLoading, isError: profileDataError, refetch: refetchProfileData } = useQuery<UserProfileData | null>({
    queryKey: ['/api/profile', userId, 'data'],
    queryFn: async () => {
      const res = await fetch(`/api/profile/${userId}/data`);
      return res.json();
    },
    enabled: !!userId,
  });

  // Fetch profile highlights from backend
  const { data: backendHighlights = [] } = useQuery<ProfileHighlight[]>({
    queryKey: ['/api/profile', userId, 'highlights'],
    queryFn: async () => {
      const res = await fetch(`/api/profile/${userId}/highlights`);
      return res.json();
    },
    enabled: !!userId,
  });


  // Track profile view on mount
  const recordViewMutation = useMutation({
    mutationFn: async () => {
      if (!userId) return;
      return apiRequest('POST', `/api/profile/${userId}/view`, { source: 'direct' });
    },
  });

  // Record share
  const recordShareMutation = useMutation({
    mutationFn: async (shareType: string) => {
      if (!userId) return;
      return apiRequest('POST', `/api/profile/${userId}/share`, { shareType });
    },
  });

  useEffect(() => {
    if (!userId) return;
    recordViewMutation.mutate();
  }, [userId]);

  // Prevent body scroll when fullscreen post is open
  useEffect(() => {
    if (fullscreenPost) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [fullscreenPost]);

  if (profileDataLoading) return <MobileLayout><ContentSkeleton variant="detail" count={1} /></MobileLayout>;
  if (profileDataError) return <MobileLayout><ErrorState onRetry={() => refetchProfileData()} /></MobileLayout>;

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

  const appUserData = appUser;

  const profileData = appUserData ? {
    displayName: appUserData.displayName || appUserData.username,
    username: appUserData.username,
    bio: appUserData.bio || '',
    location: appUserData.location || '',
    website: appUserData.website || '',
    favoriteTequila: appUserData.favoriteTequila || '',
    avatar: appUserData.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${appUserData.username}`,
  } : { displayName: 'Guest', username: 'guest', bio: '', location: '', website: '', favoriteTequila: '', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=guest' };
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
    setFullscreenPost(post);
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
      setFullscreenPost(null);
    },
    onError: () => {
      toast({ title: 'Delete failed', description: 'Could not delete your post.', variant: 'destructive' });
    },
  });

  const pinPostMutation = useMutation({
    mutationFn: async ({ id, isPinned }: { id: number; isPinned: boolean }) => {
      return apiRequest('POST', `/api/community/posts/${id}/pin`, { isPinned });
    },
    onSuccess: (_, { isPinned }) => {
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts/user'] });
      toast({ title: isPinned ? 'Pinned!' : 'Unpinned', description: isPinned ? 'Post pinned to your profile.' : 'Post unpinned from your profile.' });
      hapticSuccess();
    },
    onError: () => {
      toast({ title: 'Failed', description: 'Could not update pin status.', variant: 'destructive' });
    },
  });

  const archivePostMutation = useMutation({
    mutationFn: async ({ id, isArchived }: { id: number; isArchived: boolean }) => {
      return apiRequest('POST', `/api/community/posts/${id}/archive`, { isArchived });
    },
    onSuccess: (_, { isArchived }) => {
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts/user'] });
      toast({ title: isArchived ? 'Archived' : 'Unarchived', description: isArchived ? 'Post moved to archive.' : 'Post restored from archive.' });
      hapticSuccess();
      setFullscreenPost(null);
    },
    onError: () => {
      toast({ title: 'Failed', description: 'Could not archive post.', variant: 'destructive' });
    },
  });

  const hideLikesMutation = useMutation({
    mutationFn: async ({ id, hideLikeCount }: { id: number; hideLikeCount: boolean }) => {
      return apiRequest('POST', `/api/community/posts/${id}/hide-likes`, { hideLikeCount });
    },
    onSuccess: (_, { hideLikeCount }) => {
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts/user'] });
      toast({ title: hideLikeCount ? 'Likes hidden' : 'Likes visible', description: hideLikeCount ? 'Like count is now hidden.' : 'Like count is now visible.' });
      hapticSuccess();
    },
    onError: () => {
      toast({ title: 'Failed', description: 'Could not update like visibility.', variant: 'destructive' });
    },
  });

  const toggleCommentsMutation = useMutation({
    mutationFn: async ({ id, commentsDisabled }: { id: number; commentsDisabled: boolean }) => {
      return apiRequest('POST', `/api/community/posts/${id}/comments-toggle`, { commentsDisabled });
    },
    onSuccess: (_, { commentsDisabled }) => {
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts/user'] });
      toast({ title: commentsDisabled ? 'Comments off' : 'Comments on', description: commentsDisabled ? 'Comments have been turned off.' : 'Comments have been turned on.' });
      hapticSuccess();
    },
    onError: () => {
      toast({ title: 'Failed', description: 'Could not toggle comments.', variant: 'destructive' });
    },
  });

  const savePostMutation = useMutation({
    mutationFn: async (postId: number) => {
      return apiRequest('POST', `/api/community/posts/${postId}/save`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/community/saved/posts'] });
      toast({ title: 'Saved!', description: 'Post saved to your collection.' });
      hapticSuccess();
    },
    onError: () => {
      toast({ title: 'Failed', description: 'Could not save post.', variant: 'destructive' });
    },
  });

  const [isPostQRModalOpen, setIsPostQRModalOpen] = useState(false);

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
              <div className="flex items-center gap-1.5">
                <motion.button 
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    hapticFeedback('light');
                    setIsProfileEditing(true);
                  }}
                  className="px-2.5 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded-md font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <Edit2 className="w-3 h-3" />
                  Edit
                </motion.button>
                <motion.button 
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    hapticFeedback('medium');
                    setIsShareModalOpen(true);
                  }}
                  className="p-1.5 border border-gray-300 dark:border-gray-600 rounded-md text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </motion.button>
              </div>
            ) : (
              <div className="w-6" />
            )}
          </div>
        </div>

        <section className="px-4 py-4">
          <div className="flex items-center gap-6 mb-6">
            <div className="relative">
              {hasActiveStory ? (
                <div className="p-[3px] rounded-full bg-gradient-to-tr from-[#e05841] to-[#c04a35]">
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
                <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-[#e05841] rounded-full flex items-center justify-center border-2 border-white dark:border-gray-900">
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

          {/* Compact Gamification Stats - Brand Colors Only */}
          <div className="flex items-center justify-center gap-4 text-sm text-gray-600 dark:text-gray-400 mb-4">
            <div className="flex items-center gap-1">
              <span className="text-[#e05841]">●</span>
              <span className="font-semibold text-gray-900 dark:text-white">5</span>
              <span>Level</span>
            </div>
            <span className="text-gray-300">|</span>
            <div className="flex items-center gap-1">
              <span className="text-[#e05841]">●</span>
              <span className="font-semibold text-gray-900 dark:text-white">2,450</span>
              <span>XP</span>
            </div>
            <span className="text-gray-300">|</span>
            <div className="flex items-center gap-1">
              <span className="text-[#e05841]">●</span>
              <span className="font-semibold text-gray-900 dark:text-white">14</span>
              <span>Streak</span>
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

          {/* My Shots - Shot Gifting Dashboard */}
          {isOwnProfile && (
            <Link href="/my-shots">
              <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-800 rounded-xl p-3 mb-4 cursor-pointer active:bg-gray-100 dark:active:bg-gray-700 transition-colors">
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4 text-[#e05841]" />
                  <span className="text-sm text-gray-700 dark:text-gray-300">My Shots</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">Send & receive shots</span>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </div>
              </div>
            </Link>
          )}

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

          {!isOwnProfile && (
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
              <AgaveIcon className="w-5 h-5" />
              <span className="text-[10px] font-medium">Liked</span>
            </button>
          </div>
        </div>

        {isTabLoading ? (
          <div className="grid grid-cols-3 gap-0.5">
            {[1,2,3,4,5,6].map((i) => (
              <div key={i} className="aspect-[4/5] bg-gray-100 dark:bg-gray-800 animate-pulse" />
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
            {displayPosts.map((post) => {
              const isVideo = post.imageUrl?.match(/\.(mp4|mov|webm)$/i);
              return (
                <motion.div 
                  key={post.id} 
                  className="aspect-[4/5] relative group cursor-pointer"
                  onClick={() => openPostFullscreen(post)}
                  whileTap={{ scale: 0.98 }}
                >
                  {isVideo ? (
                    <video
                      src={post.imageUrl}
                      className="w-full h-full object-cover"
                      muted
                    />
                  ) : (
                    <img
                      src={post.imageUrl || 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400&h=400&fit=crop'}
                      alt="Post"
                      className="w-full h-full object-cover"
                    />
                  )}
                  
                  {/* Type indicator in top-right corner */}
                  <div className="absolute top-2 right-2">
                    {isVideo ? (
                      <Play className="w-4 h-4 text-white drop-shadow-lg" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-white drop-shadow-lg" />
                    )}
                  </div>
                  
                  {/* Hover overlay with stats */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                    <div className="flex items-center gap-1 text-white">
                      <AgaveIcon filled className="w-5 h-5" />
                      <span className="font-semibold">{post.likes}</span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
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
          <DialogContent className="max-w-[320px] mx-auto p-0 overflow-hidden rounded-2xl">
            <div className="bg-gradient-to-b from-[#e05841] to-[#c04a35] p-4 text-center">
              <h3 className="text-white font-semibold text-lg">Share Profile</h3>
              <p className="text-white/80 text-xs mt-0.5">@{profileData.username}</p>
            </div>
            
            <div className="p-4 space-y-4">
              <div className="flex justify-center">
                <div className="bg-white p-3 rounded-xl shadow-sm">
                  <QRCode
                    value={profileUrl}
                    size={120}
                    level="H"
                    fgColor="#e05841"
                  />
                </div>
              </div>
              
              <button
                onClick={() => {
                  navigator.clipboard.writeText(profileUrl);
                  hapticSuccess();
                  recordShareMutation.mutate('link_copy');
                  toast({ title: 'Copied!', description: 'Link copied to clipboard' });
                }}
                className="w-full flex items-center justify-between bg-gray-100 dark:bg-gray-800 rounded-lg px-3 py-2.5 group hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                <span className="text-xs text-gray-500 dark:text-gray-400 truncate flex-1 text-left">
                  {profileUrl}
                </span>
                <span className="text-xs font-semibold text-[#e05841] ml-2 group-hover:underline">Copy</span>
              </button>
              
              <div className="grid grid-cols-4 gap-2">
                <button
                  onClick={() => {
                    hapticFeedback('light');
                    recordShareMutation.mutate('whatsapp');
                    window.open(`https://wa.me/?text=${encodeURIComponent(`Check out my Tequila High Club profile! ${profileUrl}`)}`, '_blank');
                  }}
                  className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <div className="w-10 h-10 bg-[#25D366] rounded-full flex items-center justify-center">
                    <MessageCircle className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-[10px] text-gray-600 dark:text-gray-400">WhatsApp</span>
                </button>
                <button
                  onClick={() => {
                    hapticFeedback('light');
                    recordShareMutation.mutate('twitter');
                    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Check out my Tequila High Club profile! ${profileUrl}`)}`, '_blank');
                  }}
                  className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <div className="w-10 h-10 bg-black rounded-full flex items-center justify-center">
                    <span className="text-white font-bold text-sm">𝕏</span>
                  </div>
                  <span className="text-[10px] text-gray-600 dark:text-gray-400">X</span>
                </button>
                <button
                  onClick={() => {
                    hapticFeedback('light');
                    recordShareMutation.mutate('sms');
                    window.open(`sms:?body=${encodeURIComponent(`Check out my Tequila High Club profile! ${profileUrl}`)}`, '_blank');
                  }}
                  className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <div className="w-10 h-10 bg-[#34C759] rounded-full flex items-center justify-center">
                    <MessageCircle className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-[10px] text-gray-600 dark:text-gray-400">SMS</span>
                </button>
                <button
                  onClick={() => {
                    hapticFeedback('light');
                    recordShareMutation.mutate('email');
                    window.open(`mailto:?subject=${encodeURIComponent('Check out my Tequila High Club profile!')}&body=${encodeURIComponent(profileUrl)}`, '_blank');
                  }}
                  className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <div className="w-10 h-10 bg-[#e05841] rounded-full flex items-center justify-center">
                    <Mail className="w-5 h-5 text-white" />
                  </div>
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
      />
      
      <CreatePostModal
        isOpen={isCreatePostOpen}
        onClose={() => setIsCreatePostOpen(false)}
      />
      
      {/* Fullscreen Post Viewer */}
      <AnimatePresence>
        {fullscreenPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-white dark:bg-black z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-3">
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => {
                    hapticFeedback('light');
                    setIsPostActionSheetOpen(false);
                    setFullscreenPost(null);
                  }}
                  className="p-1"
                >
                  <ArrowLeft className="w-6 h-6 text-gray-900 dark:text-white" />
                </motion.button>
                <div className="flex items-center gap-2">
                  <img
                    src={profileData.avatar}
                    alt={profileData.displayName}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{profileData.username}</p>
                  </div>
                </div>
              </div>
              {isOwnProfile && (
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => {
                    hapticFeedback('light');
                    setIsPostActionSheetOpen(true);
                  }}
                  className="p-2"
                >
                  <MoreHorizontal className="w-6 h-6 text-gray-900 dark:text-white" />
                </motion.button>
              )}
            </div>

            {/* Post Media */}
            <div className="flex-1 bg-black flex items-center justify-center overflow-hidden">
              {fullscreenPost.imageUrl?.match(/\.(mp4|mov|webm)$/i) ? (
                <video
                  src={fullscreenPost.imageUrl}
                  className="w-full max-h-full object-contain"
                  controls
                  autoPlay
                  loop
                  playsInline
                />
              ) : (
                <img
                  src={fullscreenPost.imageUrl || 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800&fit=crop'}
                  alt="Post"
                  className="w-full max-h-full object-contain"
                />
              )}
            </div>

            {/* Post Actions & Info */}
            <div className="bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800">
              <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-4">
                  <AgaveIcon className="w-6 h-6 text-gray-900 dark:text-white" />
                  <MessageCircle className="w-6 h-6 text-gray-900 dark:text-white" />
                  <Share2 className="w-6 h-6 text-gray-900 dark:text-white" />
                </div>
                <Bookmark className="w-6 h-6 text-gray-900 dark:text-white" />
              </div>
              <div className="px-4 pb-3">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  {fullscreenPost.likes?.toLocaleString() || 0} likes
                </p>
                {fullscreenPost.content && (
                  <p className="text-sm text-gray-900 dark:text-white mt-1">
                    <span className="font-semibold">{profileData.username}</span>{' '}
                    {fullscreenPost.content}
                  </p>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  {fullscreenPost.createdAt ? new Date(fullscreenPost.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Recently'}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Action Sheet */}
      <AnimatePresence>
        {isPostActionSheetOpen && fullscreenPost && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-[60]"
              onClick={() => setIsPostActionSheetOpen(false)}
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 bg-gray-900 rounded-t-2xl z-[60] max-h-[80vh] overflow-hidden"
            >
              {/* Handle */}
              <div className="flex justify-center py-3">
                <div className="w-10 h-1 bg-gray-600 rounded-full" />
              </div>

              {/* Quick Actions */}
              <div className="flex justify-center gap-4 px-6 pb-4">
                <button 
                  onClick={() => {
                    hapticFeedback('light');
                    savePostMutation.mutate(fullscreenPost.id);
                    setIsPostActionSheetOpen(false);
                  }}
                  disabled={savePostMutation.isPending}
                  className="flex flex-col items-center gap-1.5"
                >
                  <div className="w-14 h-14 bg-gray-800 rounded-full flex items-center justify-center">
                    <Bookmark className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-xs text-white">{savePostMutation.isPending ? 'Saving...' : 'Save'}</span>
                </button>
                <button 
                  onClick={() => {
                    hapticFeedback('light');
                    setIsPostQRModalOpen(true);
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
                    const currentPinned = (fullscreenPost as any).isPinned ?? false;
                    pinPostMutation.mutate({ id: fullscreenPost.id, isPinned: !currentPinned });
                    setIsPostActionSheetOpen(false);
                  }}
                  disabled={pinPostMutation.isPending}
                  className="w-full px-4 py-4 flex items-center gap-4 text-white hover:bg-gray-800 transition-colors disabled:opacity-50"
                >
                  <Pin className="w-5 h-5" />
                  <span className="text-sm">
                    {pinPostMutation.isPending ? 'Updating...' : ((fullscreenPost as any).isPinned ? 'Unpin from profile' : 'Pin to your profile')}
                  </span>
                </button>
                <button
                  onClick={() => {
                    hapticFeedback('light');
                    const currentArchived = (fullscreenPost as any).isArchived ?? false;
                    archivePostMutation.mutate({ id: fullscreenPost.id, isArchived: !currentArchived });
                    setIsPostActionSheetOpen(false);
                  }}
                  disabled={archivePostMutation.isPending}
                  className="w-full px-4 py-4 flex items-center gap-4 text-white hover:bg-gray-800 transition-colors disabled:opacity-50"
                >
                  <Archive className="w-5 h-5" />
                  <span className="text-sm">
                    {archivePostMutation.isPending ? 'Updating...' : ((fullscreenPost as any).isArchived ? 'Unarchive' : 'Archive')}
                  </span>
                </button>
                <button
                  onClick={() => {
                    hapticFeedback('light');
                    const currentHidden = (fullscreenPost as any).hideLikeCount ?? false;
                    hideLikesMutation.mutate({ id: fullscreenPost.id, hideLikeCount: !currentHidden });
                    setIsPostActionSheetOpen(false);
                  }}
                  disabled={hideLikesMutation.isPending}
                  className="w-full px-4 py-4 flex items-center gap-4 text-white hover:bg-gray-800 transition-colors disabled:opacity-50"
                >
                  <EyeOff className="w-5 h-5" />
                  <span className="text-sm">
                    {hideLikesMutation.isPending ? 'Updating...' : ((fullscreenPost as any).hideLikeCount ? 'Show like count' : 'Hide like count')}
                  </span>
                </button>
                <button
                  onClick={() => {
                    hapticFeedback('light');
                    const currentDisabled = (fullscreenPost as any).commentsDisabled ?? false;
                    toggleCommentsMutation.mutate({ id: fullscreenPost.id, commentsDisabled: !currentDisabled });
                    setIsPostActionSheetOpen(false);
                  }}
                  disabled={toggleCommentsMutation.isPending}
                  className="w-full px-4 py-4 flex items-center gap-4 text-white hover:bg-gray-800 transition-colors disabled:opacity-50"
                >
                  <MessageSquareOff className="w-5 h-5" />
                  <span className="text-sm">
                    {toggleCommentsMutation.isPending ? 'Updating...' : ((fullscreenPost as any).commentsDisabled ? 'Turn on commenting' : 'Turn off commenting')}
                  </span>
                </button>
                <button
                  onClick={() => {
                    hapticFeedback('light');
                    setEditCaption(fullscreenPost.content || '');
                    setSelectedPost(fullscreenPost);
                    setIsPostActionSheetOpen(false);
                    setIsEditModalOpen(true);
                  }}
                  className="w-full px-4 py-4 flex items-center gap-4 text-white hover:bg-gray-800 transition-colors"
                >
                  <Pencil className="w-5 h-5" />
                  <span className="text-sm">Edit</span>
                </button>
                <button
                  onClick={() => {
                    hapticFeedback('light');
                    setSelectedPost(fullscreenPost);
                    setIsPostActionSheetOpen(false);
                    setIsDeleteModalOpen(true);
                  }}
                  className="w-full px-4 py-4 flex items-center gap-4 text-red-500 hover:bg-gray-800 transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                  <span className="text-sm">Delete</span>
                </button>
              </div>

              {/* Cancel Button */}
              <div className="p-4 pt-2">
                <button
                  onClick={() => setIsPostActionSheetOpen(false)}
                  className="w-full py-3 bg-gray-800 rounded-xl text-white font-medium hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Post QR Code Modal */}
      <Dialog open={isPostQRModalOpen} onOpenChange={setIsPostQRModalOpen}>
        <DialogContent className="max-w-[300px] mx-auto p-0 overflow-hidden rounded-2xl">
          <div className="bg-gradient-to-b from-[#e05841] to-[#c04a35] p-4 text-center">
            <h3 className="text-white font-semibold text-lg">Share Post</h3>
          </div>
          <div className="p-6 flex flex-col items-center gap-4">
            <div className="bg-white p-3 rounded-xl shadow-sm">
              <QRCode
                value={`https://tequilahigh.club/post/${fullscreenPost?.id || ''}`}
                size={150}
                level="H"
                fgColor="#e05841"
              />
            </div>
            <p className="text-xs text-gray-500 text-center">Scan to view this post</p>
            <button
              onClick={() => {
                navigator.clipboard.writeText(`https://tequilahigh.club/post/${fullscreenPost?.id || ''}`);
                hapticSuccess();
                toast({ title: 'Copied!', description: 'Post link copied to clipboard' });
              }}
              className="w-full py-2.5 bg-[#e05841] text-white rounded-lg font-medium text-sm hover:bg-[#c04a35] transition-colors"
            >
              Copy Link
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <MediaFullscreenModal
        isOpen={!!fullscreenMedia}
        onClose={() => setFullscreenMedia(null)}
        media={fullscreenMedia?.media || []}
        initialIndex={fullscreenMedia?.initialIndex || 0}
      />
    </MobileLayout>
  );
}
