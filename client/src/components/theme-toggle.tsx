import { motion, AnimatePresence } from 'framer-motion';
import { Moon, Sun, Monitor } from 'lucide-react';
import { useTheme } from './theme-provider';
import { hapticFeedback } from '@/lib/haptics';

interface ThemeToggleProps {
  variant?: 'icon' | 'pill' | 'dropdown';
  className?: string;
}

export function ThemeToggle({ variant = 'icon', className = '' }: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme, toggleTheme } = useTheme();

  if (variant === 'pill') {
    return (
      <div className={`flex items-center bg-gray-100 dark:bg-gray-800 rounded-full p-1 ${className}`}>
        {(['light', 'dark', 'system'] as const).map((t) => (
          <button
            key={t}
            onClick={() => {
              hapticFeedback('light');
              setTheme(t);
            }}
            className={`flex items-center justify-center w-8 h-8 rounded-full transition-all ${
              theme === t
                ? 'bg-white dark:bg-gray-700 shadow-sm'
                : 'hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
            aria-label={`Switch to ${t} theme`}
          >
            {t === 'light' && <Sun className="w-4 h-4 text-amber-500" />}
            {t === 'dark' && <Moon className="w-4 h-4 text-blue-400" />}
            {t === 'system' && <Monitor className="w-4 h-4 text-gray-500 dark:text-gray-400" />}
          </button>
        ))}
      </div>
    );
  }

  return (
    <motion.button
      onClick={() => {
        hapticFeedback('light');
        toggleTheme();
      }}
      className={`relative w-10 h-10 flex items-center justify-center rounded-full 
        bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 
        transition-colors ${className}`}
      whileTap={{ scale: 0.9 }}
      aria-label={`Switch to ${resolvedTheme === 'light' ? 'dark' : 'light'} theme`}
    >
      <AnimatePresence mode="wait">
        {resolvedTheme === 'light' ? (
          <motion.div
            key="sun"
            initial={{ rotate: -90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: 90, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Sun className="w-5 h-5 text-amber-500" />
          </motion.div>
        ) : (
          <motion.div
            key="moon"
            initial={{ rotate: 90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: -90, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Moon className="w-5 h-5 text-blue-400" />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
