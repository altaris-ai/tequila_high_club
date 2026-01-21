import { useQuery } from "@tanstack/react-query";
import { Trophy, Flame, Star, Target, Map, Award, Zap, Shield, Crown, ChevronRight, Lock, Check, Clock } from "lucide-react";
import { motion } from "framer-motion";
import MobileLayout from "@/components/mobile-layout";
import PageTransition from "@/components/page-transition";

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

  const getLevelTitle = (level: number) => {
    if (level >= 50) return 'Master';
    if (level >= 40) return 'Expert';
    if (level >= 30) return 'Specialist';
    if (level >= 20) return 'Aficionado';
    if (level >= 10) return 'Enthusiast';
    if (level >= 5) return 'Explorer';
    return 'Beginner';
  };

  if (statsLoading) {
    return (
      <MobileLayout>
        <div className="flex items-center justify-center min-h-screen bg-white">
          <div className="w-8 h-8 border-2 border-gray-200 border-t-brand-red rounded-full animate-spin" />
        </div>
      </MobileLayout>
    );
  }

  const currentLevel = stats?.level || 1;
  const progressPercent = stats?.progressPercentage || 0;

  return (
    <MobileLayout>
      <PageTransition>
        <main className="pb-24 bg-gray-50 min-h-screen">
          <header className="bg-white px-5 pt-4 pb-6 border-b border-gray-100">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-xl font-bold text-gray-900">Progress</h1>
              {stats?.isDoubleXp && (
                <span className="inline-flex items-center gap-1 bg-brand-red text-white text-xs font-semibold px-2.5 py-1 rounded-full">
                  <Zap className="w-3 h-3" />
                  {stats.xpMultiplier}x XP
                </span>
              )}
            </div>

            <div className="flex items-center gap-4">
              <div className="relative flex-shrink-0">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="#f3f4f6"
                    strokeWidth="8"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="#e1573f"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={`${progressPercent * 2.64} 264`}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-gray-900">{currentLevel}</span>
                  <span className="text-[10px] text-gray-500 uppercase tracking-wide">Level</span>
                </div>
              </div>

              <div className="flex-1">
                <p className="text-lg font-semibold text-gray-900">{getLevelTitle(currentLevel)}</p>
                <p className="text-sm text-gray-500 mb-2">{stats?.xp?.toLocaleString() || 0} XP total</p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-brand-red rounded-full transition-all duration-500"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-400">{Math.round(progressPercent)}%</span>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  {stats?.neededXp ? stats.neededXp - stats.progressXp : 100} XP to level {currentLevel + 1}
                </p>
              </div>
            </div>
          </header>

          <div className="grid grid-cols-4 bg-white border-b border-gray-100">
            {[
              { icon: Flame, value: stats?.streakDays || 0, label: "Streak", color: "text-orange-500" },
              { icon: Trophy, value: stats?.achievementsUnlocked || 0, label: "Badges", color: "text-amber-500" },
              { icon: Map, value: stats?.passportStamps || 0, label: "Stamps", color: "text-emerald-500" },
              { icon: Shield, value: stats?.streakFreezes || 0, label: "Freezes", color: "text-blue-500" },
            ].map((stat) => (
              <div key={stat.label} className="py-4 text-center border-r border-gray-100 last:border-r-0">
                <stat.icon className={`w-5 h-5 mx-auto mb-1 ${stat.color}`} />
                <p className="text-lg font-bold text-gray-900">{stat.value}</p>
                <p className="text-[10px] text-gray-400 uppercase tracking-wide">{stat.label}</p>
              </div>
            ))}
          </div>

          <section className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-gray-900">Weekly Challenges</h2>
              <span className="text-xs text-gray-400">{stats?.completedChallenges || 0} of {stats?.activeChallenges || 0}</span>
            </div>

            <div className="space-y-3">
              {challenges?.map((item) => {
                const progress = Math.min((item.progress / item.challenge.requirement) * 100, 100);
                return (
                  <div
                    key={item.id}
                    className={`bg-white rounded-xl p-4 border ${item.completed ? 'border-green-200 bg-green-50/50' : 'border-gray-100'}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${item.completed ? 'bg-green-100' : 'bg-gray-100'}`}>
                        {item.completed ? <Check className="w-5 h-5 text-green-600" /> : item.challenge.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h3 className="font-semibold text-gray-900 text-sm">{item.challenge.title}</h3>
                          <span className="flex-shrink-0 text-xs font-semibold text-brand-red">+{item.challenge.xpReward} XP</span>
                        </div>
                        <p className="text-xs text-gray-500 mb-3">{item.challenge.description}</p>
                        
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all ${item.completed ? 'bg-green-500' : 'bg-brand-red'}`}
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium text-gray-600">{item.progress}/{item.challenge.requirement}</span>
                        </div>
                        
                        {!item.completed && (
                          <div className="flex items-center gap-1 mt-2 text-gray-400">
                            <Clock className="w-3 h-3" />
                            <span className="text-[10px]">{getTimeRemaining(item.challenge.endDate)} left</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {(!challenges || challenges.length === 0) && (
                <div className="bg-white rounded-xl p-8 border border-gray-100 text-center">
                  <Target className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm text-gray-500">No challenges available</p>
                </div>
              )}
            </div>
          </section>

          <section className="px-5 pb-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-gray-900">Level Rewards</h2>
              <button className="text-xs text-brand-red font-medium flex items-center gap-0.5">
                See all <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto -mx-5 px-5 scrollbar-hide">
              <div className="flex gap-2.5" style={{ width: 'max-content' }}>
                {levelUnlocks?.slice(0, 8).map((unlock) => {
                  const isUnlocked = currentLevel >= unlock.level;
                  return (
                    <div
                      key={unlock.id}
                      className={`w-20 flex-shrink-0 rounded-xl p-3 text-center border ${
                        isUnlocked ? 'bg-white border-gray-100' : 'bg-gray-50 border-gray-100'
                      }`}
                    >
                      <div className={`text-2xl mb-1.5 ${!isUnlocked ? 'grayscale opacity-40' : ''}`}>
                        {unlock.unlockIcon || '🎁'}
                      </div>
                      <p className={`text-[10px] font-medium truncate mb-0.5 ${isUnlocked ? 'text-gray-900' : 'text-gray-400'}`}>
                        {unlock.unlockName}
                      </p>
                      <p className={`text-[9px] ${isUnlocked ? 'text-green-600 font-medium' : 'text-gray-400'}`}>
                        {isUnlocked ? '✓ Unlocked' : `Level ${unlock.level}`}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="px-5 pb-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-gray-900">Leaderboard</h2>
              <span className="text-xs text-gray-400">All time</span>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
              {leaderboard?.slice(0, 5).map((entry, index) => (
                <div
                  key={entry.rank}
                  className={`flex items-center p-3 ${index !== 0 ? 'border-t border-gray-50' : ''}`}
                >
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                    entry.rank === 1 ? 'bg-amber-400 text-amber-900' :
                    entry.rank === 2 ? 'bg-gray-300 text-gray-700' :
                    entry.rank === 3 ? 'bg-orange-300 text-orange-800' :
                    'bg-gray-100 text-gray-500'
                  }`}>
                    {entry.rank}
                  </div>
                  <img
                    src={entry.avatar || `https://ui-avatars.com/api/?name=${entry.username}&background=f3f4f6&color=374151&size=80`}
                    alt=""
                    className="w-9 h-9 rounded-full ml-2.5 border border-gray-100"
                  />
                  <div className="ml-2.5 flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">@{entry.username}</p>
                    <p className="text-[10px] text-gray-400">Level {entry.level}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-900">{entry.score.toLocaleString()}</p>
                    <p className="text-[10px] text-gray-400">XP</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="px-5 pb-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-gray-900">Tequila Passport</h2>
              <span className="text-xs text-gray-400">{passportStamps?.length || 0} stamps</span>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4">
              {passportStamps && passportStamps.length > 0 ? (
                <div className="grid grid-cols-4 gap-2">
                  {passportStamps.map((stamp) => (
                    <motion.div
                      key={stamp.id}
                      whileTap={{ scale: 0.95 }}
                      className="aspect-square bg-amber-50 rounded-lg flex flex-col items-center justify-center p-1.5 border border-amber-100"
                    >
                      <span className="text-lg">{stamp.stampIcon || '📍'}</span>
                      <p className="text-[8px] text-amber-800 font-medium text-center truncate w-full mt-0.5">
                        {stamp.stampName}
                      </p>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <Map className="w-8 h-8 mx-auto mb-2 text-gray-200" />
                  <p className="text-sm text-gray-500 font-medium">No stamps yet</p>
                  <p className="text-xs text-gray-400 mt-0.5">Explore tequilas to collect stamps</p>
                </div>
              )}
            </div>
          </section>

          <section className="px-5 pb-8">
            <h2 className="text-base font-bold text-gray-900 mb-4">XP Bonuses</h2>
            
            <div className="grid grid-cols-2 gap-3">
              <div className={`rounded-xl p-4 border ${stats?.isDoubleXp ? 'bg-amber-50 border-amber-200' : 'bg-white border-gray-100'}`}>
                <div className="flex items-center gap-2 mb-2">
                  <Zap className={`w-4 h-4 ${stats?.isDoubleXp ? 'text-amber-600' : 'text-gray-300'}`} />
                  <span className="text-xs font-medium text-gray-600">Event Bonus</span>
                </div>
                <p className={`text-2xl font-bold ${stats?.isDoubleXp ? 'text-amber-600' : 'text-gray-300'}`}>
                  {stats?.xpMultiplier || 1}x
                </p>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  {stats?.isDoubleXp ? 'Active now' : 'No event'}
                </p>
              </div>

              <div className={`rounded-xl p-4 border ${(stats?.streakDays || 0) >= 7 ? 'bg-orange-50 border-orange-200' : 'bg-white border-gray-100'}`}>
                <div className="flex items-center gap-2 mb-2">
                  <Flame className={`w-4 h-4 ${(stats?.streakDays || 0) >= 7 ? 'text-orange-500' : 'text-gray-300'}`} />
                  <span className="text-xs font-medium text-gray-600">Streak Bonus</span>
                </div>
                <p className={`text-2xl font-bold ${(stats?.streakDays || 0) >= 7 ? 'text-orange-500' : 'text-gray-300'}`}>
                  {(stats?.streakDays || 0) >= 30 ? '1.5x' : (stats?.streakDays || 0) >= 14 ? '1.25x' : (stats?.streakDays || 0) >= 7 ? '1.1x' : '1x'}
                </p>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  {(stats?.streakDays || 0) >= 7 ? `${stats?.streakDays}d streak` : `${7 - (stats?.streakDays || 0)}d to unlock`}
                </p>
              </div>
            </div>
          </section>
        </main>
      </PageTransition>
    </MobileLayout>
  );
}
