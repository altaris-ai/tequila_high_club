import MobileLayout from "@/components/mobile-layout";
import DesktopLayout from "@/components/desktop-layout";
import { Search, MapPin, Award, Filter, X, Building2, Wine, Star } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { useState, useEffect } from "react";
import type { Brand, Distillery } from "@shared/schema";
import { usePlatform } from "@/lib/platform";

type ViewMode = "brands" | "distilleries";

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

function DesktopDiscover() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("brands");
  const [selectedFilters, setSelectedFilters] = useState<{
    type?: string;
    priceRange?: number;
    region?: string;
    panelRating?: number;
  }>({});

  const { data: topBrands, isLoading: brandsLoading } = useQuery<Brand[]>({
    queryKey: ["/api/brands/top"],
    enabled: viewMode === "brands" && !searchQuery.trim(),
  });

  const { data: searchedBrands, isLoading: searchBrandsLoading } = useQuery<Brand[]>({
    queryKey: [`/api/brands/search?q=${encodeURIComponent(searchQuery)}`],
    enabled: viewMode === "brands" && !!searchQuery.trim(),
  });

  const { data: distilleries, isLoading: distilleriesLoading } = useQuery<Distillery[]>({
    queryKey: [`/api/distilleries/search?q=${encodeURIComponent(searchQuery)}`],
    enabled: viewMode === "distilleries",
  });

  const brands = searchQuery.trim() ? searchedBrands : topBrands;
  const isLoading = viewMode === "brands" 
    ? (searchQuery.trim() ? searchBrandsLoading : brandsLoading)
    : distilleriesLoading;

  const filteredBrands = brands?.filter(brand => {
    const matchesRegion = !selectedFilters.region || 
      brand.region.toLowerCase().includes(selectedFilters.region.toLowerCase());
    return matchesRegion;
  }) || [];

  const clearFilters = () => {
    setSelectedFilters({});
  };

  const hasActiveFilters = Object.values(selectedFilters).some(Boolean);

  return (
    <DesktopLayout>
      <div className="bg-gray-50 min-h-screen">
        <div className="bg-white border-b border-gray-200">
          <div className="px-6 lg:px-8 py-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Discover Tequila</h1>
            <p className="text-gray-600">Explore 2,000+ authentic tequila brands and distilleries</p>
          </div>
        </div>

        <div className="px-6 lg:px-8 py-8">
          <div className="flex gap-8">
            <aside className="w-72 flex-shrink-0">
              <div className="bg-white rounded-xl border border-gray-200 p-6 sticky top-24">
                <h3 className="font-semibold text-gray-900 mb-4">Browse By</h3>
                
                <div className="space-y-2 mb-6">
                  <button
                    onClick={() => { setViewMode("brands"); setSearchQuery(""); }}
                    data-testid="toggle-brands"
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium text-sm transition-colors ${
                      viewMode === "brands"
                        ? "bg-brand-red text-white"
                        : "bg-gray-50 text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    <Wine className="w-5 h-5" />
                    Brands
                  </button>
                  <button
                    onClick={() => { setViewMode("distilleries"); setSearchQuery(""); }}
                    data-testid="toggle-distilleries"
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium text-sm transition-colors ${
                      viewMode === "distilleries"
                        ? "bg-brand-red text-white"
                        : "bg-gray-50 text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    <Building2 className="w-5 h-5" />
                    Distilleries
                  </button>
                </div>

                {viewMode === "brands" && (
                  <>
                    <div className="border-t border-gray-200 pt-6 mb-6">
                      <h4 className="font-medium text-gray-900 mb-3">Filter by Region</h4>
                      <select
                        value={selectedFilters.region || ""}
                        onChange={(e) => setSelectedFilters(prev => ({ ...prev, region: e.target.value || undefined }))}
                        className="w-full p-3 border border-gray-200 rounded-lg text-sm"
                      >
                        <option value="">All Regions</option>
                        <option value="Jalisco">Jalisco</option>
                        <option value="Los Altos">Los Altos</option>
                        <option value="Los Valles">Los Valles</option>
                        <option value="Guanajuato">Guanajuato</option>
                        <option value="Michoacan">Michoacán</option>
                        <option value="Nayarit">Nayarit</option>
                        <option value="Tamaulipas">Tamaulipas</option>
                      </select>
                    </div>

                    {hasActiveFilters && (
                      <button
                        onClick={clearFilters}
                        className="w-full py-2 text-sm text-brand-red hover:underline"
                      >
                        Clear all filters
                      </button>
                    )}
                  </>
                )}
              </div>
            </aside>

            <div className="flex-1">
              <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder={viewMode === "brands" ? "Search brands or NOM..." : "Search distilleries by NOM or name..."}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    data-testid="input-search"
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 rounded-xl text-base focus:outline-none focus:ring-2 focus:ring-brand-red/20"
                  />
                </div>
              </div>

              <div className="mb-4">
                <p className="text-gray-600">
                  {viewMode === "brands" ? (
                    searchQuery.trim() 
                      ? `${filteredBrands?.length || 0} results for "${searchQuery}"`
                      : `Top ${filteredBrands?.length || 0} Tequila Brands`
                  ) : (
                    searchQuery.trim() 
                      ? `${distilleries?.length || 0} results for "${searchQuery}"`
                      : `${distilleries?.length || 0} Distilleries`
                  )}
                  {hasActiveFilters && ` (filtered)`}
                </p>
              </div>

              {viewMode === "brands" ? (
                isLoading ? (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[...Array(9)].map((_, i) => (
                      <div key={i} className="bg-white rounded-xl p-6 border border-gray-200 animate-pulse">
                        <div className="flex items-center gap-4 mb-4">
                          <div className="w-20 h-20 bg-gray-200 rounded-lg"></div>
                          <div className="flex-1">
                            <div className="h-5 bg-gray-200 rounded mb-2 w-32"></div>
                            <div className="h-4 bg-gray-200 rounded w-24"></div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredBrands?.map((brand) => (
                      <div 
                        key={brand.id} 
                        onClick={() => setLocation(`/brand/${brand.id}`)}
                        className="cursor-pointer"
                        data-testid={`card-brand-${brand.id}`}
                      >
                        <div className="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
                          <div className="flex items-start gap-4 mb-4">
                            <img 
                              src={brand.imageUrl || "/api/placeholder/200/200"}
                              alt={brand.name}
                              className="w-20 h-20 object-cover rounded-lg"
                            />
                            <div className="flex-1">
                              <h3 className="font-bold text-gray-900 text-lg mb-1">{brand.name}</h3>
                              <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                                <MapPin className="w-4 h-4" />
                                <span>{brand.region}</span>
                              </div>
                              <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                brand.status === 'In Production' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                              }`}>
                                {brand.status}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                            <Link href={`/nom/${brand.nom}`}>
                              <div 
                                className="flex items-center gap-1 text-sm text-gray-500 hover:text-brand-red transition-colors" 
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Award className="w-4 h-4" />
                                <span>NOM {brand.nom}</span>
                              </div>
                            </Link>
                            <div className="flex items-center gap-1">
                              <Star className="w-4 h-4 text-amber-500" />
                              <span className="font-semibold text-gray-900">{brand.likes}</span>
                              <span className="text-gray-500 text-sm">likes</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                isLoading ? (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[...Array(9)].map((_, i) => (
                      <div key={i} className="bg-white rounded-xl p-6 border border-gray-200 animate-pulse">
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 bg-gray-200 rounded-lg"></div>
                          <div className="flex-1">
                            <div className="h-4 bg-gray-200 rounded mb-2 w-24"></div>
                            <div className="h-5 bg-gray-200 rounded w-48"></div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {distilleries?.map((distillery) => (
                      <div 
                        key={distillery.id} 
                        onClick={() => setLocation(`/nom/${distillery.nom}`)}
                        className="cursor-pointer"
                        data-testid={`card-distillery-${distillery.id}`}
                      >
                        <div className="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
                          <div className="flex items-start gap-4">
                            <div className="w-16 h-16 bg-brand-red/10 rounded-lg flex items-center justify-center flex-shrink-0">
                              <Building2 className="w-8 h-8 text-brand-red" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-2">
                                <span className="font-bold text-brand-red text-lg">NOM {distillery.nom}</span>
                                <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                                  distillery.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                                }`}>
                                  {distillery.status}
                                </span>
                              </div>
                              <h3 className="font-semibold text-gray-900 mb-2 truncate">{distillery.name}</h3>
                              <div className="flex items-center gap-2 text-sm text-gray-600">
                                <MapPin className="w-4 h-4" />
                                <span className="truncate">{distillery.city}, {distillery.region}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </DesktopLayout>
  );
}

function MobileDiscover() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("brands");
  const [showFilter, setShowFilter] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState<{
    type?: string;
    priceRange?: number;
    region?: string;
    panelRating?: number;
  }>({});

  const { data: topBrands, isLoading: brandsLoading } = useQuery<Brand[]>({
    queryKey: ["/api/brands/top"],
    enabled: viewMode === "brands" && !searchQuery.trim(),
  });

  const { data: searchedBrands, isLoading: searchBrandsLoading } = useQuery<Brand[]>({
    queryKey: [`/api/brands/search?q=${encodeURIComponent(searchQuery)}`],
    enabled: viewMode === "brands" && !!searchQuery.trim(),
  });

  const { data: distilleries, isLoading: distilleriesLoading } = useQuery<Distillery[]>({
    queryKey: [`/api/distilleries/search?q=${encodeURIComponent(searchQuery)}`],
    enabled: viewMode === "distilleries",
  });

  const brands = searchQuery.trim() ? searchedBrands : topBrands;
  const isLoading = viewMode === "brands" 
    ? (searchQuery.trim() ? searchBrandsLoading : brandsLoading)
    : distilleriesLoading;

  const filteredBrands = brands?.filter(brand => {
    const matchesRegion = !selectedFilters.region || 
      brand.region.toLowerCase().includes(selectedFilters.region.toLowerCase());
    return matchesRegion;
  }) || [];

  const clearFilters = () => {
    setSelectedFilters({});
  };

  const hasActiveFilters = Object.values(selectedFilters).some(Boolean);

  return (
    <MobileLayout>
      <main className="pb-20 bg-white min-h-screen">
        <section className="px-4 py-4 border-b border-gray-100">
          <h1 className="text-xl font-bold text-gray-900">Discover</h1>
        </section>

        <section className="px-4 py-4">
          <div className="flex items-center space-x-2 mb-4">
            <button
              onClick={() => { setViewMode("brands"); setSearchQuery(""); }}
              data-testid="toggle-brands"
              className={`flex-1 py-2.5 px-4 rounded-full font-medium text-sm transition-colors ${
                viewMode === "brands"
                  ? "bg-brand-red text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              Brands
            </button>
            <button
              onClick={() => { setViewMode("distilleries"); setSearchQuery(""); }}
              data-testid="toggle-distilleries"
              className={`flex-1 py-2.5 px-4 rounded-full font-medium text-sm transition-colors ${
                viewMode === "distilleries"
                  ? "bg-brand-red text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              Distilleries
            </button>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder={viewMode === "brands" ? "Search brands or NOM..." : "Search distilleries by NOM or name..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="input-search"
                className="w-full pl-10 pr-4 py-3 bg-gray-50 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/20"
              />
            </div>
            {viewMode === "brands" && (
              <button 
                onClick={() => setShowFilter(!showFilter)}
                data-testid="button-filter"
                className={`p-3 rounded-full transition-colors ${showFilter ? 'bg-brand-red text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
              >
                <Filter className="w-4 h-4" />
              </button>
            )}
          </div>

          {hasActiveFilters && viewMode === "brands" && (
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

        {showFilter && viewMode === "brands" && (
          <section className="px-4 pb-4">
            <div className="bg-gray-50 rounded-xl p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Filter Brands</h3>
              
              <div className="mb-3">
                <label className="block text-sm font-medium text-gray-700 mb-2">Region</label>
                <select
                  value={selectedFilters.region || ""}
                  onChange={(e) => setSelectedFilters(prev => ({ ...prev, region: e.target.value || undefined }))}
                  className="w-full p-2 border border-gray-200 rounded-lg text-sm"
                >
                  <option value="">All Regions</option>
                  <option value="Jalisco">Jalisco</option>
                  <option value="Los Altos">Los Altos</option>
                  <option value="Los Valles">Los Valles</option>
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

        <section className="px-4">
          {viewMode === "brands" ? (
            <>
              <div className="mb-4">
                <p className="text-sm text-gray-600">
                  {searchQuery.trim() 
                    ? `${filteredBrands?.length || 0} results for "${searchQuery}"`
                    : `Top ${filteredBrands?.length || 0} Tequila Brands`
                  }
                  {hasActiveFilters && ` (filtered)`}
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
                      data-testid={`card-brand-${brand.id}`}
                    >
                      <div className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow border border-gray-100">
                        <div className="flex items-center space-x-4">
                          <img 
                            src={brand.imageUrl || "/api/placeholder/200/200"}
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
            </>
          ) : (
            <>
              <div className="mb-4">
                <p className="text-sm text-gray-600">
                  {searchQuery.trim() 
                    ? `${distilleries?.length || 0} results for "${searchQuery}"`
                    : `${distilleries?.length || 0} Distilleries`
                  }
                </p>
              </div>

              {isLoading ? (
                <div className="space-y-4">
                  {[...Array(10)].map((_, i) => (
                    <div key={i} className="bg-white rounded-xl p-4 shadow-sm animate-pulse">
                      <div className="flex items-center space-x-4">
                        <div className="w-16 h-16 bg-gray-200 rounded-lg"></div>
                        <div className="flex-1">
                          <div className="h-4 bg-gray-200 rounded mb-2 w-24"></div>
                          <div className="h-3 bg-gray-200 rounded w-48"></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {distilleries?.map((distillery) => (
                    <div 
                      key={distillery.id} 
                      onClick={() => setLocation(`/nom/${distillery.nom}`)}
                      className="cursor-pointer"
                      data-testid={`card-distillery-${distillery.id}`}
                    >
                      <div className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow border border-gray-100">
                        <div className="flex items-center space-x-4">
                          <div className="w-16 h-16 bg-brand-red/10 rounded-lg flex items-center justify-center">
                            <Building2 className="w-8 h-8 text-brand-red" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-1">
                              <span className="font-bold text-brand-red">NOM {distillery.nom}</span>
                            </div>
                            <h3 className="font-semibold text-gray-900 mb-1">{distillery.name}</h3>
                            <div className="flex items-center space-x-2 text-sm text-gray-600">
                              <MapPin className="w-3 h-3" />
                              <span>{distillery.city}, {distillery.region}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className={`text-sm font-medium ${distillery.status === 'Active' ? 'text-green-600' : 'text-gray-500'}`}>
                              {distillery.status}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </MobileLayout>
  );
}

export default function Discover() {
  const { isWeb } = usePlatform();
  const isDesktop = useIsDesktop();

  if (isWeb && isDesktop) {
    return <DesktopDiscover />;
  }

  return <MobileDiscover />;
}
