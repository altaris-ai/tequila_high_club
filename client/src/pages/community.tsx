import MobileLayout from "@/components/mobile-layout";
import CreatePostModal from "@/components/create-post-modal";
import MediaCarousel from "@/components/media-carousel";
import MediaFullscreenModal from "@/components/media-fullscreen-modal";
import { useQuery } from "@tanstack/react-query";
import { Heart, MessageCircle, Star, Plus, MessageSquare, Gift } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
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
  
  const { data: posts, isLoading } = useQuery<CommunityPostWithUser[]>({
    queryKey: ["/api/community/posts"],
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
        {/* Community Header */}
        <section className="bg-white px-4 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold text-gray-900">Community</h1>
            <div className="flex items-center space-x-2">
              <Link href="/send-shot">
                <button className="p-2 rounded-full hover:bg-gray-100 transition-colors">
                  <Gift className="w-5 h-5 text-gray-700" />
                </button>
              </Link>
              <Link href="/messages">
                <button className="p-2 rounded-full hover:bg-gray-100 transition-colors">
                  <MessageSquare className="w-5 h-5 text-gray-700" />
                </button>
              </Link>
              <button 
                onClick={() => setIsCreateModalOpen(true)}
                className="bg-brand-red text-white p-2 rounded-full hover:bg-red-600 transition-colors"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>
          
          {/* Community Stats */}
          <div className="flex space-x-6">
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">2.4K</div>
              <div className="text-xs text-gray-500">Members</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">145</div>
              <div className="text-xs text-gray-500">Posts Today</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">4.8</div>
              <div className="text-xs text-gray-500">Avg Rating</div>
            </div>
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
                  <img 
                    src={post.avatar || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=60&h=60"} 
                    alt="User avatar"
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 text-sm">@{post.username}</h4>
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
                    <button className="flex items-center space-x-2 text-gray-500 hover:text-brand-red">
                      <Heart className="w-5 h-5" />
                      <span className="text-sm">{post.likes}</span>
                    </button>
                    <button className="flex items-center space-x-2 text-gray-500 hover:text-brand-red">
                      <MessageCircle className="w-5 h-5" />
                      <span className="text-sm">{post.comments}</span>
                    </button>
                  </div>
                  <button className="text-gray-400 hover:text-gray-600">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                    </svg>
                  </button>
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