import { useState, useEffect } from "react";
import MobileLayout from "@/components/mobile-layout";
import { Crown, Wine, Heart, GraduationCap, HelpCircle, BarChart3, ChevronRight, Flame, Trophy, Target, Zap, Settings, Calendar, Award, Star, Lock, Gift } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { hapticFeedback } from "@/lib/haptics";
import { useQuery } from "@tanstack/react-query";

const ACHIEVEMENTS = [
  { id: 'top_reviewer', name: 'Top Reviewer', icon: Star, description: 'Write 50+ reviews', unlocked: true, progress: 100 },
  { id: '100_bottles', name: '100 Bottles', icon: Wine, description: 'Scan 100 bottles', unlocked: false, progress: 45 },
  { id: '30_day_streak', name: '30 Day Streak', icon: Flame, description: 'Login 30 days in a row', unlocked: false, progress: 10 },
  { id: 'ambassador', name: 'Ambassador', icon: Award, description: 'Refer 10 friends', unlocked: false, progress: 30 },
  { id: 'connoisseur', name: 'Connoisseur', icon: Trophy, description: 'Try 20 different brands', unlocked: true, progress: 100 },
  { id: 'master_taster', name: 'Master Taster', icon: Target, description: 'Complete all masterclasses', unlocked: false, progress: 60 },
];

const DEFAULT_PROFILE = {
  displayName: 'Tequila Enthusiast',
  username: 'agavelover',
  bio: 'Exploring the world of fine tequilas one sip at a time.',
  location: 'Los Angeles, CA',
  website: '',
  favoriteTequila: 'Fortaleza Still Strength',
  avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=tequila&backgroundColor=amber',
};

const PROFILE_STORAGE_KEY = 'thc_user_profile';

export default function Profile() {
  const [profileData] = useState(() => {
    const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return DEFAULT_PROFILE;
      }
    }
    return DEFAULT_PROFILE;
  });

  const { data: gamificationData } = useQuery<any>({
    queryKey: ["/api/users/1/gamification"],
  });

  const level = gamificationData?.level || 1;
  const xp = gamificationData?.xp || 5;
  const streak = gamificationData?.streak || 1;

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50 dark:bg-gray-900 min-h-screen">
        <section className="bg-white dark:bg-gray-800 px-4 pt-8 pb-6">
          {/* Centered Profile Picture */}
          <div className="flex flex-col items-center mb-6">
            <div className="relative mb-4">
              <img
                src={profileData.avatar}
                alt="Profile"
                className="w-24 h-24 rounded-full object-cover border-3 border-[#e05841]/20"
              />
            </div>
            
            {/* Name and Username - Centered */}
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">{profileData.displayName}</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-3">@{profileData.username}</p>
            
            <Link href={`/club-profile/${profileData.username}`}>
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
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {ACHIEVEMENTS.filter(a => a.unlocked).length}/{ACHIEVEMENTS.length} Unlocked
            </span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {ACHIEVEMENTS.map((achievement) => {
              const IconComponent = achievement.icon;
              return (
                <motion.div
                  key={achievement.id}
                  className={`relative p-3 rounded-xl text-center ${
                    achievement.unlocked 
                      ? 'bg-white dark:bg-gray-800 border-2 border-brand-red/20' 
                      : 'bg-gray-100 dark:bg-gray-800/50'
                  }`}
                  whileTap={{ scale: 0.95 }}
                >
                  <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center mb-2 ${
                    achievement.unlocked 
                      ? 'bg-brand-red/10' 
                      : 'bg-gray-200 dark:bg-gray-700'
                  }`}>
                    {achievement.unlocked ? (
                      <IconComponent className="w-6 h-6 text-brand-red" />
                    ) : (
                      <div className="relative">
                        <IconComponent className="w-6 h-6 text-gray-400 dark:text-gray-500" />
                        <Lock className="w-3 h-3 text-gray-500 absolute -bottom-1 -right-1" />
                      </div>
                    )}
                  </div>
                  <p className={`text-xs font-medium ${
                    achievement.unlocked 
                      ? 'text-gray-900 dark:text-white' 
                      : 'text-gray-500 dark:text-gray-400'
                  }`}>
                    {achievement.name}
                  </p>
                  {!achievement.unlocked && (
                    <div className="mt-2">
                      <div className="h-1 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-brand-red rounded-full" 
                          style={{ width: `${achievement.progress}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-gray-400 mt-1">{achievement.progress}%</p>
                    </div>
                  )}
                  {achievement.unlocked && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-brand-red rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">✓</span>
                    </div>
                  )}
                </motion.div>
              );
            })}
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
              className="bg-brand-red text-white px-6 py-2.5 rounded-full font-semibold"
              whileTap={{ scale: 0.95 }}
            >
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
    </MobileLayout>
  );
}
