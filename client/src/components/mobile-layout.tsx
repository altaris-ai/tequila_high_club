import { useState, useEffect } from "react";
import { Menu, Bell } from "lucide-react";
import { motion } from "framer-motion";
import HamburgerMenu from "./hamburger-menu";
import BottomNavigation from "./bottom-navigation";
import { hapticFeedback } from "@/lib/haptics";

interface MobileLayoutProps {
  children: React.ReactNode;
  hideHeader?: boolean;
  hideBottomNav?: boolean;
}

export default function MobileLayout({ children, hideHeader = false, hideBottomNav = false }: MobileLayoutProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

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
    <div className="mobile-container mx-auto bg-white min-h-screen relative safe-area-inset">
      {/* iOS-style Blur Header with safe area */}
      {!hideHeader && (
        <motion.header 
          className={`border-b border-white/20 px-4 py-3 flex items-center justify-between fixed top-0 left-0 right-0 z-40 bg-[#e1573f]/95 backdrop-blur-lg max-w-md mx-auto safe-area-top`}
          style={{ WebkitBackdropFilter: 'blur(20px)' }}
          initial={{ y: 0 }}
          animate={{ y: isHeaderVisible ? 0 : -100 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        >
          <motion.button 
            onClick={() => {
              hapticFeedback('light');
              setIsMenuOpen(true);
            }}
            className="p-2 touch-manipulation touch-target flex items-center justify-center"
            whileTap={{ scale: 0.9 }}
          >
            <Menu className="text-[#eee9de] w-5 h-5" />
          </motion.button>
          <img 
            src="/attached_assets/Crop THC_1751565329757.png" 
            alt="Tequila High Club" 
            className="h-12 w-auto"
          />
          <motion.button 
            className="p-2 touch-manipulation touch-target flex items-center justify-center"
            whileTap={{ scale: 0.9 }}
            onClick={() => hapticFeedback('light')}
          >
            <Bell className="text-[#eee9de] w-5 h-5" />
          </motion.button>
        </motion.header>
      )}
      {/* Main Content - Add padding-top to account for fixed header */}
      <div className={hideHeader ? "" : "pt-20"}>
        {children}
      </div>
      {/* Bottom Navigation */}
      {!hideBottomNav && <BottomNavigation />}
      {/* Hamburger Menu */}
      <HamburgerMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
    </div>
  );
}
