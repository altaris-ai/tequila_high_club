import { useQuery } from "@tanstack/react-query";
import { Trophy, Flame, Star, Target, Map, Award, Zap, Shield, Users, Crown } from "lucide-react";
import { motion } from "framer-motion";
import MobileLayout from "@/components/mobile-layout";
import PageTransition from "@/components/page-transition";
import { Progress } from "@/components/ui/progress";

interface GamificationStats {
  xp: number;
  level: number;
  streakDays: number;
  lastCheckIn: string | null;
  achievementsUnlocked: number;
  totalAchievements: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressXp: number;
  neededXp: number;
  progressPercentage: number;
  activeChallenges: number;
  completedChallenges: number;
  unlockedRewards: number;
  passportStamps: number;
  streakFreezes: number;
  xpMultiplier: number;
  isDoubleXp: boolean;
}

interface Challenge {
  id: number;
  progress: number;
  completed: boolean;
  challenge: {
    id: number;
    title: string;
    description: string;
    icon: string;
    xpReward: number;
    requirement: number;
    endDate: string;
  };
}

interface LeaderboardEntry {
  rank: number;
  username: string;
  avatar: string | null;
  score: number;
  level: number;
}

interface LevelUnlock {
  id: number;
  level: number;
  unlockType: string;
  unlockName: string;
  unlockDescription: string;
  unlockIcon: string | null;
}

interface PassportStamp {
  id: number;
  region: string;
  stampType: string;
  stampName: string;
  stampIcon: string | null;
  tequilasExplored: number;
  earnedAt: string;
}

export default function Gamification() {
  const userId = 1;

  const { data: stats, isLoading: statsLoading } = useQuery<GamificationStats>({
    queryKey: [`/api/user/${userId}/gamification`],
  });

  const { data: challenges } = useQuery<Challenge[]>({
    queryKey: [`/api/user/${userId}/challenges`],
  });

  const { data: leaderboard } = useQuery<LeaderboardEntry[]>({
    queryKey: ["/api/leaderboard/alltime"],
  });

  const { data: levelUnlocks } = useQuery<LevelUnlock[]>({
    queryKey: ["/api/level-unlocks"],
  });

  const { data: passportStamps } = useQuery<PassportStamp[]>({
    queryKey: [`/api/user/${userId}/passport`],
  });

  const getTimeRemaining = (endDate: string) => {
    const end = new Date(endDate);
    const now = new Date();
    const diff = end.getTime() - now.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    return days > 0 ? `${days}d ${hours}h` : `${hours}h`;
  };

  if (statsLoading) {
    return (
      <MobileLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin w-8 h-8 border-4 border-brand-red border-t-transparent rounded-full" />
        </div>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout>
      <PageTransition>
        <main className="pb-20 bg-gray-50 dark:bg-gray-900 min-h-screen">
          <section className="bg-gradient-to-br from-purple-600 via-pink-600 to-brand-red text-white p-6">
            <h1 className="text-2xl font-bold mb-4">Your Journey</h1>
            
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mb-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
                    <span className="text-2xl font-bold">{stats?.level || 1}</span>
                  </div>
                  <div>
                    <p className="text-sm opacity-80">Level</p>
                    <p className="font-bold text-lg">
                      {stats?.level && stats.level >= 50 ? 'Master Aficionado' : 
                       stats?.level && stats.level >= 25 ? 'Connoisseur' :
                       stats?.level && stats.level >= 10 ? 'Enthusiast' : 'Beginner'}
                    </p>
                  </div>
                </div>
                {stats?.isDoubleXp && (
                  <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className="bg-yellow-400 text-yellow-900 px-3 py-1 rounded-full text-sm font-bold"
                  >
                    {stats.xpMultiplier}x XP!
                  </motion.div>
                )}
              </div>
              
              <div className="mb-2">
                <div className="flex justify-between text-sm mb-1">
                  <span>{stats?.xp?.toLocaleString() || 0} XP</span>
                  <span>{stats?.nextLevelXp?.toLocaleString() || 100} XP</span>
                </div>
                <Progress value={stats?.progressPercentage || 0} className="h-3 bg-white/20" />
                <p className="text-xs opacity-70 mt-1">
                  {stats?.neededXp ? stats.neededXp - stats.progressXp : 100} XP to next level
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 text-center">
                <Flame className="w-5 h-5 mx-auto mb-1 text-orange-300" />
                <p className="text-lg font-bold">{stats?.streakDays || 0}</p>
                <p className="text-[10px] opacity-70">Day Streak</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 text-center">
                <Trophy className="w-5 h-5 mx-auto mb-1 text-amber-300" />
                <p className="text-lg font-bold">{stats?.achievementsUnlocked || 0}</p>
                <p className="text-[10px] opacity-70">Badges</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 text-center">
                <Map className="w-5 h-5 mx-auto mb-1 text-green-300" />
                <p className="text-lg font-bold">{stats?.passportStamps || 0}</p>
                <p className="text-[10px] opacity-70">Stamps</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 text-center">
                <Shield className="w-5 h-5 mx-auto mb-1 text-blue-300" />
                <p className="text-lg font-bold">{stats?.streakFreezes || 0}</p>
                <p className="text-[10px] opacity-70">Freezes</p>
              </div>
            </div>
          </section>

          <section className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Target className="w-5 h-5 text-brand-red" />
                Weekly Challenges
              </h2>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {stats?.completedChallenges || 0}/{stats?.activeChallenges || 0} complete
              </span>
            </div>
            
            <div className="space-y-3">
              {challenges?.map((item, index) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={`bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm ${
                    item.completed ? 'ring-2 ring-green-500' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="text-2xl">{item.challenge.icon}</div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {item.challenge.title}
                        </h3>
                        <span className="text-xs bg-brand-red/10 text-brand-red px-2 py-1 rounded-full">
                          +{item.challenge.xpReward} XP
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                        {item.challenge.description}
                      </p>
                      <div className="flex items-center gap-2">
                        <Progress 
                          value={(item.progress / item.challenge.requirement) * 100} 
                          className="flex-1 h-2"
                        />
                        <span className="text-xs font-medium text-gray-600 dark:text-gray-300">
                          {item.progress}/{item.challenge.requirement}
                        </span>
                      </div>
                      {!item.completed && (
                        <p className="text-xs text-gray-400 mt-1">
                          ⏰ {getTimeRemaining(item.challenge.endDate)} remaining
                        </p>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
              {(!challenges || challenges.length === 0) && (
                <div className="text-center py-8 text-gray-500">
                  <Target className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No active challenges</p>
                </div>
              )}
            </div>
          </section>

          <section className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-purple-500" />
                Level Rewards
              </h2>
            </div>
            
            <div className="overflow-x-auto -mx-4 px-4">
              <div className="flex gap-3" style={{ width: 'max-content' }}>
                {levelUnlocks?.slice(0, 8).map((unlock, index) => {
                  const isUnlocked = (stats?.level || 1) >= unlock.level;
                  return (
                    <motion.div
                      key={unlock.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`w-24 bg-white dark:bg-gray-800 rounded-xl p-3 text-center shadow-sm flex-shrink-0 ${
                        isUnlocked ? 'ring-2 ring-green-500' : 'opacity-70'
                      }`}
                    >
                      <div className={`text-2xl mb-1 ${!isUnlocked ? 'grayscale' : ''}`}>
                        {unlock.unlockIcon || '🎁'}
                      </div>
                      <p className="text-xs font-semibold text-gray-900 dark:text-white truncate">
                        {unlock.unlockName}
                      </p>
                      <p className="text-[10px] text-gray-500">Level {unlock.level}</p>
                      {isUnlocked && (
                        <span className="text-[10px] text-green-500">✓ Unlocked</span>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Crown className="w-5 h-5 text-yellow-500" />
                Leaderboard
              </h2>
            </div>
            
            <div className="bg-white dark:bg-gray-800 rounded-xl overflow-hidden shadow-sm">
              {leaderboard?.slice(0, 5).map((entry, index) => (
                <div
                  key={entry.rank}
                  className={`flex items-center p-3 ${
                    index !== 0 ? 'border-t border-gray-100 dark:border-gray-700' : ''
                  } ${entry.rank <= 3 ? 'bg-gradient-to-r from-yellow-50 to-transparent dark:from-yellow-900/20' : ''}`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                    entry.rank === 1 ? 'bg-yellow-400 text-yellow-900' :
                    entry.rank === 2 ? 'bg-gray-300 text-gray-700' :
                    entry.rank === 3 ? 'bg-orange-400 text-orange-900' :
                    'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                  }`}>
                    {entry.rank}
                  </div>
                  <img
                    src={entry.avatar || `https://ui-avatars.com/api/?name=${entry.username}&background=random`}
                    alt={entry.username}
                    className="w-10 h-10 rounded-full ml-3 object-cover"
                  />
                  <div className="ml-3 flex-1">
                    <p className="font-semibold text-gray-900 dark:text-white">@{entry.username}</p>
                    <p className="text-xs text-gray-500">Level {entry.level}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-brand-red">{entry.score.toLocaleString()}</p>
                    <p className="text-[10px] text-gray-500">XP</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Map className="w-5 h-5 text-green-500" />
                Tequila Passport
              </h2>
              <span className="text-xs text-gray-500">{passportStamps?.length || 0} stamps</span>
            </div>
            
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-xl p-4 border-2 border-amber-200 dark:border-amber-800">
              {passportStamps && passportStamps.length > 0 ? (
                <div className="grid grid-cols-4 gap-3">
                  {passportStamps.map((stamp) => (
                    <motion.div
                      key={stamp.id}
                      whileHover={{ scale: 1.1, rotate: 5 }}
                      className="bg-white dark:bg-gray-800 rounded-lg p-2 text-center shadow-md"
                    >
                      <div className="text-2xl">{stamp.stampIcon || '📍'}</div>
                      <p className="text-[10px] font-medium text-gray-700 dark:text-gray-300 truncate">
                        {stamp.stampName}
                      </p>
                      <p className="text-[8px] text-gray-400">{stamp.tequilasExplored} explored</p>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <Map className="w-12 h-12 mx-auto mb-2 text-amber-400 opacity-50" />
                  <p className="text-gray-600 dark:text-gray-400 text-sm">
                    Explore tequilas to collect stamps!
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Try tequilas from different regions to fill your passport
                  </p>
                </div>
              )}
            </div>
          </section>

          <section className="p-4 pb-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-500" />
                XP Multipliers
              </h2>
            </div>
            
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm">
              <div className="grid grid-cols-2 gap-4">
                <div className={`p-3 rounded-lg ${stats?.isDoubleXp ? 'bg-yellow-100 dark:bg-yellow-900/30' : 'bg-gray-100 dark:bg-gray-700'}`}>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">Event Bonus</p>
                  <p className={`text-2xl font-bold ${stats?.isDoubleXp ? 'text-yellow-600' : 'text-gray-400'}`}>
                    {stats?.xpMultiplier || 1}x
                  </p>
                  <p className="text-[10px] text-gray-500">
                    {stats?.isDoubleXp ? 'Active now!' : 'No event active'}
                  </p>
                </div>
                <div className={`p-3 rounded-lg ${(stats?.streakDays || 0) >= 7 ? 'bg-orange-100 dark:bg-orange-900/30' : 'bg-gray-100 dark:bg-gray-700'}`}>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">Streak Bonus</p>
                  <p className={`text-2xl font-bold ${(stats?.streakDays || 0) >= 7 ? 'text-orange-600' : 'text-gray-400'}`}>
                    {(stats?.streakDays || 0) >= 30 ? '1.5x' : (stats?.streakDays || 0) >= 14 ? '1.25x' : (stats?.streakDays || 0) >= 7 ? '1.1x' : '1x'}
                  </p>
                  <p className="text-[10px] text-gray-500">
                    {(stats?.streakDays || 0) >= 7 ? 'Keep it up!' : `${7 - (stats?.streakDays || 0)} days to unlock`}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </main>
      </PageTransition>
    </MobileLayout>
  );
}
