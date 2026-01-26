import { useState, useEffect } from "react";
import MobileLayout from "@/components/mobile-layout";
import { Crown, Wine, Heart, GraduationCap, HelpCircle, BarChart3, Edit2, ChevronRight, Flame, Trophy, Target, Zap, Camera, Settings } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { ProfileEditor } from "@/components/profile-editor";
import { hapticFeedback } from "@/lib/haptics";
import { useQuery } from "@tanstack/react-query";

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
  const [isEditing, setIsEditing] = useState(false);
  const [profileData, setProfileData] = useState(() => {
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

  const handleProfileSave = (data: typeof DEFAULT_PROFILE) => {
    setProfileData(data);
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(data));
  };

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
            <motion.button
              onClick={() => {
                hapticFeedback('light');
                setIsEditing(true);
              }}
              className="relative mb-4"
              whileTap={{ scale: 0.95 }}
            >
              <img
                src={profileData.avatar}
                alt="Profile"
                className="w-24 h-24 rounded-full object-cover border-3 border-[#e05841]/20"
              />
              <div className="absolute bottom-0 right-0 w-8 h-8 bg-[#e05841] rounded-full flex items-center justify-center border-3 border-white dark:border-gray-800 shadow-lg">
                <Camera className="w-4 h-4 text-white" />
              </div>
            </motion.button>
            
            {/* Name and Username - Centered */}
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">{profileData.displayName}</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">@{profileData.username}</p>
            
            {/* Edit Profile Button */}
            <motion.button
              onClick={() => {
                hapticFeedback('light');
                setIsEditing(true);
              }}
              className="px-6 py-2 bg-[#e05841] text-white rounded-full text-sm font-medium flex items-center gap-2 shadow-md"
              whileTap={{ scale: 0.95 }}
            >
              <Edit2 className="w-4 h-4" />
              Edit Profile
            </motion.button>
          </div>

          {/* Elegant Gamification Stats */}
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 dark:from-gray-950 dark:to-gray-900 rounded-2xl p-5 shadow-xl">
            <div className="flex justify-around items-center">
              {/* Level */}
              <div className="text-center">
                <div className="w-14 h-14 mx-auto mb-2 rounded-full bg-gradient-to-br from-[#e05841] to-[#ff7b5c] flex items-center justify-center shadow-lg">
                  <span className="text-2xl">🏆</span>
                </div>
                <p className="text-2xl font-bold text-white">{level}</p>
                <p className="text-xs text-gray-400 uppercase tracking-wider">Level</p>
              </div>
              
              {/* Divider */}
              <div className="w-px h-16 bg-gray-700" />
              
              {/* XP */}
              <div className="text-center">
                <div className="w-14 h-14 mx-auto mb-2 rounded-full bg-gradient-to-br from-orange-500 to-amber-400 flex items-center justify-center shadow-lg">
                  <span className="text-2xl">⚡</span>
                </div>
                <p className="text-2xl font-bold text-white">{xp.toLocaleString()}</p>
                <p className="text-xs text-gray-400 uppercase tracking-wider">XP</p>
              </div>
              
              {/* Divider */}
              <div className="w-px h-16 bg-gray-700" />
              
              {/* Streak */}
              <div className="text-center">
                <div className="w-14 h-14 mx-auto mb-2 rounded-full bg-gradient-to-br from-red-500 to-rose-400 flex items-center justify-center shadow-lg">
                  <span className="text-2xl">🔥</span>
                </div>
                <p className="text-2xl font-bold text-white">{streak}</p>
                <p className="text-xs text-gray-400 uppercase tracking-wider">Day Streak</p>
              </div>
            </div>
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
                className="w-full flex items-center space-x-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-700"
                whileTap={{ scale: 0.98 }}
              >
                <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
                  <Target className="w-5 h-5 text-brand-red" />
                </div>
                <span className="flex-1 text-left font-medium text-gray-900 dark:text-white">Challenges & Rewards</span>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </motion.button>
            </Link>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl overflow-hidden">
            <Link href="/advertiser-dashboard">
              <motion.button 
                className="w-full flex items-center space-x-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-700 border-b border-gray-100 dark:border-gray-700"
                whileTap={{ scale: 0.98 }}
              >
                <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-brand-red" />
                </div>
                <span className="flex-1 text-left font-medium text-gray-900 dark:text-white">Advertiser Dashboard</span>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </motion.button>
            </Link>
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
          <Link href="/subscription">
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

      <ProfileEditor
        isOpen={isEditing}
        onClose={() => setIsEditing(false)}
        initialData={profileData}
        onSave={handleProfileSave}
      />
    </MobileLayout>
  );
}
