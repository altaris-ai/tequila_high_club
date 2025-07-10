import MobileLayout from "@/components/mobile-layout";
import { MapPin, Wine, ChevronLeft, Award, Star, Heart, Share2, Navigation, Calendar, Users, Building2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useRoute } from "wouter";
import type { Brand, Distillery } from "@shared/schema";
import { useState } from "react";
import { cn } from "@/lib/utils";

export default function NomDetailEpic() {
  const [match, params] = useRoute("/nom/:nom");
  const nom = params?.nom;
  const [activeTab, setActiveTab] = useState<"brands" | "equipment" | "activity">("brands");
  const [isFavorited, setIsFavorited] = useState(false);

  const { data: distillery, isLoading: isLoadingDistillery } = useQuery<Distillery>({
    queryKey: [`/api/distilleries/nom/${nom}`],
    enabled: !!nom,
  });

  const { data: brands, isLoading: isLoadingBrands } = useQuery<Brand[]>({
    queryKey: [`/api/distilleries/${distillery?.id}/brands`],
    enabled: !!distillery?.id,
  });

  const isLoading = isLoadingDistillery || isLoadingBrands;

  // Gallery images based on NOM (using sample images)
  const galleryImages = [
    "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800", // Distillery exterior
    "https://images.unsplash.com/photo-1523371054106-bbf80586c38c?w=800", // Barrels
    "https://images.unsplash.com/photo-1516535794938-6063c0c1c612?w=800", // Agave field
    "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=800", // Production equipment
  ];

  // For NOM 1570, use specific ranking
  const ranking = nom === "1570" ? 50 : distillery?.ranking;

  if (isLoading) {
    return (
      <MobileLayout>
        <div className="animate-pulse">
          <div className="h-64 bg-gray-200"></div>
          <div className="px-4 py-6 space-y-4">
            <div className="h-8 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
        </div>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout hideHeader hideNav>
      {/* Hero Gallery */}
      <div className="relative h-64 overflow-hidden">
        <div className="flex h-full snap-x snap-mandatory overflow-x-auto scrollbar-hide">
          {galleryImages.map((image, index) => (
            <div key={index} className="min-w-full h-full snap-center">
              <img 
                src={image} 
                alt={`${distillery?.name || 'Distillery'} photo ${index + 1}`}
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
        
        {/* Overlay Controls */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/50 pointer-events-none"></div>
        
        {/* Top Bar */}
        <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between">
          <Link href="/nom-lookup">
            <button className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-colors">
              <ChevronLeft className="w-5 h-5" />
            </button>
          </Link>
          <div className="flex space-x-2">
            <button 
              onClick={() => setIsFavorited(!isFavorited)}
              className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-colors"
            >
              <Heart className={cn("w-5 h-5", isFavorited && "fill-brand-red text-brand-red")} />
            </button>
            <button className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-colors">
              <Share2 className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Bottom Info Overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="bg-white rounded-lg p-3">
                  <div className="text-xs font-bold text-gray-600">NOM</div>
                  <div className="text-lg font-bold text-gray-900">{nom}</div>
                </div>
                <div className="text-white">
                  <h1 className="text-xl font-bold line-clamp-1">{distillery?.name}</h1>
                  <div className="flex items-center space-x-2 text-sm">
                    <MapPin className="w-3 h-3" />
                    <span>{nom === "1570" ? "Atotonilco el Alto, Jalisco" : distillery?.region || "Jalisco"}</span>
                  </div>
                </div>
              </div>
              {ranking && (
                <div className="text-right text-white">
                  <div className="text-2xl font-bold">#{ranking}</div>
                  <div className="text-xs">of 139</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-4 px-4 py-4">
        <div className="bg-gray-50 rounded-xl p-3 text-center">
          <Building2 className="w-5 h-5 text-brand-red mx-auto mb-1" />
          <div className="text-lg font-bold text-gray-900">{distillery?.activeBrands || 0}</div>
          <div className="text-xs text-gray-600">Brands</div>
        </div>
        <div className="bg-gray-50 rounded-xl p-3 text-center">
          <Heart className="w-5 h-5 text-brand-red mx-auto mb-1" />
          <div className="text-lg font-bold text-gray-900">36</div>
          <div className="text-xs text-gray-600">Favorites</div>
        </div>
        <div className="bg-gray-50 rounded-xl p-3 text-center">
          <Users className="w-5 h-5 text-brand-red mx-auto mb-1" />
          <div className="text-lg font-bold text-gray-900">22</div>
          <div className="text-xs text-gray-600">Reviews</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="sticky top-0 bg-white border-b border-gray-200 z-10">
        <div className="flex">
          <button
            onClick={() => setActiveTab("brands")}
            className={cn(
              "flex-1 py-4 text-sm font-medium transition-colors relative",
              activeTab === "brands" 
                ? "text-brand-red" 
                : "text-gray-500 hover:text-gray-700"
            )}
          >
            Brands
            {activeTab === "brands" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-red"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab("equipment")}
            className={cn(
              "flex-1 py-4 text-sm font-medium transition-colors relative",
              activeTab === "equipment" 
                ? "text-brand-red" 
                : "text-gray-500 hover:text-gray-700"
            )}
          >
            Equipment
            {activeTab === "equipment" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-red"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab("activity")}
            className={cn(
              "flex-1 py-4 text-sm font-medium transition-colors relative",
              activeTab === "activity" 
                ? "text-brand-red" 
                : "text-gray-500 hover:text-gray-700"
            )}
          >
            Activity
            {activeTab === "activity" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-red"></div>
            )}
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="pb-20">
        {activeTab === "brands" && (
          <div className="px-4 py-6">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">
              Currently in Production ({brands?.length || 0})
            </h3>
            
            {brands && brands.length > 0 ? (
              <div className="space-y-3">
                {brands.map((brand) => (
                  <Link key={brand.id} href={`/brand/${brand.id}`}>
                    <div className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all border border-gray-100">
                      <div className="flex items-center space-x-4">
                        <img 
                          src={brand.imageUrl || "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=100&h=100"}
                          alt={brand.name}
                          className="w-16 h-16 object-cover rounded-lg"
                        />
                        <div className="flex-1">
                          <h3 className="font-bold text-gray-900">{brand.name}</h3>
                          <p className="text-sm text-gray-500 line-clamp-1">{brand.description}</p>
                        </div>
                        <Award className="w-5 h-5 text-brand-red" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="bg-gray-50 rounded-xl p-8 text-center">
                <Wine className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600 font-medium">No brands catalogued yet</p>
                <p className="text-sm text-gray-500 mt-1">Check back soon for updates</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "equipment" && (
          <div className="px-4 py-6 space-y-6">
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <h3 className="font-bold text-gray-900 mb-4 flex items-center">
                <div className="w-8 h-8 bg-brand-red/10 rounded-lg flex items-center justify-center mr-3">
                  <div className="w-4 h-4 bg-brand-red rounded-full"></div>
                </div>
                Production Equipment
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <div className="text-sm text-gray-600">Cooking</div>
                  <div className="text-sm font-medium text-right text-gray-900 max-w-[60%]">
                    Stone/Brick Ovens<br/>Autoclave (high pressure)
                  </div>
                </div>
                <div className="flex justify-between items-start">
                  <div className="text-sm text-gray-600">Extraction</div>
                  <div className="text-sm font-medium text-right text-gray-900">Roller Mill</div>
                </div>
                <div className="flex justify-between items-start">
                  <div className="text-sm text-gray-600">Fermentation</div>
                  <div className="text-sm font-medium text-right text-gray-900 max-w-[60%]">
                    Stainless steel tanks<br/>100% agave<br/>Open-air fermentation<br/>Fermentation without fibers
                  </div>
                </div>
                <div className="flex justify-between items-start">
                  <div className="text-sm text-gray-600">Still Type</div>
                  <div className="text-sm font-medium text-right text-gray-900">
                    Stainless Pot w/Copper Coil
                  </div>
                </div>
                <div className="flex justify-between items-start">
                  <div className="text-sm text-gray-600">Aging</div>
                  <div className="text-sm font-medium text-right text-gray-900 max-w-[60%]">
                    French Oak barrels<br/>American White Oak barrels<br/>Used barrels<br/>Bourbon barrels
                  </div>
                </div>
                <div className="flex justify-between items-start">
                  <div className="text-sm text-gray-600">Water Source</div>
                  <div className="text-sm font-medium text-right text-gray-900">Deep well water</div>
                </div>
              </div>
            </div>

            {/* Additional Info */}
            <div className="bg-gradient-to-br from-brand-red/5 to-orange-50 rounded-xl p-5 border border-brand-red/10">
              <h3 className="font-bold text-gray-900 mb-3">Distillery Services</h3>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Private Labels</span>
                  <span className="text-sm font-medium text-brand-red">
                    {nom === "1570" ? "Open to contracts" : "Contact for info"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Tours</span>
                  <span className="text-sm font-medium text-gray-900">
                    {nom === "1570" ? "No" : "Contact for info"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "activity" && (
          <div className="px-4 py-6 space-y-4">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">
              Recent Activity
            </h3>
            
            {/* Sample Reviews */}
            <div className="space-y-4">
              <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <img 
                      src="https://i.pravatar.cc/40?img=1" 
                      alt="Scott"
                      className="w-10 h-10 rounded-full"
                    />
                    <div>
                      <div className="font-bold text-sm text-gray-900">Scott Balderas</div>
                      <div className="text-xs text-gray-500">84 Reviews • 1m</div>
                    </div>
                  </div>
                  <div className="bg-blue-500 text-white text-lg font-bold rounded-lg px-3 py-1">
                    83
                  </div>
                </div>
                <div className="text-sm text-gray-700 mb-2">
                  Reviewed <span className="font-medium">3 Amigos Extra Añejo</span>
                </div>
                <div className="flex items-center space-x-2 mb-3">
                  <img 
                    src="https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=60&h=60" 
                    alt="3 Amigos"
                    className="w-12 h-12 rounded object-cover"
                  />
                  <div className="text-xs text-gray-600">NOM {nom}</div>
                </div>
                <div className="flex items-center space-x-4 text-xs text-gray-500">
                  <button className="flex items-center space-x-1 hover:text-brand-red">
                    <Heart className="w-3 h-3" />
                    <span>Like</span>
                  </button>
                  <button className="flex items-center space-x-1 hover:text-brand-red">
                    <Share2 className="w-3 h-3" />
                    <span>Share</span>
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <img 
                      src="https://i.pravatar.cc/40?img=5" 
                      alt="Lauren"
                      className="w-10 h-10 rounded-full"
                    />
                    <div>
                      <div className="font-bold text-sm text-gray-900">Lauren @loveintequila</div>
                      <div className="text-xs text-gray-500">384 Reviews • Panel Member • 2m</div>
                    </div>
                  </div>
                  <div className="bg-green-500 text-white text-lg font-bold rounded-lg px-3 py-1">
                    69
                  </div>
                </div>
                <div className="text-sm text-gray-700 mb-2">
                  Reviewed <span className="font-medium">3 Amigos Reposado</span>
                </div>
                <p className="text-sm text-gray-600 mb-3">
                  Aroma: yeasty, vanilla, subtle bubblegum.<br/>
                  Fl: alcohol burn that lingers, not much flavor going on, barely any agave-<br/>
                  Finish: short
                </p>
                <div className="flex items-center space-x-4 text-xs text-gray-500">
                  <button className="flex items-center space-x-1 hover:text-brand-red">
                    <Heart className="w-3 h-3" />
                    <span>Like</span>
                  </button>
                  <button className="flex items-center space-x-1 hover:text-brand-red">
                    <Share2 className="w-3 h-3" />
                    <span>Share</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Load More */}
            <button className="w-full py-3 bg-gray-50 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
              Load More Reviews
            </button>
          </div>
        )}
      </div>

      {/* Map Section - Part of page flow */}
      <div className="bg-white border-t border-gray-200 p-4 mt-6">
        <h3 className="font-bold text-gray-900 mb-3">Location</h3>
        <div className="bg-gray-100 rounded-xl h-48 relative overflow-hidden">
          <img 
            src={`https://api.mapbox.com/styles/v1/mapbox/streets-v11/static/pin-l-marker+e2664b(${nom === "1570" ? -102.737 : -103.25},${nom === "1570" ? 20.906 : 20.659})/auto/400x200@2x?access_token=pk.eyJ1IjoibWFwYm94IiwiYSI6ImNpejY4NXVycTA2emYycXBndHRqcmZ3N3gifQ.rJcFIG214AriISLbB6B5aw`}
            alt="Map"
            className="w-full h-full object-cover"
          />
          <button className="absolute top-2 right-2 p-2 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow">
            <Navigation className="w-4 h-4 text-brand-red" />
          </button>
        </div>
      </div>
      
      {/* Bottom padding for navigation */}
      <div className="h-20" />
    </MobileLayout>
  );
}