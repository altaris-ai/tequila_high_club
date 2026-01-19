import MobileLayout from "@/components/mobile-layout";
import CreatePostModal from "@/components/create-post-modal";
import MediaCarousel from "@/components/media-carousel";
import MediaFullscreenModal from "@/components/media-fullscreen-modal";
import AnimatedHeart from "@/components/animated-heart";
import EmptyState from "@/components/empty-state";
import { PostSkeleton } from "@/components/shimmer-skeleton";
import { PullToRefreshIndicator } from "@/components/pull-to-refresh";
import PageTransition from "@/components/page-transition";
import ContextMenu from "@/components/context-menu";
import { usePullToRefresh } from "@/hooks/use-pull-to-refresh";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Heart, MessageCircle, Star, Send, Gift, Edit3, Share2, Bookmark, Flag, Copy } from "lucide-react";
import { useState, useRef, useCallback } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { useToast } from "@/hooks/use-toast";
import type { CommunityPost, CommunityPostMedia } from "@shared/schema";

type CommunityPostWithUser = CommunityPost & { 
  username: string; 
  avatar?: string; 
  media?: CommunityPostMedia[];
};

export default function Community() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [fullscreenMedia, setFullscreenMedia] = useState<{
    media: CommunityPostMedia[];
    initialIndex: number;
  } | null>(null);
  const [likedPosts, setLikedPosts] = useState<Set<number>>(new Set());
  const [showHeartAnimation, setShowHeartAnimation] = useState<number | null>(null);
  const lastTapRef = useRef<{ postId: number; time: number } | null>(null);
  const { toast } = useToast();
  
  const { data: posts, isLoading, refetch } = useQuery<CommunityPostWithUser[]>({
    queryKey: ["/api/community/posts"],
  });

  const handleRefresh = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const { containerRef, pullDistance, isRefreshing, progress, shouldTrigger } = usePullToRefresh({
    onRefresh: handleRefresh,
  });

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
      onClick: () => {
        if (navigator.share) {
          navigator.share({ title: 'Check out this post!', url: window.location.href });
        } else {
          navigator.clipboard.writeText(window.location.href);
          toast({ title: 'Link copied! 📋' });
        }
      },
    },
    {
      label: 'Save Post',
      icon: <Bookmark className="w-5 h-5" />,
      onClick: () => toast({ title: 'Post saved! 📌' }),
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
          ref={containerRef}
          className="pb-20 bg-gray-50 overflow-auto"
          style={{ height: 'calc(100vh - 60px)' }}
        >
          <PullToRefreshIndicator
            pullDistance={pullDistance}
            isRefreshing={isRefreshing}
            progress={progress}
            shouldTrigger={shouldTrigger}
          />
          {/* User Stats - Your social stats */}
        <section className="bg-white px-4 py-4 border-b border-gray-100">
          <div className="flex justify-around mb-4">
            <motion.button 
              className="text-center" 
              data-testid="stat-following"
              whileTap={{ scale: 0.95 }}
              onClick={() => hapticFeedback('light')}
            >
              <div className="text-xl font-bold text-gray-900">128</div>
              <div className="text-xs text-gray-500">Following</div>
            </motion.button>
            <motion.button 
              className="text-center" 
              data-testid="stat-followers"
              whileTap={{ scale: 0.95 }}
              onClick={() => hapticFeedback('light')}
            >
              <div className="text-xl font-bold text-gray-900">1.2K</div>
              <div className="text-xs text-gray-500">Followers</div>
            </motion.button>
            <motion.button 
              className="text-center" 
              data-testid="stat-likes"
              whileTap={{ scale: 0.95 }}
              onClick={() => hapticFeedback('light')}
            >
              <div className="text-xl font-bold text-gray-900">5.4K</div>
              <div className="text-xs text-gray-500">Likes</div>
            </motion.button>
          </div>
          
          {/* Action Buttons Row */}
          <div className="grid grid-cols-3 gap-3">
            {/* Messages Button */}
            <Link href="/messages">
              <motion.button 
                className="flex flex-col items-center justify-center bg-gray-100 hover:bg-gray-200 rounded-xl py-3 px-2 transition-colors w-full"
                data-testid="button-messages"
                whileTap={{ scale: 0.95 }}
                onClick={() => hapticFeedback('light')}
              >
                <Send className="w-5 h-5 text-brand-red mb-1" />
                <span className="text-xs font-medium text-gray-700">Messages</span>
              </motion.button>
            </Link>
            
            {/* Send a Shot Button */}
            <Link href="/send-shot">
              <motion.button 
                className="flex flex-col items-center justify-center bg-gradient-to-r from-amber-100 to-orange-100 hover:from-amber-200 hover:to-orange-200 rounded-xl py-3 px-2 transition-colors w-full border border-amber-200"
                data-testid="button-send-shot"
                whileTap={{ scale: 0.95 }}
                onClick={() => hapticFeedback('light')}
              >
                <Gift className="w-5 h-5 text-amber-600 mb-1" />
                <span className="text-xs font-medium text-amber-700">Send a Shot</span>
              </motion.button>
            </Link>
            
            {/* Create Post Button */}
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

        {/* Filter Tabs */}
        <section className="bg-white px-4 py-3 border-b border-gray-100">
          <div className="flex justify-center space-x-4">
            {['Latest', 'Popular', 'Reviews'].map((tab, index) => (
              <motion.button
                key={tab}
                className={`px-4 py-2 rounded-full text-sm font-medium ${
                  index === 0 
                    ? 'bg-brand-red text-white' 
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                whileTap={{ scale: 0.95 }}
                onClick={() => hapticFeedback('light')}
              >
                {tab}
              </motion.button>
            ))}
          </div>
        </section>

        {/* Posts Feed */}
        <section className="px-4 py-4 space-y-4">
          {isLoading ? (
            [...Array(3)].map((_, i) => (
              <PostSkeleton key={i} />
            ))
          ) : posts && posts.length > 0 ? (
            posts.map((post, index) => (
              <ContextMenu
                key={post.id}
                items={getPostContextMenuItems(post)}
              >
                <motion.div 
                  className="bg-white rounded-xl p-4 shadow-sm relative"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  {/* User Info */}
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
                        className="font-semibold text-gray-900 text-sm hover:text-brand-red cursor-pointer transition-colors"
                        data-testid={`link-username-${post.id}`}
                      >
                        @{post.username}
                      </h4>
                    </Link>
                    <p className="text-gray-500 text-xs">{formatTimeAgo(post.createdAt)}</p>
                  </div>
                  {post.rating && (
                    <div className="flex items-center space-x-1">
                      <span className="text-brand-red text-sm font-semibold">{post.rating}</span>
                      <Star className="text-brand-red w-4 h-4 fill-current" />
                    </div>
                  )}
                </div>
                
                {/* Post Media - Double tap to like */}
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
                  
                  {/* Heart Animation Overlay */}
                  <AnimatedHeart show={showHeartAnimation === post.id} />
                </div>
                
                {/* Post Content */}
                <p className="text-gray-800 text-sm mb-3">{post.content}</p>
                
                {/* Post Actions */}
                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <div className="flex items-center space-x-6">
                    <motion.button 
                      onClick={() => handleLikeClick(post.id)}
                      className={`flex items-center space-x-2 transition-colors ${
                        likedPosts.has(post.id) 
                          ? 'text-brand-red' 
                          : 'text-gray-500 hover:text-brand-red'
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
                      className="flex items-center space-x-2 text-gray-500 hover:text-brand-red transition-colors"
                      data-testid={`button-comment-${post.id}`}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => hapticFeedback('light')}
                    >
                      <MessageCircle className="w-5 h-5" />
                      <span className="text-sm">{post.comments}</span>
                    </motion.button>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Link href={`/send-shot?to=${post.username}&post=${post.id}`}>
                      <motion.button 
                        className="flex items-center space-x-1 text-amber-600 hover:text-amber-700 transition-colors"
                        data-testid={`button-send-shot-${post.id}`}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                          hapticFeedback('light');
                          toast({
                            title: "Send a Shot 🥃",
                            description: `Opening shot sender for @${post.username}`,
                          });
                        }}
                      >
                        <Gift className="w-4 h-4" />
                        <span className="text-xs font-medium">Send Shot</span>
                      </motion.button>
                    </Link>
                  </div>
                </div>
              </motion.div>
              </ContextMenu>
            ))
          ) : (
            <EmptyState type="community" />
          )}
        </section>
      </main>
      </PageTransition>
      
      {/* Create Post Modal */}
      <CreatePostModal 
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
      
      {/* Fullscreen Media Modal */}
      <MediaFullscreenModal
        isOpen={!!fullscreenMedia}
        onClose={() => setFullscreenMedia(null)}
        media={fullscreenMedia?.media || []}
        initialIndex={fullscreenMedia?.initialIndex || 0}
      />
    </MobileLayout>
  );
}
