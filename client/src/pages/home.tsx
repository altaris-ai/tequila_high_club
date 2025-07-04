import MobileLayout from "@/components/mobile-layout";
import FeaturedTequilasScroll from "@/components/featured-tequilas-scroll";
import MasterclassSection from "@/components/masterclass-section";
import CommunitySection from "@/components/community-section";
import TopTequilasSection from "@/components/top-tequilas-section";
import GamificationHeader from "@/components/gamification-header";
import { Link } from "wouter";

export default function Home() {

  return (
    <MobileLayout>
      <main className="pb-20 bg-white">
        {/* Gamification Header */}
        <section className="px-4 pt-4 pb-2">
          <GamificationHeader userId={1} />
        </section>

        {/* Featured Tequilas Scroll */}
        <FeaturedTequilasScroll />



        {/* Masterclass Section */}
        <MasterclassSection />

        {/* Community Section */}
        <CommunitySection />

        {/* Top Tequilas Section */}
        <TopTequilasSection />

        {/* Special Offers Section */}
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
      </main>
    </MobileLayout>
  );
}
