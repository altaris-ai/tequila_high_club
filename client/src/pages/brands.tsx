import MobileLayout from "@/components/mobile-layout";
import { Search, MapPin, Award, ChevronLeft, Filter, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { useState, useEffect } from "react";
import type { Brand, Tequila } from "@shared/schema";
import { queryClient } from "@/lib/queryClient";
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";

export default function Brands() {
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

  const { data: brands, isLoading, isError, refetch: refetchBrands } = useQuery<Brand[]>({
    queryKey: ["/api/brands"],
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const { data: tequilas, refetch: refetchTequilas } = useQuery<Tequila[]>({
    queryKey: ["/api/tequilas"],
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const [, setLocation] = useLocation();

  // Filter brands based on search and filters
  const filteredBrands = brands?.filter(brand => {
    // Search filter
    const matchesSearch = brand.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         brand.region.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Type filter - check if brand has tequilas of selected type
    const matchesType = !selectedFilters.type || 
      tequilas?.some(t => t.brandId === brand.id && t.type === selectedFilters.type);
                         
    // Region filter
    const matchesRegion = !selectedFilters.region || 
      brand.region.toLowerCase().includes(selectedFilters.region.toLowerCase());

    // Panel Rating filter - check if brand has tequilas with rating >= selected rating
    const matchesPanelRating = !selectedFilters.panelRating ||
      tequilas?.some(t => t.brandId === brand.id && (t.panelRating || 0) >= selectedFilters.panelRating!);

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

  if (isLoading) return <MobileLayout><ContentSkeleton variant="card" count={4} /></MobileLayout>;
  if (isError) return <MobileLayout><ErrorState onRetry={() => refetchBrands()} /></MobileLayout>;

  return (
    <MobileLayout>
      <main className="pb-20 bg-white min-h-screen">
        {/* Header */}
        <section className="px-4 py-4 border-b border-gray-100">
          <div className="flex items-center space-x-4">
            <button 
              onClick={() => setLocation("/discover")}
              className="p-2 -ml-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-xl font-bold text-gray-900">All Brands</h1>
          </div>
        </section>

        {/* Search and Filter */}
        <section className="px-4 py-4">
          <div className="flex items-center space-x-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search brands..."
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
              <span className="text-sm text-gray-600">Filters:</span>
              {selectedFilters.type && (
                <div className="flex items-center space-x-1 bg-brand-red text-white px-3 py-1 rounded-full text-xs">
                  <span>{selectedFilters.type}</span>
                  <button 
                    onClick={() => setSelectedFilters(prev => ({ ...prev, type: undefined }))}
                    className="hover:bg-red-600 rounded-full p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              {selectedFilters.region && (
                <div className="flex items-center space-x-1 bg-brand-red text-white px-3 py-1 rounded-full text-xs">
                  <span>{selectedFilters.region}</span>
                  <button 
                    onClick={() => setSelectedFilters(prev => ({ ...prev, region: undefined }))}
                    className="hover:bg-red-600 rounded-full p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              {selectedFilters.panelRating && (
                <div className="flex items-center space-x-1 bg-brand-red text-white px-3 py-1 rounded-full text-xs">
                  <span>{selectedFilters.panelRating}+ Rating</span>
                  <button 
                    onClick={() => setSelectedFilters(prev => ({ ...prev, panelRating: undefined }))}
                    className="hover:bg-red-600 rounded-full p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              {selectedFilters.priceRange && (
                <div className="flex items-center space-x-1 bg-brand-red text-white px-3 py-1 rounded-full text-xs">
                  <span>${selectedFilters.priceRange}+</span>
                  <button 
                    onClick={() => setSelectedFilters(prev => ({ ...prev, priceRange: undefined }))}
                    className="hover:bg-red-600 rounded-full p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              <button 
                onClick={clearFilters}
                className="text-brand-red text-xs hover:underline"
              >
                Clear all
              </button>
            </div>
          )}
        </section>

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
                <Link key={brand.id} href={`/brand/${brand.id}`}>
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
                          <div className="flex items-center space-x-1">
                            <Award className="w-3 h-3" />
                            <span>NOM {brand.nom}</span>
                          </div>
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
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Filter Modal */}
        {showFilter && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end">
            <div className="bg-white w-full rounded-t-2xl p-4 max-h-[75vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">Filter Brands</h3>
                <button 
                  onClick={() => setShowFilter(false)}
                  className="p-1.5 hover:bg-gray-100 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Tequila Type Filter */}
              <div className="mb-4">
                <h4 className="font-semibold text-gray-900 mb-2 text-sm">Tequila Type</h4>
                <div className="flex flex-wrap gap-2">
                  {['Blanco', 'Rosa', 'Reposado', 'Añejo', 'Extra Añejo'].map((type) => (
                    <button
                      key={type}
                      onClick={() => setSelectedFilters(prev => ({ 
                        ...prev, 
                        type: prev.type === type ? undefined : type 
                      }))}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                        selectedFilters.type === type
                          ? 'bg-brand-red text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Panel Rating Filter */}
              <div className="mb-4">
                <h4 className="font-semibold text-gray-900 mb-2 text-sm">Panel Rating</h4>
                <div className="flex flex-wrap gap-2">
                  {[60, 70, 80, 85, 90, 95].map((rating) => (
                    <button
                      key={rating}
                      onClick={() => setSelectedFilters(prev => ({ 
                        ...prev, 
                        panelRating: prev.panelRating === rating ? undefined : rating 
                      }))}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                        selectedFilters.panelRating === rating
                          ? 'bg-brand-red text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {rating}+
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Filter */}
              <div className="mb-4">
                <h4 className="font-semibold text-gray-900 mb-2 text-sm">Price Range</h4>
                <div className="flex flex-wrap gap-2">
                  {[25, 50, 75, 100, 150, 200, 300, 500].map((price) => (
                    <button
                      key={price}
                      onClick={() => setSelectedFilters(prev => ({ 
                        ...prev, 
                        priceRange: prev.priceRange === price ? undefined : price 
                      }))}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                        selectedFilters.priceRange === price
                          ? 'bg-brand-red text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      ${price}+
                    </button>
                  ))}
                </div>
              </div>

              {/* Region Filter */}
              <div className="mb-4">
                <h4 className="font-semibold text-gray-900 mb-2 text-sm">Region</h4>
                <div className="flex flex-wrap gap-2">
                  {['Jalisco', 'Michoacán', 'Nayarit', 'Guanajuato', 'Tamaulipas'].map((region) => (
                    <button
                      key={region}
                      onClick={() => setSelectedFilters(prev => ({ 
                        ...prev, 
                        region: prev.region === region ? undefined : region 
                      }))}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                        selectedFilters.region === region
                          ? 'bg-brand-red text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {region}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3 pt-2">
                <button
                  onClick={clearFilters}
                  className="flex-1 py-2.5 px-4 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
                >
                  Clear All
                </button>
                <button
                  onClick={() => setShowFilter(false)}
                  className="flex-1 py-2.5 px-4 bg-brand-red text-white rounded-lg text-sm font-medium hover:bg-red-600 transition-colors"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </MobileLayout>
  );
}