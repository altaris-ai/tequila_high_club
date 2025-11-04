import MobileLayout from "@/components/mobile-layout";
import { Search, MapPin, Award, Filter, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { useState, useEffect } from "react";
import type { Brand, Tequila } from "@shared/schema";
import { queryClient } from "@/lib/queryClient";

export default function Discover() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState<{
    type?: string;
    priceRange?: number;
    region?: string;
    panelRating?: number;
  }>({});

  // Force refetch on mount to get fresh data
  useEffect(() => {
    queryClient.invalidateQueries({ queryKey: ["/api/brands"] });
    queryClient.invalidateQueries({ queryKey: ["/api/tequilas"] });
  }, []);

  const { data: brands, isLoading, refetch: refetchBrands } = useQuery<Brand[]>({
    queryKey: ["/api/brands"],
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const { data: tequilas, refetch: refetchTequilas } = useQuery<Tequila[]>({
    queryKey: ["/api/tequilas"],
    staleTime: 0,
    refetchOnMount: 'always',
  });

  // Filter brands based on search and filters
  const filteredBrands = brands?.filter(brand => {
    // Search filter - includes brand name, region, and NOM
    const matchesSearch = brand.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         brand.region.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         brand.nom.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Type filter - check if brand has tequilas of selected type
    const matchesType = !selectedFilters.type || 
      tequilas?.some(t => t.brandId === brand.id && t.type === selectedFilters.type);
                         
    // Region filter
    const matchesRegion = !selectedFilters.region || 
      brand.region.toLowerCase().includes(selectedFilters.region.toLowerCase());
    
    // Panel rating filter - check if brand has tequilas with rating >= selected
    const matchesPanelRating = !selectedFilters.panelRating ||
      tequilas?.some(t => {
        if (t.brandId !== brand.id) return false;
        return (t.panelRating || t.rating) >= selectedFilters.panelRating!;
      });
    
    // Price filter - check if brand has tequilas in the price range
    const matchesPriceRange = !selectedFilters.priceRange ||
      tequilas?.some(t => {
        if (t.brandId !== brand.id) return false;
        // Extract price from priceRange string (assuming format like "$25-50" or "$100+")
        const priceStr = t.priceRange || "";
        const minPrice = parseInt(priceStr.replace(/[^0-9]/g, '')) || 0;
        return minPrice >= selectedFilters.priceRange!;
      });
      
    return matchesSearch && matchesType && matchesRegion && matchesPanelRating && matchesPriceRange;
  }) || [];

  const handleFilterApply = (filters: typeof selectedFilters) => {
    setSelectedFilters(filters);
    setShowFilter(false);
  };

  const clearFilters = () => {
    setSelectedFilters({});
  };

  const hasActiveFilters = Object.values(selectedFilters).some(Boolean);

  return (
    <MobileLayout>
      <main className="pb-20 bg-white min-h-screen">
        {/* Header */}
        <section className="px-4 py-4 border-b border-gray-100">
          <h1 className="text-xl font-bold text-gray-900">All Brands</h1>
        </section>

        {/* Search and Filter */}
        <section className="px-4 py-4">
          <div className="flex items-center space-x-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search brands or NOM..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-gray-50 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/20"
              />
            </div>
            <button 
              onClick={() => setShowFilter(!showFilter)}
              className={`p-3 rounded-full transition-colors ${showFilter ? 'bg-brand-red text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
            >
              <Filter className="w-4 h-4" />
            </button>
          </div>

          {/* Active Filters */}
          {hasActiveFilters && (
            <div className="flex items-center space-x-2 mt-3">
              <span className="text-sm text-gray-500">Filters:</span>
              <div className="flex flex-wrap gap-2">
                {Object.entries(selectedFilters).map(([key, value]) => {
                  if (!value) return null;
                  return (
                    <button
                      key={key}
                      onClick={() => setSelectedFilters(prev => ({ ...prev, [key]: undefined }))}
                      className="inline-flex items-center space-x-1 px-2 py-1 bg-brand-red/10 text-brand-red rounded-full text-xs"
                    >
                      <span>{key}: {value}</span>
                      <X className="w-3 h-3" />
                    </button>
                  );
                })}
                <button
                  onClick={clearFilters}
                  className="text-xs text-gray-500 hover:text-gray-700"
                >
                  Clear all
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Filter Panel */}
        {showFilter && (
          <section className="px-4 pb-4">
            <div className="bg-gray-50 rounded-xl p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Filter Brands</h3>
              
              {/* Type Filter */}
              <div className="mb-3">
                <label className="block text-sm font-medium text-gray-700 mb-2">Tequila Type</label>
                <select
                  value={selectedFilters.type || ""}
                  onChange={(e) => setSelectedFilters(prev => ({ ...prev, type: e.target.value || undefined }))}
                  className="w-full p-2 border border-gray-200 rounded-lg text-sm"
                >
                  <option value="">All Types</option>
                  <option value="Blanco">Blanco</option>
                  <option value="Reposado">Reposado</option>
                  <option value="Añejo">Añejo</option>
                  <option value="Extra Añejo">Extra Añejo</option>
                  <option value="Cristalino">Cristalino</option>
                </select>
              </div>

              {/* Region Filter */}
              <div className="mb-3">
                <label className="block text-sm font-medium text-gray-700 mb-2">Region</label>
                <select
                  value={selectedFilters.region || ""}
                  onChange={(e) => setSelectedFilters(prev => ({ ...prev, region: e.target.value || undefined }))}
                  className="w-full p-2 border border-gray-200 rounded-lg text-sm"
                >
                  <option value="">All Regions</option>
                  <option value="Jalisco">Jalisco</option>
                  <option value="Highlands">Highlands</option>
                  <option value="Lowlands">Lowlands</option>
                </select>
              </div>

              {/* Rating Filter */}
              <div className="mb-3">
                <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Rating</label>
                <select
                  value={selectedFilters.panelRating || ""}
                  onChange={(e) => setSelectedFilters(prev => ({ ...prev, panelRating: e.target.value ? Number(e.target.value) : undefined }))}
                  className="w-full p-2 border border-gray-200 rounded-lg text-sm"
                >
                  <option value="">Any Rating</option>
                  <option value="90">90+ (Exceptional)</option>
                  <option value="85">85+ (Excellent)</option>
                  <option value="80">80+ (Very Good)</option>
                  <option value="75">75+ (Good)</option>
                </select>
              </div>

              {/* Price Filter */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Price</label>
                <select
                  value={selectedFilters.priceRange || ""}
                  onChange={(e) => setSelectedFilters(prev => ({ ...prev, priceRange: e.target.value ? Number(e.target.value) : undefined }))}
                  className="w-full p-2 border border-gray-200 rounded-lg text-sm"
                >
                  <option value="">Any Price</option>
                  <option value="25">$25+</option>
                  <option value="50">$50+</option>
                  <option value="100">$100+</option>
                  <option value="200">$200+</option>
                </select>
              </div>

              <button
                onClick={() => setShowFilter(false)}
                className="w-full bg-brand-red text-white py-2 rounded-lg font-medium"
              >
                Apply Filters
              </button>
            </div>
          </section>
        )}

        {/* Brands List */}
        <section className="px-4">
          <div className="mb-4">
            <p className="text-sm text-gray-600">
              {filteredBrands?.length || 0} Premium Tequila Brands
              {hasActiveFilters && ` (filtered from ${brands?.length || 0})`}
            </p>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="bg-white rounded-xl p-4 shadow-sm animate-pulse">
                  <div className="flex items-center space-x-4">
                    <div className="w-20 h-20 bg-gray-200 rounded-lg"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded mb-2 w-32"></div>
                      <div className="h-3 bg-gray-200 rounded w-24 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-48"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredBrands?.map((brand) => (
                <div 
                  key={brand.id} 
                  onClick={() => setLocation(`/brand/${brand.id}`)}
                  className="cursor-pointer"
                >
                  <div className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow border border-gray-100">
                    <div className="flex items-center space-x-4">
                      <img 
                        src={brand.imageUrl || "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100"}
                        alt={brand.name}
                        className="w-20 h-20 object-cover rounded-lg"
                      />
                      <div className="flex-1">
                        <h3 className="font-bold text-gray-900 text-lg mb-1">{brand.name}</h3>
                        <div className="flex items-center space-x-2 text-sm text-gray-600 mb-1">
                          <MapPin className="w-3 h-3" />
                          <span>{brand.region}</span>
                        </div>
                        <div className="flex items-center space-x-4 text-sm text-gray-500">
                          <Link href={`/nom/${brand.nom}`}>
                            <div className="flex items-center space-x-1 hover:text-brand-red transition-colors cursor-pointer" onClick={(e) => e.stopPropagation()}>
                              <Award className="w-3 h-3" />
                              <span>NOM {brand.nom}</span>
                            </div>
                          </Link>
                          <div className="flex items-center space-x-1">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <span>{brand.status}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-gray-900">{brand.likes}</div>
                        <div className="text-xs text-gray-500">Likes</div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </MobileLayout>
  );
}