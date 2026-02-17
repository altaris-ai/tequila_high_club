import { useQuery, useMutation } from "@tanstack/react-query";
import { useAppUser } from "@/hooks/use-app-user";
import { Trophy, Flame, Star, Target, Map, Award, Zap, Shield, Crown, ChevronRight, Lock, Check, Clock, Gift, Ticket, GraduationCap, Wine, MessageCircle, Share2, Heart, Users, Camera, BookOpen, CreditCard, Calendar, Sparkles, History } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import MobileLayout from "@/components/mobile-layout";
import PageTransition from "@/components/page-transition";
import PageError from "@/components/page-error";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";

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

const XP_ACTIONS = [
  { category: "Club", icon: Users, color: "text-blue-500", bgColor: "bg-blue-50", actions: [
    { name: "Post a story", xp: 15 },
    { name: "Like a post", xp: 2 },
    { name: "Comment on post", xp: 5 },
    { name: "Share a post", xp: 10 },
    { name: "Follow a user", xp: 3 },
    { name: "Get followed", xp: 5 },
    { name: "Send a message", xp: 2 },
    { name: "Reply to story", xp: 5 },
  ]},
  { category: "Reviews & Ratings", icon: Star, color: "text-amber-500", bgColor: "bg-amber-50", actions: [
    { name: "Rate a tequila", xp: 25 },
    { name: "Write detailed review", xp: 50 },
    { name: "Add tasting notes", xp: 20 },
    { name: "Upload bottle photo", xp: 15 },
    { name: "First review of bottle", xp: 100 },
    { name: "Helpful review vote", xp: 10 },
  ]},
  { category: "Collection", icon: Wine, color: "text-purple-500", bgColor: "bg-purple-50", actions: [
    { name: "Add to collection", xp: 20 },
    { name: "Scan a bottle", xp: 30 },
    { name: "Add to wishlist", xp: 5 },
    { name: "Complete a brand", xp: 200 },
    { name: "Try new category", xp: 50 },
  ]},
  { category: "Education", icon: GraduationCap, color: "text-green-500", bgColor: "bg-green-50", actions: [
    { name: "Watch masterclass", xp: 75 },
    { name: "Complete quiz", xp: 50 },
    { name: "Perfect quiz score", xp: 100 },
    { name: "Read NOM profile", xp: 10 },
    { name: "Visit distillery page", xp: 5 },
  ]},
  { category: "Events & Social", icon: Calendar, color: "text-pink-500", bgColor: "bg-pink-50", actions: [
    { name: "RSVP to event", xp: 25 },
    { name: "Attend event", xp: 150 },
    { name: "Post event story", xp: 50 },
    { name: "Send a shot gift", xp: 75 },
    { name: "Invite a friend", xp: 100 },
    { name: "Friend joins app", xp: 250 },
  ]},
  { category: "Subscription", icon: Crown, color: "text-amber-600", bgColor: "bg-amber-50", actions: [
    { name: "Subscribe Premium", xp: 500 },
    { name: "Subscribe Aficionado", xp: 1000 },
    { name: "Subscribe Collector", xp: 2500 },
    { name: "Monthly renewal", xp: 100 },
    { name: "Annual commitment", xp: 1000 },
  ]},
];

const XP_REWARDS = [
  { xpRequired: 50, type: "access", name: "Unlock Basic Masterclasses", description: "Access beginner-level education content", icon: BookOpen, unlocked: false },
  { xpRequired: 100, type: "badge", name: "Tequila Novice Badge", description: "Display on your profile", icon: Award, unlocked: false },
  { xpRequired: 250, type: "access", name: "Join Club Chat", description: "Access exclusive member discussions", icon: MessageCircle, unlocked: false },
  { xpRequired: 500, type: "discount", name: "10% Shot Gift Discount", description: "Save on sending shots to friends", icon: Ticket, unlocked: false },
  { xpRequired: 1000, type: "event", name: "Local Tastings Access", description: "Attend local tequila tasting events", icon: Wine, unlocked: false },
  { xpRequired: 2500, type: "physical", name: "THC Branded Glass", description: "Premium tasting glass shipped to you", icon: Wine, unlocked: false },
  { xpRequired: 5000, type: "access", name: "Premium Masterclasses", description: "Unlock all advanced education content", icon: GraduationCap, unlocked: false },
  { xpRequired: 7500, type: "event", name: "Private Event Access", description: "Invites to exclusive THC events", icon: Calendar, unlocked: false },
  { xpRequired: 10000, type: "physical", name: "Free Tequila Bottle", description: "Premium bottle of the month shipped free", icon: Wine, unlocked: false },
  { xpRequired: 15000, type: "badge", name: "Aficionado Status", description: "Verified aficionado badge + perks", icon: Crown, unlocked: false },
  { xpRequired: 25000, type: "event", name: "Distillery Tour", description: "Complimentary Mexico distillery tour spot", icon: Map, unlocked: false },
  { xpRequired: 50000, type: "physical", name: "Ultra-Premium Bottle", description: "Limited edition Extra Añejo ($500+ value)", icon: Gift, unlocked: false },
  { xpRequired: 100000, type: "lifetime", name: "Lifetime VIP", description: "Permanent VIP status + annual bottle gifts", icon: Star, unlocked: false },
];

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
  const { userId } = useAppUser();
  const { toast } = useToast();

  const { data: stats, isLoading: statsLoading, isError: statsError, refetch: refetchStats } = useQuery<GamificationStats>({
    queryKey: [`/api/user/${userId}/gamification`],
    enabled: !!userId,
  });

  const { data: challenges } = useQuery<Challenge[]>({
    queryKey: [`/api/user/${userId}/challenges`],
    enabled: !!userId,
  });

  const { data: leaderboard } = useQuery<LeaderboardEntry[]>({
    queryKey: ["/api/leaderboard/alltime"],
  });

  const { data: levelUnlocks } = useQuery<LevelUnlock[]>({
    queryKey: ["/api/level-unlocks"],
  });

  const { data: passportStamps } = useQuery<PassportStamp[]>({
    queryKey: [`/api/user/${userId}/passport`],
    enabled: !!userId,
  });

  const { data: rewardTiersFromDB } = useQuery<any[]>({
    queryKey: ["/api/gamification/reward-tiers"],
  });

  const displayRewards = rewardTiersFromDB?.length ? rewardTiersFromDB.map((tier: any) => ({
    name: tier.name,
    xpRequired: tier.xpRequired || tier.xp_required,
    icon: tier.icon || "🏆",
    description: tier.description || `Unlock at ${tier.xpRequired || tier.xp_required} XP`,
  })) : XP_REWARDS;

  const { data: streakFreeze } = useQuery<any>({
    queryKey: [`/api/user/${userId}/streak-freeze`],
    queryFn: async () => {
      const res = await fetch(`/api/user/${userId}/streak-freeze`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!userId,
  });

  const { data: claimedRewards } = useQuery<string[]>({
    queryKey: [`/api/user/${userId}/claimed-rewards`],
    queryFn: async () => {
      const res = await fetch(`/api/user/${userId}/claimed-rewards`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!userId,
  });

  const { data: xpHistory } = useQuery<any[]>({
    queryKey: [`/api/user/${userId}/xp-history`],
    queryFn: async () => {
      const res = await fetch(`/api/user/${userId}/xp-history`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!userId,
  });

  const claimRewardMutation = useMutation({
    mutationFn: async (rewardName: string) => {
      return apiRequest("POST", "/api/gamification/claim-reward", { rewardName, userId });
    },
    onSuccess: () => {
      toast({ title: "Reward Claimed!", description: "Check your profile for your new reward." });
      queryClient.invalidateQueries({ queryKey: [`/api/user/${userId}/gamification`] });
      queryClient.invalidateQueries({ queryKey: [`/api/user/${userId}/claimed-rewards`] });
    },
    onError: () => {
      toast({ title: "Already Claimed", description: "You've already claimed this reward.", variant: "destructive" });
    },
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

  if (statsError) {
    return (
      <MobileLayout>
        <PageError message="Failed to load gamification data" onRetry={() => refetchStats()} />
      </MobileLayout>
    );
  }

  const [activeTab, setActiveTab] = useState<'rewards' | 'earn' | 'challenges' | 'leaderboard'>('rewards');
  const currentLevel = stats?.level || 1;
  const progressPercent = stats?.progressPercentage || 0;
  const totalXp = stats?.xp || 0;

  const unlockedRewardsCount = XP_REWARDS.filter(r => totalXp >= r.xpRequired).length;
  const nextReward = XP_REWARDS.find(r => totalXp < r.xpRequired);

  return (
    <MobileLayout>
      <PageTransition>
        <main className="pb-24 bg-gray-50 min-h-screen">
          <header className="bg-white px-5 pt-4 pb-4 border-b border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-xl font-bold text-gray-900">XP Rewards</h1>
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
              { icon: Gift, value: unlockedRewardsCount, label: "Rewards", color: "text-brand-red" },
              { icon: Map, value: stats?.passportStamps || 0, label: "Stamps", color: "text-emerald-500" },
              { icon: Trophy, value: stats?.achievementsUnlocked || 0, label: "Badges", color: "text-amber-500" },
            ].map((stat) => (
              <div key={stat.label} className="py-4 text-center border-r border-gray-100 last:border-r-0">
                <stat.icon className={`w-5 h-5 mx-auto mb-1 ${stat.color}`} />
                <p className="text-lg font-bold text-gray-900">{stat.value}</p>
                <p className="text-[10px] text-gray-400 uppercase tracking-wide">{stat.label}</p>
              </div>
            ))}
          </div>

          {streakFreeze && (
            <div className="flex items-center gap-2 mt-2 px-5">
              <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
                ❄️ {streakFreeze.quantity || 0} Streak Freezes Available
              </span>
            </div>
          )}

          <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
            <div className="flex">
              {[
                { id: 'rewards', label: 'Rewards', icon: Gift },
                { id: 'earn', label: 'Earn XP', icon: Zap },
                { id: 'challenges', label: 'Challenges', icon: Target },
                { id: 'leaderboard', label: 'Ranks', icon: Trophy },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex-1 py-3 text-center border-b-2 transition-colors ${
                    activeTab === tab.id 
                      ? 'border-brand-red text-brand-red' 
                      : 'border-transparent text-gray-500'
                  }`}
                >
                  <tab.icon className="w-4 h-4 mx-auto mb-1" />
                  <span className="text-xs font-medium">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>

          {activeTab === 'rewards' && (
            <>
              {nextReward && (
                <section className="p-5">
                  <div className="bg-gradient-to-r from-brand-red to-orange-500 rounded-2xl p-4 text-white">
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
                        <nextReward.icon className="w-7 h-7 text-white" />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-white/80 mb-0.5">Next Reward</p>
                        <h3 className="font-bold text-sm">{nextReward.name}</h3>
                        <p className="text-xs text-white/80">{nextReward.description}</p>
                      </div>
                    </div>
                    <div className="mt-3">
                      <div className="flex justify-between text-xs mb-1">
                        <span>{totalXp.toLocaleString()} XP</span>
                        <span>{nextReward.xpRequired.toLocaleString()} XP</span>
                      </div>
                      <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-white rounded-full transition-all"
                          style={{ width: `${Math.min((totalXp / nextReward.xpRequired) * 100, 100)}%` }}
                        />
                      </div>
                      <p className="text-xs text-white/80 mt-1">
                        {(nextReward.xpRequired - totalXp).toLocaleString()} XP to unlock
                      </p>
                    </div>
                  </div>
                </section>
              )}

              <section className="px-5 pb-5">
                <h2 className="text-base font-bold text-gray-900 mb-4">XP Reward Tiers</h2>
                <div className="space-y-3">
                  {displayRewards.map((reward: any, index: number) => {
                    const isUnlocked = totalXp >= reward.xpRequired;
                    const progressToThis = Math.min((totalXp / reward.xpRequired) * 100, 100);
                    return (
                      <motion.div
                        key={index}
                        whileTap={{ scale: 0.98 }}
                        className={`rounded-xl p-4 border ${
                          isUnlocked 
                            ? 'bg-green-50 border-green-200' 
                            : 'bg-white border-gray-100'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                            isUnlocked ? 'bg-green-100' : 'bg-gray-100'
                          }`}>
                            {isUnlocked ? <Check className="w-6 h-6 text-green-600" /> : (typeof reward.icon === 'string' ? <span className="text-2xl">{reward.icon}</span> : <reward.icon className="w-6 h-6 text-[#e05841]" />)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <h3 className={`font-semibold text-sm ${isUnlocked ? 'text-green-800' : 'text-gray-900'}`}>
                                {reward.name}
                              </h3>
                              <span className={`flex-shrink-0 text-xs font-bold px-2 py-0.5 rounded-full ${
                                reward.type === 'physical' ? 'bg-purple-100 text-purple-700' :
                                reward.type === 'event' ? 'bg-pink-100 text-pink-700' :
                                reward.type === 'access' ? 'bg-blue-100 text-blue-700' :
                                reward.type === 'discount' ? 'bg-amber-100 text-amber-700' :
                                reward.type === 'lifetime' ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white' :
                                'bg-gray-100 text-gray-700'
                              }`}>
                                {reward.type === 'physical' ? 'Physical' :
                                 reward.type === 'event' ? 'Event' :
                                 reward.type === 'access' ? 'Access' :
                                 reward.type === 'discount' ? 'Discount' :
                                 reward.type === 'lifetime' ? 'VIP' :
                                 'Badge'}
                              </span>
                            </div>
                            <p className="text-xs text-gray-500 mb-2">{reward.description}</p>
                            
                            {!isUnlocked && (
                              <div className="flex items-center gap-2">
                                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                  <div 
                                    className="h-full bg-brand-red rounded-full transition-all"
                                    style={{ width: `${progressToThis}%` }}
                                  />
                                </div>
                                <span className="text-[10px] font-medium text-gray-500">
                                  {reward.xpRequired.toLocaleString()} XP
                                </span>
                              </div>
                            )}
                            
                            {isUnlocked && (
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1 text-green-600">
                                  <Sparkles className="w-3 h-3" />
                                  <span className="text-xs font-medium">Unlocked!</span>
                                </div>
                                {claimedRewards?.includes(reward.name) ? (
                                  <span className="text-[10px] font-medium text-green-700 bg-green-100 px-2 py-0.5 rounded-full">Claimed</span>
                                ) : (
                                  <Button
                                    size="sm"
                                    className="h-7 text-xs bg-brand-red hover:bg-[#c94a36]"
                                    disabled={claimRewardMutation.isPending}
                                    onClick={() => claimRewardMutation.mutate(reward.name)}
                                  >
                                    Claim
                                  </Button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </section>

              <section className="px-5 pb-5">
                <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <History className="w-4 h-4 text-gray-500" />
                  Recent XP Activity
                </h2>
                <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                  {xpHistory && xpHistory.length > 0 ? (
                    <div className="divide-y divide-gray-50">
                      {xpHistory.slice(0, 10).map((entry: any, idx: number) => (
                        <div key={idx} className="px-4 py-3 flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-700">{entry.action}</p>
                            <p className="text-[10px] text-gray-400">
                              {entry.createdAt ? new Date(entry.createdAt).toLocaleDateString() : 'Recently'}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-brand-red bg-red-50 px-2 py-0.5 rounded-full">
                            +{entry.xp} XP
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-8 text-center">
                      <History className="w-6 h-6 mx-auto mb-2 text-gray-200" />
                      <p className="text-sm text-gray-500">No XP activity yet</p>
                      <p className="text-xs text-gray-400 mt-0.5">Start earning XP to see your history here</p>
                    </div>
                  )}
                </div>
              </section>
            </>
          )}

          {activeTab === 'earn' && (
            <section className="p-5">
              <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-4 mb-5 border border-amber-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
                    <Zap className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Earn XP Everywhere</h3>
                    <p className="text-xs text-gray-600">Every action in the app earns you points!</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {XP_ACTIONS.map((category) => (
                  <div key={category.category} className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                    <div className={`px-4 py-3 flex items-center gap-2 ${category.bgColor}`}>
                      <category.icon className={`w-5 h-5 ${category.color}`} />
                      <h3 className="font-semibold text-gray-900 text-sm">{category.category}</h3>
                    </div>
                    <div className="divide-y divide-gray-50">
                      {category.actions.map((action, idx) => (
                        <div key={idx} className="px-4 py-2.5 flex items-center justify-between">
                          <span className="text-sm text-gray-700">{action.name}</span>
                          <span className="text-xs font-bold text-brand-red bg-red-50 px-2 py-0.5 rounded-full">
                            +{action.xp} XP
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 bg-white rounded-xl border border-gray-100 p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Flame className="w-4 h-4 text-orange-500" />
                  Streak Multipliers
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { days: 7, mult: '1.1x', color: 'bg-orange-50 text-orange-600' },
                    { days: 14, mult: '1.25x', color: 'bg-orange-100 text-orange-700' },
                    { days: 30, mult: '1.5x', color: 'bg-orange-200 text-orange-800' },
                  ].map((s) => (
                    <div key={s.days} className={`rounded-lg p-3 text-center ${s.color}`}>
                      <p className="text-lg font-bold">{s.mult}</p>
                      <p className="text-[10px]">{s.days}+ day streak</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {activeTab === 'challenges' && (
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

              <div className="mt-5 px-5 pb-5">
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
              </div>
            </section>
          )}

          {activeTab === 'leaderboard' && (
            <section className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-gray-900">Top Collectors</h2>
                <span className="text-xs text-gray-400">All time</span>
              </div>

              <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                {leaderboard?.slice(0, 10).map((entry, index) => (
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

              <div className="mt-5">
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
              </div>
            </section>
          )}
        </main>
      </PageTransition>
    </MobileLayout>
  );
}
