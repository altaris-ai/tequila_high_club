import { Home, Search, Camera, Users, User } from "lucide-react";

export default function BottomNavigation() {
  return (
    <nav className="fixed bottom-0 left-1/2 transform -translate-x-1/2 mobile-container bg-white border-t border-gray-200 px-4 py-2">
      <div className="flex items-center justify-around">
        <button className="flex flex-col items-center space-y-1 py-2 px-3 touch-manipulation touch-target">
          <Home className="brand-red w-5 h-5" />
          <span className="text-xs text-orange-600 font-semibold">Home</span>
        </button>
        <button className="flex flex-col items-center space-y-1 py-2 px-3 touch-manipulation touch-target">
          <Search className="text-gray-400 w-5 h-5" />
          <span className="text-xs text-gray-400">Discover</span>
        </button>
        <button className="flex flex-col items-center space-y-1 py-2 px-3 touch-manipulation touch-target">
          <Camera className="text-gray-400 w-5 h-5" />
          <span className="text-xs text-gray-400">Scan</span>
        </button>
        <button className="flex flex-col items-center space-y-1 py-2 px-3 touch-manipulation touch-target">
          <Users className="text-gray-400 w-5 h-5" />
          <span className="text-xs text-gray-400">Community</span>
        </button>
        <button className="flex flex-col items-center space-y-1 py-2 px-3 touch-manipulation touch-target">
          <User className="text-gray-400 w-5 h-5" />
          <span className="text-xs text-gray-400">Profile</span>
        </button>
      </div>
    </nav>
  );
}
