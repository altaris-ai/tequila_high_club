import MobileLayout from "@/components/mobile-layout";
import CreatePostModal from "@/components/create-post-modal";
import MediaCarousel from "@/components/media-carousel";
import MediaFullscreenModal from "@/components/media-fullscreen-modal";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Heart, MessageCircle, Star, Send, Gift, Edit3 } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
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
  
  const { data: posts, isLoading } = useQuery<CommunityPostWithUser[]>({
    queryKey: ["/api/community/posts"],
  });

  const likeMutation = useMutation({
    mutationFn: async (postId: number) => {
      return apiRequest('POST', `/api/community/posts/${postId}/like`);
    },
    onMutate: async (postId) => {
      setLikedPosts(prev => new Set(prev).add(postId));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community/posts"] });
    },
  });

  const formatTimeAgo = (createdAt: Date | null) => {
    if (!createdAt) return '2 hours ago';
    const hours = Math.floor((Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60));
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50">
        {/* User Stats - Your social stats */}
        <section className="bg-white px-4 py-4 border-b border-gray-100">
          <div className="flex justify-around mb-4">
            <button className="text-center" data-testid="stat-following">
              <div className="text-xl font-bold text-gray-900">128</div>
              <div className="text-xs text-gray-500">Following</div>
            </button>
            <button className="text-center" data-testid="stat-followers">
              <div className="text-xl font-bold text-gray-900">1.2K</div>
              <div className="text-xs text-gray-500">Followers</div>
            </button>
            <button className="text-center" data-testid="stat-likes">
              <div className="text-xl font-bold text-gray-900">5.4K</div>
              <div className="text-xs text-gray-500">Likes</div>
            </button>
          </div>
          
          {/* Action Buttons Row */}
          <div className="grid grid-cols-3 gap-3">
            {/* Messages Button */}
            <Link href="/messages">
              <button 
                className="flex flex-col items-center justify-center bg-gray-100 hover:bg-gray-200 rounded-xl py-3 px-2 transition-colors w-full"
                data-testid="button-messages"
              >
                <Send className="w-5 h-5 text-brand-red mb-1" />
                <span className="text-xs font-medium text-gray-700">Messages</span>
              </button>
            </Link>
            
            {/* Send a Shot Button */}
            <Link href="/send-shot">
              <button 
                className="flex flex-col items-center justify-center bg-gradient-to-r from-amber-100 to-orange-100 hover:from-amber-200 hover:to-orange-200 rounded-xl py-3 px-2 transition-colors w-full border border-amber-200"
                data-testid="button-send-shot"
              >
                <Gift className="w-5 h-5 text-amber-600 mb-1" />
                <span className="text-xs font-medium text-amber-700">Send a Shot</span>
              </button>
            </Link>
            
            {/* Create Post Button */}
            <button 
              onClick={() => setIsCreateModalOpen(true)}
              className="flex flex-col items-center justify-center bg-brand-red hover:bg-red-600 rounded-xl py-3 px-2 transition-colors"
              data-testid="button-create-post"
            >
              <Edit3 className="w-5 h-5 text-white mb-1" />
              <span className="text-xs font-medium text-white">Create Post</span>
            </button>
          </div>
        </section>

        {/* Filter Tabs */}
        <section className="bg-white px-4 py-3 border-b border-gray-100">
          <div className="flex justify-center space-x-4">
            {['Latest', 'Popular', 'Reviews'].map((tab, index) => (
              <button
                key={tab}
                className={`px-4 py-2 rounded-full text-sm font-medium ${
                  index === 0 
                    ? 'bg-brand-red text-white' 
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </section>

        {/* Posts Feed */}
        <section className="px-4 py-4 space-y-4">
          {isLoading ? (
            // Loading skeleton
            [...Array(3)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl p-4 animate-pulse">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                  <div>
                    <div className="h-4 bg-gray-200 rounded w-24 mb-1"></div>
                    <div className="h-3 bg-gray-200 rounded w-16"></div>
                  </div>
                </div>
                <div className="w-full h-40 bg-gray-200 rounded-lg mb-3"></div>
                <div className="h-4 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </div>
            ))
          ) : (
            posts?.map((post) => (
              <div key={post.id} className="bg-white rounded-xl p-4 shadow-sm">
                {/* User Info */}
                <div className="flex items-center space-x-3 mb-3">
                  <Link href={`/user/${post.username}`}>
                    <img 
                      src={post.avatar || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=60&h=60"} 
                      alt="User avatar"
                      className="w-10 h-10 rounded-full object-cover cursor-pointer hover:opacity-80 transition-opacity"
                      data-testid={`img-avatar-${post.id}`}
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
                
                {/* Post Media */}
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
                  />
                ) : null}
                
                {/* Post Content */}
                <p className="text-gray-800 text-sm mb-3">{post.content}</p>
                
                {/* Post Actions */}
                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <div className="flex items-center space-x-6">
                    <button 
                      onClick={() => likeMutation.mutate(post.id)}
                      className={`flex items-center space-x-2 transition-colors ${
                        likedPosts.has(post.id) 
                          ? 'text-brand-red' 
                          : 'text-gray-500 hover:text-brand-red'
                      }`}
                      data-testid={`button-like-${post.id}`}
                    >
                      <Heart className={`w-5 h-5 ${likedPosts.has(post.id) ? 'fill-current' : ''}`} />
                      <span className="text-sm">{post.likes + (likedPosts.has(post.id) ? 1 : 0)}</span>
                    </button>
                    <button 
                      className="flex items-center space-x-2 text-gray-500 hover:text-brand-red transition-colors"
                      data-testid={`button-comment-${post.id}`}
                    >
                      <MessageCircle className="w-5 h-5" />
                      <span className="text-sm">{post.comments}</span>
                    </button>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Link href={`/send-shot?to=${post.username}&post=${post.id}`}>
                      <button 
                        className="flex items-center space-x-1 text-amber-600 hover:text-amber-700 transition-colors"
                        data-testid={`button-send-shot-${post.id}`}
                      >
                        <Gift className="w-4 h-4" />
                        <span className="text-xs font-medium">Send Shot</span>
                      </button>
                    </Link>
                  </div>
                </div>
              </div>
            ))
          )}
        </section>
      </main>
      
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