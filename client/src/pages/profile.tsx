import MobileLayout from "@/components/mobile-layout";
import { Crown, Wine, Heart, GraduationCap, HelpCircle, ChevronRight, Flame, Trophy, Target, Settings, Calendar, Award, Star, Lock, Gift, CheckCircle, Share2, Pencil, X } from "lucide-react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useAppUser } from "@/hooks/use-app-user";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

interface AchievementWithProgress {
  id: number;
  name: string;
  description: string;
  icon: string;
  xpReward: number;
  requirement: number;
  progress: number;
  unlockedAt: string | null;
  isUnlocked: boolean;
}

const ACHIEVEMENT_ICON_MAP: Record<string, any> = {
  star: Star, wine: Wine, flame: Flame, award: Award, trophy: Trophy, target: Target,
  crown: Crown, heart: Heart, gift: Gift, calendar: Calendar, graduation: GraduationCap,
};

export default function Profile() {
  const { user: appUser, isLoading } = useAppUser();
  const { toast } = useToast();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editBio, setEditBio] = useState('');

  const displayName = appUser?.displayName || 'Tequila Enthusiast';
  const username = appUser?.username || 'user';
  const avatar = appUser?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=tequila&backgroundColor=amber';
  const level = appUser?.level || 1;
  const xp = appUser?.xp || 0;
  const streak = appUser?.streakDays || 0;
  const userId = appUser?.id;

  const inviteFriends = async () => {
    const shareData = {
      title: 'Join Tequila High Club',
      text: 'Join me on Tequila High Club - the ultimate tequila community!',
      url: window.location.origin,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.origin);
        toast({ title: 'Link copied!', description: 'Share link copied to clipboard' });
      }
    } catch {
    }
  };

  const editProfileMutation = useMutation({
    mutationFn: async (data: { displayName: string; bio: string }) => {
      return apiRequest('PATCH', '/api/users/me', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/users/me'] });
      setIsEditModalOpen(false);
      toast({ title: 'Profile updated', description: 'Your profile has been saved.' });
    },
    onError: () => {
      toast({ title: 'Failed to update', variant: 'destructive' });
    },
  });

  const { data: achievements, isError: achievementsError, refetch: refetchAchievements } = useQuery<AchievementWithProgress[]>({
    queryKey: ["/api/user", userId, "achievements"],
    queryFn: async () => {
      const res = await fetch(`/api/user/${userId}/achievements`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!userId,
  });

  if (isLoading) return <MobileLayout><ContentSkeleton variant="detail" count={1} /></MobileLayout>;
  if (achievementsError) return <MobileLayout><ErrorState onRetry={() => refetchAchievements()} /></MobileLayout>;

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50 dark:bg-gray-900 min-h-screen">
        <section className="bg-white dark:bg-gray-800 px-4 pt-8 pb-6">
          {/* Centered Profile Picture */}
          <div className="flex flex-col items-center mb-6">
            <div className="relative mb-4">
              {isLoading ? (
                <Skeleton className="w-24 h-24 rounded-full" />
              ) : (
                <img
                  src={avatar}
                  alt="Profile"
                  className="w-24 h-24 rounded-full object-cover border-3 border-[#e05841]/20"
                />
              )}
            </div>
            
            {/* Name and Username - Centered */}
            {isLoading ? (
              <>
                <Skeleton className="h-6 w-40 mb-1" />
                <Skeleton className="h-4 w-28 mb-3" />
              </>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-gray-900 dark:text-white">{displayName}</h1>
                  <button
                    onClick={() => {
                      setEditDisplayName(displayName);
                      setEditBio((appUser as any)?.bio || '');
                      setIsEditModalOpen(true);
                    }}
                    className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <Pencil className="w-4 h-4 text-gray-400" />
                  </button>
                </div>
                <p className="text-gray-500 dark:text-gray-400 text-sm mb-3">@{username}</p>
              </>
            )}
            
            <Link href={`/club-profile/${username}`}>
              <motion.button
                className="px-6 py-2 bg-brand-red text-white rounded-full text-sm font-medium"
                whileTap={{ scale: 0.95 }}
              >
                View Profile
              </motion.button>
            </Link>
            </div>

          {/* Compact Gamification Stats */}
          <div className="flex items-center justify-center gap-3 text-sm text-gray-500 dark:text-gray-400 py-3">
            <div className="flex items-center gap-1.5">
              <span className="text-[#e05841]">●</span>
              <span className="font-semibold text-gray-900 dark:text-white">{level}</span>
              <span>Level</span>
            </div>
            <span className="text-gray-300">|</span>
            <div className="flex items-center gap-1.5">
              <span className="text-[#e05841]">●</span>
              <span className="font-semibold text-gray-900 dark:text-white">{xp.toLocaleString()}</span>
              <span>XP</span>
            </div>
            <span className="text-gray-300">|</span>
            <div className="flex items-center gap-1.5">
              <span className="text-[#e05841]">●</span>
              <span className="font-semibold text-gray-900 dark:text-white">{streak}</span>
              <span>Streak</span>
            </div>
          </div>
        </section>

        {/* Achievements Section */}
        <section className="px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Achievements</h2>
            <Link href="/gamification">
              <span className="text-sm text-brand-red font-medium">View XP</span>
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {(achievements && achievements.length > 0 ? achievements.slice(0, 6) : []).map((achievement) => {
              const IconComponent = ACHIEVEMENT_ICON_MAP[achievement.icon?.toLowerCase()] || Trophy;
              const progressPercent = achievement.requirement > 0 ? Math.min(100, (achievement.progress / achievement.requirement) * 100) : 0;
              return (
                <motion.div
                  key={achievement.id}
                  className={`relative p-3 rounded-xl text-center ${achievement.isUnlocked ? 'bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700' : 'bg-gray-100 dark:bg-gray-800/50'}`}
                  whileTap={{ scale: 0.95 }}
                >
                  {achievement.isUnlocked && (
                    <div className="absolute -top-1 -right-1">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    </div>
                  )}
                  <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center mb-2 ${achievement.isUnlocked ? 'bg-amber-200 dark:bg-amber-800' : 'bg-gray-200 dark:bg-gray-700'}`}>
                    <IconComponent className={`w-6 h-6 ${achievement.isUnlocked ? 'text-amber-600 dark:text-amber-400' : 'text-gray-400 dark:text-gray-500'}`} />
                  </div>
                  <p className={`text-xs font-medium ${achievement.isUnlocked ? 'text-amber-700 dark:text-amber-300' : 'text-gray-500 dark:text-gray-400'}`}>
                    {achievement.name}
                  </p>
                  {!achievement.isUnlocked && achievement.requirement > 0 && (
                    <div className="mt-1.5 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1">
                      <div className="bg-brand-red h-1 rounded-full transition-all" style={{ width: `${progressPercent}%` }} />
                    </div>
                  )}
                  {achievement.isUnlocked && (
                    <p className="text-[10px] text-green-600 dark:text-green-400 mt-1 font-medium">Unlocked!</p>
                  )}
                </motion.div>
              );
            })}
            {(!achievements || achievements.length === 0) && !isLoading && (
              <div className="col-span-3 text-center py-6">
                <Trophy className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-400">Start earning achievements by exploring tequilas</p>
              </div>
            )}
          </div>
        </section>

        <section className="px-4 py-4 space-y-3">
          <div className="bg-white dark:bg-gray-800 rounded-xl overflow-hidden">
            <Link href="/collection">
              <motion.button 
                className="w-full flex items-center space-x-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-700 border-b border-gray-100 dark:border-gray-700"
                whileTap={{ scale: 0.98 }}
              >
                <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
                  <Wine className="w-5 h-5 text-brand-red" />
                </div>
                <span className="flex-1 text-left font-medium text-gray-900 dark:text-white">My Collection</span>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </motion.button>
            </Link>
            <Link href="/wishlist">
              <motion.button 
                className="w-full flex items-center space-x-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-700 border-b border-gray-100 dark:border-gray-700"
                whileTap={{ scale: 0.98 }}
              >
                <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
                  <Heart className="w-5 h-5 text-brand-red" />
                </div>
                <span className="flex-1 text-left font-medium text-gray-900 dark:text-white">Wishlist</span>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </motion.button>
            </Link>
            <Link href="/my-masterclasses">
              <motion.button 
                className="w-full flex items-center space-x-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-700 border-b border-gray-100 dark:border-gray-700"
                whileTap={{ scale: 0.98 }}
              >
                <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-brand-red" />
                </div>
                <span className="flex-1 text-left font-medium text-gray-900 dark:text-white">My Masterclasses</span>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </motion.button>
            </Link>
            <Link href="/gamification">
              <motion.button 
                className="w-full flex items-center space-x-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-700 border-b border-gray-100 dark:border-gray-700"
                whileTap={{ scale: 0.98 }}
              >
                <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
                  <Target className="w-5 h-5 text-brand-red" />
                </div>
                <span className="flex-1 text-left font-medium text-gray-900 dark:text-white">XP Rewards</span>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </motion.button>
            </Link>
            <Link href="/my-shots">
              <motion.button 
                className="w-full flex items-center space-x-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-700 border-b border-gray-100 dark:border-gray-700"
                whileTap={{ scale: 0.98 }}
              >
                <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
                  <Gift className="w-5 h-5 text-brand-red" />
                </div>
                <span className="flex-1 text-left font-medium text-gray-900 dark:text-white">My Shots</span>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </motion.button>
            </Link>
            <Link href="/events">
              <motion.button 
                className="w-full flex items-center space-x-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-700"
                whileTap={{ scale: 0.98 }}
              >
                <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-brand-red" />
                </div>
                <span className="flex-1 text-left font-medium text-gray-900 dark:text-white">Events</span>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </motion.button>
            </Link>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl overflow-hidden">
            <Link href="/settings">
              <motion.button 
                className="w-full flex items-center space-x-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-700 border-b border-gray-100 dark:border-gray-700"
                whileTap={{ scale: 0.98 }}
              >
                <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                  <Settings className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                </div>
                <span className="flex-1 text-left font-medium text-gray-900 dark:text-white">Settings</span>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </motion.button>
            </Link>
            <Link href="/help">
              <motion.button 
                className="w-full flex items-center space-x-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-700"
                whileTap={{ scale: 0.98 }}
              >
                <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                  <HelpCircle className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                </div>
                <span className="flex-1 text-left font-medium text-gray-900 dark:text-white">Help & Support</span>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </motion.button>
            </Link>
          </div>
        </section>

        <section className="px-4 mt-2">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-5 text-center">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Share the Love</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
              Invite friends and earn rewards together
            </p>
            <motion.button 
              className="bg-brand-red text-white px-6 py-2.5 rounded-full font-semibold flex items-center gap-2"
              whileTap={{ scale: 0.95 }}
              onClick={inviteFriends}
            >
              <Share2 className="w-4 h-4" />
              Invite Friends
            </motion.button>
          </div>
        </section>

        <section className="px-4 mt-4 mb-6">
          <Link href="/membership">
            <motion.div 
              className="bg-gradient-to-r from-brand-red to-orange-500 rounded-xl p-4 text-white cursor-pointer"
              whileTap={{ scale: 0.98 }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                    <Crown className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-semibold">Upgrade to Premium</p>
                    <p className="text-white/80 text-sm">Unlock all features & exclusive content</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5" />
              </div>
            </motion.div>
          </Link>
        </section>
      </main>

      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-[340px] mx-auto p-0 overflow-hidden rounded-2xl">
          <div className="bg-white dark:bg-gray-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Edit Profile</h2>
              <button onClick={() => setIsEditModalOpen(false)}>
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Display Name</label>
                <input
                  type="text"
                  value={editDisplayName}
                  onChange={(e) => setEditDisplayName(e.target.value)}
                  maxLength={50}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#e05841]"
                  placeholder="Your display name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Bio</label>
                <textarea
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  maxLength={150}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#e05841]"
                  placeholder="Tell us about yourself"
                />
                <p className="text-xs text-gray-400 mt-1">{editBio.length}/150</p>
              </div>
              <motion.button
                onClick={() => editProfileMutation.mutate({ displayName: editDisplayName, bio: editBio })}
                disabled={editProfileMutation.isPending}
                className="w-full py-2.5 bg-[#e05841] text-white rounded-lg font-semibold text-sm disabled:opacity-50"
                whileTap={{ scale: 0.97 }}
              >
                {editProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
              </motion.button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </MobileLayout>
  );
}
