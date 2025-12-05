import { X, Wine, Heart, GraduationCap, Crown, Settings, HelpCircle, Search, Gift } from "lucide-react";
import { Link } from "wouter";

interface HamburgerMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function HamburgerMenu({ isOpen, onClose }: HamburgerMenuProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" onClick={onClose}>
      <div 
        className={`bg-white w-80 h-full shadow-2xl transform transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xl font-bold text-gray-900">Menu</h2>
            <button 
              onClick={onClose}
              className="p-2 touch-manipulation"
            >
              <X className="text-gray-600 w-5 h-5" />
            </button>
          </div>
          
          <nav className="space-y-4">
            <Link href="/collection">
              <div className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50" onClick={onClose}>
                <Wine className="brand-red w-5 h-5" />
                <span className="font-medium text-gray-900">My Collection</span>
              </div>
            </Link>
            <Link href="/wishlist">
              <div className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50" onClick={onClose}>
                <Heart className="brand-red w-5 h-5" />
                <span className="font-medium text-gray-900">Wishlist</span>
              </div>
            </Link>
            <Link href="/my-masterclasses">
              <div className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50" onClick={onClose}>
                <GraduationCap className="brand-red w-5 h-5" />
                <span className="font-medium text-gray-900">My Masterclasses</span>
              </div>
            </Link>
            <Link href="/nom-lookup">
              <div className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50" onClick={onClose}>
                <Search className="brand-red w-5 h-5" />
                <span className="font-medium text-gray-900">Look Up NOM</span>
              </div>
            </Link>
            <Link href="/send-shot">
              <div className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50" onClick={onClose}>
                <Gift className="brand-red w-5 h-5" />
                <span className="font-medium text-gray-900">Send a Shot</span>
              </div>
            </Link>
            <Link href="/subscription">
              <div className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50" onClick={onClose}>
                <Crown className="brand-red w-5 h-5" />
                <span className="font-medium text-gray-900">Subscription</span>
              </div>
            </Link>
            <Link href="/settings">
              <div className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50" onClick={onClose}>
                <Settings className="brand-red w-5 h-5" />
                <span className="font-medium text-gray-900">Settings</span>
              </div>
            </Link>
            <Link href="/help">
              <div className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50" onClick={onClose}>
                <HelpCircle className="brand-red w-5 h-5" />
                <span className="font-medium text-gray-900">Help & Support</span>
              </div>
            </Link>
          </nav>
          
          <div className="mt-8 pt-6 border-t border-gray-200">
            <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-xl p-4 text-white text-center">
              <h3 className="font-bold mb-1">Upgrade to Premium</h3>
              <p className="text-sm opacity-90 mb-3">Unlock exclusive features</p>
              <Link href="/subscription">
                <button 
                  className="bg-white text-orange-600 px-4 py-2 rounded-full font-semibold text-sm"
                  onClick={onClose}
                >
                  Learn More
                </button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
