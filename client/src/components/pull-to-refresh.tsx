import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw } from 'lucide-react';

interface PullToRefreshIndicatorProps {
  pullDistance: number;
  isRefreshing: boolean;
  progress: number;
  shouldTrigger: boolean;
}

export function PullToRefreshIndicator({
  pullDistance,
  isRefreshing,
  progress,
  shouldTrigger,
}: PullToRefreshIndicatorProps) {
  if (pullDistance === 0 && !isRefreshing) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="flex items-center justify-center py-4"
        style={{ 
          height: isRefreshing ? 60 : pullDistance,
          overflow: 'hidden'
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, height: 0 }}
      >
        <motion.div
          className={`flex items-center justify-center w-10 h-10 rounded-full ${
            shouldTrigger || isRefreshing 
              ? 'bg-amber-500 text-white' 
              : 'bg-gray-200 text-gray-500'
          }`}
          animate={{
            rotate: isRefreshing ? 360 : progress * 180,
            scale: shouldTrigger ? 1.1 : 0.8 + progress * 0.2,
          }}
          transition={{
            rotate: isRefreshing 
              ? { duration: 1, repeat: Infinity, ease: 'linear' }
              : { duration: 0.1 },
            scale: { duration: 0.2 }
          }}
        >
          <RefreshCw className="w-5 h-5" />
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
