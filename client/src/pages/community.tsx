import MobileLayout from "@/components/mobile-layout";
import CreatePostModal from "@/components/create-post-modal";
import MediaCarousel from "@/components/media-carousel";
import MediaFullscreenModal from "@/components/media-fullscreen-modal";
import AnimatedHeart from "@/components/animated-heart";
import EmptyState from "@/components/empty-state";
import { PostSkeleton } from "@/components/shimmer-skeleton";
import PageTransition from "@/components/page-transition";
import ContextMenu from "@/components/context-menu";
import StoriesBar from "@/components/stories-bar";
import { ShareToStoryModal } from "@/components/share-to-story-modal";
import { CommentsModal } from "@/components/comments-modal";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Heart, MessageCircle, Send, Gift, Edit3, Share2, Bookmark, Flag, Copy, Loader2, Volume2, VolumeX, UserPlus, X, Play, Eye } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { useToast } from "@/hooks/use-toast";
import type { CommunityPost, CommunityPostMedia, PostComment } from "@shared/schema";

type PostCommentWithUser = PostComment & { username: string; avatar?: string };

type CommunityPostWithUser = CommunityPost & { 
  username: string; 
  avatar?: string; 
  media?: CommunityPostMedia[];
  topComments?: PostCommentWithUser[];
};

type PostsResponse = {
  posts: CommunityPostWithUser[];
  hasMore: boolean;
};

const parseContent = (content: string) => {
  const parts: (string | JSX.Element)[] = [];
  const regex = /(@\w+|#\w+)/g;
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push(content.slice(lastIndex, match.index));
    }
    const text = match[0];
    if (text.startsWith('@')) {
      const username = text.slice(1);
      parts.push(
        <Link key={key++} href={`/user/${username}`}>
          <span className="text-brand-red hover:underline cursor-pointer font-medium">{text}</span>
        </Link>
      );
    } else if (text.startsWith('#')) {
      parts.push(
        <span key={key++} className="text-blue-500 dark:text-blue-400 cursor-pointer hover:underline">{text}</span>
      );
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < content.length) {
    parts.push(content.slice(lastIndex));
  }
  return parts;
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

export default function Community() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [fullscreenMedia, setFullscreenMedia] = useState<{
    media: CommunityPostMedia[];
    initialIndex: number;
  } | null>(null);
  const [likedPosts, setLikedPosts] = useState<Set<number>>(new Set());
  const [savedPosts, setSavedPosts] = useState<Set<number>>(new Set());
  const [showHeartAnimation, setShowHeartAnimation] = useState<number | null>(null);
  const [allPosts, setAllPosts] = useState<CommunityPostWithUser[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [sharePost, setSharePost] = useState<CommunityPostWithUser | null>(null);
  const [commentsPostId, setCommentsPostId] = useState<number | null>(null);
  const lastTapRef = useRef<{ postId: number; time: number } | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const pullStartY = useRef<number>(0);
  const [pullDistance, setPullDistance] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [dismissedSuggestions, setDismissedSuggestions] = useState(false);
  const { toast } = useToast();

  // Get user profile from localStorage
  const getUserProfile = () => {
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

  const userProfile = getUserProfile();
  
  // User stats - would come from API in production
  const userStats = {
    posts: 3,
    followers: 87,
    following: 43,
  };

  // Suggested users data
  const suggestedUsers = [
    { id: 10, username: "tequila_sommelier", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=60&h=60&fit=crop", isOnline: true },
    { id: 11, username: "agave_explorer", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=60&h=60&fit=crop", isOnline: false },
    { id: 12, username: "mezcal_master", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=60&h=60&fit=crop", isOnline: true },
    { id: 13, username: "jalisco_native", avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=60&h=60&fit=crop", isOnline: false },
  ];

  const { data: savedData } = useQuery<{ savedPostIds: number[] }>({
    queryKey: ["/api/community/saved"],
    staleTime: 0,
  });

  useEffect(() => {
    if (savedData?.savedPostIds) {
      setSavedPosts(new Set(savedData.savedPostIds));
    }
  }, [savedData]);
  
  const { data, isLoading, refetch } = useQuery<PostsResponse>({
    queryKey: ["/api/community/posts", 0, "smart"],
    queryFn: async () => {
      // Smart algorithmic feed: prioritizes following + trending
      const response = await fetch(`/api/community/posts?limit=10&offset=0&sortBy=trending`);
      if (!response.ok) throw new Error('Failed to fetch posts');
      return response.json();
    },
  });

  // Pull-to-refresh handler
  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    hapticFeedback('medium');
    try {
      await refetch();
      setAllPosts([]);
      setOffset(0);
      setHasMore(true);
    } finally {
      setIsRefreshing(false);
      setPullDistance(0);
    }
  };

  // Touch handlers for pull-to-refresh
  const handleTouchStart = (e: React.TouchEvent) => {
    if (window.scrollY <= 0) {
      pullStartY.current = e.touches[0].clientY;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (window.scrollY <= 0 && pullStartY.current > 0) {
      const distance = Math.max(0, e.touches[0].clientY - pullStartY.current);
      setPullDistance(Math.min(distance * 0.5, 80));
    }
  };

  const handleTouchEnd = () => {
    if (pullDistance > 60) {
      handleRefresh();
    } else {
      setPullDistance(0);
    }
    pullStartY.current = 0;
  };

  useEffect(() => {
    if (data?.posts) {
      setAllPosts(data.posts);
      setHasMore(data.hasMore);
      setOffset(data.posts.length);
    }
  }, [data]);

  const fetchNextPage = async () => {
    if (isFetchingMore || !hasMore) return;
    setIsFetchingMore(true);
    try {
      const response = await fetch(`/api/community/posts?limit=10&offset=${offset}&sortBy=trending`);
      if (!response.ok) throw new Error('Failed to fetch posts');
      const result: PostsResponse = await response.json();
      if (result.posts && result.posts.length > 0) {
        setAllPosts(prev => [...prev, ...result.posts]);
        setOffset(prev => prev + result.posts.length);
        setHasMore(result.hasMore);
      } else {
        setHasMore(false);
      }
    } catch (error) {
      console.error('Error fetching more posts:', error);
    } finally {
      setIsFetchingMore(false);
    }
  };

  const posts = allPosts;

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isFetchingMore) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 }
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => observer.disconnect();
  }, [hasMore, isFetchingMore, offset]);

  const likeMutation = useMutation({
    mutationFn: async (postId: number) => {
      return apiRequest('POST', `/api/community/posts/${postId}/like`);
    },
    onMutate: async (postId) => {
      hapticSuccess();
      setLikedPosts(prev => new Set(prev).add(postId));
    },
    onSuccess: (_, postId) => {
      queryClient.invalidateQueries({ queryKey: ["/api/community/posts"] });
      toast({
        title: "Liked! 🥃",
        description: "You liked this post",
      });
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (postId: number): Promise<{ saved: boolean; postId: number }> => {
      const response = await apiRequest('POST', `/api/community/posts/${postId}/save`);
      const data = await response.json();
      return { ...data, postId };
    },
    onMutate: async (postId) => {
      hapticFeedback('medium');
    },
    onSuccess: (data: { saved: boolean; postId: number }) => {
      setSavedPosts(prev => {
        const newSet = new Set(prev);
        if (data.saved) {
          newSet.add(data.postId);
        } else {
          newSet.delete(data.postId);
        }
        return newSet;
      });
      queryClient.invalidateQueries({ queryKey: ["/api/community/saved"] });
      toast({
        title: data.saved ? "Saved! 📌" : "Removed from saved",
        description: data.saved ? "Post saved to your collection" : "Post removed from saved",
      });
    },
  });

  const handleShare = async (post: CommunityPostWithUser) => {
    hapticFeedback('light');
    const shareUrl = `${window.location.origin}/community?post=${post.id}`;
    const shareData = {
      title: `Post by @${post.username}`,
      text: post.content.slice(0, 100) + (post.content.length > 100 ? '...' : ''),
      url: shareUrl,
    };
    
    if (navigator.share && navigator.canShare?.(shareData)) {
      try {
        await navigator.share(shareData);
        toast({ title: "Shared! 🎉" });
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          await navigator.clipboard.writeText(shareUrl);
          toast({ title: "Link copied! 📋" });
        }
      }
    } else {
      await navigator.clipboard.writeText(shareUrl);
      toast({ title: "Link copied! 📋" });
    }
  };

  const handleDoubleTap = (postId: number) => {
    const now = Date.now();
    if (lastTapRef.current?.postId === postId && now - lastTapRef.current.time < 300) {
      if (!likedPosts.has(postId)) {
        setShowHeartAnimation(postId);
        likeMutation.mutate(postId);
        setTimeout(() => setShowHeartAnimation(null), 800);
      }
      lastTapRef.current = null;
    } else {
      lastTapRef.current = { postId, time: now };
    }
  };

  const handleLikeClick = (postId: number) => {
    hapticFeedback('medium');
    if (!likedPosts.has(postId)) {
      likeMutation.mutate(postId);
    }
  };

  const formatTimeAgo = (createdAt: Date | null) => {
    if (!createdAt) return '2 hours ago';
    const hours = Math.floor((Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60));
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const getPostContextMenuItems = (post: CommunityPostWithUser) => [
    {
      label: 'Share to Story',
      icon: <Share2 className="w-5 h-5 text-[#e05841]" />,
      onClick: () => setSharePost(post),
    },
    {
      label: 'Share Post',
      icon: <Send className="w-5 h-5" />,
      onClick: () => handleShare(post),
    },
    {
      label: savedPosts.has(post.id) ? 'Remove from Saved' : 'Save Post',
      icon: <Bookmark className={`w-5 h-5 ${savedPosts.has(post.id) ? 'fill-current' : ''}`} />,
      onClick: () => saveMutation.mutate(post.id),
    },
    {
      label: 'Copy Text',
      icon: <Copy className="w-5 h-5" />,
      onClick: () => {
        navigator.clipboard.writeText(post.content || '');
        toast({ title: 'Text copied!' });
      },
    },
    {
      label: 'Not interested',
      icon: <X className="w-5 h-5" />,
      onClick: () => toast({ title: 'Got it', description: 'We\'ll show you less content like this.' }),
    },
    {
      label: 'Report Post',
      icon: <Flag className="w-5 h-5" />,
      onClick: () => toast({ title: 'Post reported', description: 'We\'ll review this post.' }),
      destructive: true,
    },
  ];

  return (
    <MobileLayout>
      <PageTransition>
        <main 
          className="pb-20 bg-gray-50/50 dark:bg-gray-900 min-h-screen"
        >
          <StoriesBar />

          <section className="bg-white dark:bg-gray-900 px-4 py-5 border-b border-gray-100 dark:border-gray-800">
            {/* User Profile Header - matching Profile page */}
            <div className="flex items-center gap-4 mb-5">
              <Link href={`/club-profile/${userProfile.username}`}>
                <motion.img
                  src={userProfile.avatar}
                  alt="Your profile"
                  className="w-16 h-16 rounded-full object-cover border-2 border-gray-100 dark:border-gray-700 cursor-pointer"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                />
              </Link>
              <div className="flex-1">
                <h2 className="font-bold text-lg text-gray-900 dark:text-white">{userProfile.displayName}</h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm">@{userProfile.username}</p>
              </div>
              <Link href="/profile">
                <motion.button
                  className="px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300"
                  whileTap={{ scale: 0.95 }}
                >
                  Edit Profile
                </motion.button>
              </Link>
            </div>
            
            <div className="flex justify-around mb-5">
              <motion.button 
                className="stat-card" 
                data-testid="stat-posts"
                whileTap={{ scale: 0.95 }}
                onClick={() => hapticFeedback('light')}
              >
                <div className="stat-value">{userStats.posts}</div>
                <div className="stat-label">Posts</div>
              </motion.button>
              <motion.button 
                className="stat-card" 
                data-testid="stat-followers"
                whileTap={{ scale: 0.95 }}
                onClick={() => hapticFeedback('light')}
              >
                <div className="stat-value">{userStats.followers}</div>
                <div className="stat-label">Followers</div>
              </motion.button>
              <motion.button 
                className="stat-card" 
                data-testid="stat-following"
                whileTap={{ scale: 0.95 }}
                onClick={() => hapticFeedback('light')}
              >
                <div className="stat-value">{userStats.following}</div>
                <div className="stat-label">Following</div>
              </motion.button>
            </div>
            
            <div className="flex gap-2.5">
              <Link href="/messages" className="flex-1">
                <motion.button 
                  className="btn-secondary flex items-center justify-center gap-2 w-full"
                  data-testid="button-messages"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => hapticFeedback('light')}
                >
                  <Send className="w-4 h-4" />
                  <span className="text-sm">Messages</span>
                </motion.button>
              </Link>
              
              <Link href="/send-shot" className="flex-1">
                <motion.button 
                  className="btn-secondary flex items-center justify-center gap-2 w-full hover:border-brand-red"
                  data-testid="button-send-shot"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => hapticFeedback('light')}
                >
                  <Gift className="w-4 h-4 text-brand-red" />
                  <span className="text-sm">Send Shot</span>
                </motion.button>
              </Link>
              
              <motion.button 
                onClick={() => {
                  hapticFeedback('medium');
                  setIsCreateModalOpen(true);
                }}
                className="btn-primary flex items-center justify-center gap-2"
                data-testid="button-create-post"
                whileTap={{ scale: 0.97 }}
              >
                <Edit3 className="w-4 h-4" />
                <span className="text-sm">Post</span>
              </motion.button>
            </div>
          </section>

          {/* Pull-to-refresh indicator */}
          <motion.div
            className="flex justify-center items-center overflow-hidden bg-white dark:bg-gray-900"
            style={{ height: pullDistance }}
            animate={{ height: pullDistance }}
          >
            {pullDistance > 0 && (
              <motion.div
                className={`w-6 h-6 border-2 border-[#e05841] border-t-transparent rounded-full ${isRefreshing ? 'animate-spin' : ''}`}
                style={{ 
                  rotate: pullDistance * 3,
                  opacity: Math.min(pullDistance / 60, 1)
                }}
              />
            )}
          </motion.div>

          <section 
            className="space-y-0"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            {isLoading ? (
              [...Array(3)].map((_, i) => (
                <PostSkeleton key={i} />
              ))
            ) : posts && posts.length > 0 ? (
              <>
                {posts.map((post, index) => (
                  <ContextMenu
                    key={post.id}
                    items={getPostContextMenuItems(post)}
                  >
                    <motion.div 
                      className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 relative"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(index * 0.05, 0.5) }}
                    >
                      <div className="flex items-center gap-3 px-4 py-3">
                        <Link href={`/user/${post.username}`}>
                          <div className="relative">
                            <motion.img 
                              src={post.avatar || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=60&h=60"} 
                              alt="User avatar"
                              className="avatar avatar-md cursor-pointer"
                              data-testid={`img-avatar-${post.id}`}
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                            />
                            {/* Activity indicator - show randomly for demo */}
                            {post.id % 3 === 0 && (
                              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-800" />
                            )}
                          </div>
                        </Link>
                        <div className="flex-1 min-w-0">
                          <Link href={`/user/${post.username}`}>
                            <h4 
                              className="post-author hover:text-brand-red cursor-pointer transition-colors truncate"
                              data-testid={`link-username-${post.id}`}
                            >
                              @{post.username}
                            </h4>
                          </Link>
                          <p className="post-time">{formatTimeAgo(post.createdAt)}</p>
                        </div>
                        {/* Rating removed per user request */}
                      </div>
                      
                      <div 
                        className="relative"
                        onClick={() => handleDoubleTap(post.id)}
                      >
                        {post.media && post.media.length > 0 ? (
                          <MediaCarousel 
                            media={post.media}
                            className=""
                            postId={post.id}
                            onMediaClick={(mediaItem) => {
                              const mediaIndex = post.media?.findIndex(m => m.id === mediaItem.id) || 0;
                              setFullscreenMedia({
                                media: post.media || [],
                                initialIndex: mediaIndex
                              });
                            }}
                          />
                        ) : post.imageUrl?.match(/\.(mp4|mov|webm)$/i) ? (
                          <div className="relative w-full aspect-[4/5]">
                            <video
                              src={post.imageUrl}
                              className="w-full h-full object-cover"
                              autoPlay
                              loop
                              muted={isMuted}
                              playsInline
                            />
                            {/* Views counter on video */}
                            <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-sm px-2.5 py-1 rounded-full flex items-center gap-1.5">
                              <Eye className="w-4 h-4 text-white" />
                              <span className="text-white text-sm font-medium">{((post.id * 127 + 89) % 5000 + 500).toLocaleString()}</span>
                            </div>
                            {/* Sound toggle */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsMuted(!isMuted);
                                hapticFeedback('light');
                              }}
                              className="absolute bottom-4 right-4 w-10 h-10 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center text-white"
                            >
                              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                            </button>
                          </div>
                        ) : post.imageUrl ? (
                          <img 
                            src={post.imageUrl}
                            alt="Post content"
                            className="w-full aspect-[4/5] object-cover"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.src = 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400&h=500&fit=crop';
                            }}
                          />
                        ) : null}
                        
                        <AnimatedHeart show={showHeartAnimation === post.id} />
                      </div>
                      
                      <div className="px-4 pt-3 pb-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-4">
                            <motion.button 
                              onClick={() => handleLikeClick(post.id)}
                              className={`flex items-center gap-1.5 ${likedPosts.has(post.id) ? 'text-[#e05841]' : 'text-gray-700 dark:text-gray-300'}`}
                              data-testid={`button-like-${post.id}`}
                              whileTap={{ scale: 1.2 }}
                            >
                              <motion.div
                                animate={likedPosts.has(post.id) ? { scale: [1, 1.3, 1] } : {}}
                                transition={{ duration: 0.3 }}
                              >
                                <Heart className={`w-6 h-6 ${likedPosts.has(post.id) ? 'fill-current' : ''}`} />
                              </motion.div>
                            </motion.button>
                            <motion.button 
                              className="flex items-center gap-1 text-gray-700 dark:text-gray-300"
                              data-testid={`button-comment-${post.id}`}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => {
                                hapticFeedback('light');
                                setCommentsPostId(post.id);
                              }}
                            >
                              <MessageCircle className="w-6 h-6" />
                              {(post.comments || 0) > 0 && (
                                <span className="text-sm font-medium">{post.comments}</span>
                              )}
                            </motion.button>
                            <motion.button 
                              className="flex items-center gap-1 text-gray-700 dark:text-gray-300"
                              data-testid={`button-share-${post.id}`}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => handleShare(post)}
                            >
                              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
                              </svg>
                              {/* Share count would be shown here when tracking is implemented */}
                            </motion.button>
                          </div>
                          <motion.button 
                            className={`${savedPosts.has(post.id) ? 'text-[#e05841]' : 'text-gray-700 dark:text-gray-300'}`}
                            data-testid={`button-save-${post.id}`}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => saveMutation.mutate(post.id)}
                          >
                            <Bookmark className={`w-6 h-6 ${savedPosts.has(post.id) ? 'fill-current' : ''}`} />
                          </motion.button>
                        </div>
                        
                        {/* Instagram-style "Liked by X and Y others" */}
                        {((post.likes || 0) + (likedPosts.has(post.id) ? 1 : 0)) > 0 && (
                          <div className="flex items-center gap-2 mb-1">
                            <div className="flex -space-x-2">
                              <div className="w-5 h-5 rounded-full bg-gradient-to-r from-[#e05841] to-[#f2994a] border border-white dark:border-gray-800" />
                            </div>
                            <p className="text-sm text-gray-900 dark:text-white">
                              Liked by <span className="font-semibold">tequila_lover</span>
                              {((post.likes || 0) + (likedPosts.has(post.id) ? 1 : 0)) > 1 && (
                                <> and <span className="font-semibold">{((post.likes || 0) + (likedPosts.has(post.id) ? 1 : 0)) - 1} others</span></>
                              )}
                            </p>
                          </div>
                        )}

                        {/* One-line caption with username */}
                        <p className="text-sm text-gray-900 dark:text-white line-clamp-1">
                          <span className="font-semibold">@{post.username}</span>{' '}
                          {post.content}
                        </p>

                        {/* Time ago display */}
                        <p className="text-xs text-gray-400 mt-1.5">{formatTimeAgo(post.createdAt)}</p>
                      </div>
                    </motion.div>
                  </ContextMenu>
                ))}

                {/* Suggested Users Card - appears after posts */}
                {!dismissedSuggestions && posts.length > 2 && (
                  <motion.div 
                    className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 px-4 py-4"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Suggested for you</h3>
                      <button 
                        onClick={() => setDismissedSuggestions(true)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
                      {suggestedUsers.map((user) => (
                        <Link key={user.id} href={`/user/${user.username}`}>
                          <motion.div 
                            className="flex flex-col items-center w-[90px] p-3 bg-gray-50 dark:bg-gray-700 rounded-xl"
                            whileTap={{ scale: 0.95 }}
                          >
                            <div className="relative mb-2">
                              <img 
                                src={user.avatar}
                                alt={user.username}
                                className="w-14 h-14 rounded-full object-cover"
                              />
                              {/* Activity indicator - green dot for online */}
                              {user.isOnline && (
                                <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-white dark:border-gray-700" />
                              )}
                            </div>
                            <span className="text-xs font-medium text-gray-900 dark:text-white truncate w-full text-center">
                              @{user.username.slice(0, 10)}
                            </span>
                            <button 
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                hapticFeedback('medium');
                                toast({ title: `Following @${user.username}!` });
                              }}
                              className="mt-2 px-4 py-1.5 bg-[#e05841] text-white text-xs font-medium rounded-lg"
                            >
                              Follow
                            </button>
                          </motion.div>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
                
                <div ref={loadMoreRef} className="py-4 flex justify-center">
                  {isFetchingMore && (
                    <div className="flex items-center space-x-2 text-gray-500 dark:text-gray-400">
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span className="text-sm">Loading more...</span>
                    </div>
                  )}
                  {!hasMore && posts.length > 0 && (
                    <p className="text-sm text-gray-500 dark:text-gray-400">You're all caught up! 🎉</p>
                  )}
                </div>
              </>
            ) : (
              <EmptyState type="community" />
            )}
          </section>
        </main>
      </PageTransition>
      
      <CreatePostModal 
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
      
      <MediaFullscreenModal
        isOpen={!!fullscreenMedia}
        onClose={() => setFullscreenMedia(null)}
        media={fullscreenMedia?.media || []}
        initialIndex={fullscreenMedia?.initialIndex || 0}
      />
      
      <ShareToStoryModal
        isOpen={!!sharePost}
        onClose={() => setSharePost(null)}
        postId={sharePost?.id || 0}
        postImage={sharePost?.media?.[0]?.mediaUrl}
        postContent={sharePost?.content}
        postUsername={sharePost?.username}
      />
      
      <CommentsModal
        isOpen={!!commentsPostId}
        onClose={() => setCommentsPostId(null)}
        postId={commentsPostId || 0}
      />
    </MobileLayout>
  );
}
