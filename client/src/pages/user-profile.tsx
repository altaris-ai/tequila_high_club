import MobileLayout from "@/components/mobile-layout";
import MediaFullscreenModal from "@/components/media-fullscreen-modal";
import { ProfileSkeleton } from "@/components/shimmer-skeleton";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ArrowLeft, Heart, Play, Grid3X3, Bookmark, Settings, MoreHorizontal, UserPlus, UserCheck, Send, MessageCircle, Link as LinkIcon, ExternalLink, Share2, Flag, UserMinus, Ban, Flame, Trophy, Zap, Crown, Sparkles } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";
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
  website?: string;
  location?: string;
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
  const [activeTab, setActiveTab] = useState<'posts' | 'saved' | 'liked'>('posts');
  const [selectedPost, setSelectedPost] = useState<UserPostWithMedia | null>(null);
  const [showOptions, setShowOptions] = useState(false);

  const getTierBadge = (tier: string) => {
    switch (tier) {
      case 'pro':
        return (
          <div className="flex items-center gap-1 text-xs bg-gradient-to-r from-purple-500 to-pink-500 text-white px-2 py-0.5 rounded-full">
            <Crown className="w-3 h-3" />
            <span className="font-medium">Pro</span>
          </div>
        );
      case 'premium':
        return (
          <div className="flex items-center gap-1 text-xs bg-gradient-to-r from-blue-500 to-purple-500 text-white px-2 py-0.5 rounded-full">
            <Sparkles className="w-3 h-3" />
            <span className="font-medium">Premium</span>
          </div>
        );
      default:
        return null;
    }
  };

  const { data: profile, isLoading: profileLoading } = useQuery<UserProfileData>({
    queryKey: [`/api/users/${username}/profile`],
    enabled: !!username,
  });

  const { data: posts = [], isLoading: postsLoading } = useQuery<UserPostWithMedia[]>({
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
        title: profile?.isFollowing ? "Unfollowed" : "Following!",
        description: profile?.isFollowing ? `You unfollowed @${username}` : `You're now following @${username}`,
      });
    },
  });

  const formatCount = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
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
            <Link href="/profile">
              <button className="bg-[#e05841] text-white px-6 py-2 rounded-full font-medium">
                Back to Profile
              </button>
            </Link>
          </div>
        </main>
      </MobileLayout>
    );
  }

  const getTabPosts = () => {
    switch (activeTab) {
      case 'posts':
        return posts;
      case 'saved':
        return [];
      case 'liked':
        return [];
      default:
        return posts;
    }
  };

  const tabPosts = getTabPosts();

  return (
    <MobileLayout>
      <main className="pb-20 bg-white min-h-screen">
        <header className="sticky top-0 z-20 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center justify-between px-4 py-3">
            <button 
              onClick={() => setLocation('/community')}
              className="p-1"
            >
              <ArrowLeft className="w-6 h-6 text-gray-900 dark:text-white" />
            </button>
            <h1 className="text-base font-semibold text-gray-900 dark:text-white">{username}</h1>
            <Sheet open={showOptions} onOpenChange={setShowOptions}>
              <SheetTrigger asChild>
                <button className="p-1">
                  <MoreHorizontal className="w-6 h-6 text-gray-900 dark:text-white" />
                </button>
              </SheetTrigger>
              <SheetContent side="bottom" className="rounded-t-2xl">
                <div className="space-y-1 py-2">
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin}/user/${username}`);
                      toast({ title: "Profile link copied!" });
                      setShowOptions(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
                  >
                    <Share2 className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    <span className="text-gray-900 dark:text-white">Share Profile</span>
                  </button>
                  <button 
                    onClick={() => {
                      toast({ title: "Report submitted", description: "We'll review this profile." });
                      setShowOptions(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
                  >
                    <Flag className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    <span className="text-gray-900 dark:text-white">Report User</span>
                  </button>
                  <button 
                    onClick={() => {
                      toast({ title: "User blocked", description: `You won't see posts from @${username}` });
                      setShowOptions(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
                  >
                    <Ban className="w-5 h-5 text-red-500" />
                    <span className="text-red-500">Block User</span>
                  </button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </header>

        <section className="px-4 pt-4">
          <div className="flex items-start gap-6">
            <img 
              src={profile.avatar || `https://ui-avatars.com/api/?name=${username}&background=e05841&color=fff&size=96`}
              alt={`@${username}`}
              className="w-20 h-20 rounded-full object-cover ring-2 ring-gray-100"
            />
            <div className="flex-1">
              <div className="flex justify-around text-center">
                <div>
                  <div className="text-lg font-bold text-gray-900">{profile.postCount}</div>
                  <div className="text-xs text-gray-500">Posts</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-gray-900">{formatCount(profile.followerCount)}</div>
                  <div className="text-xs text-gray-500">Followers</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-gray-900">{formatCount(profile.followingCount)}</div>
                  <div className="text-xs text-gray-500">Following</div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-semibold text-gray-900 dark:text-white">{username}</h2>
              {getTierBadge(profile.subscriptionTier)}
            </div>
            {profile.bio && (
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-1 whitespace-pre-line">{profile.bio}</p>
            )}
            {profile.website && (
              <a 
                href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-[#e05841] text-sm mt-1 hover:underline"
              >
                <LinkIcon className="w-3 h-3" />
                {profile.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            <div className="flex items-center gap-2 mt-2">
              <div className="flex items-center gap-1 text-xs bg-red-50 dark:bg-red-900/20 text-[#e05841] px-2 py-0.5 rounded-full">
                <Trophy className="w-3 h-3" />
                <span className="font-medium">Level {profile.level}</span>
              </div>
              <div className="flex items-center gap-1 text-xs bg-red-50 dark:bg-red-900/20 text-[#e05841] px-2 py-0.5 rounded-full">
                <Zap className="w-3 h-3" />
                <span className="font-medium">{profile.xp} XP</span>
              </div>
              {profile.streakDays && profile.streakDays > 0 && (
                <div className="flex items-center gap-1 text-xs bg-red-50 dark:bg-red-900/20 text-[#e05841] px-2 py-0.5 rounded-full">
                  <Flame className="w-3 h-3" />
                  <span className="font-medium">{profile.streakDays} day streak</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-2 mt-4">
            <motion.button
              onClick={() => {
                hapticFeedback('medium');
                followMutation.mutate();
              }}
              disabled={followMutation.isPending}
              className={`flex-1 py-2 rounded-lg font-semibold text-sm transition-colors ${
                profile.isFollowing
                  ? 'bg-gray-100 text-gray-900'
                  : 'bg-[#e05841] text-white'
              }`}
              whileTap={{ scale: 0.97 }}
            >
              {profile.isFollowing ? 'Following' : 'Follow'}
            </motion.button>
            <Link href={`/messages/new?to=${username}`} className="flex-1">
              <motion.button
                className="w-full py-2 bg-gray-100 text-gray-900 rounded-lg font-semibold text-sm"
                whileTap={{ scale: 0.97 }}
                onClick={() => hapticFeedback('light')}
              >
                Message
              </motion.button>
            </Link>
            <motion.button
              className="px-4 py-2 bg-gray-100 rounded-lg"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                hapticFeedback('light');
                followMutation.mutate();
              }}
              disabled={followMutation.isPending}
            >
              {profile.isFollowing ? (
                <UserCheck className="w-4 h-4 text-[#e05841]" />
              ) : (
                <UserPlus className="w-4 h-4 text-gray-900" />
              )}
            </motion.button>
          </div>
        </section>

        <section className="mt-4 border-t border-gray-100">
          <div className="flex">
            <button
              onClick={() => setActiveTab('posts')}
              className={`flex-1 py-3 flex justify-center border-b-2 transition-colors ${
                activeTab === 'posts'
                  ? 'border-gray-900'
                  : 'border-transparent'
              }`}
            >
              <Grid3X3 className={`w-6 h-6 ${activeTab === 'posts' ? 'text-gray-900' : 'text-gray-400'}`} />
            </button>
            <button
              onClick={() => setActiveTab('saved')}
              className={`flex-1 py-3 flex justify-center border-b-2 transition-colors ${
                activeTab === 'saved'
                  ? 'border-gray-900'
                  : 'border-transparent'
              }`}
            >
              <Bookmark className={`w-6 h-6 ${activeTab === 'saved' ? 'text-gray-900' : 'text-gray-400'}`} />
            </button>
            <button
              onClick={() => setActiveTab('liked')}
              className={`flex-1 py-3 flex justify-center border-b-2 transition-colors ${
                activeTab === 'liked'
                  ? 'border-gray-900'
                  : 'border-transparent'
              }`}
            >
              <Heart className={`w-6 h-6 ${activeTab === 'liked' ? 'text-gray-900' : 'text-gray-400'}`} />
            </button>
          </div>
        </section>

        <section>
          {postsLoading ? (
            <div className="grid grid-cols-3 gap-0.5">
              {[...Array(9)].map((_, i) => (
                <div key={i} className="aspect-[4/5] bg-gray-100 dark:bg-gray-800 animate-pulse" />
              ))}
            </div>
          ) : tabPosts.length > 0 ? (
            <div className="grid grid-cols-3 gap-0.5">
              {tabPosts.map((post) => {
                const thumbnail = post.media?.[0]?.mediaUrl || post.imageUrl || 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400&h=500&fit=crop';
                const isVideo = post.media?.[0]?.mediaType === 'video';
                const hasMultiple = (post.media?.length || 0) > 1;
                
                return (
                  <motion.div
                    key={post.id}
                    className="aspect-[4/5] relative cursor-pointer group"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedPost(post)}
                  >
                    <img 
                      src={thumbnail}
                      alt=""
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400&h=500&fit=crop';
                      }}
                    />
                    
                    {isVideo && (
                      <div className="absolute top-2 right-2">
                        <Play className="w-5 h-5 text-white drop-shadow-lg" fill="white" />
                      </div>
                    )}
                    
                    {hasMultiple && !isVideo && (
                      <div className="absolute top-2 right-2">
                        <div className="w-5 h-5 flex items-center justify-center">
                          <svg viewBox="0 0 24 24" className="w-5 h-5 text-white drop-shadow-lg" fill="currentColor">
                            <path d="M4 6h12a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2zm0 2v12h12V8H4zm16-6v14h-2V4H6V2h14a2 2 0 012 2z" />
                          </svg>
                        </div>
                      </div>
                    )}

                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                      <div className="flex items-center gap-1 text-white font-semibold">
                        <Heart className="w-5 h-5" fill="white" />
                        <span className="text-sm">{formatCount(post.likes || 0)}</span>
                      </div>
                      <div className="flex items-center gap-1 text-white font-semibold">
                        <MessageCircle className="w-5 h-5" fill="white" />
                        <span className="text-sm">{formatCount(post.comments || 0)}</span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="py-16 text-center">
              {activeTab === 'posts' && (
                <>
                  <Grid3X3 className="w-16 h-16 mx-auto text-gray-200 mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-1">No Posts Yet</h3>
                  <p className="text-gray-500 text-sm">When {username} shares photos, you'll see them here.</p>
                </>
              )}
              {activeTab === 'saved' && (
                <>
                  <Bookmark className="w-16 h-16 mx-auto text-gray-200 mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-1">No Saved Posts</h3>
                  <p className="text-gray-500 text-sm">Posts you save will appear here.</p>
                </>
              )}
              {activeTab === 'liked' && (
                <>
                  <Heart className="w-16 h-16 mx-auto text-gray-200 mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-1">No Liked Posts</h3>
                  <p className="text-gray-500 text-sm">Posts you like will appear here.</p>
                </>
              )}
            </div>
          )}
        </section>
      </main>

      {selectedPost && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/90 flex flex-col"
          onClick={() => setSelectedPost(null)}
        >
          <header className="flex items-center justify-between px-4 py-3 text-white">
            <button onClick={() => setSelectedPost(null)}>
              <ArrowLeft className="w-6 h-6" />
            </button>
            <span className="font-semibold">Post</span>
            <div className="w-6" />
          </header>
          
          <div className="flex-1 flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
            <div className="bg-white rounded-xl overflow-hidden max-w-md w-full">
              <div className="flex items-center gap-3 p-3 border-b">
                <img 
                  src={profile.avatar || `https://ui-avatars.com/api/?name=${username}&background=e05841&color=fff&size=40`}
                  alt=""
                  className="w-8 h-8 rounded-full"
                />
                <span className="font-semibold text-sm">{username}</span>
              </div>
              
              <img 
                src={selectedPost.media?.[0]?.mediaUrl || selectedPost.imageUrl || ''}
                alt=""
                className="w-full aspect-square object-cover"
              />
              
              <div className="p-3">
                <div className="flex items-center gap-4 mb-3">
                  <Heart className="w-6 h-6 text-gray-900" />
                  <MessageCircle className="w-6 h-6 text-gray-900" />
                  <Send className="w-6 h-6 text-gray-900" />
                  <div className="flex-1" />
                  <Bookmark className="w-6 h-6 text-gray-900" />
                </div>
                <div className="font-semibold text-sm mb-1">{formatCount(selectedPost.likes || 0)} likes</div>
                <p className="text-sm">
                  <span className="font-semibold">{username}</span>{' '}
                  {selectedPost.content}
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </MobileLayout>
  );
}
