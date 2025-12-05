import MobileLayout from "@/components/mobile-layout";
import DesktopLayout from "@/components/desktop-layout";
import FeaturedTequilasScroll from "@/components/featured-tequilas-scroll";
import MasterclassSection from "@/components/masterclass-section";
import CommunitySection from "@/components/community-section";
import TopTequilasSection from "@/components/top-tequilas-section";
import GamificationHeader from "@/components/gamification-header";
import { Link } from "wouter";
import { usePlatform } from "@/lib/platform";
import { Smartphone, Download, Star, BookOpen, Users, Wine } from "lucide-react";
import { SiApple, SiGoogleplay } from "react-icons/si";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import type { Tequila, Masterclass } from "@shared/schema";
import tequilaPlaceholder from "@assets/role-of-terroir-on-tequila-taste_1751596468720.jpg";

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false);
  
  useEffect(() => {
    const checkDesktop = () => setIsDesktop(window.innerWidth >= 1024);
    checkDesktop();
    window.addEventListener('resize', checkDesktop);
    return () => window.removeEventListener('resize', checkDesktop);
  }, []);
  
  return isDesktop;
}

function DesktopHome() {
  const { data: tequilas } = useQuery<Tequila[]>({
    queryKey: ["/api/tequilas/top"],
  });

  const { data: masterclasses } = useQuery<Masterclass[]>({
    queryKey: ["/api/masterclasses"],
  });

  const featuredTequilas = tequilas?.slice(0, 8) || [];
  const freeMasterclasses = masterclasses?.filter(m => m.tier === 'free') || [];
  const premiumMasterclasses = masterclasses?.filter(m => m.tier !== 'free')?.slice(0, 4) || [];

  return (
    <DesktopLayout>
      <div className="bg-white">
        <section className="bg-gradient-to-br from-brand-red via-orange-500 to-amber-500 text-white">
          <div className="px-6 lg:px-8 py-16 lg:py-24">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <h1 className="text-4xl lg:text-5xl font-bold mb-6">
                  Discover the World of Premium Tequila
                </h1>
                <p className="text-xl text-white/90 mb-8">
                  Explore 2,000+ authentic tequilas, learn from expert masterclasses, and join a community of passionate aficionados.
                </p>
                <div className="flex flex-wrap gap-4">
                  <Link href="/discover">
                    <button className="bg-white text-brand-red px-8 py-4 rounded-xl font-bold text-lg hover:bg-gray-100 transition-colors flex items-center gap-2">
                      <Wine className="w-5 h-5" />
                      Explore Tequilas
                    </button>
                  </Link>
                  <button 
                    className="bg-white/20 backdrop-blur-sm text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-white/30 transition-colors flex items-center gap-2"
                    onClick={() => window.open('https://apps.apple.com', '_blank')}
                  >
                    <Download className="w-5 h-5" />
                    Get the App
                  </button>
                </div>
              </div>
              <div className="hidden lg:block">
                <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 border border-white/20">
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <div className="text-4xl font-bold">2,067</div>
                      <div className="text-white/80 text-sm">Tequila Brands</div>
                    </div>
                    <div>
                      <div className="text-4xl font-bold">1,500+</div>
                      <div className="text-white/80 text-sm">Distilleries</div>
                    </div>
                    <div>
                      <div className="text-4xl font-bold">50K+</div>
                      <div className="text-white/80 text-sm">Community</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="px-6 lg:px-8 py-12">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Featured Tequilas</h2>
              <p className="text-gray-600">Discover top-rated bottles from Mexico's finest distilleries</p>
            </div>
            <Link href="/discover">
              <button className="text-brand-red font-semibold hover:underline">View All →</button>
            </Link>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {featuredTequilas.map((tequila) => (
              <Link key={tequila.id} href={`/tequila/${tequila.id}`}>
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow cursor-pointer group">
                  <div className="aspect-square bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center p-6">
                    {tequila.imageUrl ? (
                      <img 
                        src={tequila.imageUrl} 
                        alt={tequila.name}
                        className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <Wine className="w-16 h-16 text-amber-300" />
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-gray-900 truncate">{tequila.name}</h3>
                    <p className="text-gray-500 text-sm truncate">{tequila.brand}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs bg-amber-100 text-amber-800 px-2 py-1 rounded-full">
                        {tequila.type}
                      </span>
                      {tequila.panelRating && (
                        <div className="flex items-center gap-1 text-sm">
                          <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                          <span className="font-medium">{tequila.panelRating.toFixed(1)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="px-6 lg:px-8 py-12 bg-gray-50">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Free Masterclasses</h2>
              <p className="text-gray-600">Start your tequila education journey</p>
            </div>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {freeMasterclasses.map((masterclass) => (
              <Link key={masterclass.id} href={`/masterclass/${masterclass.id}`}>
                <div className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-shadow cursor-pointer">
                  <img 
                    src={masterclass.imageUrl || tequilaPlaceholder} 
                    alt={masterclass.title}
                    className="w-full h-48 object-cover"
                  />
                  <div className="p-5">
                    <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full font-medium">Free</span>
                    <h3 className="font-bold text-gray-900 mt-3 mb-2">{masterclass.title}</h3>
                    <p className="text-gray-600 text-sm mb-3">with {masterclass.instructor}</p>
                    <div className="flex items-center justify-between text-sm text-gray-500">
                      <span>{masterclass.duration}</span>
                      <span className="text-brand-red font-medium">Start Learning →</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {premiumMasterclasses.length > 0 && (
          <section className="px-6 lg:px-8 py-12">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Premium Masterclasses</h2>
                <p className="text-gray-600">Unlock advanced content in the app</p>
              </div>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {premiumMasterclasses.map((masterclass) => (
                <div key={masterclass.id} className="bg-white rounded-xl overflow-hidden shadow-sm border border-gray-200 relative">
                  <div className="relative">
                    <img 
                      src={masterclass.imageUrl || tequilaPlaceholder} 
                      alt={masterclass.title}
                      className="w-full h-36 object-cover brightness-75"
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="bg-white/95 rounded-full px-4 py-2 flex items-center gap-2 shadow-lg">
                        <Download className="w-4 h-4 text-brand-red" />
                        <span className="text-sm font-semibold text-gray-900">Get App to Unlock</span>
                      </div>
                    </div>
                  </div>
                  <div className="p-4">
                    <span className="text-xs bg-amber-100 text-amber-800 px-2 py-1 rounded-full font-medium">Premium</span>
                    <h3 className="font-bold text-gray-900 mt-3 mb-1 text-sm">{masterclass.title}</h3>
                    <p className="text-gray-500 text-xs">with {masterclass.instructor}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="px-6 lg:px-8 py-16">
          <div className="bg-gradient-to-br from-brand-red to-orange-500 rounded-3xl p-8 lg:p-12 text-white">
            <div className="grid lg:grid-cols-2 gap-8 items-center">
              <div>
                <h2 className="text-3xl lg:text-4xl font-bold mb-4">
                  Get the Full Experience
                </h2>
                <p className="text-white/90 text-lg mb-6">
                  Download the Tequila High Club app to unlock premium masterclasses, scan bottles, join the community, track your collection, and more.
                </p>
                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <span className="font-medium">Premium Masterclasses</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                      <Users className="w-5 h-5" />
                    </div>
                    <span className="font-medium">Community Access</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <span className="font-medium">Bottle Scanner</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                      <Wine className="w-5 h-5" />
                    </div>
                    <span className="font-medium">Collection Tracker</span>
                  </div>
                </div>
                <div className="flex gap-4">
                  <button 
                    className="flex items-center gap-3 bg-black text-white px-6 py-3 rounded-xl hover:bg-gray-900 transition-colors"
                    onClick={() => window.open('https://apps.apple.com', '_blank')}
                  >
                    <SiApple className="w-6 h-6" />
                    <div className="text-left">
                      <div className="text-xs text-gray-400">Download on the</div>
                      <div className="font-semibold">App Store</div>
                    </div>
                  </button>
                  <button 
                    className="flex items-center gap-3 bg-white text-gray-900 px-6 py-3 rounded-xl hover:bg-gray-100 transition-colors"
                    onClick={() => window.open('https://play.google.com', '_blank')}
                  >
                    <SiGoogleplay className="w-6 h-6" />
                    <div className="text-left">
                      <div className="text-xs text-gray-500">Get it on</div>
                      <div className="font-semibold">Google Play</div>
                    </div>
                  </button>
                </div>
              </div>
              <div className="hidden lg:flex justify-center">
                <div className="w-64 h-[500px] bg-gray-900 rounded-[3rem] p-3 shadow-2xl">
                  <div className="w-full h-full bg-white rounded-[2.5rem] overflow-hidden flex items-center justify-center">
                    <img 
                      src="/attached_assets/Crop THC_1751565329757.png" 
                      alt="App Preview" 
                      className="w-32"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </DesktopLayout>
  );
}

function MobileHome() {
  const { isApp } = usePlatform();

  return (
    <MobileLayout>
      <main className="pb-20 bg-white">
        {isApp && (
          <section className="px-4 pt-4 pb-2">
            <GamificationHeader userId={1} />
          </section>
        )}

        <FeaturedTequilasScroll />
        <MasterclassSection />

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

        <TopTequilasSection />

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

export default function Home() {
  const { isWeb } = usePlatform();
  const isDesktop = useIsDesktop();

  if (isWeb && isDesktop) {
    return <DesktopHome />;
  }

  return <MobileHome />;
}
