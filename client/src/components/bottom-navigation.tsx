import { Home, Search, Camera, Users, User, Download, Calendar } from "lucide-react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { usePlatform } from "@/lib/platform";
import { hapticFeedback } from "@/lib/haptics";

export default function BottomNavigation() {
  const [location] = useLocation();
  const { isWeb } = usePlatform();

  const webNavItems = [
    { path: "/", icon: Home, label: "Home" },
    { path: "/discover", icon: Search, label: "Discover" },
    { path: "/get-the-app", icon: Download, label: "Get App" },
  ];

  const appNavItems = [
    { path: "/", icon: Home, label: "Home" },
    { path: "/discover", icon: Search, label: "Discover" },
    { path: "/scan", icon: Camera, label: "Scan" },
    { path: "/community", icon: Users, label: "Club" },
    { path: "/profile", icon: User, label: "Profile" },
  ];

  const navItems = isWeb ? webNavItems : appNavItems;

  return (
    <nav 
      className="fixed bottom-0 left-1/2 transform -translate-x-1/2 mobile-container glass-strong border-t border-gray-100/80 dark:border-gray-800/80 px-2 py-1.5 safe-area-bottom"
      style={{ WebkitBackdropFilter: 'blur(24px)' }}
    >
      <div className="flex items-center justify-around">
        {navItems.map(({ path, icon: Icon, label }) => {
          const isActive = location === path;
          return (
            <Link key={path} href={path}>
              <motion.button 
                className="relative flex flex-col items-center py-2 px-4 touch-manipulation touch-target rounded-xl" 
                data-testid={`nav-${label.toLowerCase().replace(' ', '-')}`}
                whileTap={{ scale: 0.9 }}
                onClick={() => hapticFeedback('light')}
              >
                {isActive && (
                  <motion.div
                    layoutId="nav-indicator"
                    className="absolute inset-0 bg-brand-red/10 rounded-xl"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <motion.div
                  className="relative z-10"
                  animate={{ y: isActive ? -1 : 0 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                >
                  <Icon className={`w-5 h-5 transition-colors duration-200 ${isActive ? 'text-brand-red' : 'text-gray-400 dark:text-gray-500'}`} />
                </motion.div>
                <span className={`relative z-10 text-[11px] mt-0.5 font-medium transition-colors duration-200 ${isActive ? 'text-brand-red' : 'text-gray-400 dark:text-gray-500'}`}>
                  {label}
                </span>
              </motion.button>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
