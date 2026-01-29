import { useState, useEffect } from "react";
import { Menu, Bell, Search } from "lucide-react";
import { motion } from "framer-motion";
import { Link, useLocation } from "wouter";
import HamburgerMenu from "./hamburger-menu";
import BottomNavigation from "./bottom-navigation";
import { NotificationCenter } from "./notification-center";
import { SkipLink } from "./accessibility";
import { hapticFeedback } from "@/lib/haptics";
import logoImage from "@assets/thc_logo_transparent_v2_1769695276142.png";

interface MobileLayoutProps {
  children: React.ReactNode;
  hideHeader?: boolean;
  hideBottomNav?: boolean;
}

export default function MobileLayout({ children, hideHeader = false, hideBottomNav = false }: MobileLayoutProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const hasUnreadNotifications = true;
  const [location] = useLocation();
  const isClubPage = location === '/club';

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
          className={`border-b border-white/20 px-2 py-3 flex items-center fixed top-0 left-0 right-0 z-40 bg-[#e05841]/95 backdrop-blur-lg max-w-md mx-auto safe-area-top`}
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
            className="p-2 touch-manipulation touch-target flex items-center justify-center z-10"
            whileTap={{ scale: 0.9 }}
            aria-label="Open menu"
          >
            <Menu className="text-[#eee9de] w-5 h-5" />
          </motion.button>
          
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <img 
              src={logoImage} 
              alt="Tequila High Club" 
              className="h-10 w-auto"
            />
          </div>
          
          <div className="flex-1" />
          
          <div className="flex items-center gap-1 z-10">
            {isClubPage && (
              <Link href="/explore">
                <motion.button 
                  className="p-2 touch-manipulation touch-target flex items-center justify-center"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => hapticFeedback('light')}
                  aria-label="Search"
                >
                  <Search className="text-[#eee9de] w-5 h-5" />
                </motion.button>
              </Link>
            )}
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
              {hasUnreadNotifications && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-white rounded-full" />
              )}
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
    </div>
  );
}
