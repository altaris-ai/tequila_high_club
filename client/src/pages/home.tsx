import MobileLayout from "@/components/mobile-layout";
import FeaturedTequilasScroll from "@/components/featured-tequilas-scroll";
import MasterclassSection from "@/components/masterclass-section";
import CommunitySection from "@/components/community-section";
import TopTequilasSection from "@/components/top-tequilas-section";
import GamificationHeader from "@/components/gamification-header";
import { Link } from "wouter";
import { usePlatform } from "@/lib/platform";
import { Smartphone } from "lucide-react";
import { SiApple, SiGoogleplay } from "react-icons/si";

export default function Home() {
  const { isWeb, isApp } = usePlatform();

  return (
    <MobileLayout>
      <main className="pb-20 bg-white">
        {/* Gamification Header - App only */}
        {isApp && (
          <section className="px-4 pt-4 pb-2">
            <GamificationHeader userId={1} />
          </section>
        )}

        {/* Featured Tequilas Scroll */}
        <FeaturedTequilasScroll />

        {/* Masterclass Section */}
        <MasterclassSection />

        {/* Community Section - Different behavior on web */}
        {isApp ? (
          <CommunitySection />
        ) : (
          <section className="px-4 mb-6">
            <div className="bg-gradient-to-br from-brand-red to-orange-500 rounded-2xl p-6 text-white">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
                  <Smartphone className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-xl font-bold">Join the Community</h3>
                  <p className="text-white/90 text-sm">Connect with tequila lovers worldwide</p>
                </div>
              </div>
              <p className="text-white/80 text-sm mb-4">
                Get the app to access community posts, direct messaging, send a shot, and more exclusive features.
              </p>
              <div className="flex gap-2">
                <button 
                  className="flex-1 bg-black text-white px-4 py-2.5 rounded-lg font-semibold text-sm flex items-center justify-center gap-2"
                  onClick={() => window.open('https://apps.apple.com', '_blank')}
                >
                  <SiApple className="w-5 h-5" />
                  App Store
                </button>
                <button 
                  className="flex-1 bg-white text-gray-900 px-4 py-2.5 rounded-lg font-semibold text-sm flex items-center justify-center gap-2"
                  onClick={() => window.open('https://play.google.com', '_blank')}
                >
                  <SiGoogleplay className="w-5 h-5" />
                  Google Play
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Top Tequilas Section */}
        <TopTequilasSection />

        {/* Special Offers Section - App only */}
        {isApp && (
          <section className="px-4 mb-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Member Exclusive Offers</h2>
            
            <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-6 text-white">
              <div className="flex items-center justify-between mb-3">
                <span className="bg-white/20 backdrop-blur-sm rounded-full px-3 py-1 text-sm font-semibold">Premium Only</span>
                <span className="text-sm opacity-90">Ends in 2 days</span>
              </div>
              <h3 className="text-xl font-bold mb-2">30% Off Premium Tastings</h3>
              <p className="text-white/90 text-sm mb-4">Get exclusive access to limited edition bottles and masterclass content</p>
              <Link href="/subscription">
                <button className="bg-white text-orange-600 px-6 py-3 rounded-full font-bold touch-manipulation touch-target">
                  Claim Offer
                </button>
              </Link>
            </div>
          </section>
        )}
      </main>
    </MobileLayout>
  );
}
