import MobileLayout from "@/components/mobile-layout";
import DesktopLayout from "@/components/desktop-layout";
import FeaturedTequilasScroll from "@/components/featured-tequilas-scroll";
import MasterclassSection from "@/components/masterclass-section";
import CommunitySection from "@/components/community-section";
import TopTequilasSection from "@/components/top-tequilas-section";
import GamificationHeader from "@/components/gamification-header";
import LiveStreamsSection from "@/components/live-streams-section";
import ForYouSection from "@/components/for-you-section";
import { Link } from "wouter";
import { usePlatform } from "@/lib/platform";
import { useAppUser } from "@/hooks/use-app-user";
import { Smartphone, Download, Star, BookOpen, Users, Wine, ChevronLeft, ChevronRight, Search, Trophy, ArrowRight, Calendar, MapPin, TrendingUp } from "lucide-react";
import { SiApple, SiGoogleplay } from "react-icons/si";
import { useQuery } from "@tanstack/react-query";
import { useState, useRef, useEffect, useMemo } from "react";
import type { Tequila, Masterclass } from "@shared/schema";
import { Clock } from "lucide-react";
import tequilaPlaceholder from "@assets/role-of-terroir-on-tequila-taste_1751596468720.jpg";
import agaveBackground from "@assets/stock_images/agave_field_tequila__1577fb17.jpg";
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";
import { AdBanner } from "@/components/ad-banner";


function RecentlyViewedSection() {
  const [recentIds, setRecentIds] = useState<number[]>([]);
  
  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem('recently_viewed_tequilas') || '[]');
    setRecentIds(stored);
  }, []);

  const { data: allTequilas } = useQuery<Tequila[]>({
    queryKey: ["/api/tequilas"],
    enabled: recentIds.length > 0,
  });

  const recentTequilas = useMemo(() => {
    if (!allTequilas || recentIds.length === 0) return [];
    return recentIds
      .map(id => allTequilas.find(t => t.id === id))
      .filter(Boolean) as Tequila[];
  }, [allTequilas, recentIds]);

  if (recentTequilas.length === 0) return null;

  return (
    <section className="px-4 md:px-6 lg:px-8 py-8 md:py-12">
      <div className="flex items-center justify-between mb-4 md:mb-6">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2 md:gap-3">
            <Clock className="w-5 h-5 md:w-7 md:h-7 text-blue-500" />
            Recently Viewed
          </h2>
          <p className="text-sm md:text-base text-gray-600">Pick up where you left off</p>
        </div>
      </div>
      <div className="flex gap-3 md:gap-5 overflow-x-auto scrollbar-hide pb-4 -mx-4 px-4 md:mx-0 md:px-0">
        {recentTequilas.map((tequila) => (
          <Link key={tequila.id} href={`/tequila/${tequila.id}`}>
            <div className="flex-shrink-0 w-[160px] md:w-[220px] bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow cursor-pointer group">
              <div className="aspect-square bg-white flex items-center justify-center p-4">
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
                <h3 className="font-semibold text-gray-900 text-sm truncate">{tequila.name}</h3>
                <p className="text-gray-500 text-xs truncate">{tequila.brand}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-amber-700 font-medium">{tequila.type}</span>
                  {tequila.panelRating && (
                    <div className="flex items-center gap-1 text-xs">
                      <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
                      <span className="font-medium">{Number(tequila.panelRating).toFixed(1)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function DesktopHome() {
  const { data: tequilas, isLoading: tequilasLoading, isError: tequilasError, refetch: refetchTequilas } = useQuery<Tequila[]>({
    queryKey: ["/api/tequilas/top"],
  });

  const { data: masterclasses, isLoading: masterclassesLoading } = useQuery<Masterclass[]>({
    queryKey: ["/api/masterclasses"],
  });

  const { data: clubPosts } = useQuery<any[]>({
    queryKey: ["/api/community/posts", { limit: 8 }],
  });

  const { data: trendingTequilas } = useQuery<any[]>({
    queryKey: ["/api/tequilas/trending"],
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const featuredScrollRef = useRef<HTMLDivElement>(null);
  const masterclassScrollRef = useRef<HTMLDivElement>(null);

  const isLoading = tequilasLoading && masterclassesLoading;

  if (isLoading) return <ContentSkeleton variant="card" count={4} />;
  if (tequilasError) return <ErrorState onRetry={() => refetchTequilas()} />;

  const featuredTequilas = tequilas?.slice(0, 12) || [];
  const topTenTequilas = tequilas?.slice(0, 10) || [];
  const allMasterclasses = masterclasses || [];

  const tequilaTypes = ["Blanco", "Reposado", "Añejo", "Extra Añejo", "Joven", "Mezcal", "Cristalino"];

  const scrollFeatured = (direction: 'left' | 'right') => {
    if (featuredScrollRef.current) {
      const scrollAmount = 320;
      featuredScrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  const scrollMasterclass = (direction: 'left' | 'right') => {
    if (masterclassScrollRef.current) {
      const scrollAmount = 320;
      masterclassScrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  return (
    <DesktopLayout>
      <div className="bg-white overflow-x-hidden">
        <section 
          className="relative min-h-[350px] md:min-h-[500px] flex items-center justify-center"
          style={{
            backgroundImage: `url(${agaveBackground})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/40 to-black/60" />
          <div className="relative z-10 text-center px-4 py-8 md:py-16 max-w-4xl mx-auto">
            <h1 className="text-2xl sm:text-3xl md:text-5xl lg:text-6xl font-bold text-white mb-3 md:mb-4 drop-shadow-lg">
              Search & Discover a World of Tequila
            </h1>
            <p className="text-base md:text-xl text-white/90 mb-6 md:mb-10 drop-shadow">
              Your premium tequila database. 2,000+ authentic brands.
            </p>
            
            <div className="max-w-2xl mx-auto mb-6 md:mb-8">
              <div className="flex bg-white rounded-lg shadow-2xl overflow-hidden">
                <div className="flex-1 flex items-center px-3 md:px-4">
                  <Search className="w-4 h-4 md:w-5 md:h-5 text-gray-400 mr-2 md:mr-3 flex-shrink-0" />
                  <input
                    type="text"
                    placeholder="Search Product, Brand or NOM"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full py-3 md:py-4 text-gray-900 placeholder-gray-500 focus:outline-none text-sm md:text-lg"
                    data-testid="input-search-hero"
                  />
                </div>
                <Link href={`/discover${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ''}`}>
                  <button 
                    className="bg-brand-red hover:bg-red-600 text-white px-4 md:px-8 py-3 md:py-4 font-semibold text-sm md:text-lg transition-colors"
                    data-testid="button-search-hero"
                  >
                    Search
                  </button>
                </Link>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-2 md:gap-3">
              {tequilaTypes.map((type) => (
                <Link key={type} href={`/discover?type=${encodeURIComponent(type)}`}>
                  <button
                    className={`px-3 md:px-6 py-2 md:py-2.5 rounded-full font-medium text-sm md:text-base transition-all ${
                      selectedType === type
                        ? 'bg-white text-gray-900'
                        : 'bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm border border-white/30'
                    }`}
                    data-testid={`button-type-${type.toLowerCase()}`}
                  >
                    {type}
                  </button>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 md:px-6 lg:px-8 py-8 md:py-12">
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-gray-900">Featured Tequilas</h2>
              <p className="text-sm md:text-base text-gray-600">Discover top-rated bottles from Mexico's finest distilleries</p>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <button
                onClick={() => scrollFeatured('left')}
                className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 transition-colors"
                data-testid="button-scroll-featured-left"
              >
                <ChevronLeft className="w-5 h-5 text-gray-600" />
              </button>
              <button
                onClick={() => scrollFeatured('right')}
                className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 transition-colors"
                data-testid="button-scroll-featured-right"
              >
                <ChevronRight className="w-5 h-5 text-gray-600" />
              </button>
              <Link href="/discover">
                <button className="text-brand-red font-semibold hover:underline ml-4 hidden md:block">View All →</button>
              </Link>
            </div>
            <Link href="/discover" className="md:hidden">
              <span className="text-brand-red text-sm font-semibold">See All</span>
            </Link>
          </div>
          
          <div 
            ref={featuredScrollRef}
            className="flex gap-3 md:gap-5 overflow-x-auto scrollbar-hide pb-4 -mx-4 px-4 md:mx-0 md:px-0"
            style={{ scrollSnapType: 'x mandatory' }}
          >
            {featuredTequilas.map((tequila) => (
              <Link key={tequila.id} href={`/tequila/${tequila.id}`}>
                <div 
                  className="flex-shrink-0 w-[160px] md:w-[220px] bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow cursor-pointer group"
                  style={{ scrollSnapAlign: 'start' }}
                >
                  <div className="aspect-square bg-white flex items-center justify-center p-4">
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
                    <h3 className="font-semibold text-gray-900 text-sm truncate">{tequila.name}</h3>
                    <p className="text-gray-500 text-xs truncate">{tequila.brand}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                        {tequila.type}
                      </span>
                      {tequila.panelRating && (
                        <div className="flex items-center gap-1 text-xs">
                          <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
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

        <AdBanner />

        <section className="px-4 md:px-6 lg:px-8 py-8 md:py-12 bg-gray-50">
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-gray-900">Masterclasses</h2>
              <p className="text-sm md:text-base text-gray-600">Learn from the world's top tequila experts</p>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <button
                onClick={() => scrollMasterclass('left')}
                className="w-10 h-10 rounded-full border border-gray-300 bg-white flex items-center justify-center hover:bg-gray-100 transition-colors"
                data-testid="button-scroll-masterclass-left"
              >
                <ChevronLeft className="w-5 h-5 text-gray-600" />
              </button>
              <button
                onClick={() => scrollMasterclass('right')}
                className="w-10 h-10 rounded-full border border-gray-300 bg-white flex items-center justify-center hover:bg-gray-100 transition-colors"
                data-testid="button-scroll-masterclass-right"
              >
                <ChevronRight className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <Link href="/masterclasses" className="md:hidden">
              <span className="text-brand-red text-sm font-semibold">See All</span>
            </Link>
          </div>
          
          <div 
            ref={masterclassScrollRef}
            className="flex gap-3 md:gap-5 overflow-x-auto scrollbar-hide pb-4 -mx-4 px-4 md:mx-0 md:px-0"
            style={{ scrollSnapType: 'x mandatory' }}
          >
            {allMasterclasses.map((masterclass) => {
              const isPremium = masterclass.tier !== 'free';
              return (
                <div 
                  key={masterclass.id} 
                  className="flex-shrink-0 w-[240px] md:w-[300px]"
                  style={{ scrollSnapAlign: 'start' }}
                >
                  {isPremium ? (
                    <div className="bg-white rounded-xl overflow-hidden shadow-sm border border-gray-200 relative h-full flex flex-col">
                      <div className="relative">
                        <img 
                          src={masterclass.imageUrl || tequilaPlaceholder} 
                          alt={masterclass.title}
                          className="w-full h-44 object-cover brightness-75"
                        />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="bg-white/95 rounded-full px-3 py-1.5 flex items-center gap-1.5 shadow-lg">
                            <Download className="w-3 h-3 text-brand-red" />
                            <span className="text-xs font-semibold text-gray-900">Get App to Unlock</span>
                          </div>
                        </div>
                      </div>
                      <div className="p-4 flex-1 flex flex-col">
                        <span className="text-xs bg-amber-100 text-amber-800 px-2 py-1 rounded-full font-medium w-fit">Premium</span>
                        <h3 className="font-bold text-gray-900 mt-3 mb-1 line-clamp-2">{masterclass.title}</h3>
                        <p className="text-gray-500 text-sm">with {masterclass.instructor}</p>
                        <div className="flex-1"></div>
                        <div className="flex items-center justify-between text-sm text-gray-500 mt-2">
                          <span>&nbsp;</span>
                          <span className="text-amber-600 font-medium">Premium Only</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <Link href={`/masterclass/${masterclass.id}`}>
                      <div className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-shadow cursor-pointer border border-gray-200 h-full flex flex-col">
                        <img 
                          src={masterclass.imageUrl || tequilaPlaceholder} 
                          alt={masterclass.title}
                          className="w-full h-44 object-cover"
                        />
                        <div className="p-4 flex-1 flex flex-col">
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full font-medium w-fit">Free</span>
                          <h3 className="font-bold text-gray-900 mt-3 mb-1 line-clamp-2">{masterclass.title}</h3>
                          <p className="text-gray-600 text-sm">with {masterclass.instructor}</p>
                          <div className="flex-1"></div>
                          <div className="flex items-center justify-between text-sm text-gray-500 mt-2">
                            <span>{masterclass.duration}</span>
                            <span className="text-brand-red font-medium">Start Learning →</span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Club Section */}
        <section className="px-4 md:px-6 lg:px-8 py-8 md:py-12 bg-gray-50">
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2 md:gap-3">
                <Users className="w-5 h-5 md:w-7 md:h-7 text-brand-red" />
                Club
              </h2>
              <p className="text-sm md:text-base text-gray-600">Connect with tequila enthusiasts worldwide</p>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <button
                onClick={() => {
                  const el = document.getElementById('club-scroll');
                  if (el) el.scrollBy({ left: -320, behavior: 'smooth' });
                }}
                className="w-10 h-10 rounded-full border border-gray-300 bg-white flex items-center justify-center hover:bg-gray-100 transition-colors"
              >
                <ChevronLeft className="w-5 h-5 text-gray-600" />
              </button>
              <button
                onClick={() => {
                  const el = document.getElementById('club-scroll');
                  if (el) el.scrollBy({ left: 320, behavior: 'smooth' });
                }}
                className="w-10 h-10 rounded-full border border-gray-300 bg-white flex items-center justify-center hover:bg-gray-100 transition-colors"
              >
                <ChevronRight className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <Link href="/club" className="md:hidden">
              <span className="text-brand-red text-sm font-semibold">See All</span>
            </Link>
          </div>
          
          <div 
            id="club-scroll"
            className="flex gap-3 md:gap-5 overflow-x-auto scrollbar-hide pb-4 -mx-4 px-4 md:mx-0 md:px-0"
            style={{ scrollSnapType: 'x mandatory' }}
          >
            {(clubPosts as any)?.posts?.length > 0 ? (clubPosts as any).posts.slice(0, 8).map((post: any) => (
              <Link key={post.id} href="/club">
                <div 
                  className="flex-shrink-0 w-[240px] md:w-[300px] relative rounded-xl overflow-hidden bg-white shadow-sm border border-gray-200 cursor-pointer hover:shadow-lg transition-shadow"
                  style={{ scrollSnapAlign: 'start' }}
                >
                  <div className="relative h-44">
                    {post.imageUrl ? (
                      <img 
                        src={post.imageUrl} 
                        alt={`Post by ${post.username || 'user'}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-brand-red/20 to-orange-400/20 flex items-center justify-center">
                        <Users className="w-12 h-12 text-brand-red/40" />
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <img
                        src={post.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.username || post.userId}`}
                        alt={post.username || 'user'}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                      <div>
                        <p className="text-sm font-semibold text-gray-900">@{post.username || 'user'}</p>
                        <p className="text-xs text-gray-500">{post.likes || 0} likes</p>
                      </div>
                    </div>
                    {post.content && (
                      <p className="text-xs text-gray-600 line-clamp-2">{post.content.slice(0, 80)}{post.content.length > 80 ? '...' : ''}</p>
                    )}
                  </div>
                </div>
              </Link>
            )) : (
              <Link href="/club">
                <div className="flex-shrink-0 w-[300px] rounded-xl overflow-hidden bg-gradient-to-br from-brand-red to-orange-500 p-6 text-white cursor-pointer hover:shadow-lg transition-shadow">
                  <Users className="w-10 h-10 mb-3 opacity-80" />
                  <h3 className="font-bold text-lg mb-1">Join the Club</h3>
                  <p className="text-white/80 text-sm">Be the first to share your tequila journey with the community!</p>
                </div>
              </Link>
            )}
          </div>
        </section>

        <section className="px-4 md:px-6 lg:px-8 py-8 md:py-12">
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2 md:gap-3">
                <Trophy className="w-5 h-5 md:w-7 md:h-7 text-amber-500" />
                Top 10 Tequilas
              </h2>
              <p className="text-sm md:text-base text-gray-600">The highest-rated tequilas by our expert panel</p>
            </div>
            <Link href="/discover">
              <span className="text-brand-red text-sm font-semibold">See All</span>
            </Link>
          </div>
          
          <div className="bg-white rounded-xl md:rounded-2xl border border-gray-200 overflow-hidden">
            {topTenTequilas.map((tequila, index) => (
              <Link key={tequila.id} href={`/tequila/${tequila.id}`}>
                <div className={`flex items-center gap-2 md:gap-4 p-3 md:p-4 hover:bg-gray-50 transition-colors cursor-pointer ${index !== topTenTequilas.length - 1 ? 'border-b border-gray-100' : ''}`}>
                  <div className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center font-bold text-sm md:text-lg flex-shrink-0 ${
                    index === 0 ? 'bg-amber-400 text-white' :
                    index === 1 ? 'bg-gray-300 text-gray-700' :
                    index === 2 ? 'bg-amber-600 text-white' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {index + 1}
                  </div>
                  <div className="w-10 h-10 md:w-14 md:h-14 bg-white rounded-lg flex items-center justify-center flex-shrink-0">
                    {tequila.imageUrl ? (
                      <img loading="lazy" src={tequila.imageUrl} alt={tequila.name} className="max-h-8 max-w-8 md:max-h-12 md:max-w-12 object-contain" />
                    ) : (
                      <Wine className="w-6 h-6 md:w-8 md:h-8 text-amber-300" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 text-sm md:text-base truncate">{tequila.name}</h3>
                    <p className="text-gray-500 text-xs md:text-sm truncate">{tequila.brand}</p>
                  </div>
                  <span className="text-xs text-amber-700 dark:text-amber-400 font-medium hidden md:block">
                    {tequila.type}
                  </span>
                  {tequila.panelRating && (
                    <div className="flex items-center gap-1 md:gap-1.5 bg-gray-100 px-2 md:px-3 py-1 md:py-1.5 rounded-lg flex-shrink-0">
                      <Star className="w-3 h-3 md:w-4 md:h-4 text-yellow-500 fill-yellow-500" />
                      <span className="font-bold text-gray-900 text-sm md:text-base">{tequila.panelRating.toFixed(1)}</span>
                    </div>
                  )}
                  <ChevronRight className="w-4 h-4 md:w-5 md:h-5 text-gray-400 flex-shrink-0" />
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Trending Now Section */}
        <section className="px-4 md:px-6 lg:px-8 py-8 md:py-12 bg-gray-50">
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2 md:gap-3">
                <TrendingUp className="w-5 h-5 md:w-7 md:h-7 text-green-500" />
                Trending Now
              </h2>
              <p className="text-sm md:text-base text-gray-600">Most popular with the community right now</p>
            </div>
            <Link href="/discover">
              <span className="text-brand-red text-sm font-semibold">See All</span>
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            {(trendingTequilas || []).map((tequila: any) => (
              <Link key={tequila.id} href={`/tequila/${tequila.id}`}>
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow cursor-pointer group p-4 text-center">
                  <div className="w-20 h-20 mx-auto mb-3 flex items-center justify-center">
                    {tequila.imageUrl ? (
                      <img loading="lazy" src={tequila.imageUrl} alt={tequila.name} className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform" />
                    ) : (
                      <Wine className="w-12 h-12 text-amber-300" />
                    )}
                  </div>
                  <h3 className="font-semibold text-gray-900 text-sm truncate">{tequila.name}</h3>
                  <p className="text-gray-500 text-xs truncate">{tequila.brand}</p>
                  <div className="flex items-center justify-center gap-1 mt-2">
                    {tequila.communityRating && (
                      <>
                        <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
                        <span className="text-sm font-medium">{Number(tequila.communityRating).toFixed(1)}</span>
                      </>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <RecentlyViewedSection />

        {/* Download app - unified FOMO section */}
        <section className="bg-gray-900 py-12 md:py-20">
          <div className="max-w-5xl mx-auto px-4 md:px-6 lg:px-8">
            <div className="text-center mb-8 md:mb-12">
              <h2 className="text-2xl md:text-4xl lg:text-5xl font-bold text-white mb-4 md:mb-6">
                Ready for the Full Experience?
              </h2>
              <p className="text-gray-400 text-sm md:text-lg max-w-2xl mx-auto mb-6 md:mb-8">
                Join thousands of tequila enthusiasts who are discovering rare bottles, connecting with collectors, and building their dream collections.
              </p>
              <Link href="/why-get-app">
                <button className="bg-brand-red hover:bg-red-600 text-white px-6 md:px-10 py-3 md:py-4 rounded-xl font-bold text-base md:text-lg transition-colors inline-flex items-center gap-2 md:gap-3 shadow-lg shadow-red-500/30" data-testid="button-why-get-app">
                  Tell Your Tequila Story with the App
                  <ArrowRight className="w-4 h-4 md:w-5 md:h-5" />
                </button>
              </Link>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 mb-8 md:mb-12">
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 md:p-6 text-center border border-white/10">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-brand-red/20 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Smartphone className="w-5 h-5 md:w-6 md:h-6 text-brand-red" />
                </div>
                <h3 className="text-white font-semibold text-sm md:text-base mb-1">Bottle Scanner</h3>
                <p className="text-gray-500 text-xs md:text-sm">Instant tequila ID</p>
              </div>
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 md:p-6 text-center border border-white/10">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-brand-red/20 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Users className="w-5 h-5 md:w-6 md:h-6 text-brand-red" />
                </div>
                <h3 className="text-white font-semibold text-sm md:text-base mb-1">Club Access</h3>
                <p className="text-gray-500 text-xs md:text-sm">Connect & share</p>
              </div>
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 md:p-6 text-center border border-white/10">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-brand-red/20 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <BookOpen className="w-5 h-5 md:w-6 md:h-6 text-brand-red" />
                </div>
                <h3 className="text-white font-semibold text-sm md:text-base mb-1">Masterclasses</h3>
                <p className="text-gray-500 text-xs md:text-sm">Learn from experts</p>
              </div>
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 md:p-6 text-center border border-white/10">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-brand-red/20 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Wine className="w-5 h-5 md:w-6 md:h-6 text-brand-red" />
                </div>
                <h3 className="text-white font-semibold text-sm md:text-base mb-1">Collection</h3>
                <p className="text-gray-500 text-xs md:text-sm">Track your bottles</p>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center">
              <button 
                className="flex items-center justify-center gap-3 bg-white text-gray-900 px-6 py-3.5 rounded-xl hover:bg-gray-100 transition-colors font-medium"
                onClick={() => window.open('https://apps.apple.com', '_blank')}
                data-testid="button-app-store"
              >
                <SiApple className="w-6 h-6" />
                <div className="text-left">
                  <div className="text-xs text-gray-500">Download on the</div>
                  <div className="font-semibold">App Store</div>
                </div>
              </button>
              <button 
                className="flex items-center justify-center gap-3 bg-white/10 text-white px-6 py-3.5 rounded-xl hover:bg-white/20 transition-colors font-medium border border-white/20"
                onClick={() => window.open('https://play.google.com', '_blank')}
                data-testid="button-google-play"
              >
                <SiGoogleplay className="w-6 h-6" />
                <div className="text-left">
                  <div className="text-xs text-gray-400">Get it on</div>
                  <div className="font-semibold">Google Play</div>
                </div>
              </button>
            </div>
          </div>
        </section>
      </div>
    </DesktopLayout>
  );
}

interface Event {
  id: number;
  title: string;
  shortDescription: string | null;
  eventType: string;
  coverImage: string | null;
  eventDate: string;
  city: string | null;
  country: string | null;
  hostName: string;
  currentGuests: number;
  isFeatured: boolean;
}

function UpcomingEventsSection() {
  const { data: events, isLoading } = useQuery<Event[]>({
    queryKey: ["/api/events/upcoming"],
  });

  const featuredEvent = events?.[0];

  if (isLoading) {
    return (
      <section className="px-4 mb-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Upcoming Events</h2>
        <div className="bg-gray-100 rounded-2xl h-48 animate-pulse" />
      </section>
    );
  }

  if (!featuredEvent) {
    return (
      <section className="px-4 mb-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Upcoming Events</h2>
        <div className="bg-gray-900 rounded-2xl p-6 text-center">
          <div className="text-4xl mb-3">📅</div>
          <p className="text-white font-medium mb-1">No upcoming events</p>
          <p className="text-gray-400 text-sm">Check back soon for parties & masterclasses!</p>
        </div>
      </section>
    );
  }

  const eventDate = new Date(featuredEvent.eventDate);
  const formatDate = (date: Date) => {
    const day = date.getDate();
    const month = date.toLocaleDateString('en-US', { month: 'short' });
    return { day, month };
  };
  const { day, month } = formatDate(eventDate);

  return (
    <section className="px-4 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-900">Upcoming Events</h2>
        <Link href="/events">
          <span className="text-brand-red text-sm font-medium flex items-center gap-1">
            See all <ChevronRight className="w-4 h-4" />
          </span>
        </Link>
      </div>
      
      <Link href={`/events/${featuredEvent.id}`}>
        <div className="relative rounded-2xl overflow-hidden bg-gray-900 group cursor-pointer">
          <div className="aspect-[16/9] relative">
            {featuredEvent.coverImage ? (
              <img 
                src={featuredEvent.coverImage} 
                alt={featuredEvent.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-brand-red to-orange-600 flex items-center justify-center">
                <Calendar className="w-16 h-16 text-white/30" />
              </div>
            )}
            
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            
            <div className="absolute top-3 left-3 bg-white rounded-lg px-3 py-2 text-center shadow-lg">
              <p className="text-brand-red font-bold text-lg leading-none">{day}</p>
              <p className="text-gray-600 text-xs uppercase">{month}</p>
            </div>
            
            {featuredEvent.isFeatured && (
              <div className="absolute top-3 right-3 bg-yellow-500 text-black px-2 py-1 rounded-lg text-xs font-bold flex items-center gap-1">
                <Star className="w-3 h-3" /> Featured
              </div>
            )}
            
            <div className="absolute bottom-0 left-0 right-0 p-4">
              <h3 className="text-white font-bold text-lg mb-1">{featuredEvent.title}</h3>
              {featuredEvent.city && (
                <div className="flex items-center gap-1 text-white/80 text-sm">
                  <MapPin className="w-3 h-3" />
                  {featuredEvent.city}{featuredEvent.country && `, ${featuredEvent.country}`}
                </div>
              )}
              <div className="flex items-center gap-2 mt-2">
                <span className="text-white/70 text-sm">{featuredEvent.currentGuests} going</span>
                <span className="text-brand-red bg-white/20 backdrop-blur-sm px-2 py-1 rounded-full text-xs font-medium">
                  {featuredEvent.eventType === 'masterclass' ? 'Masterclass' : featuredEvent.eventType === 'tasting' ? 'Tasting' : 'Party'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Link>
      
      {events && events.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
          {events.slice(1, 4).map(event => (
            <Link key={event.id} href={`/events/${event.id}`}>
              <div className="flex-shrink-0 w-36 bg-gray-100 rounded-xl overflow-hidden">
                <div className="aspect-square relative">
                  {event.coverImage ? (
                    <img loading="lazy" src={event.coverImage} alt={event.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gray-300 flex items-center justify-center">
                      <Calendar className="w-8 h-8 text-gray-400" />
                    </div>
                  )}
                </div>
                <div className="p-2">
                  <p className="font-medium text-gray-900 text-xs truncate">{event.title}</p>
                  <p className="text-gray-500 text-[10px]">
                    {new Date(event.eventDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

function MobileHome() {
  const { isApp } = usePlatform();
  const { userId } = useAppUser();

  return (
    <MobileLayout>
      <main className="pb-20 bg-white">
        {isApp && (
          <section className="px-4 pt-4 pb-2">
            <GamificationHeader userId={userId || 0} />
          </section>
        )}

        <FeaturedTequilasScroll />
        
        {isApp && <LiveStreamsSection userTier="free" />}
        
        <MasterclassSection />

        <AdBanner />
        
        {isApp && <ForYouSection />}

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
                  <h3 className="text-xl font-bold">Join the Club</h3>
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

        <RecentlyViewedSection />

        {isApp && <UpcomingEventsSection />}
      </main>
    </MobileLayout>
  );
}

export default function Home() {
  const { isWeb } = usePlatform();

  useEffect(() => {
    document.title = "Tequila High Club — Discover, Collect & Connect";
    const metaDesc = document.querySelector('meta[name="description"]') || document.createElement('meta');
    metaDesc.setAttribute('name', 'description');
    metaDesc.setAttribute('content', 'Your premium tequila database. Discover 9,000+ authentic tequilas, connect with enthusiasts, and learn from masterclasses. Join the world\'s leading tequila community.');
    if (!document.querySelector('meta[name="description"]')) document.head.appendChild(metaDesc);
    
    const ogTitle = document.querySelector('meta[property="og:title"]') || document.createElement('meta');
    ogTitle.setAttribute('property', 'og:title');
    ogTitle.setAttribute('content', 'Tequila High Club — Discover, Collect & Connect');
    if (!document.querySelector('meta[property="og:title"]')) document.head.appendChild(ogTitle);
    
    const ogDesc = document.querySelector('meta[property="og:description"]') || document.createElement('meta');
    ogDesc.setAttribute('property', 'og:description');
    ogDesc.setAttribute('content', 'Your premium tequila database. 9,000+ authentic tequilas, masterclasses, and a thriving community.');
    if (!document.querySelector('meta[property="og:description"]')) document.head.appendChild(ogDesc);
  }, []);

  if (isWeb) {
    return <DesktopHome />;
  }

  return <MobileHome />;
}
