import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Trophy, Flame, Star, Zap, ChevronRight } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useAppUser } from "@/hooks/use-app-user";

interface GamificationStats {
  xp: number;
  level: number;
  streakDays: number;
  lastCheckIn: string | null;
  achievementsUnlocked: number;
  totalAchievements: number;
  progressPercentage: number;
  nextLevelXp: number;
  neededXp: number;
  progressXp: number;
  xpMultiplier: number;
  isDoubleXp: boolean;
  streakFreezes: number;
}

export default function GamificationHeader({ userId: propUserId }: { userId?: number }) {
  const { userId: authUserId } = useAppUser();
  const userId = propUserId || authUserId;
  const { data: stats, isLoading } = useQuery<GamificationStats>({
    queryKey: [`/api/user/${userId}/gamification`],
    enabled: !!userId,
  });

  const checkInMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/user/${userId}/check-in`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) throw new Error("Failed to check in");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/user/${userId}/gamification`] });
    },
  });

  if (isLoading) {
    return (
      <div className="bg-gradient-to-r from-brand-red to-orange-500 text-white p-4 rounded-lg animate-pulse">
        <div className="h-20"></div>
      </div>
    );
  }

  if (!stats) return null;

  const canCheckIn = !stats.lastCheckIn || 
    new Date().getTime() - new Date(stats.lastCheckIn).getTime() >= 24 * 60 * 60 * 1000;

  return (
    <Link href="/gamification">
      <motion.div 
        className="bg-gradient-to-r from-brand-red to-orange-500 text-white p-4 rounded-xl shadow-lg cursor-pointer"
        whileTap={{ scale: 0.98 }}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-center min-w-[48px]">
              <div className="bg-white/20 backdrop-blur-sm rounded-full p-2.5">
                <Star className="w-5 h-5 text-yellow-300" />
              </div>
              <span className="text-[10px] mt-1 font-medium">Level {stats.level}</span>
            </div>

            <div className="flex flex-col items-center min-w-[48px]">
              <div className="bg-white/20 backdrop-blur-sm rounded-full p-2.5 relative">
                <Flame className="w-5 h-5 text-orange-300" />
                {stats.streakDays > 0 && (
                  <span className="absolute -top-1 -right-1 bg-orange-500 text-[10px] rounded-full w-4 h-4 flex items-center justify-center font-bold">
                    {stats.streakDays}
                  </span>
                )}
              </div>
              <span className="text-[10px] mt-1 font-medium">{stats.streakDays} Day{stats.streakDays !== 1 ? 's' : ''}</span>
            </div>

            <div className="flex flex-col items-center min-w-[48px]">
              <div className="bg-white/20 backdrop-blur-sm rounded-full p-2.5">
                <Trophy className="w-5 h-5 text-amber-300" />
              </div>
              <span className="text-[10px] mt-1 font-medium">{stats.achievementsUnlocked}/{stats.totalAchievements}</span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            {stats.isDoubleXp && (
              <motion.div
                className="bg-yellow-400 text-yellow-900 px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1"
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
              >
                <Zap className="w-3 h-3" />
                {stats.xpMultiplier}x XP
              </motion.div>
            )}
            {canCheckIn && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  checkInMutation.mutate();
                }}
                className="bg-white/25 backdrop-blur-sm hover:bg-white/35 px-4 py-2 rounded-full text-xs font-semibold transition-colors flex items-center gap-1"
              >
                Check In
                <ChevronRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-3">
          <div className="flex justify-between text-[10px] mb-1 opacity-90">
            <span>{stats.xp?.toLocaleString() || 0} XP</span>
            <span>Next: {stats.nextLevelXp?.toLocaleString() || 100} XP</span>
          </div>
          <div className="w-full bg-white/20 rounded-full h-2 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-yellow-300 to-yellow-500 transition-all duration-500"
              style={{ width: `${stats.progressPercentage || 0}%` }}
            />
          </div>
        </div>
      </motion.div>
    </Link>
  );
}
