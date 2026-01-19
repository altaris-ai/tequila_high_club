import { useState, useEffect } from "react";
import { Menu, Bell, Search } from "lucide-react";
import { motion } from "framer-motion";
import HamburgerMenu from "./hamburger-menu";
import BottomNavigation from "./bottom-navigation";
import { NotificationCenter, NotificationBadge } from "./notification-center";
import { GlobalSearch } from "./global-search";
import { SkipLink } from "./accessibility";
import { hapticFeedback } from "@/lib/haptics";

interface MobileLayoutProps {
  children: React.ReactNode;
  hideHeader?: boolean;
  hideBottomNav?: boolean;
}

export default function MobileLayout({ children, hideHeader = false, hideBottomNav = false }: MobileLayoutProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const unreadNotifications = 2;

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      if (currentScrollY < lastScrollY || currentScrollY < 10) {
        setIsHeaderVisible(true);
      } 
      else if (currentScrollY > lastScrollY && currentScrollY > 50) {
        setIsHeaderVisible(false);
      }
      
      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  return (
    <div className="mobile-container mx-auto bg-white dark:bg-gray-900 min-h-screen relative safe-area-inset">
      <SkipLink />
      
      {!hideHeader && (
        <motion.header 
          className={`border-b border-white/20 px-2 py-3 flex items-center justify-between fixed top-0 left-0 right-0 z-40 bg-[#e1573f]/95 backdrop-blur-lg max-w-md mx-auto safe-area-top`}
          style={{ WebkitBackdropFilter: 'blur(20px)' }}
          initial={{ y: 0 }}
          animate={{ y: isHeaderVisible ? 0 : -100 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          role="banner"
        >
          <motion.button 
            onClick={() => {
              hapticFeedback('light');
              setIsMenuOpen(true);
            }}
            className="p-2 touch-manipulation touch-target flex items-center justify-center"
            whileTap={{ scale: 0.9 }}
            aria-label="Open menu"
          >
            <Menu className="text-[#eee9de] w-5 h-5" />
          </motion.button>
          
          <img 
            src="/attached_assets/Crop THC_1751565329757.png" 
            alt="Tequila High Club" 
            className="h-12 w-auto"
          />
          
          <div className="flex items-center space-x-1">
            <motion.button
              onClick={() => {
                hapticFeedback('light');
                setIsSearchOpen(true);
              }}
              className="p-2 touch-manipulation touch-target flex items-center justify-center"
              whileTap={{ scale: 0.9 }}
              aria-label="Open search"
            >
              <Search className="text-[#eee9de] w-5 h-5" />
            </motion.button>
            
            <motion.button 
              className="p-2 touch-manipulation touch-target flex items-center justify-center relative"
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                hapticFeedback('light');
                setIsNotificationsOpen(true);
              }}
              aria-label="Open notifications"
            >
              <Bell className="text-[#eee9de] w-5 h-5" />
              <NotificationBadge count={unreadNotifications} />
            </motion.button>
          </div>
        </motion.header>
      )}
      
      <main id="main-content" className={hideHeader ? "" : "pt-20"} role="main">
        {children}
      </main>
      
      {!hideBottomNav && <BottomNavigation />}
      
      <HamburgerMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
      
      <NotificationCenter 
        isOpen={isNotificationsOpen} 
        onClose={() => setIsNotificationsOpen(false)} 
      />
      
      <GlobalSearch
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />
    </div>
  );
}
