import MobileLayout from "@/components/mobile-layout";
import CreatePostModal from "@/components/create-post-modal";
import MediaCarousel from "@/components/media-carousel";
import MediaFullscreenModal from "@/components/media-fullscreen-modal";
import AnimatedHeart from "@/components/animated-heart";
import EmptyState from "@/components/empty-state";
import { PostSkeleton } from "@/components/shimmer-skeleton";
import PageTransition from "@/components/page-transition";
import ContextMenu from "@/components/context-menu";
import { useQuery, useMutation, useInfiniteQuery } from "@tanstack/react-query";
import { Heart, MessageCircle, Star, Send, Gift, Edit3, Share2, Bookmark, Flag, Copy, Loader2 } from "lucide-react";
import { useState, useRef, useCallback, useEffect } from "react";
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

export default function Community() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [fullscreenMedia, setFullscreenMedia] = useState<{
    media: CommunityPostMedia[];
    initialIndex: number;
  } | null>(null);
  const [likedPosts, setLikedPosts] = useState<Set<number>>(new Set());
  const [savedPosts, setSavedPosts] = useState<Set<number>>(new Set());
  const [showHeartAnimation, setShowHeartAnimation] = useState<number | null>(null);
  const [activeFilter, setActiveFilter] = useState<'latest' | 'popular' | 'reviews'>('latest');
  const lastTapRef = useRef<{ postId: number; time: number } | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const { data: savedData } = useQuery<{ savedPostIds: number[] }>({
    queryKey: ["/api/community/saved"],
    staleTime: 0,
  });

  useEffect(() => {
    if (savedData?.savedPostIds) {
      setSavedPosts(new Set(savedData.savedPostIds));
    }
  }, [savedData]);
  
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    refetch
  } = useInfiniteQuery<PostsResponse>({
    queryKey: ["/api/community/posts", activeFilter],
    queryFn: async ({ pageParam = 0 }) => {
      const response = await fetch(`/api/community/posts?limit=10&offset=${pageParam}&sortBy=${activeFilter}`);
      if (!response.ok) throw new Error('Failed to fetch posts');
      return response.json();
    },
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage.hasMore) return undefined;
      return allPages.reduce((acc, page) => acc + page.posts.length, 0);
    },
    initialPageParam: 0,
  });

  const posts = data?.pages.flatMap(page => page.posts) || [];

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 }
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const handleFilterChange = (filter: 'latest' | 'popular' | 'reviews') => {
    hapticFeedback('light');
    setActiveFilter(filter);
  };

  const likeMutation = useMutation({
    mutationFn: async (postId: number) => {
      return apiRequest('POST', `/api/community/posts/${postId}/like`);
    },
    onMutate: async (postId) => {
      hapticSuccess();
      setLikedPosts(prev => new Set(prev).add(postId));
    },
    onSuccess: (_, postId) => {
      queryClient.invalidateQueries({ queryKey: ["/api/community/posts", activeFilter] });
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
      label: 'Share Post',
      icon: <Share2 className="w-5 h-5" />,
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
        toast({ title: 'Text copied! 📋' });
      },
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
          className="pb-20 bg-gray-50 dark:bg-gray-900 min-h-screen"
        >
          <section className="bg-white dark:bg-gray-800 px-4 py-4 border-b border-gray-100 dark:border-gray-700">
            <div className="flex justify-around mb-4">
              <motion.button 
                className="text-center" 
                data-testid="stat-following"
                whileTap={{ scale: 0.95 }}
                onClick={() => hapticFeedback('light')}
              >
                <div className="text-xl font-bold text-gray-900 dark:text-white">128</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Following</div>
              </motion.button>
              <motion.button 
                className="text-center" 
                data-testid="stat-followers"
                whileTap={{ scale: 0.95 }}
                onClick={() => hapticFeedback('light')}
              >
                <div className="text-xl font-bold text-gray-900 dark:text-white">1.2K</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Followers</div>
              </motion.button>
              <motion.button 
                className="text-center" 
                data-testid="stat-likes"
                whileTap={{ scale: 0.95 }}
                onClick={() => hapticFeedback('light')}
              >
                <div className="text-xl font-bold text-gray-900 dark:text-white">5.4K</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Likes</div>
              </motion.button>
            </div>
            
            <div className="grid grid-cols-3 gap-3">
              <Link href="/messages">
                <motion.button 
                  className="flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-xl py-3 px-2 transition-colors w-full"
                  data-testid="button-messages"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => hapticFeedback('light')}
                >
                  <Send className="w-5 h-5 text-brand-red mb-1" />
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300">Messages</span>
                </motion.button>
              </Link>
              
              <Link href="/send-shot">
                <motion.button 
                  className="flex flex-col items-center justify-center bg-gradient-to-r from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 hover:from-amber-200 hover:to-orange-200 rounded-xl py-3 px-2 transition-colors w-full border border-amber-200 dark:border-amber-700"
                  data-testid="button-send-shot"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => hapticFeedback('light')}
                >
                  <Gift className="w-5 h-5 text-amber-600 dark:text-amber-400 mb-1" />
                  <span className="text-xs font-medium text-amber-700 dark:text-amber-300">Send a Shot</span>
                </motion.button>
              </Link>
              
              <motion.button 
                onClick={() => {
                  hapticFeedback('medium');
                  setIsCreateModalOpen(true);
                }}
                className="flex flex-col items-center justify-center bg-brand-red hover:bg-red-600 rounded-xl py-3 px-2 transition-colors"
                data-testid="button-create-post"
                whileTap={{ scale: 0.95 }}
              >
                <Edit3 className="w-5 h-5 text-white mb-1" />
                <span className="text-xs font-medium text-white">Create Post</span>
              </motion.button>
            </div>
          </section>

          <section className="bg-white dark:bg-gray-800 px-4 py-3 border-b border-gray-100 dark:border-gray-700 sticky top-16 z-30">
            <div className="flex justify-center space-x-4">
              {(['latest', 'popular', 'reviews'] as const).map((tab) => (
                <motion.button
                  key={tab}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    activeFilter === tab 
                      ? 'bg-brand-red text-white' 
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleFilterChange(tab)}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </motion.button>
              ))}
            </div>
          </section>

          <section className="px-4 py-4 space-y-4">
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
                      className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm dark:shadow-gray-900/20 relative"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(index * 0.05, 0.5) }}
                    >
                      <div className="flex items-center space-x-3 mb-3">
                        <Link href={`/user/${post.username}`}>
                          <motion.img 
                            src={post.avatar || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=60&h=60"} 
                            alt="User avatar"
                            className="w-10 h-10 rounded-full object-cover cursor-pointer"
                            data-testid={`img-avatar-${post.id}`}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          />
                        </Link>
                        <div className="flex-1">
                          <Link href={`/user/${post.username}`}>
                            <h4 
                              className="font-semibold text-gray-900 dark:text-white text-sm hover:text-brand-red cursor-pointer transition-colors"
                              data-testid={`link-username-${post.id}`}
                            >
                              @{post.username}
                            </h4>
                          </Link>
                          <p className="text-gray-500 dark:text-gray-400 text-xs">{formatTimeAgo(post.createdAt)}</p>
                        </div>
                        {post.rating && (
                          <div className="flex items-center space-x-1">
                            <span className="text-brand-red text-sm font-semibold">{post.rating}</span>
                            <Star className="text-brand-red w-4 h-4 fill-current" />
                          </div>
                        )}
                      </div>
                      
                      <div 
                        className="relative"
                        onClick={() => handleDoubleTap(post.id)}
                      >
                        {post.media && post.media.length > 0 ? (
                          <MediaCarousel 
                            media={post.media}
                            className="mb-3"
                            postId={post.id}
                            onMediaClick={(mediaItem) => {
                              const mediaIndex = post.media?.findIndex(m => m.id === mediaItem.id) || 0;
                              setFullscreenMedia({
                                media: post.media || [],
                                initialIndex: mediaIndex
                              });
                            }}
                          />
                        ) : post.imageUrl ? (
                          <img 
                            src={post.imageUrl}
                            alt="Post content"
                            className="w-full aspect-[4/5] object-cover rounded-lg mb-3"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.src = 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400&h=500&fit=crop';
                            }}
                          />
                        ) : null}
                        
                        <AnimatedHeart show={showHeartAnimation === post.id} />
                      </div>
                      
                      <p className="text-gray-800 dark:text-gray-200 text-sm mb-3">{parseContent(post.content)}</p>
                      
                      <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-700">
                        <div className="flex items-center space-x-5">
                          <motion.button 
                            onClick={() => handleLikeClick(post.id)}
                            className={`flex items-center space-x-1.5 transition-colors ${
                              likedPosts.has(post.id) 
                                ? 'text-brand-red' 
                                : 'text-gray-500 dark:text-gray-400 hover:text-brand-red'
                            }`}
                            data-testid={`button-like-${post.id}`}
                            whileTap={{ scale: 1.2 }}
                          >
                            <motion.div
                              animate={likedPosts.has(post.id) ? { scale: [1, 1.3, 1] } : {}}
                              transition={{ duration: 0.3 }}
                            >
                              <Heart className={`w-5 h-5 ${likedPosts.has(post.id) ? 'fill-current' : ''}`} />
                            </motion.div>
                            <span className="text-sm">{(post.likes || 0) + (likedPosts.has(post.id) ? 1 : 0)}</span>
                          </motion.button>
                          <motion.button 
                            className="flex items-center space-x-1.5 text-gray-500 dark:text-gray-400 hover:text-brand-red transition-colors"
                            data-testid={`button-comment-${post.id}`}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => hapticFeedback('light')}
                          >
                            <MessageCircle className="w-5 h-5" />
                            <span className="text-sm">{post.comments}</span>
                          </motion.button>
                          <motion.button 
                            className="text-gray-500 dark:text-gray-400 hover:text-brand-red transition-colors"
                            data-testid={`button-share-${post.id}`}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleShare(post)}
                          >
                            <Share2 className="w-5 h-5" />
                          </motion.button>
                        </div>
                        <div className="flex items-center space-x-3">
                          <motion.button 
                            className={`transition-colors ${
                              savedPosts.has(post.id)
                                ? 'text-brand-red'
                                : 'text-gray-500 dark:text-gray-400 hover:text-brand-red'
                            }`}
                            data-testid={`button-save-${post.id}`}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => saveMutation.mutate(post.id)}
                          >
                            <Bookmark className={`w-5 h-5 ${savedPosts.has(post.id) ? 'fill-current' : ''}`} />
                          </motion.button>
                        </div>
                      </div>

                      {post.topComments && post.topComments.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 space-y-2">
                          {post.topComments.map((comment) => (
                            <div key={comment.id} className="flex items-start space-x-2">
                              <img 
                                src={comment.avatar || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=30&h=30&fit=crop"} 
                                alt={comment.username}
                                className="w-6 h-6 rounded-full object-cover flex-shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm text-gray-800 dark:text-gray-200">
                                  <span className="font-semibold text-gray-900 dark:text-white">@{comment.username}</span>{' '}
                                  {comment.content}
                                </p>
                              </div>
                            </div>
                          ))}
                          {(post.comments || 0) > 2 && (
                            <button className="text-sm text-gray-500 dark:text-gray-400 hover:text-brand-red transition-colors">
                              View all {post.comments} comments
                            </button>
                          )}
                        </div>
                      )}
                    </motion.div>
                  </ContextMenu>
                ))}
                
                <div ref={loadMoreRef} className="py-4 flex justify-center">
                  {isFetchingNextPage && (
                    <div className="flex items-center space-x-2 text-gray-500 dark:text-gray-400">
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span className="text-sm">Loading more...</span>
                    </div>
                  )}
                  {!hasNextPage && posts.length > 0 && (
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
    </MobileLayout>
  );
}
