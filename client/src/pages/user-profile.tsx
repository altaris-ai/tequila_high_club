import MobileLayout from "@/components/mobile-layout";
import MediaCarousel from "@/components/media-carousel";
import MediaFullscreenModal from "@/components/media-fullscreen-modal";
import AnimatedHeart from "@/components/animated-heart";
import EmptyState from "@/components/empty-state";
import { ProfileSkeleton, PostSkeleton } from "@/components/shimmer-skeleton";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ArrowLeft, Heart, MessageCircle, Star, Send, Gift, UserPlus, UserCheck, Grid3X3, Bookmark } from "lucide-react";
import { useState, useRef } from "react";
import { Link, useParams, useLocation } from "wouter";
import { motion } from "framer-motion";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { useToast } from "@/hooks/use-toast";
import type { CommunityPost, CommunityPostMedia, User } from "@shared/schema";

type UserProfileData = User & {
  postCount: number;
  followerCount: number;
  followingCount: number;
  isFollowing: boolean;
  bio?: string;
};

type UserPostWithMedia = CommunityPost & {
  username: string;
  avatar?: string;
  media?: CommunityPostMedia[];
};

export default function UserProfile() {
  const { username } = useParams<{ username: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'posts' | 'liked'>('posts');
  const [fullscreenMedia, setFullscreenMedia] = useState<{
    media: CommunityPostMedia[];
    initialIndex: number;
  } | null>(null);
  const [likedPosts, setLikedPosts] = useState<Set<number>>(new Set());
  const [showHeartAnimation, setShowHeartAnimation] = useState<number | null>(null);
  const lastTapRef = useRef<{ postId: number; time: number } | null>(null);

  const { data: profile, isLoading: profileLoading } = useQuery<UserProfileData>({
    queryKey: [`/api/users/${username}/profile`],
    enabled: !!username,
  });

  const { data: posts, isLoading: postsLoading } = useQuery<UserPostWithMedia[]>({
    queryKey: [`/api/users/${username}/posts`],
    enabled: !!username,
  });

  const followMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', `/api/users/${username}/follow`);
    },
    onMutate: () => {
      hapticSuccess();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/users/${username}/profile`] });
      toast({
        title: profile?.isFollowing ? "Unfollowed" : "Following! 🎉",
        description: profile?.isFollowing ? `You unfollowed @${username}` : `You're now following @${username}`,
      });
    },
  });

  const likeMutation = useMutation({
    mutationFn: async (postId: number) => {
      return apiRequest('POST', `/api/community/posts/${postId}/like`);
    },
    onMutate: async (postId) => {
      hapticSuccess();
      setLikedPosts(prev => new Set(prev).add(postId));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/users/${username}/posts`] });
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

  const formatTimeAgo = (createdAt: Date | null) => {
    if (!createdAt) return '2h';
    const hours = Math.floor((Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60));
    if (hours < 1) return 'now';
    if (hours < 24) return `${hours}h`;
    const days = Math.floor(hours / 24);
    return `${days}d`;
  };

  if (profileLoading) {
    return (
      <MobileLayout>
        <main className="pb-20 bg-white min-h-screen">
          <ProfileSkeleton />
        </main>
      </MobileLayout>
    );
  }

  if (!profile) {
    return (
      <MobileLayout>
        <main className="pb-20 bg-white min-h-screen flex items-center justify-center">
          <div className="text-center px-4">
            <h2 className="text-xl font-bold text-gray-900 mb-2">User not found</h2>
            <p className="text-gray-600 mb-4">@{username} doesn't exist</p>
            <Link href="/community">
              <button className="bg-brand-red text-white px-6 py-2 rounded-full font-medium">
                Back to Community
              </button>
            </Link>
          </div>
        </main>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout>
      <main className="pb-20 bg-white min-h-screen">
        {/* Header */}
        <section className="bg-gradient-to-br from-brand-red to-orange-500 px-4 pt-4 pb-16">
          <div className="flex items-center justify-between mb-4">
            <button 
              onClick={() => setLocation('/community')}
              className="p-2 -ml-2 text-white/90 hover:text-white"
              data-testid="button-back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-white font-semibold">@{username}</h1>
            <div className="w-9" />
          </div>
        </section>

        {/* Profile Info */}
        <section className="px-4 -mt-12 mb-4">
          <div className="flex items-end space-x-4 mb-4">
            <img 
              src={profile.avatar || `https://ui-avatars.com/api/?name=${username}&background=e2664b&color=fff&size=96`}
              alt={`@${username}`}
              className="w-24 h-24 rounded-full border-4 border-white shadow-lg object-cover"
              data-testid="img-user-avatar"
            />
            <div className="flex-1 pb-2">
              <h2 className="text-xl font-bold text-gray-900" data-testid="text-username">@{profile.username}</h2>
              <p className="text-gray-600 text-sm">Level {profile.level} • {profile.xp} XP</p>
            </div>
          </div>

          {/* Bio */}
          {profile.bio && (
            <p className="text-gray-700 text-sm mb-4" data-testid="text-bio">{profile.bio}</p>
          )}

          {/* Stats */}
          <div className="flex justify-around py-4 border-y border-gray-100 mb-4">
            <div className="text-center">
              <div className="text-xl font-bold text-gray-900" data-testid="text-post-count">{profile.postCount}</div>
              <div className="text-xs text-gray-500">Posts</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-gray-900" data-testid="text-follower-count">{profile.followerCount}</div>
              <div className="text-xs text-gray-500">Followers</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-gray-900" data-testid="text-following-count">{profile.followingCount}</div>
              <div className="text-xs text-gray-500">Following</div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-3 gap-3">
            <motion.button
              onClick={() => {
                hapticFeedback('medium');
                followMutation.mutate();
              }}
              disabled={followMutation.isPending}
              className={`flex items-center justify-center space-x-2 py-2.5 rounded-lg font-medium transition-colors ${
                profile.isFollowing
                  ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  : 'bg-brand-red text-white hover:bg-red-600'
              }`}
              data-testid="button-follow"
              whileTap={{ scale: 0.95 }}
            >
              {profile.isFollowing ? (
                <>
                  <UserCheck className="w-4 h-4" />
                  <span>Following</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Follow</span>
                </>
              )}
            </motion.button>
            <Link href={`/messages/new?to=${username}`}>
              <motion.button
                className="w-full flex items-center justify-center space-x-2 py-2.5 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-colors"
                data-testid="button-message"
                whileTap={{ scale: 0.95 }}
                onClick={() => hapticFeedback('light')}
              >
                <Send className="w-4 h-4" />
                <span>Message</span>
              </motion.button>
            </Link>
            <Link href={`/send-shot?to=${username}`}>
              <motion.button
                className="w-full flex items-center justify-center space-x-2 py-2.5 bg-gradient-to-r from-amber-100 to-orange-100 text-amber-700 rounded-lg font-medium hover:from-amber-200 hover:to-orange-200 transition-colors border border-amber-200"
                data-testid="button-send-shot"
                whileTap={{ scale: 0.95 }}
                onClick={() => hapticFeedback('light')}
              >
                <Gift className="w-4 h-4" />
                <span>Send Shot</span>
              </motion.button>
            </Link>
          </div>
        </section>

        {/* Content Tabs */}
        <section className="border-b border-gray-100">
          <div className="flex">
            <button
              onClick={() => setActiveTab('posts')}
              className={`flex-1 py-3 flex justify-center items-center space-x-2 border-b-2 transition-colors ${
                activeTab === 'posts'
                  ? 'border-brand-red text-brand-red'
                  : 'border-transparent text-gray-500'
              }`}
              data-testid="tab-posts"
            >
              <Grid3X3 className="w-5 h-5" />
              <span className="font-medium">Posts</span>
            </button>
            <button
              onClick={() => setActiveTab('liked')}
              className={`flex-1 py-3 flex justify-center items-center space-x-2 border-b-2 transition-colors ${
                activeTab === 'liked'
                  ? 'border-brand-red text-brand-red'
                  : 'border-transparent text-gray-500'
              }`}
              data-testid="tab-liked"
            >
              <Bookmark className="w-5 h-5" />
              <span className="font-medium">Liked</span>
            </button>
          </div>
        </section>

        {/* Posts Grid/Feed */}
        <section className="px-4 py-4 space-y-4">
          {postsLoading ? (
            [...Array(3)].map((_, i) => (
              <PostSkeleton key={i} />
            ))
          ) : posts && posts.length > 0 ? (
            posts.map((post, index) => (
              <motion.div 
                key={post.id} 
                className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm relative"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                {/* Post Media - Double tap to like */}
                <div 
                  className="relative"
                  onClick={() => handleDoubleTap(post.id)}
                >
                  {post.media && post.media.length > 0 ? (
                    <MediaCarousel 
                      media={post.media}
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
                      className="w-full aspect-square object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400&h=500&fit=crop';
                      }}
                    />
                  ) : null}
                  
                  <AnimatedHeart show={showHeartAnimation === post.id} />
                </div>

                {/* Post Content */}
                <div className="p-4">
                  <p className="text-gray-800 text-sm mb-3">{post.content}</p>
                  
                  {/* Post Actions */}
                  <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                    <div className="flex items-center space-x-6">
                      <motion.button 
                        onClick={() => {
                          hapticFeedback('medium');
                          if (!likedPosts.has(post.id)) {
                            likeMutation.mutate(post.id);
                          }
                        }}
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
                        whileTap={{ scale: 0.95 }}
                        onClick={() => hapticFeedback('light')}
                      >
                        <MessageCircle className="w-5 h-5" />
                        <span className="text-sm">{post.comments}</span>
                      </motion.button>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Link href={`/send-shot?to=${username}&post=${post.id}`}>
                        <motion.button 
                          className="flex items-center space-x-1 text-amber-600 hover:text-amber-700 transition-colors"
                          data-testid={`button-send-shot-${post.id}`}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => {
                            hapticFeedback('light');
                            toast({
                              title: "Send a Shot 🥃",
                              description: `Opening shot sender for @${username}`,
                            });
                          }}
                        >
                          <Gift className="w-4 h-4" />
                          <span className="text-xs font-medium">Send Shot</span>
                        </motion.button>
                      </Link>
                      <span className="text-xs text-gray-400">{formatTimeAgo(post.createdAt)}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            <EmptyState type="posts" username={username} />
          )}
        </section>
      </main>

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
