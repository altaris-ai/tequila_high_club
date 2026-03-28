import MobileLayout from "@/components/mobile-layout";
import PageError from "@/components/page-error";
import { Crown, Wine, Heart, GraduationCap, HelpCircle, ChevronRight, Flame, Trophy, Target, Settings, Calendar, Award, Star, Lock, Gift, CheckCircle } from "lucide-react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useAppUser } from "@/hooks/use-app-user";
import { Skeleton } from "@/components/ui/skeleton";
import { ShimmerSkeleton } from "@/components/shimmer-skeleton";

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

function AchievementsSkeleton() {
  return (
    <div className="grid grid-cols-3 gap-3">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="p-3 rounded-xl bg-gray-100 dark:bg-gray-800/50">
          <ShimmerSkeleton className="w-12 h-12 mx-auto mb-2" rounded="full" />
          <ShimmerSkeleton className="h-3 w-16 mx-auto" />
        </div>
      ))}
    </div>
  );
}

export default function Profile() {
  const { user: appUser, isLoading, error } = useAppUser();
  const isError = !!error;

  const displayName = appUser?.displayName || 'Tequila Enthusiast';
  const username = appUser?.username || 'user';
  const avatar = appUser?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=tequila&backgroundColor=amber';
  const level = appUser?.level || 1;
  const xp = appUser?.xp || 0;
  const streak = appUser?.streakDays || 0;
  const userId = appUser?.id;

  const { data: achievements, isLoading: achievementsLoading, isError: achievementsError } = useQuery<AchievementWithProgress[]>({
    queryKey: ["/api/user", userId, "achievements"],
    queryFn: async () => {
      const res = await fetch(`/api/user/${userId}/achievements`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!userId,
  });

  if (isError) {
    return (
      <MobileLayout>
        <main className="pb-20 min-h-screen flex items-center justify-center">
          <PageError message="Couldn't load your profile. Please try again." onRetry={() => window.location.reload()} />
        </main>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout>
      <main className="pb-24 bg-gray-50 dark:bg-gray-900 min-h-screen">
        <section className="bg-white dark:bg-gray-800 px-4 pt-8 pb-6">
          <div className="flex flex-col items-center mb-5">
            <div className="relative mb-3">
              {isLoading ? (
                <ShimmerSkeleton className="w-24 h-24" rounded="full" />
              ) : (
                <motion.img
                  src={avatar}
                  alt="Profile"
                  className="w-24 h-24 rounded-full object-cover border-[3px] border-[#e05841]/20 shadow-md"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.3 }}
                />
              )}
            </div>
            
            {isLoading ? (
              <div className="flex flex-col items-center gap-1.5">
                <ShimmerSkeleton className="h-6 w-40" />
                <ShimmerSkeleton className="h-4 w-28" />
                <ShimmerSkeleton className="h-9 w-28 mt-2" rounded="full" />
              </div>
            ) : (
              <>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">{displayName}</h1>
                <p className="text-gray-500 dark:text-gray-400 text-sm mb-3">@{username}</p>
                <Link href={`/club-profile/${username}`}>
                  <motion.button
                    className="px-6 py-2 bg-brand-red text-white rounded-full text-sm font-medium shadow-sm"
                    whileTap={{ scale: 0.95 }}
                  >
                    View Profile
                  </motion.button>
                </Link>
              </>
            )}
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center gap-6 py-3">
              <ShimmerSkeleton className="h-4 w-16" />
              <ShimmerSkeleton className="h-4 w-16" />
              <ShimmerSkeleton className="h-4 w-16" />
            </div>
          ) : (
            <div className="flex items-center justify-center gap-3 text-sm text-gray-500 dark:text-gray-400 py-3 bg-gray-50 dark:bg-gray-700/30 rounded-xl mx-1">
              <div className="flex items-center gap-1.5 px-3">
                <span className="w-2 h-2 rounded-full bg-[#e05841]" />
                <span className="font-semibold text-gray-900 dark:text-white">{level}</span>
                <span>Level</span>
              </div>
              <div className="w-px h-4 bg-gray-200 dark:bg-gray-600" />
              <div className="flex items-center gap-1.5 px-3">
                <span className="w-2 h-2 rounded-full bg-[#e05841]" />
                <span className="font-semibold text-gray-900 dark:text-white">{xp.toLocaleString()}</span>
                <span>XP</span>
              </div>
              <div className="w-px h-4 bg-gray-200 dark:bg-gray-600" />
              <div className="flex items-center gap-1.5 px-3">
                <span className="w-2 h-2 rounded-full bg-[#e05841]" />
                <span className="font-semibold text-gray-900 dark:text-white">{streak}</span>
                <span>Streak</span>
              </div>
            </div>
          )}
        </section>

        <section className="px-4 py-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Achievements</h2>
            <Link href="/gamification">
              <span className="text-sm text-brand-red font-medium">View XP</span>
            </Link>
          </div>

          {achievementsLoading ? (
            <AchievementsSkeleton />
          ) : achievementsError ? (
            <div className="text-center py-6">
              <p className="text-sm text-gray-400">Couldn't load achievements</p>
            </div>
          ) : (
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
                    <p className={`text-xs font-medium leading-tight ${achievement.isUnlocked ? 'text-amber-700 dark:text-amber-300' : 'text-gray-500 dark:text-gray-400'}`}>
                      {achievement.name}
                    </p>
                    {!achievement.isUnlocked && achievement.requirement > 0 && (
                      <div className="mt-1.5 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1">
                        <div className="bg-brand-red h-1 rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }} />
                      </div>
                    )}
                    {achievement.isUnlocked && (
                      <p className="text-[10px] text-green-600 dark:text-green-400 mt-1 font-medium">Unlocked!</p>
                    )}
                  </motion.div>
                );
              })}
              {(!achievements || achievements.length === 0) && !achievementsLoading && (
                <div className="col-span-3 text-center py-8">
                  <div className="w-14 h-14 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-3">
                    <Trophy className="w-7 h-7 text-gray-300 dark:text-gray-600" />
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">No achievements yet</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Start exploring tequilas to earn your first one</p>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="px-4 pb-1">
          <div className="bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm">
            {[
              { href: "/collection", icon: Wine, label: "My Collection", color: "bg-red-50 dark:bg-red-900/20" },
              { href: "/wishlist", icon: Heart, label: "Wishlist", color: "bg-red-50 dark:bg-red-900/20" },
              { href: "/my-masterclasses", icon: GraduationCap, label: "My Masterclasses", color: "bg-red-50 dark:bg-red-900/20" },
              { href: "/gamification", icon: Target, label: "XP Rewards", color: "bg-red-50 dark:bg-red-900/20" },
              { href: "/my-shots", icon: Gift, label: "My Shots", color: "bg-red-50 dark:bg-red-900/20" },
              { href: "/events", icon: Calendar, label: "Events", color: "bg-red-50 dark:bg-red-900/20" },
            ].map((item, idx, arr) => (
              <Link key={item.href} href={item.href}>
                <motion.button 
                  className={`menu-item ${idx !== arr.length - 1 ? 'border-b border-gray-100 dark:border-gray-700/50' : ''}`}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className={`menu-item-icon ${item.color}`}>
                    <item.icon className="w-5 h-5 text-brand-red" />
                  </div>
                  <span className="menu-item-label">{item.label}</span>
                  <ChevronRight className="menu-item-chevron" />
                </motion.button>
              </Link>
            ))}
          </div>
        </section>

        <section className="px-4 py-3">
          <div className="bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm">
            {[
              { href: "/settings", icon: Settings, label: "Settings" },
              { href: "/help", icon: HelpCircle, label: "Help & Support" },
            ].map((item, idx, arr) => (
              <Link key={item.href} href={item.href}>
                <motion.button 
                  className={`menu-item ${idx !== arr.length - 1 ? 'border-b border-gray-100 dark:border-gray-700/50' : ''}`}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="menu-item-icon bg-gray-100 dark:bg-gray-700">
                    <item.icon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                  </div>
                  <span className="menu-item-label">{item.label}</span>
                  <ChevronRight className="menu-item-chevron" />
                </motion.button>
              </Link>
            ))}
          </div>
        </section>

        <section className="px-4 pt-1">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 text-center shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1.5">Share the Love</h3>
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">
              Invite friends and earn rewards together
            </p>
            <motion.button 
              className="bg-brand-red text-white px-6 py-2.5 rounded-full font-semibold text-sm shadow-sm"
              whileTap={{ scale: 0.95 }}
            >
              Invite Friends
            </motion.button>
          </div>
        </section>

        <section className="px-4 py-4">
          <Link href="/membership">
            <motion.div 
              className="bg-gradient-to-r from-brand-red to-orange-500 rounded-2xl p-4 text-white cursor-pointer shadow-lg shadow-red-500/10"
              whileTap={{ scale: 0.98 }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                    <Crown className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-semibold">Upgrade to Premium</p>
                    <p className="text-white/80 text-sm">Unlock all features & exclusive content</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-white/70" />
              </div>
            </motion.div>
          </Link>
        </section>
      </main>
    </MobileLayout>
  );
}
