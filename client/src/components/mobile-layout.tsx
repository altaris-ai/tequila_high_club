import { useState } from "react";
import { Menu, Bell } from "lucide-react";
import HamburgerMenu from "./hamburger-menu";
import BottomNavigation from "./bottom-navigation";

interface MobileLayoutProps {
  children: React.ReactNode;
}

export default function MobileLayout({ children }: MobileLayoutProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="mobile-container mx-auto bg-white min-h-screen relative">
      {/* Status Bar */}
      <div className="h-6 bg-white"></div>
      {/* App Header */}
      <header className="border-b border-gray-100 px-4 py-3 flex items-center justify-between sticky top-0 z-40 bg-[#e1573f]">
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
      {/* Main Content */}
      {children}
      {/* Bottom Navigation */}
      <BottomNavigation />
      {/* Hamburger Menu */}
      <HamburgerMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
    </div>
  );
}
