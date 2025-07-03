import { useQuery } from "@tanstack/react-query";
import { Heart, MessageCircle, Star } from "lucide-react";
import type { CommunityPost } from "@shared/schema";
import { Link } from "wouter";

type CommunityPostWithUser = CommunityPost & { username: string; avatar?: string };

export default function CommunitySection() {
  const { data: posts, isLoading } = useQuery<CommunityPostWithUser[]>({
    queryKey: ["/api/community/posts"],
  });

  if (isLoading) {
    return (
      <section className="px-4 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="h-6 bg-gray-200 rounded w-40 animate-pulse"></div>
          <div className="h-4 bg-gray-200 rounded w-24 animate-pulse"></div>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 animate-pulse">
          <div className="flex items-center space-x-3 mb-3">
            <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
            <div>
              <div className="h-4 bg-gray-200 rounded w-24 mb-1"></div>
              <div className="h-3 bg-gray-200 rounded w-16"></div>
            </div>
          </div>
          <div className="w-full h-40 bg-gray-200 rounded-lg mb-3"></div>
          <div className="h-4 bg-gray-200 rounded mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-3"></div>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="h-4 bg-gray-200 rounded w-8"></div>
              <div className="h-4 bg-gray-200 rounded w-8"></div>
            </div>
            <div className="h-4 bg-gray-200 rounded w-12"></div>
          </div>
        </div>
      </section>
    );
  }

  const latestPost = posts?.[0];

  if (!latestPost) {
    return (
      <section className="px-4 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900">Community Highlights</h2>
          <Link href="/community">
            <button className="brand-red font-semibold text-sm">Join Discussion</button>
          </Link>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <p className="text-gray-500">No community posts available</p>
        </div>
      </section>
    );
  }

  const timeAgo = latestPost.createdAt ? 
    Math.floor((Date.now() - new Date(latestPost.createdAt).getTime()) / (1000 * 60 * 60)) + ' hours ago' : 
    '2 hours ago';

  return (
    <section className="px-4 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-900">Community Highlights</h2>
        <Link href="/community">
          <button className="brand-red font-semibold text-sm">Join Discussion</button>
        </Link>
      </div>
      
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <div className="flex items-center space-x-3 mb-3">
          <img 
            src={latestPost.avatar || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=60&h=60"} 
            alt="Community member avatar"
            className="w-10 h-10 rounded-full object-cover"
          />
          <div>
            <h4 className="font-semibold text-gray-900 text-sm">@{latestPost.username}</h4>
            <p className="text-gray-500 text-xs">{timeAgo}</p>
          </div>
        </div>
        
        {latestPost.imageUrl && (
          <img 
            src={latestPost.imageUrl}
            alt="Community post"
            className="w-full h-40 object-cover rounded-lg mb-3"
          />
        )}
        
        <p className="text-gray-800 text-sm mb-3">{latestPost.content}</p>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button className="flex items-center space-x-1 text-gray-500">
              <Heart className="w-4 h-4" />
              <span className="text-sm">{latestPost.likes}</span>
            </button>
            <button className="flex items-center space-x-1 text-gray-500">
              <MessageCircle className="w-4 h-4" />
              <span className="text-sm">{latestPost.comments}</span>
            </button>
          </div>
          {latestPost.rating && (
            <div className="flex items-center space-x-1">
              <span className="brand-red text-sm font-semibold">{latestPost.rating}</span>
              <Star className="brand-red w-4 h-4 fill-current" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
