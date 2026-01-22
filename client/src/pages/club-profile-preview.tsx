import MobileLayout from "@/components/mobile-layout";
import { ArrowLeft, Grid3X3, Bookmark, Heart, Wine, MapPin, Link as LinkIcon, Settings } from "lucide-react";
import { Link, useParams } from "wouter";
import { motion } from "framer-motion";
import { useState } from "react";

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

export default function ClubProfilePreview() {
  const { username } = useParams<{ username: string }>();
  const [activeTab, setActiveTab] = useState<'posts' | 'saved' | 'liked'>('posts');

  const getStoredProfile = () => {
    const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return DEFAULT_PROFILE;
      }
    }
    return DEFAULT_PROFILE;
  };

  const profileData = getStoredProfile();

  const stats = {
    posts: 3,
    followers: 87,
    following: 43,
  };

  const demoPosts = [
    { id: 1, imageUrl: 'https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=400&h=400&fit=crop', likes: 24 },
    { id: 2, imageUrl: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400&h=400&fit=crop', likes: 18 },
    { id: 3, imageUrl: 'https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=400&h=400&fit=crop', likes: 32 },
  ];

  return (
    <MobileLayout>
      <main className="pb-20 bg-white dark:bg-gray-900 min-h-screen">
        <div className="sticky top-0 z-10 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center justify-between px-4 py-3">
            <Link href="/profile">
              <motion.button whileTap={{ scale: 0.9 }} className="p-1">
                <ArrowLeft className="w-6 h-6 text-gray-900 dark:text-white" />
              </motion.button>
            </Link>
            <h1 className="font-bold text-gray-900 dark:text-white">@{profileData.username}</h1>
            <div className="w-6" />
          </div>
        </div>

        <div className="bg-gradient-to-b from-red-50 to-white dark:from-gray-800 dark:to-gray-900 px-4 py-2">
          <p className="text-center text-xs text-brand-red font-medium">
            Preview - This is how others see your profile
          </p>
        </div>

        <section className="px-4 py-6">
          <div className="flex items-center gap-6 mb-6">
            <img
              src={profileData.avatar}
              alt={profileData.displayName}
              className="w-20 h-20 rounded-full object-cover border-2 border-gray-100 dark:border-gray-700"
            />
            <div className="flex-1 flex justify-around">
              <div className="text-center">
                <p className="text-xl font-bold text-gray-900 dark:text-white">{stats.posts}</p>
                <p className="text-xs text-gray-500">Posts</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-gray-900 dark:text-white">{stats.followers}</p>
                <p className="text-xs text-gray-500">Followers</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-gray-900 dark:text-white">{stats.following}</p>
                <p className="text-xs text-gray-500">Following</p>
              </div>
            </div>
          </div>

          <div className="mb-4">
            <h2 className="font-bold text-gray-900 dark:text-white">{profileData.displayName}</h2>
            <p className="text-sm text-gray-500">@{profileData.username}</p>
          </div>

          {profileData.bio && (
            <p className="text-gray-700 dark:text-gray-300 text-sm mb-3">{profileData.bio}</p>
          )}

          <div className="flex flex-wrap gap-3 text-sm text-gray-500 dark:text-gray-400 mb-4">
            {profileData.location && (
              <div className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                <span>{profileData.location}</span>
              </div>
            )}
            {profileData.favoriteTequila && (
              <div className="flex items-center gap-1">
                <Wine className="w-4 h-4 text-brand-red" />
                <span>{profileData.favoriteTequila}</span>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <button className="flex-1 py-2.5 bg-brand-red text-white rounded-lg font-medium">
              Follow
            </button>
            <button className="flex-1 py-2.5 border border-gray-200 dark:border-gray-700 rounded-lg font-medium text-gray-700 dark:text-gray-300">
              Message
            </button>
          </div>
        </section>

        <div className="border-t border-gray-100 dark:border-gray-800">
          <div className="flex">
            <button
              onClick={() => setActiveTab('posts')}
              className={`flex-1 py-3 flex items-center justify-center gap-2 border-b-2 transition-colors ${
                activeTab === 'posts'
                  ? 'border-brand-red text-brand-red'
                  : 'border-transparent text-gray-500'
              }`}
            >
              <Grid3X3 className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('saved')}
              className={`flex-1 py-3 flex items-center justify-center gap-2 border-b-2 transition-colors ${
                activeTab === 'saved'
                  ? 'border-brand-red text-brand-red'
                  : 'border-transparent text-gray-500'
              }`}
            >
              <Bookmark className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('liked')}
              className={`flex-1 py-3 flex items-center justify-center gap-2 border-b-2 transition-colors ${
                activeTab === 'liked'
                  ? 'border-brand-red text-brand-red'
                  : 'border-transparent text-gray-500'
              }`}
            >
              <Heart className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-0.5">
          {demoPosts.map((post) => (
            <div key={post.id} className="aspect-square relative group">
              <img
                src={post.imageUrl}
                alt="Post"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <div className="flex items-center gap-1 text-white">
                  <Heart className="w-5 h-5 fill-white" />
                  <span className="font-semibold">{post.likes}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 text-center">
          <Link href="/profile">
            <button className="text-brand-red font-medium">
              ← Back to Edit Profile
            </button>
          </Link>
        </div>
      </main>
    </MobileLayout>
  );
}
