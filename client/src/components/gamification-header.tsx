import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Trophy, Flame, Star } from "lucide-react";

interface UserStats {
  xp: number;
  level: number;
  streakDays: number;
  lastCheckIn: string | null;
  achievementsUnlocked: number;
  totalAchievements: number;
}

export default function GamificationHeader({ userId = 1 }: { userId?: number }) {
  const { data: stats, isLoading } = useQuery<UserStats>({
    queryKey: [`/api/user/${userId}/stats`],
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
      queryClient.invalidateQueries({ queryKey: [`/api/user/${userId}/stats`] });
    },
  });

  if (isLoading) {
    return (
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 text-white p-4 rounded-lg animate-pulse">
        <div className="h-20"></div>
      </div>
    );
  }

  if (!stats) return null;

  // Calculate XP progress to next level
  const currentLevelXP = (stats.level - 1) * 100;
  const nextLevelXP = stats.level * 100;
  const progressXP = stats.xp - currentLevelXP;
  const progressPercentage = (progressXP / 100) * 100;

  // Check if user can check in today
  const canCheckIn = !stats.lastCheckIn || 
    new Date().getTime() - new Date(stats.lastCheckIn).getTime() >= 24 * 60 * 60 * 1000;

  return (
    <div className="bg-gradient-to-r from-purple-600 to-pink-600 text-white p-3 rounded-lg shadow-lg">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-3">
          {/* Level Badge */}
          <div className="flex flex-col items-center">
            <div className="bg-white/20 backdrop-blur-sm rounded-full p-2">
              <Star className="w-5 h-5 text-yellow-300" />
            </div>
            <span className="text-[10px] mt-0.5">Level {stats.level}</span>
          </div>

          {/* Streak */}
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

          {/* Achievements */}
          <div className="flex flex-col items-center">
            <div className="bg-white/20 backdrop-blur-sm rounded-full p-2">
              <Trophy className="w-5 h-5 text-amber-300" />
            </div>
            <span className="text-[10px] mt-0.5">{stats.achievementsUnlocked}/{stats.totalAchievements}</span>
          </div>
        </div>

        {/* Check In Button */}
        {canCheckIn && (
          <button
            onClick={() => checkInMutation.mutate()}
            className="bg-white/20 backdrop-blur-sm hover:bg-white/30 px-3 py-1.5 rounded-full text-xs font-medium transition-colors"
          >
            Check In
          </button>
        )}
      </div>

      {/* XP Progress Bar */}
      <div>
        <div className="flex justify-between text-[10px] mb-0.5">
          <span>{stats.xp} XP</span>
          <span>Next Level: {nextLevelXP} XP</span>
        </div>
        <div className="w-full bg-white/20 rounded-full h-1.5 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-yellow-300 to-yellow-500 transition-all duration-500"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>
    </div>
  );
}