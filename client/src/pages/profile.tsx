import MobileLayout from "@/components/mobile-layout";
import { User, Settings, Crown, Wine, Heart, GraduationCap, HelpCircle } from "lucide-react";
import { Link } from "wouter";

export default function Profile() {
  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50">
        {/* Profile Header */}
        <section className="bg-white px-4 py-6">
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center">
              <User className="w-8 h-8 text-gray-400" />
            </div>
            <div className="flex-1">
              <h1 className="text-xl font-bold text-gray-900">Welcome Back!</h1>
              <p className="text-gray-600">Sign in to access your profile</p>
            </div>
            <button className="p-2">
              <Settings className="w-5 h-5 text-gray-400" />
            </button>
          </div>
          
          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">12</div>
              <div className="text-xs text-gray-500">Tequilas Tried</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">4.2</div>
              <div className="text-xs text-gray-500">Avg Rating</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">3</div>
              <div className="text-xs text-gray-500">Reviews</div>
            </div>
          </div>
        </section>

        {/* Subscription Status */}
        <section className="px-4 py-4">
          <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-4 text-white">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <Crown className="w-5 h-5" />
                <span className="font-semibold">Free Tier</span>
              </div>
              <Link href="/subscription">
                <button className="bg-white/20 backdrop-blur-sm rounded-full px-3 py-1 text-sm font-semibold">
                  Upgrade
                </button>
              </Link>
            </div>
            <p className="text-white/90 text-sm">Unlock premium features and exclusive content</p>
          </div>
        </section>

        {/* Menu Items */}
        <section className="px-4 space-y-4">
          <div className="bg-white rounded-xl p-1">
            <Link href="/collection">
              <button className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50">
                <Wine className="brand-red w-5 h-5" />
                <span className="flex-1 text-left font-medium text-gray-900">My Collection</span>
                <span className="text-gray-400">›</span>
              </button>
            </Link>
            <Link href="/wishlist">
              <button className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50">
                <Heart className="brand-red w-5 h-5" />
                <span className="flex-1 text-left font-medium text-gray-900">Wishlist</span>
                <span className="text-gray-400">›</span>
              </button>
            </Link>
            <Link href="/my-masterclasses">
              <button className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50">
                <GraduationCap className="brand-red w-5 h-5" />
                <span className="flex-1 text-left font-medium text-gray-900">My Masterclasses</span>
                <span className="text-gray-400">›</span>
              </button>
            </Link>
          </div>

          <div className="bg-white rounded-xl p-1">
            <Link href="/settings">
              <button className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50">
                <Settings className="brand-red w-5 h-5" />
                <span className="flex-1 text-left font-medium text-gray-900">Settings</span>
                <span className="text-gray-400">›</span>
              </button>
            </Link>
            <Link href="/help">
              <button className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50">
                <HelpCircle className="brand-red w-5 h-5" />
                <span className="flex-1 text-left font-medium text-gray-900">Help & Support</span>
                <span className="text-gray-400">›</span>
              </button>
            </Link>
          </div>
        </section>

        {/* Login Section */}
        <section className="px-4 mt-6">
          <div className="bg-white rounded-xl p-6 text-center">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Join Tequila High Club</h3>
            <p className="text-gray-600 text-sm mb-4">Create an account to save your collection, write reviews, and connect with other enthusiasts</p>
            <div className="space-y-3">
              <button className="w-full bg-brand-red hover:bg-brand-red-dark text-white rounded-full py-3 font-semibold touch-manipulation touch-target transition-colors">
                Sign Up
              </button>
              <button className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full py-3 font-semibold touch-manipulation touch-target transition-colors">
                Sign In
              </button>
            </div>
          </div>
        </section>
      </main>
    </MobileLayout>
  );
}