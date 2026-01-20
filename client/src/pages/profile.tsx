import { useState } from "react";
import MobileLayout from "@/components/mobile-layout";
import { User, Settings, Crown, Wine, Heart, GraduationCap, HelpCircle, BarChart3, Edit2 } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import GamificationHeader from "@/components/gamification-header";
import { ProfileEditor } from "@/components/profile-editor";
import { hapticFeedback } from "@/lib/haptics";

export default function Profile() {
  const [isEditing, setIsEditing] = useState(false);
  const [profileData, setProfileData] = useState({
    displayName: 'Tequila Enthusiast',
    username: 'agavelover',
    bio: 'Exploring the world of fine tequilas one sip at a time.',
    location: 'Los Angeles, CA',
    website: '',
    favoriteTequila: 'Fortaleza Still Strength',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=tequila&backgroundColor=amber',
  });

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50 dark:bg-gray-900 min-h-screen">
        <section className="bg-white dark:bg-gray-800 px-4 py-6">
          <div className="flex items-center space-x-4 mb-4">
            <motion.div 
              className="relative"
              whileTap={{ scale: 0.95 }}
            >
              <img
                src={profileData.avatar}
                alt="Profile"
                className="w-16 h-16 rounded-full object-cover border-2 border-gray-100 dark:border-gray-700"
              />
              <motion.button
                onClick={() => {
                  hapticFeedback('light');
                  setIsEditing(true);
                }}
                className="absolute -bottom-1 -right-1 w-6 h-6 bg-brand-red rounded-full flex items-center justify-center shadow-lg"
                whileTap={{ scale: 0.9 }}
              >
                <Edit2 className="w-3 h-3 text-white" />
              </motion.button>
            </motion.div>
            <div className="flex-1">
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">{profileData.displayName}</h1>
              <p className="text-gray-600 dark:text-gray-400">@{profileData.username}</p>
            </div>
            <Link href="/settings">
              <button className="p-2">
                <Settings className="w-5 h-5 text-gray-400 dark:text-gray-500" />
              </button>
            </Link>
          </div>
          
          {profileData.bio && (
            <p className="text-gray-700 dark:text-gray-300 text-sm mb-3">{profileData.bio}</p>
          )}
          
          {profileData.favoriteTequila && (
            <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
              <Wine className="w-4 h-4 mr-1 text-brand-red" />
              <span>Favorite: {profileData.favoriteTequila}</span>
            </div>
          )}
        </section>

        <section className="px-4 py-4">
          <GamificationHeader userId={1} />
        </section>

        <section className="px-4 py-4">
          <div className="bg-gradient-to-r from-brand-red to-red-600 rounded-2xl p-4 text-white">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <Crown className="w-5 h-5" />
                <span className="font-semibold">Enthusiast</span>
              </div>
              <Link href="/subscription">
                <motion.button 
                  className="bg-white/20 backdrop-blur-sm rounded-full px-3 py-1 text-sm font-semibold"
                  whileTap={{ scale: 0.95 }}
                >
                  Upgrade
                </motion.button>
              </Link>
            </div>
            <p className="text-white/90 text-sm">Upgrade to Premium or Collector for more features</p>
          </div>
        </section>

        <section className="px-4 space-y-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-1">
            <Link href="/collection">
              <motion.button 
                className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                whileTap={{ scale: 0.98 }}
              >
                <Wine className="brand-red w-5 h-5" />
                <span className="flex-1 text-left font-medium text-gray-900 dark:text-white">My Collection</span>
                <span className="text-gray-400">›</span>
              </motion.button>
            </Link>
            <Link href="/wishlist">
              <motion.button 
                className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                whileTap={{ scale: 0.98 }}
              >
                <Heart className="brand-red w-5 h-5" />
                <span className="flex-1 text-left font-medium text-gray-900 dark:text-white">Wishlist</span>
                <span className="text-gray-400">›</span>
              </motion.button>
            </Link>
            <Link href="/my-masterclasses">
              <motion.button 
                className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                whileTap={{ scale: 0.98 }}
              >
                <GraduationCap className="brand-red w-5 h-5" />
                <span className="flex-1 text-left font-medium text-gray-900 dark:text-white">My Masterclasses</span>
                <span className="text-gray-400">›</span>
              </motion.button>
            </Link>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl p-1">
            <Link href="/advertiser-dashboard">
              <motion.button 
                className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                whileTap={{ scale: 0.98 }}
              >
                <BarChart3 className="brand-red w-5 h-5" />
                <span className="flex-1 text-left font-medium text-gray-900 dark:text-white">Advertiser Dashboard</span>
                <span className="text-gray-400">›</span>
              </motion.button>
            </Link>
            <Link href="/settings">
              <motion.button 
                className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                whileTap={{ scale: 0.98 }}
              >
                <Settings className="brand-red w-5 h-5" />
                <span className="flex-1 text-left font-medium text-gray-900 dark:text-white">Settings</span>
                <span className="text-gray-400">›</span>
              </motion.button>
            </Link>
            <Link href="/help">
              <motion.button 
                className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                whileTap={{ scale: 0.98 }}
              >
                <HelpCircle className="brand-red w-5 h-5" />
                <span className="flex-1 text-left font-medium text-gray-900 dark:text-white">Help & Support</span>
                <span className="text-gray-400">›</span>
              </motion.button>
            </Link>
          </div>
        </section>

        <section className="px-4 mt-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 text-center">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Share the Love</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
              Invite friends and earn rewards together
            </p>
            <motion.button 
              className="bg-brand-red text-white px-6 py-2 rounded-full font-semibold"
              whileTap={{ scale: 0.95 }}
            >
              Invite Friends
            </motion.button>
          </div>
        </section>
      </main>

      <ProfileEditor
        isOpen={isEditing}
        onClose={() => setIsEditing(false)}
        initialData={profileData}
        onSave={(data) => setProfileData(data)}
      />
    </MobileLayout>
  );
}
