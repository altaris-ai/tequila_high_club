import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, ArrowLeft, Heart, MessageCircle, Play, Loader2, Grid3X3, Flame } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useLocation } from "wouter";
import { hapticFeedback } from "@/lib/haptics";
import MobileLayout from "@/components/mobile-layout";
import AgaveIcon from "@/components/agave-icon";
import EmptyState from "@/components/empty-state";

interface ExplorePost {
  id: number;
  userId: number;
  content: string;
  imageUrl: string | null;
  likes: number;
  comments: number;
  tags: string[] | null;
  location: string | null;
  createdAt: string;
  username: string;
  displayName: string | null;
  avatar: string | null;
  media: { id: number; mediaUrl: string; mediaType: string; aspectRatio: string }[];
}

function PostDetailModal({ post, onClose }: { post: ExplorePost; onClose: () => void }) {
  const thumbnailUrl = post.media?.[0]?.mediaUrl || post.imageUrl;
  const isVideo = post.media?.[0]?.mediaType === 'video';

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="bg-white dark:bg-gray-900 rounded-2xl max-w-sm w-full max-h-[85vh] overflow-hidden"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 p-3 border-b border-gray-100 dark:border-gray-800">
          <img
            src={post.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.username}`}
            alt=""
            className="w-8 h-8 rounded-full object-cover"
          />
          <div className="flex-1 min-w-0">
            <Link href={`/user/${post.userId}`} onClick={onClose}>
              <span className="text-sm font-semibold text-gray-900 dark:text-white">{post.displayName || post.username}</span>
            </Link>
            {post.location && <p className="text-xs text-gray-500 truncate">{post.location}</p>}
          </div>
        </div>

        {thumbnailUrl && (
          <div className="relative aspect-square bg-gray-100 dark:bg-gray-800">
            {isVideo ? (
              <video src={thumbnailUrl} controls className="w-full h-full object-cover" preload="metadata" />
            ) : (
              <img src={thumbnailUrl} alt="" className="w-full h-full object-cover" />
            )}
          </div>
        )}

        <div className="p-3">
          <div className="flex items-center gap-4 mb-2">
            <div className="flex items-center gap-1">
              <AgaveIcon filled={false} className="w-5 h-5" />
              <span className="text-sm font-medium text-gray-900 dark:text-white">{post.likes || 0}</span>
            </div>
            <div className="flex items-center gap-1 text-gray-700 dark:text-gray-300">
              <MessageCircle className="w-5 h-5" />
              <span className="text-sm font-medium">{post.comments || 0}</span>
            </div>
          </div>
          {post.content && (
            <p className="text-sm text-gray-800 dark:text-gray-200 line-clamp-4">
              <span className="font-semibold mr-1">{post.username}</span>
              {post.content.split(/(#\w+)/g).map((part, i) =>
                part.startsWith('#') ? (
                  <span key={i} className="text-[#e05841] font-medium">{part}</span>
                ) : (
                  <span key={i}>{part}</span>
                )
              )}
            </p>
          )}
          {post.tags && post.tags.length > 0 && !post.content?.includes('#') && (
            <div className="flex flex-wrap gap-1 mt-2">
              {post.tags.map(tag => (
                <span key={tag} className="text-xs text-[#e05841]">#{tag}</span>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function ExplorePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPost, setSelectedPost] = useState<ExplorePost | null>(null);
  const [, setLocation] = useLocation();

  const { data, isLoading, isError, refetch } = useQuery<{ posts: ExplorePost[]; hasMore: boolean; total: number }>({
    queryKey: ["/api/explore/feed"],
    queryFn: async () => {
      const res = await fetch("/api/explore/feed?limit=30");
      return res.json();
    },
  });

  const posts = data?.posts || [];

  const filteredPosts = searchQuery
    ? posts.filter(post =>
        post.content?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : posts;

  const getPostThumbnail = useCallback((post: ExplorePost) => {
    if (post.media?.[0]?.mediaUrl) return post.media[0].mediaUrl;
    if (post.imageUrl) return post.imageUrl;
    return null;
  }, []);

  const isVideoPost = useCallback((post: ExplorePost) => {
    return post.media?.[0]?.mediaType === 'video';
  }, []);

  return (
    <MobileLayout>
      <div className="min-h-screen bg-white dark:bg-gray-900 pb-20">
        <div className="sticky top-0 z-40 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center px-4 py-3 gap-3">
            <button
              onClick={() => setLocation('/club')}
              className="p-2 -ml-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5 text-gray-900 dark:text-white" />
            </button>
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search posts, people, tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-100 dark:bg-gray-800 rounded-xl pl-9 pr-4 py-2.5 text-sm text-gray-900 dark:text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#e05841]/30"
              />
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-3 gap-0.5 p-0.5">
            {[...Array(15)].map((_, i) => (
              <div key={i} className="aspect-square bg-gray-100 dark:bg-gray-800 animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-16 px-6">
            <Grid3X3 className="w-12 h-12 text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Something went wrong</h3>
            <p className="text-gray-500 text-sm mb-4 text-center">We couldn't load the explore feed. Please try again.</p>
            <button onClick={() => refetch()} className="bg-[#e05841] text-white px-6 py-2.5 rounded-xl font-medium text-sm">
              Try Again
            </button>
          </div>
        ) : filteredPosts.length === 0 ? (
          <EmptyState
            icon={Grid3X3}
            title="No posts yet"
            description="Be the first to share something with the community"
          />
        ) : (
          <div className="grid grid-cols-3 gap-0.5 p-0.5">
            {filteredPosts.map((post, index) => {
              const thumbnail = getPostThumbnail(post);
              const isLargeCell = index % 10 === 0;
              const isVideo = isVideoPost(post);

              return (
                <motion.button
                  key={post.id}
                  className={`relative overflow-hidden bg-gray-100 dark:bg-gray-800 ${
                    isLargeCell ? 'col-span-2 row-span-2' : ''
                  }`}
                  style={{ aspectRatio: isLargeCell ? '1/1' : '1/1' }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => { hapticFeedback('light'); setSelectedPost(post); }}
                >
                  {thumbnail ? (
                    <img src={thumbnail} alt="" className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-2 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900">
                      <p className={`text-gray-600 dark:text-gray-400 text-center line-clamp-3 ${isLargeCell ? 'text-sm' : 'text-xs'}`}>
                        {post.content}
                      </p>
                    </div>
                  )}

                  {isVideo && (
                    <div className="absolute top-2 right-2">
                      <Play className="w-4 h-4 text-white drop-shadow-lg fill-white" />
                    </div>
                  )}

                  {thumbnail && (
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/50 to-transparent p-1.5 opacity-0 hover:opacity-100 transition-opacity">
                      <div className="flex items-center gap-2 text-white text-xs">
                        <div className="flex items-center gap-0.5">
                          <Heart className="w-3 h-3 fill-white" />
                          <span>{post.likes || 0}</span>
                        </div>
                        <div className="flex items-center gap-0.5">
                          <MessageCircle className="w-3 h-3 fill-white" />
                          <span>{post.comments || 0}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>
        )}

        <AnimatePresence>
          {selectedPost && (
            <PostDetailModal
              post={selectedPost}
              onClose={() => setSelectedPost(null)}
            />
          )}
        </AnimatePresence>
      </div>
    </MobileLayout>
  );
}
