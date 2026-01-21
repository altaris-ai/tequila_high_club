import { useQuery } from "@tanstack/react-query";
import { Trophy, Flame, Star, Target, Map, Award, Zap, Shield, Crown, ChevronRight, Lock, Check, Timer } from "lucide-react";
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
    if (level >= 50) return 'Master Aficionado';
    if (level >= 40) return 'Grand Sommelier';
    if (level >= 30) return 'Expert Taster';
    if (level >= 25) return 'Connoisseur';
    if (level >= 20) return 'Aficionado';
    if (level >= 15) return 'Enthusiast';
    if (level >= 10) return 'Explorer';
    if (level >= 5) return 'Apprentice';
    return 'Novice';
  };

  if (statsLoading) {
    return (
      <MobileLayout>
        <div className="flex items-center justify-center min-h-screen bg-[#0a0a0a]">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-2 border-amber-500/20 border-t-amber-500 animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Star className="w-6 h-6 text-amber-500" />
            </div>
          </div>
        </div>
      </MobileLayout>
    );
  }

  const currentLevel = stats?.level || 1;
  const streakMultiplier = (stats?.streakDays || 0) >= 30 ? 1.5 : (stats?.streakDays || 0) >= 14 ? 1.25 : (stats?.streakDays || 0) >= 7 ? 1.1 : 1;

  return (
    <MobileLayout>
      <PageTransition>
        <main className="pb-20 bg-[#0a0a0a] min-h-screen">
          <section className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-amber-950/40 via-[#0a0a0a] to-[#0a0a0a]" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-amber-500/10 rounded-full blur-[100px]" />
            
            <div className="relative px-5 pt-6 pb-8">
              <div className="flex items-center justify-between mb-6">
                <h1 className="text-lg font-medium tracking-wide text-white/60 uppercase">Your Journey</h1>
                {stats?.isDoubleXp && (
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1.5 rounded-full"
                  >
                    <Zap className="w-3.5 h-3.5 text-black" />
                    <span className="text-xs font-bold text-black">{stats.xpMultiplier}x BONUS</span>
                  </motion.div>
                )}
              </div>
              
              <div className="flex items-center gap-5 mb-8">
                <div className="relative">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-400 via-amber-500 to-orange-600 p-0.5">
                    <div className="w-full h-full rounded-full bg-[#0a0a0a] flex items-center justify-center">
                      <span className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-b from-amber-300 to-amber-500">
                        {currentLevel}
                      </span>
                    </div>
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#0a0a0a] flex items-center justify-center border border-amber-500/30">
                    <Star className="w-4 h-4 text-amber-500" fill="currentColor" />
                  </div>
                </div>
                
                <div className="flex-1">
                  <p className="text-2xl font-semibold text-white mb-0.5">{getLevelTitle(currentLevel)}</p>
                  <p className="text-sm text-white/40">{stats?.xp?.toLocaleString() || 0} total XP earned</p>
                </div>
              </div>

              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-white/50">Progress to Level {currentLevel + 1}</span>
                  <span className="text-xs font-medium text-amber-500">
                    {stats?.neededXp ? stats.neededXp - stats.progressXp : 100} XP needed
                  </span>
                </div>
                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${stats?.progressPercentage || 0}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full"
                  />
                </div>
                <div className="flex justify-between mt-1.5">
                  <span className="text-[10px] text-white/30">{stats?.currentLevelXp?.toLocaleString() || 0}</span>
                  <span className="text-[10px] text-white/30">{stats?.nextLevelXp?.toLocaleString() || 100}</span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                {[
                  { icon: Flame, value: stats?.streakDays || 0, label: "Day Streak", color: "text-orange-400", active: (stats?.streakDays || 0) > 0 },
                  { icon: Trophy, value: stats?.achievementsUnlocked || 0, label: "Badges", color: "text-amber-400", active: (stats?.achievementsUnlocked || 0) > 0 },
                  { icon: Map, value: stats?.passportStamps || 0, label: "Stamps", color: "text-emerald-400", active: (stats?.passportStamps || 0) > 0 },
                  { icon: Shield, value: stats?.streakFreezes || 0, label: "Freezes", color: "text-sky-400", active: (stats?.streakFreezes || 0) > 0 },
                ].map((stat, index) => (
                  <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-3 text-center"
                  >
                    <stat.icon className={`w-5 h-5 mx-auto mb-2 ${stat.active ? stat.color : 'text-white/20'}`} />
                    <p className={`text-xl font-semibold ${stat.active ? 'text-white' : 'text-white/30'}`}>{stat.value}</p>
                    <p className="text-[10px] text-white/40 mt-0.5">{stat.label}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          <section className="px-5 py-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-brand-red/10 flex items-center justify-center">
                  <Target className="w-4 h-4 text-brand-red" />
                </div>
                <h2 className="text-base font-semibold text-white">Weekly Challenges</h2>
              </div>
              <span className="text-xs text-white/40 bg-white/[0.03] px-2.5 py-1 rounded-full">
                {stats?.completedChallenges || 0}/{stats?.activeChallenges || 0}
              </span>
            </div>
            
            <div className="space-y-3">
              {challenges?.map((item, index) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`relative bg-white/[0.02] border rounded-2xl p-4 overflow-hidden ${
                    item.completed 
                      ? 'border-emerald-500/30 bg-emerald-500/[0.03]' 
                      : 'border-white/[0.06]'
                  }`}
                >
                  {item.completed && (
                    <div className="absolute top-3 right-3">
                      <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center">
                        <Check className="w-3.5 h-3.5 text-white" />
                      </div>
                    </div>
                  )}
                  
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-white/[0.05] flex items-center justify-center text-xl">
                      {item.challenge.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium text-white truncate">{item.challenge.title}</h3>
                      </div>
                      <p className="text-sm text-white/40 mb-3 line-clamp-1">{item.challenge.description}</p>
                      
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <div className="h-1.5 bg-white/[0.05] rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.min((item.progress / item.challenge.requirement) * 100, 100)}%` }}
                              className={`h-full rounded-full ${item.completed ? 'bg-emerald-500' : 'bg-brand-red'}`}
                            />
                          </div>
                        </div>
                        <span className="text-xs text-white/50 font-medium">
                          {item.progress}/{item.challenge.requirement}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/[0.04]">
                    <div className="flex items-center gap-1.5 text-white/30">
                      <Timer className="w-3.5 h-3.5" />
                      <span className="text-xs">{getTimeRemaining(item.challenge.endDate)} left</span>
                    </div>
                    <div className="flex items-center gap-1 bg-amber-500/10 px-2 py-0.5 rounded-full">
                      <Zap className="w-3 h-3 text-amber-500" />
                      <span className="text-xs font-semibold text-amber-500">+{item.challenge.xpReward}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
              
              {(!challenges || challenges.length === 0) && (
                <div className="text-center py-12 bg-white/[0.02] border border-white/[0.06] rounded-2xl">
                  <Target className="w-10 h-10 mx-auto mb-3 text-white/10" />
                  <p className="text-white/40 text-sm">No active challenges</p>
                  <p className="text-white/20 text-xs mt-1">Check back soon for new goals</p>
                </div>
              )}
            </div>
          </section>

          <section className="px-5 py-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center">
                  <Award className="w-4 h-4 text-purple-400" />
                </div>
                <h2 className="text-base font-semibold text-white">Rewards</h2>
              </div>
              <button className="flex items-center gap-1 text-xs text-white/40">
                View all <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            
            <div className="overflow-x-auto -mx-5 px-5 scrollbar-hide">
              <div className="flex gap-3" style={{ width: 'max-content' }}>
                {levelUnlocks?.slice(0, 10).map((unlock, index) => {
                  const isUnlocked = currentLevel >= unlock.level;
                  const isNext = !isUnlocked && levelUnlocks.findIndex(u => currentLevel < u.level) === index;
                  
                  return (
                    <motion.div
                      key={unlock.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.03 }}
                      className={`relative w-[100px] rounded-2xl p-3 text-center flex-shrink-0 transition-all ${
                        isUnlocked 
                          ? 'bg-gradient-to-b from-amber-500/10 to-transparent border border-amber-500/20'
                          : isNext
                          ? 'bg-white/[0.03] border border-white/10'
                          : 'bg-white/[0.02] border border-white/[0.04] opacity-50'
                      }`}
                    >
                      {isUnlocked && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center">
                          <Check className="w-3 h-3 text-black" />
                        </div>
                      )}
                      
                      <div className={`text-2xl mb-2 ${!isUnlocked ? 'grayscale opacity-50' : ''}`}>
                        {unlock.unlockIcon || '🎁'}
                      </div>
                      <p className={`text-xs font-medium mb-1 truncate ${isUnlocked ? 'text-white' : 'text-white/50'}`}>
                        {unlock.unlockName}
                      </p>
                      <div className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full ${
                        isUnlocked 
                          ? 'bg-amber-500/20 text-amber-400' 
                          : 'bg-white/[0.05] text-white/30'
                      }`}>
                        {!isUnlocked && <Lock className="w-2.5 h-2.5" />}
                        Lvl {unlock.level}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="px-5 py-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
                  <Crown className="w-4 h-4 text-amber-400" />
                </div>
                <h2 className="text-base font-semibold text-white">Top Collectors</h2>
              </div>
            </div>
            
            <div className="bg-white/[0.02] border border-white/[0.06] rounded-2xl overflow-hidden">
              {leaderboard?.slice(0, 5).map((entry, index) => (
                <motion.div
                  key={entry.rank}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className={`flex items-center p-3.5 ${
                    index !== 0 ? 'border-t border-white/[0.04]' : ''
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                    entry.rank === 1 
                      ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-black' 
                      : entry.rank === 2 
                      ? 'bg-gradient-to-br from-slate-300 to-slate-400 text-slate-800' 
                      : entry.rank === 3 
                      ? 'bg-gradient-to-br from-orange-400 to-orange-600 text-orange-900'
                      : 'bg-white/[0.05] text-white/40'
                  }`}>
                    {entry.rank}
                  </div>
                  
                  <div className="w-10 h-10 rounded-full ml-3 overflow-hidden border border-white/10">
                    <img
                      src={entry.avatar || `https://ui-avatars.com/api/?name=${entry.username}&background=1a1a1a&color=fff`}
                      alt={entry.username}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  
                  <div className="ml-3 flex-1">
                    <p className="font-medium text-white text-sm">@{entry.username}</p>
                    <p className="text-xs text-white/30">Level {entry.level}</p>
                  </div>
                  
                  <div className="text-right">
                    <p className="font-semibold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-400">
                      {entry.score.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-white/30">XP</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>

          <section className="px-5 py-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                  <Map className="w-4 h-4 text-emerald-400" />
                </div>
                <h2 className="text-base font-semibold text-white">Tequila Passport</h2>
              </div>
              <span className="text-xs text-white/40">{passportStamps?.length || 0} stamps</span>
            </div>
            
            <div className="relative bg-gradient-to-br from-amber-950/30 to-orange-950/20 border border-amber-500/10 rounded-2xl p-5 overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl" />
              
              {passportStamps && passportStamps.length > 0 ? (
                <div className="grid grid-cols-4 gap-3 relative">
                  {passportStamps.map((stamp, index) => (
                    <motion.div
                      key={stamp.id}
                      initial={{ opacity: 0, rotate: -10 }}
                      animate={{ opacity: 1, rotate: 0 }}
                      transition={{ delay: index * 0.05 }}
                      whileHover={{ scale: 1.1, rotate: 5 }}
                      className="aspect-square bg-gradient-to-br from-white/[0.08] to-transparent border border-white/10 rounded-xl flex flex-col items-center justify-center p-2 cursor-pointer"
                    >
                      <span className="text-xl mb-1">{stamp.stampIcon || '📍'}</span>
                      <p className="text-[9px] font-medium text-white/70 text-center leading-tight truncate w-full">
                        {stamp.stampName}
                      </p>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 relative">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-amber-500/10 flex items-center justify-center">
                    <Map className="w-8 h-8 text-amber-500/50" />
                  </div>
                  <p className="text-white/50 text-sm font-medium">Start Your Collection</p>
                  <p className="text-white/30 text-xs mt-1 max-w-[200px] mx-auto">
                    Explore tequilas from different regions to earn stamps
                  </p>
                </div>
              )}
            </div>
          </section>

          <section className="px-5 py-6 pb-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                  <Zap className="w-4 h-4 text-yellow-400" />
                </div>
                <h2 className="text-base font-semibold text-white">XP Multipliers</h2>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className={`relative rounded-2xl p-4 overflow-hidden ${
                stats?.isDoubleXp 
                  ? 'bg-gradient-to-br from-amber-500/20 to-orange-500/10 border border-amber-500/30' 
                  : 'bg-white/[0.02] border border-white/[0.06]'
              }`}>
                {stats?.isDoubleXp && (
                  <div className="absolute top-2 right-2">
                    <motion.div 
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ repeat: Infinity, duration: 2 }}
                      className="w-2 h-2 rounded-full bg-amber-400"
                    />
                  </div>
                )}
                <Zap className={`w-5 h-5 mb-2 ${stats?.isDoubleXp ? 'text-amber-400' : 'text-white/20'}`} />
                <p className={`text-3xl font-bold mb-1 ${stats?.isDoubleXp ? 'text-amber-400' : 'text-white/30'}`}>
                  {stats?.xpMultiplier || 1}x
                </p>
                <p className="text-xs text-white/40">Event Bonus</p>
                <p className={`text-[10px] mt-1 ${stats?.isDoubleXp ? 'text-amber-400/70' : 'text-white/20'}`}>
                  {stats?.isDoubleXp ? 'Active now!' : 'No event'}
                </p>
              </div>
              
              <div className={`relative rounded-2xl p-4 overflow-hidden ${
                streakMultiplier > 1 
                  ? 'bg-gradient-to-br from-orange-500/20 to-red-500/10 border border-orange-500/30' 
                  : 'bg-white/[0.02] border border-white/[0.06]'
              }`}>
                {streakMultiplier > 1 && (
                  <div className="absolute top-2 right-2">
                    <motion.div 
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ repeat: Infinity, duration: 2, delay: 0.5 }}
                      className="w-2 h-2 rounded-full bg-orange-400"
                    />
                  </div>
                )}
                <Flame className={`w-5 h-5 mb-2 ${streakMultiplier > 1 ? 'text-orange-400' : 'text-white/20'}`} />
                <p className={`text-3xl font-bold mb-1 ${streakMultiplier > 1 ? 'text-orange-400' : 'text-white/30'}`}>
                  {streakMultiplier}x
                </p>
                <p className="text-xs text-white/40">Streak Bonus</p>
                <p className={`text-[10px] mt-1 ${streakMultiplier > 1 ? 'text-orange-400/70' : 'text-white/20'}`}>
                  {streakMultiplier > 1 ? `${stats?.streakDays} day streak` : `${7 - (stats?.streakDays || 0)}d to unlock`}
                </p>
              </div>
            </div>
          </section>
        </main>
      </PageTransition>
    </MobileLayout>
  );
}
