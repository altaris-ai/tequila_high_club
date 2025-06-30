import MobileLayout from "@/components/mobile-layout";
import FeaturedHero from "@/components/featured-hero";
import MasterclassSection from "@/components/masterclass-section";
import CommunitySection from "@/components/community-section";
import TopTequilasSection from "@/components/top-tequilas-section";
import { Camera } from "lucide-react";

export default function Home() {
  const handleScanBottle = () => {
    // TODO: Implement camera scanning functionality
    console.log("Opening camera for bottle scanning");
  };

  return (
    <MobileLayout>
      <main className="pb-20 bg-white">
        {/* Featured Tequila Hero */}
        <FeaturedHero />

        {/* Scan Bottle Section */}
        <section className="px-4 mb-6">
          <button 
            onClick={handleScanBottle}
            className="w-full bg-brand-red hover:bg-brand-red-dark text-white rounded-2xl p-6 shadow-lg touch-manipulation touch-target flex items-center justify-center space-x-3 transition-colors"
          >
            <Camera className="w-6 h-6" />
            <span className="text-lg font-bold">Scan Your Bottle</span>
          </button>
        </section>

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
            <button className="bg-white text-orange-600 px-6 py-3 rounded-full font-bold touch-manipulation touch-target">
              Claim Offer
            </button>
          </div>
        </section>
      </main>
    </MobileLayout>
  );
}
