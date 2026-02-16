import MobileLayout from "@/components/mobile-layout";
import ErrorBoundary from "@/components/error-boundary";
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
import ShareSheetModal from "@/components/share-sheet-modal";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useQuery, useMutation } from "@tanstack/react-query";
import { MessageCircle, Send, Gift, Edit3, Share2, Bookmark, Flag, Copy, Loader2, Volume2, VolumeX, UserPlus, X, Play, Eye } from "lucide-react";
import AgaveIcon from "@/components/agave-icon";
import { useState, useRef, useEffect, useCallback } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { useToast } from "@/hooks/use-toast";
import { useAppUser } from "@/hooks/use-app-user";
import type { CommunityPost, CommunityPostMedia, PostComment } from "@shared/schema";

// Custom hook for post impression tracking
function useImpressionTracker(userId: number | null) {
  const trackedPosts = useRef<Set<number>>(new Set());
  
  const trackImpression = useCallback((postId: number) => {
    if (trackedPosts.current.has(postId) || !userId) return;
    trackedPosts.current.add(postId);
    
    fetch('/api/engagement/impression', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, postId }),
    }).catch(() => {});
  }, [userId]);
  
  return { trackImpression };
}

// Custom hook for video watch time tracking
function useWatchTimeTracker(userId: number | null) {
  const watchSessions = useRef<Map<number, { startTime: number; lastUpdate: number }>>(new Map());
  
  const startWatching = useCallback((postId: number) => {
    if (!watchSessions.current.has(postId)) {
      watchSessions.current.set(postId, { startTime: Date.now(), lastUpdate: Date.now() });
    }
  }, []);
  
  const stopWatching = useCallback((postId: number) => {
    const session = watchSessions.current.get(postId);
    if (session) {
      const watchTime = (Date.now() - session.startTime) / 1000;
      if (watchTime >= 1 && userId) {
        fetch('/api/engagement/watch-time', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            userId, 
            postId, 
            watchTimeSeconds: Math.round(watchTime),
            completionPercentage: Math.min(100, Math.round(watchTime * 10)),
          }),
        }).catch(() => {});
      }
      watchSessions.current.delete(postId);
    }
  }, [userId]);
  
  return { startWatching, stopWatching };
}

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

// Suggested Posts horizontal scroll component
const SuggestedPostsSection = ({ 
  posts, 
  onDismiss,
  onFollowClick 
}: { 
  posts: CommunityPostWithUser[];
  onDismiss: () => void;
  onFollowClick: (userId: number, username: string) => void;
}) => {
  if (!posts || posts.length === 0) return null;
  
  return (
    <motion.div 
      className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 py-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 mb-3">
        <span className="text-sm font-semibold text-gray-900 dark:text-white">Suggested for you</span>
        <button 
          onClick={onDismiss}
          className="text-xs text-[#e05841] font-medium"
        >
          See All
        </button>
      </div>
      
      {/* Horizontal scroll */}
      <div className="flex gap-3 overflow-x-auto px-4 pb-2 scrollbar-hide snap-x snap-mandatory">
        {posts.map((post) => (
          <div 
            key={post.id} 
            className="flex-shrink-0 w-40 snap-start"
          >
            <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-3 flex flex-col items-center">
              {/* User avatar */}
              <div className="w-16 h-16 rounded-full bg-gradient-to-r from-[#e05841] to-[#f2994a] p-0.5 mb-2">
                <div className="w-full h-full rounded-full bg-white dark:bg-gray-800 flex items-center justify-center">
                  {post.avatar ? (
                    <img src={post.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                  ) : (
                    <span className="text-lg font-bold text-[#e05841]">
                      {post.username?.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
              </div>
              
              {/* Username */}
              <p className="font-semibold text-sm text-gray-900 dark:text-white truncate w-full text-center">
                {post.username}
              </p>
              
              {/* Reason */}
              <p className="text-xs text-gray-500 dark:text-gray-400 text-center mb-2 truncate w-full">
                Popular in community
              </p>
              
              {/* Follow button */}
              <motion.button
                className="w-full py-1.5 bg-[#e05841] text-white text-sm font-semibold rounded-lg"
                whileTap={{ scale: 0.95 }}
                onClick={() => onFollowClick(post.userId, post.username)}
              >
                Follow
              </motion.button>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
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
  level: 5,
  xp: 1250,
  streak: 12,
};

const PROFILE_STORAGE_KEY = 'thc_user_profile';

export default function Community() {
  const { user: appUser, userId } = useAppUser();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [fullscreenMedia, setFullscreenMedia] = useState<{
    media: CommunityPostMedia[];
    initialIndex: number;
  } | null>(null);
  const [savedPosts, setSavedPosts] = useState<Set<number>>(new Set());
  const [showHeartAnimation, setShowHeartAnimation] = useState<number | null>(null);
  const [allPosts, setAllPosts] = useState<CommunityPostWithUser[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedType, setFeedType] = useState<'for_you' | 'following'>('for_you');
  const [sharePost, setSharePost] = useState<CommunityPostWithUser | null>(null);
  const [commentsPostId, setCommentsPostId] = useState<number | null>(null);
  const [shareSheetPost, setShareSheetPost] = useState<CommunityPostWithUser | null>(null);
  const lastTapRef = useRef<{ postId: number; time: number } | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const pullStartY = useRef<number>(0);
  const [pullDistance, setPullDistance] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [dismissedSuggestions, setDismissedSuggestions] = useState(false);
  const [likesModalPostId, setLikesModalPostId] = useState<number | null>(null);
  const videoRefs = useRef<Map<number, HTMLVideoElement>>(new Map());
  const postRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const { toast } = useToast();
  
  // Algorithm tracking hooks
  const { trackImpression } = useImpressionTracker(userId);
  const { startWatching, stopWatching } = useWatchTimeTracker(userId);
  
  // Intersection Observer for impression tracking
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const postId = parseInt(entry.target.getAttribute('data-post-id') || '0');
          if (entry.isIntersecting && postId) {
            trackImpression(postId);
            
            // Check if this post has video and start watch time tracking
            const videoEl = videoRefs.current.get(postId);
            if (videoEl) {
              videoEl.play().catch(() => {});
              startWatching(postId);
            }
          } else if (!entry.isIntersecting && postId) {
            // Stop video and end watch session when scrolled away
            const videoEl = videoRefs.current.get(postId);
            if (videoEl) {
              videoEl.pause();
              stopWatching(postId);
            }
          }
        });
      },
      { threshold: 0.5 } // 50% of post visible triggers tracking
    );
    
    // Observe all posts
    postRefs.current.forEach((el) => observer.observe(el));
    
    return () => observer.disconnect();
  }, [allPosts, trackImpression, startWatching, stopWatching]);

  // Fetch liked post IDs from API
  const { data: likedIdsData } = useQuery<{ likedPostIds: number[] }>({
    queryKey: ["/api/community/liked-ids"],
    enabled: !!userId,
    staleTime: 0,
  });

  const likedPosts = new Set(likedIdsData?.likedPostIds || []);

  // Fetch likers for the currently open likes modal
  const { data: likersData } = useQuery<{ username: string; displayName: string; avatar: string | null; isFollowing: boolean }[]>({
    queryKey: ["/api/community/posts", likesModalPostId, "likers"],
    queryFn: async () => {
      if (!likesModalPostId) return [];
      const res = await fetch(`/api/community/posts/${likesModalPostId}/likers`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!likesModalPostId,
  });

  const userProfile = appUser ? {
    displayName: appUser.displayName || appUser.username,
    username: appUser.username,
    bio: appUser.bio || DEFAULT_PROFILE.bio,
    location: appUser.location || DEFAULT_PROFILE.location,
    website: appUser.website || '',
    favoriteTequila: appUser.favoriteTequila || DEFAULT_PROFILE.favoriteTequila,
    avatar: appUser.avatar || DEFAULT_PROFILE.avatar,
    level: appUser.level || DEFAULT_PROFILE.level,
    xp: appUser.xp || DEFAULT_PROFILE.xp,
    streak: appUser.streakDays || DEFAULT_PROFILE.streak,
  } : DEFAULT_PROFILE;

  const userStats = {
    posts: appUser?.postCount || 0,
    followers: appUser?.followerCount || 0,
    following: appUser?.followingCount || 0,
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
    queryKey: ["/api/feed/personalized", feedType],
    queryFn: async () => {
      // Personalized algorithmic feed with For You or Following
      const response = await fetch(`/api/feed/personalized?limit=10&offset=0&feedType=${feedType}&userId=${userId || ''}`);
      if (!response.ok) {
        // Fallback to regular posts if personalized feed fails
        const fallback = await fetch(`/api/community/posts?limit=10&offset=0&sortBy=trending`);
        if (!fallback.ok) throw new Error('Failed to fetch posts');
        return fallback.json();
      }
      return response.json();
    },
  });

  // Fetch suggested posts for discovery break
  const { data: suggestedPosts } = useQuery<CommunityPostWithUser[]>({
    queryKey: ["/api/feed/suggested"],
    queryFn: async () => {
      const response = await fetch(`/api/feed/suggested?userId=${userId || ''}&limit=5`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: feedType === 'for_you' && !dismissedSuggestions,
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  // Reset posts when feed type changes
  useEffect(() => {
    setAllPosts([]);
    setOffset(0);
    setHasMore(true);
    refetch();
  }, [feedType]);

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
      const response = await fetch(`/api/feed/personalized?limit=10&offset=${offset}&feedType=${feedType}&userId=${userId || ''}`);
      if (!response.ok) {
        // Fallback to regular posts
        const fallback = await fetch(`/api/community/posts?limit=10&offset=${offset}&sortBy=trending`);
        if (!fallback.ok) throw new Error('Failed to fetch posts');
        const result: PostsResponse = await fallback.json();
        if (result.posts && result.posts.length > 0) {
          setAllPosts(prev => {
            const existingIds = new Set(prev.map(p => p.id));
            const newPosts = result.posts.filter(p => !existingIds.has(p.id));
            return [...prev, ...newPosts];
          });
          setOffset(prev => prev + result.posts.length);
          setHasMore(result.hasMore);
        } else {
          setHasMore(false);
        }
        return;
      }
      const result: PostsResponse = await response.json();
      if (result.posts && result.posts.length > 0) {
        setAllPosts(prev => {
          const existingIds = new Set(prev.map(p => p.id));
          const newPosts = result.posts.filter(p => !existingIds.has(p.id));
          return [...prev, ...newPosts];
        });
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

  // Track engagement with interest updates
  const trackEngagement = async (action: string, targetType: string, targetId: number) => {
    if (!userId) return;
    try {
      await fetch('/api/engagement/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, action, targetType, targetId })
      });
    } catch (error) {
      // Silently fail - non-critical
    }
  };

  // Not interested handler
  const handleNotInterested = async (postId: number, authorId: number) => {
    try {
      await fetch('/api/feedback/negative', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, targetType: 'post', targetId: postId, feedbackType: 'not_interested' })
      });
      // Remove from current feed
      setAllPosts(prev => prev.filter(p => p.id !== postId));
      hapticFeedback('light');
      toast({
        title: "Got it",
        description: "You'll see less content like this",
      });
    } catch (error) {
      console.error('Error recording feedback:', error);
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

  // Video visibility observer - directly control playback in callback to avoid stale state
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          const postId = parseInt(entry.target.getAttribute('data-video-post-id') || '0');
          const video = videoRefs.current.get(postId);
          if (video) {
            if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
              // Pause all other videos first
              videoRefs.current.forEach((v, id) => {
                if (id !== postId && !v.paused) {
                  v.pause();
                }
              });
              // Play this video
              video.play().catch(() => {});
            } else {
              // Pause this video when not visible
              video.pause();
            }
          }
        });
      },
      { threshold: 0.5 }
    );

    // Observe all video containers
    const containers = document.querySelectorAll('[data-video-post-id]');
    containers.forEach(container => observer.observe(container));

    return () => observer.disconnect();
  }, [allPosts]);

  const likeMutation = useMutation({
    mutationFn: async (postId: number) => {
      const res = await apiRequest('POST', `/api/community/posts/${postId}/like-toggle`);
      return res.json();
    },
    onMutate: async () => {
      hapticSuccess();
    },
    onSuccess: (data: { liked: boolean }, postId) => {
      queryClient.invalidateQueries({ queryKey: ["/api/community/liked-ids"] });
      queryClient.invalidateQueries({ queryKey: ["/api/community/posts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/feed/personalized"] });
      toast({
        title: data.liked ? "Liked! 🥃" : "Unliked",
        description: data.liked ? "You liked this post" : "Like removed",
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

  const handleShare = (post: CommunityPostWithUser) => {
    hapticFeedback('light');
    setShareSheetPost(post);
  };
  
  const handleShareNative = async (post: CommunityPostWithUser) => {
    hapticFeedback('light');
    const shareUrl = `${window.location.origin}/community?post=${post.id}`;
    const shareData = {
      title: `Post by @${post.username}`,
      text: post.content.slice(0, 100) + (post.content.length > 100 ? '...' : ''),
      url: shareUrl,
    };
    
    // Track share analytics
    const trackShareAnalytics = async (destination: string) => {
      try {
        await fetch('/api/shares/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId, postId: post.id, shareDestination: destination }),
        });
      } catch {} // Silent fail for analytics
    };
    
    if (navigator.share && navigator.canShare?.(shareData)) {
      try {
        await navigator.share(shareData);
        await trackShareAnalytics('native');
        toast({ title: "Shared! 🎉" });
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          await navigator.clipboard.writeText(shareUrl);
          await trackShareAnalytics('clipboard');
          toast({ title: "Link copied! 📋" });
        }
      }
    } else {
      await navigator.clipboard.writeText(shareUrl);
      await trackShareAnalytics('clipboard');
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
    likeMutation.mutate(postId);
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
      onClick: async () => {
        // Record negative feedback for algorithm personalization
        try {
          await fetch('/api/feedback/negative', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              userId, 
              targetType: 'post', 
              targetId: post.id, 
              feedbackType: 'not_interested',
            }),
          });
          // Hide the post from current view
          setAllPosts(prev => prev.filter(p => p.id !== post.id));
          toast({ title: 'Got it', description: 'We\'ll show you less content like this.' });
        } catch {
          toast({ title: 'Got it', description: 'We\'ll show you less content like this.' });
        }
      },
    },
    {
      label: 'Report Post',
      icon: <Flag className="w-5 h-5" />,
      onClick: async () => {
        try {
          await apiRequest("POST", "/api/report", { contentType: 'post', contentId: post.id, reason: 'spam' });
          toast({ title: 'Post reported', description: 'We\'ll review this post.' });
        } catch {
          toast({ title: 'Post reported', description: 'We\'ll review this post.' });
        }
      },
      destructive: true,
    },
  ];

  return (
    <MobileLayout>
      <ErrorBoundary>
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
              <Link href={`/club-profile/${userProfile.username}`}>
                <motion.button
                  className="px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300"
                  whileTap={{ scale: 0.95 }}
                >
                  View Profile
                </motion.button>
              </Link>
            </div>
            
            <div className="flex gap-2.5 mt-2">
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
            
            {/* Suggested Users - below buttons, above content */}
            {!dismissedSuggestions && (
              <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Suggested for you</h3>
                  <button 
                    onClick={() => setDismissedSuggestions(true)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-4 px-4">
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
                          {user.isOnline && (
                            <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-white dark:border-gray-700" />
                          )}
                        </div>
                        <span className="text-xs font-medium text-gray-900 dark:text-white truncate w-full text-center">
                          @{user.username.slice(0, 10)}...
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
              </div>
            )}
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

          {/* For You / Following Tabs */}
          <div className="sticky top-0 z-20 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
            <div className="flex">
              <button
                onClick={() => {
                  setFeedType('for_you');
                  hapticFeedback('light');
                }}
                className={`flex-1 py-3 text-center font-semibold text-sm transition-all relative ${
                  feedType === 'for_you' 
                    ? 'text-gray-900 dark:text-white' 
                    : 'text-gray-400 dark:text-gray-500'
                }`}
              >
                For You
                {feedType === 'for_you' && (
                  <motion.div 
                    layoutId="feedTab"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#e05841]"
                  />
                )}
              </button>
              <button
                onClick={() => {
                  setFeedType('following');
                  hapticFeedback('light');
                }}
                className={`flex-1 py-3 text-center font-semibold text-sm transition-all relative ${
                  feedType === 'following' 
                    ? 'text-gray-900 dark:text-white' 
                    : 'text-gray-400 dark:text-gray-500'
                }`}
              >
                Following
                {feedType === 'following' && (
                  <motion.div 
                    layoutId="feedTab"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#e05841]"
                  />
                )}
              </button>
            </div>
          </div>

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
                  <div key={post.id}>
                    {/* Inject Suggested Posts after 3rd post (index 2) */}
                    {index === 3 && feedType === 'for_you' && !dismissedSuggestions && suggestedPosts && suggestedPosts.length > 0 && (
                      <SuggestedPostsSection 
                        posts={suggestedPosts}
                        onDismiss={() => setDismissedSuggestions(true)}
                        onFollowClick={(userId, username) => {
                          hapticFeedback('light');
                          toast({
                            title: "Following!",
                            description: `You are now following @${username}`,
                          });
                        }}
                      />
                    )}
                    <ContextMenu
                      items={getPostContextMenuItems(post)}
                    >
                      <motion.div 
                        ref={(el) => {
                          if (el) postRefs.current.set(post.id, el);
                          else postRefs.current.delete(post.id);
                        }}
                        data-post-id={post.id}
                        className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 relative"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(index * 0.05, 0.5) }}
                      >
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
                          <div className="relative w-full aspect-[4/5]" data-video-post-id={post.id}>
                            <video
                              ref={(el) => {
                                if (el) {
                                  videoRefs.current.set(post.id, el);
                                } else {
                                  videoRefs.current.delete(post.id);
                                }
                              }}
                              src={post.imageUrl}
                              className="w-full h-full object-cover"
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
                        <div className="flex items-center justify-center gap-6 mb-2">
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
                                <AgaveIcon filled={likedPosts.has(post.id)} className="w-6 h-6" />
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
                            </motion.button>
                            <motion.button 
                              className={`${savedPosts.has(post.id) ? 'text-[#e05841]' : 'text-gray-700 dark:text-gray-300'}`}
                              data-testid={`button-save-${post.id}`}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => saveMutation.mutate(post.id)}
                            >
                              <Bookmark className={`w-6 h-6 ${savedPosts.has(post.id) ? 'fill-current' : ''}`} />
                            </motion.button>
                        </div>

                        {/* One-line caption with username */}
                        <p className="text-sm text-gray-900 dark:text-white line-clamp-1">
                          <Link href={`/user/${post.username}`}>
                            <span className="font-semibold hover:text-[#e05841] cursor-pointer transition-colors">@{post.username}</span>
                          </Link>{' '}
                          {post.content}
                        </p>

                        {/* Time ago display */}
                        <p className="text-xs text-gray-400 mt-1.5">{formatTimeAgo(post.createdAt)}</p>
                      </div>
                    </motion.div>
                  </ContextMenu>
                  </div>
                ))}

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
      
      {/* Likes Modal - shows everyone who liked the post */}
      <Sheet open={!!likesModalPostId} onOpenChange={(open) => !open && setLikesModalPostId(null)}>
        <SheetContent side="bottom" className="h-[70vh] rounded-t-3xl">
          <SheetHeader className="border-b border-gray-100 dark:border-gray-800 pb-3">
            <SheetTitle className="text-center">Likes</SheetTitle>
          </SheetHeader>
          <div className="overflow-y-auto py-4 space-y-3">
            {(likersData || []).map((user) => (
              <Link key={user.username} href={`/user/${user.username}`} onClick={() => setLikesModalPostId(null)}>
                <motion.div 
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-r from-[#e05841] to-[#f2994a] flex items-center justify-center text-white font-bold text-lg">
                      {user.displayName.charAt(0)}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">{user.username}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{user.displayName}</p>
                    </div>
                  </div>
                  <motion.button
                    className={`px-4 py-1.5 rounded-lg text-sm font-semibold ${
                      user.isFollowing 
                        ? 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300' 
                        : 'bg-[#e05841] text-white'
                    }`}
                    whileTap={{ scale: 0.95 }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      hapticFeedback('light');
                      toast({
                        title: user.isFollowing ? "Unfollowed" : "Following!",
                        description: `You ${user.isFollowing ? 'unfollowed' : 'are now following'} @${user.username}`,
                      });
                    }}
                  >
                    {user.isFollowing ? 'Following' : 'Follow'}
                  </motion.button>
                </motion.div>
              </Link>
            ))}
          </div>
        </SheetContent>
      </Sheet>
      
      <ShareSheetModal
        isOpen={!!shareSheetPost}
        onClose={() => setShareSheetPost(null)}
        postId={shareSheetPost?.id || 0}
        postUrl={`${window.location.origin}/community?post=${shareSheetPost?.id || 0}`}
        content={shareSheetPost?.content || ''}
        imageUrl={shareSheetPost?.media?.[0]?.mediaUrl}
        onShareToStory={() => {
          if (shareSheetPost) {
            setSharePost(shareSheetPost);
            setShareSheetPost(null);
          }
        }}
        onSave={() => {
          if (shareSheetPost) {
            saveMutation.mutate(shareSheetPost.id);
          }
        }}
        isSaved={shareSheetPost ? savedPosts.has(shareSheetPost.id) : false}
      />
      </ErrorBoundary>
    </MobileLayout>
  );
}
