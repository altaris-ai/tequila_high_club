import { memo } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Send, Gift, Edit3, X } from "lucide-react";
import { hapticFeedback } from "@/lib/haptics";

interface UserProfile {
  displayName: string;
  username: string;
  avatar: string;
}

interface SuggestedUser {
  id: number;
  username: string;
  displayName: string | null;
  profileImageUrl: string | null;
  level: number | null;
  reason?: string;
}

interface FeedHeaderProps {
  userProfile: UserProfile | null;
  suggestedUsers: SuggestedUser[];
  showSuggestions: boolean;
  onDismissSuggestions: () => void;
  onFollow: (username: string) => void;
  onCreatePost: () => void;
}

function FeedHeader({
  userProfile,
  suggestedUsers,
  showSuggestions,
  onDismissSuggestions,
  onFollow,
  onCreatePost,
}: FeedHeaderProps) {
  if (!userProfile) return null;

  return (
    <section className="bg-white dark:bg-gray-900 px-4 py-5 border-b border-gray-100 dark:border-gray-800" role="banner">
      <div className="flex items-center gap-4 mb-5">
        <Link href={`/club-profile/${userProfile.username}`}>
          <motion.img
            src={userProfile.avatar}
            alt="Your profile"
            className="w-16 h-16 rounded-full object-cover border-2 border-gray-100 dark:border-gray-700 cursor-pointer"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          />
        </Link>
        <div className="flex-1">
          <h2 className="font-bold text-lg text-gray-900 dark:text-white">{userProfile.displayName}</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm">@{userProfile.username}</p>
        </div>
        <Link href={`/club-profile/${userProfile.username}`}>
          <motion.button
            className="px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300"
            whileTap={{ scale: 0.95 }}
            aria-label="View your profile"
          >
            View Profile
          </motion.button>
        </Link>
      </div>

      <div className="flex gap-2.5 mt-2" role="toolbar" aria-label="Quick actions">
        <Link href="/messages" className="flex-1">
          <motion.button
            className="btn-secondary flex items-center justify-center gap-2 w-full"
            whileTap={{ scale: 0.97 }}
            onClick={() => hapticFeedback('light')}
            aria-label="Messages"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span className="text-sm">Messages</span>
          </motion.button>
        </Link>

        <Link href="/send-shot" className="flex-1">
          <motion.button
            className="btn-secondary flex items-center justify-center gap-2 w-full hover:border-brand-red"
            whileTap={{ scale: 0.97 }}
            onClick={() => hapticFeedback('light')}
            aria-label="Send a shot"
          >
            <Gift className="w-4 h-4 text-brand-red" aria-hidden="true" />
            <span className="text-sm">Send Shot</span>
          </motion.button>
        </Link>

        <motion.button
          onClick={() => { hapticFeedback('medium'); onCreatePost(); }}
          className="btn-primary flex items-center justify-center gap-2"
          whileTap={{ scale: 0.97 }}
          aria-label="Create new post"
        >
          <Edit3 className="w-4 h-4" aria-hidden="true" />
          <span className="text-sm">Post</span>
        </motion.button>
      </div>

      {showSuggestions && suggestedUsers.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800" role="region" aria-label="Suggested users to follow">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Suggested for you</h3>
            <button
              onClick={onDismissSuggestions}
              className="text-gray-400 hover:text-gray-600"
              aria-label="Dismiss suggestions"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-4 px-4" role="list">
            {suggestedUsers.map((user) => (
              <Link key={user.id} href={`/user/${user.username}`}>
                <motion.div
                  className="flex flex-col items-center w-[90px] p-3 bg-gray-50 dark:bg-gray-700 rounded-xl"
                  whileTap={{ scale: 0.95 }}
                  role="listitem"
                >
                  <div className="relative mb-2">
                    <img
                      src={user.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`}
                      alt={`${user.username}'s avatar`}
                      className="w-14 h-14 rounded-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <span className="text-xs font-medium text-gray-900 dark:text-white truncate w-full text-center">
                    @{user.username.length > 10 ? user.username.slice(0, 10) + '...' : user.username}
                  </span>
                  {user.reason && (
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 truncate w-full text-center leading-tight">
                      {user.reason}
                    </span>
                  )}
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onFollow(user.username);
                    }}
                    className="mt-2 px-4 py-1.5 bg-[#e05841] text-white text-xs font-medium rounded-lg"
                    aria-label={`Follow ${user.username}`}
                  >
                    Follow
                  </button>
                </motion.div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default memo(FeedHeader);
