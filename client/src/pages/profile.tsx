import { useState, useEffect } from "react";
import MobileLayout from "@/components/mobile-layout";
import { Settings, Crown, Wine, Heart, GraduationCap, HelpCircle, BarChart3, Edit2, ChevronRight, Flame, Trophy, Target, Zap, Camera, Eye } from "lucide-react";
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

  const stats = {
    posts: 3,
    followers: 87,
    following: 43,
  };

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50 dark:bg-gray-900 min-h-screen">
        <section className="bg-white dark:bg-gray-800 px-4 pt-6 pb-5">
          <div className="flex items-center justify-between mb-5">
            <div className="relative">
              <motion.button
                onClick={() => {
                  hapticFeedback('light');
                  setIsEditing(true);
                }}
                className="relative"
                whileTap={{ scale: 0.95 }}
              >
                <img
                  src={profileData.avatar}
                  alt="Profile"
                  className="w-20 h-20 rounded-full object-cover border-2 border-gray-100 dark:border-gray-700"
                />
                <div className="absolute bottom-0 right-0 w-7 h-7 bg-brand-red rounded-full flex items-center justify-center border-2 border-white dark:border-gray-800">
                  <Camera className="w-3.5 h-3.5 text-white" />
                </div>
              </motion.button>
            </div>

            <div className="flex items-center gap-6">
              <div className="text-center">
                <p className="text-xl font-bold text-gray-900 dark:text-white">{stats.posts}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Posts</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-gray-900 dark:text-white">{stats.followers}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Followers</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-gray-900 dark:text-white">{stats.following}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Following</p>
              </div>
            </div>

            <Link href="/settings">
              <button className="p-2">
                <Settings className="w-5 h-5 text-gray-400" />
              </button>
            </Link>
          </div>

          <div className="mb-4">
            <h1 className="text-lg font-bold text-gray-900 dark:text-white">{profileData.displayName}</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm">@{profileData.username}</p>
          </div>
          
          {profileData.bio && (
            <p className="text-gray-700 dark:text-gray-300 text-sm mb-2">{profileData.bio}</p>
          )}
          
          {/* Location and website */}
          {(profileData.location || profileData.website) && (
            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 dark:text-gray-400 mb-2">
              {profileData.location && (
                <span>📍 {profileData.location}</span>
              )}
              {profileData.website && (
                <a href={profileData.website.startsWith('http') ? profileData.website : `https://${profileData.website}`} 
                   target="_blank" 
                   rel="noopener noreferrer"
                   className="text-[#e05841] hover:underline"
                >
                  🔗 {profileData.website}
                </a>
              )}
            </div>
          )}
          
          {/* Favourite tequila */}
          {profileData.favoriteTequila && (
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 mb-3">
              <span>🥃</span>
              <span>Favourite: <span className="font-medium text-gray-900 dark:text-white">{profileData.favoriteTequila}</span></span>
            </div>
          )}

          {/* Gamification stats - Level, XP, Streak */}
          <div className="flex items-center gap-4 mb-4 p-3 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-xl">
            <div className="flex items-center gap-1.5">
              <span className="text-[#e05841] font-bold">🏆</span>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Level</p>
                <p className="font-bold text-gray-900 dark:text-white">{level}</p>
              </div>
            </div>
            <div className="w-px h-8 bg-gray-200 dark:bg-gray-700" />
            <div className="flex items-center gap-1.5">
              <span className="text-orange-500 font-bold">⚡</span>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">XP</p>
                <p className="font-bold text-gray-900 dark:text-white">{xp.toLocaleString()}</p>
              </div>
            </div>
            <div className="w-px h-8 bg-gray-200 dark:bg-gray-700" />
            <div className="flex items-center gap-1.5">
              <span className="text-red-500 font-bold">🔥</span>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Streak</p>
                <p className="font-bold text-gray-900 dark:text-white">{streak} days</p>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <motion.button
              onClick={() => {
                hapticFeedback('light');
                setIsEditing(true);
              }}
              className="flex-1 py-2.5 bg-brand-red text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2"
              whileTap={{ scale: 0.98 }}
            >
              <Edit2 className="w-4 h-4" />
              Edit Profile
            </motion.button>
            <Link href={`/club-profile/${profileData.username}`} className="flex-1">
              <motion.button
                className="w-full py-2.5 border border-gray-200 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center justify-center gap-2"
                whileTap={{ scale: 0.98 }}
              >
                <Eye className="w-4 h-4" />
                View Club Profile
              </motion.button>
            </Link>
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
