import { useState, useEffect } from "react";
import { Menu, Bell } from "lucide-react";
import HamburgerMenu from "./hamburger-menu";
import BottomNavigation from "./bottom-navigation";

interface MobileLayoutProps {
  children: React.ReactNode;
}

export default function MobileLayout({ children }: MobileLayoutProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      // Show header when scrolling up or at the top
      if (currentScrollY < lastScrollY || currentScrollY < 10) {
        setIsHeaderVisible(true);
      } 
      // Hide header when scrolling down (after scrolling past 10px)
      else if (currentScrollY > lastScrollY && currentScrollY > 10) {
        setIsHeaderVisible(false);
      }
      
      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  return (
    <div className="mobile-container mx-auto bg-white min-h-screen relative">
      {/* Status Bar */}
      <div className="h-6 bg-white"></div>
      {/* App Header */}
      <header className={`border-b border-gray-100 px-4 py-3 flex items-center justify-between fixed top-6 left-0 right-0 z-40 bg-[#e1573f] transition-transform duration-300 ease-in-out ${
        isHeaderVisible ? 'translate-y-0' : '-translate-y-full'
      }`}>
        <button 
          onClick={() => setIsMenuOpen(true)}
          className="p-2 touch-manipulation touch-target flex items-center justify-center"
        >
          <Menu className="text-[#eee9de] w-5 h-5" />
        </button>
        <img 
          src="/attached_assets/Crop THC_1751565329757.png" 
          alt="Tequila High Club" 
          className="h-12 w-auto"
        />
        <button className="p-2 touch-manipulation touch-target flex items-center justify-center">
          <Bell className="text-[#eee9de] w-5 h-5" />
        </button>
      </header>
      {/* Main Content with top padding to account for fixed header */}
      <div className={`transition-all duration-300 ease-in-out ${
        isHeaderVisible ? 'pt-[72px]' : 'pt-0'
      }`}>
        {children}
      </div>
      {/* Bottom Navigation */}
      <BottomNavigation />
      {/* Hamburger Menu */}
      <HamburgerMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
    </div>
  );
}
