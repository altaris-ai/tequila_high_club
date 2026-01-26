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
import { Heart, MessageCircle, Star, Send, Gift, Edit3, Share2, Bookmark, Flag, Copy, Loader2 } from "lucide-react";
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

type FeedSort = 'latest' | 'trending' | 'following';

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
  const [feedSort, setFeedSort] = useState<FeedSort>('latest');
  const [sharePost, setSharePost] = useState<CommunityPostWithUser | null>(null);
  const [commentsPostId, setCommentsPostId] = useState<number | null>(null);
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
  
  const { data, isLoading, refetch } = useQuery<PostsResponse>({
    queryKey: ["/api/community/posts", 0, feedSort],
    queryFn: async () => {
      const response = await fetch(`/api/community/posts?limit=10&offset=0&sortBy=${feedSort}`);
      if (!response.ok) throw new Error('Failed to fetch posts');
      return response.json();
    },
  });

  const handleSortChange = (sort: FeedSort) => {
    setFeedSort(sort);
    setAllPosts([]);
    setOffset(0);
    setHasMore(true);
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
      const response = await fetch(`/api/community/posts?limit=10&offset=${offset}&sortBy=${feedSort}`);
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
            <div className="flex justify-around mb-5">
              <motion.button 
                className="stat-card" 
                data-testid="stat-following"
                whileTap={{ scale: 0.95 }}
                onClick={() => hapticFeedback('light')}
              >
                <div className="stat-value">128</div>
                <div className="stat-label">Following</div>
              </motion.button>
              <motion.button 
                className="stat-card" 
                data-testid="stat-followers"
                whileTap={{ scale: 0.95 }}
                onClick={() => hapticFeedback('light')}
              >
                <div className="stat-value">1.2K</div>
                <div className="stat-label">Followers</div>
              </motion.button>
              <motion.button 
                className="stat-card" 
                data-testid="stat-likes"
                whileTap={{ scale: 0.95 }}
                onClick={() => hapticFeedback('light')}
              >
                <div className="stat-value">5.4K</div>
                <div className="stat-label">Likes</div>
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

          <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
            <div className="flex gap-2">
              {(['latest', 'trending', 'following'] as FeedSort[]).map((sort) => (
                <button
                  key={sort}
                  onClick={() => handleSortChange(sort)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    feedSort === sort
                      ? 'bg-[#e05841] text-white'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {sort === 'latest' ? 'Latest' : sort === 'trending' ? 'Trending' : 'Following'}
                </button>
              ))}
            </div>
            <Link href="/explore" className="text-[#e05841] text-sm font-medium">
              Explore
            </Link>
          </div>

          <section className="space-y-0">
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
                          <motion.img 
                            src={post.avatar || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=60&h=60"} 
                            alt="User avatar"
                            className="avatar avatar-md cursor-pointer"
                            data-testid={`img-avatar-${post.id}`}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          />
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
                        {post.rating && (
                          <div className="flex items-center gap-1 bg-brand-red/10 px-2.5 py-1 rounded-full">
                            <span className="text-brand-red text-sm font-semibold">{post.rating}</span>
                            <Star className="text-brand-red w-3.5 h-3.5 fill-current" />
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
                          <div className="flex items-center gap-5">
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
                              className="text-gray-700 dark:text-gray-300"
                              data-testid={`button-comment-${post.id}`}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => {
                                hapticFeedback('light');
                                setCommentsPostId(post.id);
                              }}
                            >
                              <MessageCircle className="w-6 h-6" />
                            </motion.button>
                            <motion.button 
                              className="text-gray-700 dark:text-gray-300"
                              data-testid={`button-share-${post.id}`}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => handleShare(post)}
                            >
                              <Send className="w-6 h-6" />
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
                        <p className="font-semibold text-sm text-gray-900 dark:text-white mb-1">{(post.likes || 0) + (likedPosts.has(post.id) ? 1 : 0)} likes</p>
                        <p className="text-sm text-gray-900 dark:text-white"><span className="font-semibold">@{post.username}</span> {parseContent(post.content)}</p>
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
        postImage={sharePost?.media?.[0]?.url}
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
