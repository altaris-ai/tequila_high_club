import { useQuery } from "@tanstack/react-query";
import { Heart, MessageCircle, Star } from "lucide-react";
import type { CommunityPost } from "@shared/schema";
import { Link } from "wouter";

type CommunityPostWithUser = CommunityPost & { username: string; avatar?: string; media?: any[] };

type PostsResponse = {
  posts: CommunityPostWithUser[];
  hasMore: boolean;
};

export default function CommunitySection() {
  const { data, isLoading } = useQuery<PostsResponse>({
    queryKey: ["/api/community/posts"],
  });
  
  const posts = Array.isArray(data?.posts) ? data.posts : [];

  if (isLoading) {
    return (
      <section className="mb-6">
        <div className="px-4 mb-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">Community Highlights</h2>
            <Link href="/community">
              <button className="brand-red font-semibold text-sm">Join Discussion</button>
            </Link>
          </div>
        </div>
        
        <div className="flex space-x-3 pl-4 overflow-x-auto scrollbar-hide">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex-shrink-0 w-64 bg-white rounded-xl shadow-sm border border-gray-100 animate-pulse">
              <div className="p-3">
                <div className="flex items-center space-x-2 mb-3">
                  <div className="w-7 h-7 bg-gray-200 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-3 bg-gray-200 rounded w-24 mb-1"></div>
                    <div className="h-3 bg-gray-200 rounded w-16"></div>
                  </div>
                </div>
                <div className="w-full h-32 bg-gray-200 rounded-lg mb-3"></div>
                <div className="h-3 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-3/4 mb-3"></div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="h-3 bg-gray-200 rounded w-8"></div>
                    <div className="h-3 bg-gray-200 rounded w-8"></div>
                  </div>
                  <div className="h-3 bg-gray-200 rounded w-12"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (posts.length === 0) {
    return (
      <section className="mb-6">
        <div className="px-4 mb-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">Community Highlights</h2>
            <Link href="/community">
              <button className="brand-red font-semibold text-sm">Join Discussion</button>
            </Link>
          </div>
        </div>
        <div className="px-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <p className="text-gray-500">No community posts available</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mb-6">
      <div className="px-4 mb-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Community Highlights</h2>
          <Link href="/community">
            <button className="brand-red font-semibold text-sm">Join Discussion</button>
          </Link>
        </div>
      </div>
      
      <div className="flex space-x-3 pl-4 overflow-x-auto scrollbar-hide">
        {posts.slice(0, 5).map((post) => {
          const timeAgo = post.createdAt ? 
            Math.floor((Date.now() - new Date(post.createdAt).getTime()) / (1000 * 60 * 60)) + 'h ago' : 
            '2h ago';

          // Get the first media item or fallback to imageUrl
          const mediaItem = post.media?.[0];
          const mediaUrl = mediaItem?.mediaUrl || post.imageUrl;
          const isVideo = mediaItem?.mediaType === 'video' || mediaUrl?.includes('.mp4') || mediaUrl?.includes('.mov');
          
          return (
            <Link key={post.id} href="/community">
              <div className="flex-shrink-0 w-64 bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow cursor-pointer">
                <div className="p-3">
                  <div className="flex items-center space-x-2 mb-3">
                    <img 
                      src={post.avatar || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=60&h=60"} 
                      alt="Community member avatar"
                      className="w-7 h-7 rounded-full object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-gray-900 text-xs truncate">@{post.username}</h4>
                      <p className="text-gray-500 text-xs">{timeAgo}</p>
                    </div>
                  </div>
                  
                  {mediaUrl && (
                    <div className="relative mb-3">
                      {isVideo ? (
                        <video 
                          src={mediaUrl}
                          className="w-full h-32 object-cover rounded-lg bg-gray-100"
                          muted
                          playsInline
                          preload="metadata"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        >
                          <source src={mediaUrl} type="video/mp4" />
                        </video>
                      ) : (
                        <img 
                          src={mediaUrl}
                          alt="Community post"
                          className="w-full h-32 object-cover rounded-lg"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      )}
                    </div>
                  )}
                  
                  <p className="text-gray-800 text-xs mb-3 line-clamp-2 leading-relaxed">{post.content}</p>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center space-x-1 text-gray-500">
                        <Heart className="w-3 h-3" />
                        <span className="text-xs">{post.likes || 0}</span>
                      </div>
                      <div className="flex items-center space-x-1 text-gray-500">
                        <MessageCircle className="w-3 h-3" />
                        <span className="text-xs">{post.comments || 0}</span>
                      </div>
                    </div>
                    {post.rating && (
                      <div className="flex items-center space-x-1">
                        <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                        <span className="text-xs font-medium">{post.rating}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}