import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Trophy, Flame, Star, Zap, ChevronRight } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";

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

export default function GamificationHeader({ userId = 1 }: { userId?: number }) {
  const { data: stats, isLoading } = useQuery<GamificationStats>({
    queryKey: [`/api/user/${userId}/gamification`],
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
        className="bg-gradient-to-r from-brand-red to-orange-500 text-white p-3 rounded-lg shadow-lg cursor-pointer relative overflow-hidden"
        whileTap={{ scale: 0.98 }}
      >
        {stats.isDoubleXp && (
          <motion.div
            className="absolute top-1 right-1 bg-yellow-400 text-yellow-900 px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1"
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          >
            <Zap className="w-3 h-3" />
            {stats.xpMultiplier}x XP
          </motion.div>
        )}
        
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-3">
            <div className="flex flex-col items-center">
              <div className="bg-white/20 backdrop-blur-sm rounded-full p-2">
                <Star className="w-5 h-5 text-yellow-300" />
              </div>
              <span className="text-[10px] mt-0.5">Level {stats.level}</span>
            </div>

            <div className="flex flex-col items-center">
              <div className="bg-white/20 backdrop-blur-sm rounded-full p-2 relative">
                <Flame className="w-5 h-5 text-orange-300" />
                {stats.streakDays > 0 && (
                  <span className="absolute -top-1 -right-1 bg-orange-500 text-[10px] rounded-full w-4 h-4 flex items-center justify-center font-bold">
                    {stats.streakDays}
                  </span>
                )}
              </div>
              <span className="text-[10px] mt-0.5">{stats.streakDays} Day{stats.streakDays !== 1 ? 's' : ''}</span>
            </div>

            <div className="flex flex-col items-center">
              <div className="bg-white/20 backdrop-blur-sm rounded-full p-2">
                <Trophy className="w-5 h-5 text-amber-300" />
              </div>
              <span className="text-[10px] mt-0.5">{stats.achievementsUnlocked}/{stats.totalAchievements}</span>
            </div>
          </div>

          {canCheckIn && (
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                checkInMutation.mutate();
              }}
              className="bg-white/20 backdrop-blur-sm hover:bg-white/30 px-3 py-1.5 rounded-full text-xs font-medium transition-colors"
            >
              Check In
            </button>
          )}
        </div>

        <div>
          <div className="flex justify-between text-[10px] mb-0.5">
            <span>{stats.xp?.toLocaleString() || 0} XP</span>
            <span>Next: {stats.nextLevelXp?.toLocaleString() || 100} XP</span>
          </div>
          <div className="w-full bg-white/20 rounded-full h-1.5 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-yellow-300 to-yellow-500 transition-all duration-500"
              style={{ width: `${stats.progressPercentage || 0}%` }}
            />
          </div>
        </div>
        
        <div className="absolute right-2 top-1/2 -translate-y-1/2 opacity-50">
          <ChevronRight className="w-4 h-4" />
        </div>
      </motion.div>
    </Link>
  );
}
