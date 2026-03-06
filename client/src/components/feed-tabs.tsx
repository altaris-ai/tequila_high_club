import { memo } from "react";
import { motion } from "framer-motion";
import { hapticFeedback } from "@/lib/haptics";

export type FeedTabType = 'explore' | 'for_you' | 'following' | 'live_shop';

interface FeedTabsProps {
  activeTab: FeedTabType;
  onTabChange: (tab: FeedTabType) => void;
}

const tabs: { id: FeedTabType; label: string }[] = [
  { id: 'explore', label: 'Explore' },
  { id: 'for_you', label: 'For You' },
  { id: 'following', label: 'Following' },
  { id: 'live_shop', label: 'Live Shop' },
];

function FeedTabs({ activeTab, onTabChange }: FeedTabsProps) {
  return (
    <div
      className="sticky top-0 z-20 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800"
      role="tablist"
      aria-label="Feed filter"
    >
      <div className="flex">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => { onTabChange(tab.id); hapticFeedback('light'); }}
            className={`flex-1 py-3 text-center font-semibold text-sm transition-all relative ${
              activeTab === tab.id
                ? 'text-gray-900 dark:text-white'
                : 'text-gray-400 dark:text-gray-500'
            }`}
            role="tab"
            aria-selected={activeTab === tab.id}
          >
            {tab.label}
            {activeTab === tab.id && (
              <motion.div
                layoutId="feedTab"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#e05841]"
              />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

export default memo(FeedTabs);
