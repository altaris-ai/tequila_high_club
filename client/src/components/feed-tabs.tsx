import { memo } from "react";
import { motion } from "framer-motion";
import { hapticFeedback } from "@/lib/haptics";

interface FeedTabsProps {
  activeTab: 'for_you' | 'following';
  onTabChange: (tab: 'for_you' | 'following') => void;
}

function FeedTabs({ activeTab, onTabChange }: FeedTabsProps) {
  return (
    <div
      className="sticky top-0 z-20 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800"
      role="tablist"
      aria-label="Feed filter"
    >
      <div className="flex">
        <button
          onClick={() => { onTabChange('for_you'); hapticFeedback('light'); }}
          className={`flex-1 py-3 text-center font-semibold text-sm transition-all relative ${
            activeTab === 'for_you'
              ? 'text-gray-900 dark:text-white'
              : 'text-gray-400 dark:text-gray-500'
          }`}
          role="tab"
          aria-selected={activeTab === 'for_you'}
          aria-controls="feed-for-you"
        >
          For You
          {activeTab === 'for_you' && (
            <motion.div
              layoutId="feedTab"
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#e05841]"
            />
          )}
        </button>
        <button
          onClick={() => { onTabChange('following'); hapticFeedback('light'); }}
          className={`flex-1 py-3 text-center font-semibold text-sm transition-all relative ${
            activeTab === 'following'
              ? 'text-gray-900 dark:text-white'
              : 'text-gray-400 dark:text-gray-500'
          }`}
          role="tab"
          aria-selected={activeTab === 'following'}
          aria-controls="feed-following"
        >
          Following
          {activeTab === 'following' && (
            <motion.div
              layoutId="feedTab"
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#e05841]"
            />
          )}
        </button>
      </div>
    </div>
  );
}

export default memo(FeedTabs);
