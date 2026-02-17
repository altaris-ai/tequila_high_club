import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, TrendingUp, MapPin, Hash, Flame, Users, Star, ChevronRight, Heart, Loader2, Navigation, ArrowLeft, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useLocation } from "wouter";
import { hapticFeedback } from "@/lib/haptics";
import { useToast } from "@/hooks/use-toast";
import MobileLayout from "@/components/mobile-layout";

type ExploreTab = 'trending' | 'near_you' | 'following' | 'categories';

interface TrendingPost {
  id: number;
  userId: number;
  content: string;
  imageUrl: string | null;
  likes: number;
  comments: number;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  musicTrack: string | null;
  tags: string[] | null;
  createdAt: string;
  user?: {
    username: string;
    avatar: string;
  };
}

interface TrendingTequila {
  id: number;
  name: string;
  brand: string;
  type: string;
  rating: number;
  imageUrl: string;
  reviewCount: number;
}

export default function ExplorePage() {
  const [activeTab, setActiveTab] = useState<ExploreTab>('trending');
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number; name: string } | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const { toast } = useToast();

  const { data: trendingPosts = [], isLoading: isLoadingPosts, isError: isErrorPosts } = useQuery<TrendingPost[]>({
    queryKey: ["/api/community/posts/trending"],
    queryFn: async () => {
      const res = await fetch("/api/community/posts?sortBy=trending&limit=20");
      const data = await res.json();
      return data.posts || [];
    },
  });

  const { data: trendingTequilas = [], isLoading: isLoadingTequilas, isError: isErrorTequilas } = useQuery<TrendingTequila[]>({
    queryKey: ["/api/tequilas/trending"],
    queryFn: async () => {
      const res = await fetch("/api/tequilas?sort=rating&limit=10");
      return res.json();
    },
  });

  const { data: trendingTags = [], isLoading: isLoadingTags, isError: isErrorTags } = useQuery<string[]>({
    queryKey: ["/api/tags/trending"],
  });

  const categories = [
    { id: 'blanco', name: 'Blanco', icon: '🥃', color: 'from-gray-100 to-gray-200' },
    { id: 'reposado', name: 'Reposado', icon: '🍯', color: 'from-amber-100 to-amber-200' },
    { id: 'anejo', name: 'Añejo', icon: '🥂', color: 'from-orange-100 to-orange-200' },
    { id: 'extra_anejo', name: 'Extra Añejo', icon: '👑', color: 'from-yellow-100 to-yellow-200' },
    { id: 'cristalino', name: 'Cristalino', icon: '💎', color: 'from-blue-100 to-blue-200' },
    { id: 'mezcal', name: 'Mezcal', icon: '🌵', color: 'from-green-100 to-green-200' },
  ];

  const tabs: { id: ExploreTab; label: string; icon: any }[] = [
    { id: 'trending', label: 'Trending', icon: TrendingUp },
    { id: 'near_you', label: 'Near You', icon: MapPin },
    { id: 'following', label: 'Following', icon: Users },
    { id: 'categories', label: 'Categories', icon: Hash },
  ];

  const filteredPosts = searchQuery 
    ? trendingPosts.filter(post => 
        post.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : trendingPosts;

  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const nearbyPosts = userLocation 
    ? trendingPosts
        .filter(post => post.latitude && post.longitude)
        .map(post => ({
          ...post,
          distance: calculateDistance(userLocation.lat, userLocation.lng, post.latitude!, post.longitude!)
        }))
        .filter(post => post.distance <= 50)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 20)
    : [];

  const getCurrentLocation = async () => {
    if (!navigator.geolocation) {
      toast({ title: "Geolocation not supported", variant: "destructive" });
      return;
    }
    
    setIsGettingLocation(true);
    hapticFeedback('light');
    
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        });
      });
      
      const { latitude, longitude } = position.coords;
      
      let locationName = 'Your location';
      try {
        const res = await fetch(`/api/locations/reverse?lat=${latitude}&lng=${longitude}`);
        if (res.ok) {
          const data = await res.json();
          locationName = data.location || 'Your location';
        }
      } catch {
        // Use default location name
      }
      
      setUserLocation({
        lat: latitude,
        lng: longitude,
        name: locationName,
      });
      
      hapticFeedback('medium');
      toast({ title: "Location enabled", description: `Found: ${locationName}` });
    } catch (error) {
      console.error("Geolocation error:", error);
      toast({ 
        title: "Location access denied", 
        description: "Please enable location in your browser settings.",
        variant: "destructive" 
      });
    } finally {
      setIsGettingLocation(false);
    }
  };

  const [, setLocation] = useLocation();

  return (
    <MobileLayout>
      <div className="min-h-screen bg-white dark:bg-gray-900 pb-20">
        {/* Header with back button */}
        <div className="sticky top-0 z-40 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center px-4 py-3">
            <button 
              onClick={() => setLocation('/club')}
              className="p-2 -ml-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-900 dark:text-white" />
            </button>
            <h1 className="flex-1 text-center text-lg font-semibold text-gray-900 dark:text-white">Explore</h1>
            <div className="w-9" /> {/* Spacer for centering */}
          </div>
        </div>

        <div className="sticky top-[57px] z-30 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
          <div className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search tequilas, posts, tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-100 dark:bg-gray-800 rounded-xl pl-10 pr-4 py-3 text-gray-900 dark:text-white placeholder:text-gray-500"
              />
            </div>
          </div>

          <div className="flex px-4 gap-2 pb-3 overflow-x-auto scrollbar-hide">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); hapticFeedback('light'); }}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                activeTab === tab.id
                  ? 'bg-[#e05841] text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'trending' && (
          <motion.div
            key="trending"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="p-4 space-y-6"
          >
            {isErrorTequilas || isErrorPosts || isErrorTags ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Something went wrong</h2>
                  <p className="text-gray-500 dark:text-gray-400 text-sm">Please try again later</p>
                </div>
              </div>
            ) : (
              <>
                <section>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                      <Flame className="w-5 h-5 text-[#e05841]" />
                      Hot Tequilas This Week
                    </h2>
                    <Link href="/tequilas" className="text-[#e05841] text-sm">See all</Link>
                  </div>
                  {isLoadingTequilas ? (
                    <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
                      {[...Array(6)].map((_, idx) => (
                        <div key={idx} className="flex-shrink-0 w-32 bg-gray-100 dark:bg-gray-800 rounded-xl p-3 animate-pulse" />
                      ))}
                    </div>
                  ) : (
                    <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
                      {trendingTequilas.slice(0, 6).map((tequila, idx) => (
                        <Link key={tequila.id} href={`/tequila/${tequila.id}`}>
                          <motion.div 
                            className="flex-shrink-0 w-32 bg-gray-50 dark:bg-gray-800 rounded-xl p-3 relative"
                            whileTap={{ scale: 0.95 }}
                          >
                            {idx < 3 && (
                              <div className="absolute -top-2 -left-2 w-6 h-6 bg-[#e05841] rounded-full flex items-center justify-center text-white text-xs font-bold">
                                {idx + 1}
                              </div>
                            )}
                            <div className="w-20 h-24 mx-auto mb-2">
                              <img 
                                src={tequila.imageUrl || "https://images.unsplash.com/photo-1546171753-97d7676e4602?w=200"} 
                                alt={tequila.name}
                                className="w-full h-full object-contain"
                              />
                            </div>
                            <p className="text-xs font-medium text-gray-900 dark:text-white truncate">{tequila.name}</p>
                            <p className="text-xs text-gray-500 truncate">{tequila.brand}</p>
                            <div className="flex items-center gap-1 mt-1">
                              <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                              <span className="text-xs text-gray-600 dark:text-gray-400">{tequila.rating?.toFixed(1) || '4.5'}</span>
                            </div>
                          </motion.div>
                        </Link>
                      ))}
                    </div>
                  )}
                </section>

                <section>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                      <Hash className="w-5 h-5 text-[#e05841]" />
                      Trending Tags
                    </h2>
                  </div>
                  {isLoadingTags ? (
                    <div className="flex flex-wrap gap-2">
                      {[...Array(5)].map((_, idx) => (
                        <div key={idx} className="h-9 w-24 bg-gray-100 dark:bg-gray-800 rounded-full animate-pulse" />
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {trendingTags.map((tag) => (
                        <button
                          key={tag}
                          onClick={() => setSearchQuery(`#${tag}`)}
                          className="bg-[#e05841]/10 text-[#e05841] px-4 py-2 rounded-full text-sm font-medium hover:bg-[#e05841]/20 transition-colors"
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  )}
                </section>

                <section>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-[#e05841]" />
                      Trending Posts
                    </h2>
                  </div>
                  {isLoadingPosts ? (
                    <div className="grid grid-cols-2 gap-3">
                      {[...Array(8)].map((_, idx) => (
                        <div key={idx} className="aspect-square rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" />
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      {filteredPosts.slice(0, 8).map((post) => (
                        <motion.div
                          key={post.id}
                          className="relative aspect-square rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800"
                          whileTap={{ scale: 0.98 }}
                        >
                          {post.imageUrl ? (
                            <img loading="lazy" src={post.imageUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center p-4">
                              <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-4">{post.content}</p>
                            </div>
                          )}
                          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-3">
                            <div className="flex items-center gap-2 text-white text-xs">
                              <Heart className="w-4 h-4 fill-white" />
                              <span>{post.likes}</span>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}
          </motion.div>
        )}

        {activeTab === 'near_you' && (
          <motion.div
            key="near_you"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="p-4"
          >
            {!userLocation ? (
              <div className="text-center py-12">
                <MapPin className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Enable Location</h3>
                <p className="text-gray-500 mb-4">See posts and tequilas near you</p>
                <button 
                  onClick={getCurrentLocation}
                  disabled={isGettingLocation}
                  className="bg-[#e05841] text-white px-6 py-3 rounded-xl font-medium flex items-center gap-2 mx-auto disabled:opacity-50"
                >
                  {isGettingLocation ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Getting Location...
                    </>
                  ) : (
                    <>
                      <Navigation className="w-5 h-5" />
                      Enable Location
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-[#e05841]" />
                    <span className="text-gray-900 dark:text-white font-medium">{userLocation.name}</span>
                  </div>
                  <button 
                    onClick={getCurrentLocation}
                    disabled={isGettingLocation}
                    className="text-[#e05841] text-sm"
                  >
                    {isGettingLocation ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Update'}
                  </button>
                </div>
                
                {nearbyPosts.length > 0 ? (
                  <div className="grid grid-cols-2 gap-3">
                    {nearbyPosts.map((post) => (
                      <motion.div
                        key={post.id}
                        className="relative aspect-square rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800"
                        whileTap={{ scale: 0.98 }}
                      >
                        {post.imageUrl ? (
                          <img loading="lazy" src={post.imageUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center p-4">
                            <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-4">{post.content}</p>
                          </div>
                        )}
                        <div className="absolute bottom-2 left-2 right-2">
                          <div className="bg-black/60 backdrop-blur-sm rounded-lg px-2 py-1 flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1 min-w-0">
                              <MapPin className="w-3 h-3 text-white flex-shrink-0" />
                              <span className="text-white text-xs truncate">{post.location || 'Nearby'}</span>
                            </div>
                            {'distance' in post && (
                              <span className="text-white/80 text-xs flex-shrink-0">{(post as any).distance.toFixed(1)} km</span>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-500">No posts with locations found nearby</p>
                    <p className="text-gray-400 text-sm mt-1">Be the first to share from your location!</p>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'following' && (
          <motion.div
            key="following"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="p-4"
          >
            <div className="text-center py-12">
              <Users className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Follow More People</h3>
              <p className="text-gray-500 mb-4">Discover content from people you follow</p>
              <Link href="/club" className="bg-[#e05841] text-white px-6 py-3 rounded-xl font-medium inline-block">
                Find People
              </Link>
            </div>
          </motion.div>
        )}

        {activeTab === 'categories' && (
          <motion.div
            key="categories"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="p-4"
          >
            <div className="grid grid-cols-2 gap-4">
              {categories.map((category) => (
                <Link key={category.id} href={`/tequilas?type=${category.id}`}>
                  <motion.div
                    className={`bg-gradient-to-br ${category.color} rounded-2xl p-6 flex flex-col items-center justify-center aspect-square`}
                    whileTap={{ scale: 0.95 }}
                  >
                    <span className="text-5xl mb-3">{category.icon}</span>
                    <p className="font-semibold text-gray-900">{category.name}</p>
                    <ChevronRight className="w-5 h-5 text-gray-400 mt-2" />
                  </motion.div>
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </MobileLayout>
  );
}
