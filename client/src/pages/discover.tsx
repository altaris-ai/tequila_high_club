import MobileLayout from "@/components/mobile-layout";
import DesktopLayout from "@/components/desktop-layout";
import { Search, MapPin, Award, Filter, X, Building2, Wine, Star, ChevronLeft, ChevronRight, Download, Smartphone, Clock } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { useState, useEffect, useMemo } from "react";
import type { Brand, Distillery, Tequila } from "@shared/schema";
import { usePlatform } from "@/lib/platform";
import { SiApple, SiGoogleplay } from "react-icons/si";
import agaveBackground from "@assets/stock_images/agave_field_tequila__4ff9b23f.jpg";
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";

type ViewMode = "brands" | "distilleries" | "tequilas";

const TEQUILA_TYPES = ["All", "Blanco", "Reposado", "Añejo", "Extra Añejo", "Joven", "Mezcal", "Cristalino"];
const SORT_OPTIONS = [
  { value: "name", label: "Name" },
  { value: "rating", label: "Rating" },
  { value: "price", label: "Price" },
];

function RecentlyViewedDiscoverSection() {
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
    <section className="px-4 md:px-6 lg:px-8 py-6">
      <div className="flex items-center gap-2 mb-4">
        <Clock className="w-5 h-5 text-blue-500" />
        <h2 className="text-lg font-bold text-gray-900 dark:text-foreground">Recently Viewed</h2>
      </div>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-4 px-4 md:mx-0 md:px-0">
        {recentTequilas.map((tequila) => (
          <Link key={tequila.id} href={`/tequila/${tequila.id}`}>
            <div className="flex-shrink-0 w-[140px] md:w-[180px] bg-white dark:bg-card rounded-xl border border-gray-200 dark:border-border overflow-hidden hover:shadow-lg transition-shadow cursor-pointer group">
              <div className="aspect-square bg-white dark:bg-muted flex items-center justify-center p-3">
                {tequila.imageUrl ? (
                  <img src={tequila.imageUrl} alt={tequila.name} className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform" />
                ) : (
                  <Wine className="w-12 h-12 text-amber-300" />
                )}
              </div>
              <div className="p-3">
                <h3 className="font-semibold text-gray-900 dark:text-foreground text-xs truncate">{tequila.name}</h3>
                <p className="text-gray-500 dark:text-muted-foreground text-[10px] truncate">{tequila.brand}</p>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">{tequila.type}</span>
                  {tequila.panelRating && (
                    <div className="flex items-center gap-0.5 text-[10px]">
                      <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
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

function buildPaginatedUrl(base: string, params: Record<string, any>): string {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  }
  return `${base}?${searchParams.toString()}`;
}

function DesktopDiscover() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("brands");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState("name");
  const [regionFilter, setRegionFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [tequilaSortBy, setTequilaSortBy] = useState("name");
  const itemsPerPage = 25;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    document.title = viewMode === "brands" 
      ? "Discover Tequila Brands | Tequila High Club" 
      : viewMode === "distilleries"
      ? "Discover Distilleries | Tequila High Club"
      : "Discover Tequilas | Tequila High Club";
  }, [viewMode]);

  const brandsQuery = useQuery<{ brands: Brand[]; total: number; page: number; totalPages: number }>({
    queryKey: ["/api/brands/paginated", { page: currentPage, q: debouncedSearch, sort: sortBy, region: regionFilter, limit: itemsPerPage }],
    queryFn: async () => {
      const url = buildPaginatedUrl("/api/brands/paginated", { page: currentPage, q: debouncedSearch, sort: sortBy, region: regionFilter, limit: itemsPerPage });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      return res.json();
    },
    enabled: viewMode === "brands",
    staleTime: 60 * 1000,
  });

  const distilleriesQuery = useQuery<{ distilleries: Distillery[]; total: number; page: number; totalPages: number }>({
    queryKey: ["/api/distilleries/paginated", { page: currentPage, q: debouncedSearch, sort: sortBy, region: regionFilter, limit: itemsPerPage }],
    queryFn: async () => {
      const url = buildPaginatedUrl("/api/distilleries/paginated", { page: currentPage, q: debouncedSearch, sort: sortBy, region: regionFilter, limit: itemsPerPage });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      return res.json();
    },
    enabled: viewMode === "distilleries",
    staleTime: 60 * 1000,
  });

  const tequilasQuery = useQuery<Tequila[]>({
    queryKey: ["/api/tequilas", { type: typeFilter === "All" ? "" : typeFilter, sort: tequilaSortBy }],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (typeFilter && typeFilter !== "All") params.type = typeFilter;
      if (tequilaSortBy) params.sort = tequilaSortBy;
      const url = buildPaginatedUrl("/api/tequilas", params);
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      return res.json();
    },
    enabled: viewMode === "tequilas",
    staleTime: 60 * 1000,
  });

  const filteredTequilas = useMemo(() => {
    const list = tequilasQuery.data || [];
    if (!debouncedSearch.trim()) return list;
    const q = debouncedSearch.toLowerCase();
    return list.filter(t => t.name.toLowerCase().includes(q) || t.brand?.toLowerCase().includes(q));
  }, [tequilasQuery.data, debouncedSearch]);

  const isLoading = viewMode === "brands" ? brandsQuery.isLoading : viewMode === "distilleries" ? distilleriesQuery.isLoading : tequilasQuery.isLoading;
  const isError = viewMode === "brands" ? brandsQuery.isError : viewMode === "distilleries" ? distilleriesQuery.isError : tequilasQuery.isError;
  const refetch = viewMode === "brands" ? brandsQuery.refetch : viewMode === "distilleries" ? distilleriesQuery.refetch : tequilasQuery.refetch;
  const paginatedBrands = brandsQuery.data?.brands || [];
  const paginatedDistilleries = distilleriesQuery.data?.distilleries || [];
  const totalItems = viewMode === "brands" ? (brandsQuery.data?.total || 0) : viewMode === "distilleries" ? (distilleriesQuery.data?.total || 0) : filteredTequilas.length;
  const totalPages = viewMode === "brands" ? (brandsQuery.data?.totalPages || 0) : viewMode === "distilleries" ? (distilleriesQuery.data?.totalPages || 0) : Math.ceil(filteredTequilas.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + (viewMode === "brands" ? paginatedBrands.length : viewMode === "distilleries" ? paginatedDistilleries.length : Math.min(itemsPerPage, filteredTequilas.length - startIndex));
  const paginatedTequilas = filteredTequilas.slice(startIndex, startIndex + itemsPerPage);

  if (isLoading) return <DesktopLayout><ContentSkeleton variant="card" count={6} /></DesktopLayout>;
  if (isError) return <DesktopLayout><ErrorState onRetry={() => refetch()} /></DesktopLayout>;

  return (
    <DesktopLayout>
      <div className="bg-white min-h-screen overflow-x-hidden">
        <div className="bg-white py-6 md:py-12 px-4 md:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto text-center">
            <h1 className="text-2xl md:text-4xl lg:text-5xl font-bold text-gray-900 mb-2 md:mb-4">
              {viewMode === "brands" ? "Brands" : "Distilleries"}
            </h1>
            {viewMode === "brands" ? (
              <p className="text-gray-600 text-sm md:text-lg max-w-2xl mx-auto">
                Brand info comes from a variety of sources, including regulators, app members, retailers, the TTB, and the brands themselves.
              </p>
            ) : (
              <p className="text-gray-600 text-sm md:text-lg max-w-2xl mx-auto">
                Explore distilleries by their NOM number. Each distillery has a unique identifier assigned by the Mexican government.
              </p>
            )}
          </div>
        </div>

        <div className="px-4 md:px-6 lg:px-8 pb-12 overflow-x-hidden">
          <div className="max-w-6xl mx-auto">
            <div className="flex gap-8">
              <aside className="hidden lg:block w-72 flex-shrink-0">
                <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden sticky top-24">
                  <div 
                    className="relative h-48"
                    style={{
                      backgroundImage: `url(${agaveBackground})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center'
                    }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-b from-black/30 to-black/60" />
                    <div className="absolute inset-0 flex items-center justify-center p-4">
                      <div className="text-center text-white">
                        <div className="w-16 h-24 bg-white/20 backdrop-blur-sm rounded-xl mx-auto mb-3 flex items-center justify-center">
                          <Smartphone className="w-8 h-8" />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="p-5 bg-white">
                    <h3 className="font-bold text-gray-900 text-lg mb-2">Go Behind The Scenes</h3>
                    <p className="text-gray-600 text-sm mb-4">Discover how your favorite tequilas are made</p>
                    <button 
                      className="w-full bg-brand-red hover:bg-red-600 text-white py-3 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
                      onClick={() => window.open('https://apps.apple.com', '_blank')}
                      data-testid="button-download-app-sidebar"
                    >
                      <Download className="w-4 h-4" />
                      Download App
                    </button>
                  </div>
                </div>
              </aside>

              <div className="flex-1 min-w-0">
                <div className="flex flex-col gap-4 mb-6">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => { setViewMode("brands"); setSearchQuery(""); setDebouncedSearch(""); setCurrentPage(1); setSortBy("name"); setRegionFilter(""); }}
                        data-testid="toggle-brands"
                        className={`px-5 py-2.5 rounded-full font-medium text-sm transition-colors ${
                          viewMode === "brands"
                            ? "bg-gray-900 text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        Brands
                      </button>
                      <button
                        onClick={() => { setViewMode("distilleries"); setSearchQuery(""); setDebouncedSearch(""); setCurrentPage(1); setSortBy("name"); setRegionFilter(""); }}
                        data-testid="toggle-distilleries"
                        className={`px-5 py-2.5 rounded-full font-medium text-sm transition-colors ${
                          viewMode === "distilleries"
                            ? "bg-gray-900 text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        Distilleries
                      </button>
                      <button
                        onClick={() => { setViewMode("tequilas"); setSearchQuery(""); setDebouncedSearch(""); setCurrentPage(1); setTypeFilter("All"); setTequilaSortBy("name"); }}
                        data-testid="toggle-tequilas"
                        className={`px-5 py-2.5 rounded-full font-medium text-sm transition-colors ${
                          viewMode === "tequilas"
                            ? "bg-gray-900 text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        Tequilas
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      {viewMode === "tequilas" ? (
                        <select
                          value={tequilaSortBy}
                          onChange={(e) => { setTequilaSortBy(e.target.value); setCurrentPage(1); }}
                          className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm text-gray-700 focus:border-brand-red focus:ring-1 focus:ring-brand-red/20 outline-none"
                        >
                          <option value="name">Sort by Name</option>
                          <option value="rating">Sort by Rating</option>
                          <option value="price">Sort by Price</option>
                        </select>
                      ) : (
                        <>
                          <select
                            value={sortBy}
                            onChange={(e) => { setSortBy(e.target.value); setCurrentPage(1); }}
                            className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm text-gray-700 focus:border-brand-red focus:ring-1 focus:ring-brand-red/20 outline-none"
                          >
                            <option value="name">Sort by Name</option>
                            <option value="nom">Sort by NOM</option>
                            <option value="region">Sort by Region</option>
                          </select>
                          <select
                            value={regionFilter}
                            onChange={(e) => { setRegionFilter(e.target.value); setCurrentPage(1); }}
                            className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm text-gray-700 focus:border-brand-red focus:ring-1 focus:ring-brand-red/20 outline-none"
                          >
                            <option value="">All Regions</option>
                            <option value="Jalisco">Jalisco</option>
                            <option value="Los Altos">Los Altos</option>
                            <option value="Los Valles">Los Valles</option>
                            <option value="Guanajuato">Guanajuato</option>
                            <option value="Michoacán">Michoacán</option>
                            <option value="Tamaulipas">Tamaulipas</option>
                          </select>
                        </>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-gray-500">
                        {totalItems > 0 ? `${startIndex + 1} – ${Math.min(endIndex, totalItems)} of ${totalItems}` : '0 results'}
                      </span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                          disabled={currentPage === 1}
                          className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
                          data-testid="button-prev-page"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                          disabled={currentPage === totalPages || totalPages === 0}
                          className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
                          data-testid="button-next-page"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      placeholder={viewMode === "brands" ? "Search brands by name or NOM..." : "Search distilleries by NOM or name..."}
                      value={searchQuery}
                      onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                      data-testid="input-search-discover"
                      className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 bg-white focus:border-brand-red focus:ring-2 focus:ring-brand-red/20 outline-none transition-all text-gray-900 placeholder:text-gray-400"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => { setSearchQuery(""); setDebouncedSearch(""); }}
                        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>

                {viewMode === "tequilas" && (
                  <div className="flex gap-2 flex-wrap mb-4">
                    {TEQUILA_TYPES.map((type) => (
                      <button
                        key={type}
                        onClick={() => { setTypeFilter(type); setCurrentPage(1); }}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                          typeFilter === type
                            ? "bg-brand-red text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                )}

                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  {viewMode === "brands" ? (
                    <>
                      <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-3 bg-gray-50 border-b border-gray-200 text-sm font-medium text-gray-500">
                        <div className="col-span-5">Brand</div>
                        <div className="col-span-3">Region</div>
                        <div className="col-span-2">NOM</div>
                        <div className="col-span-2">Status</div>
                      </div>
                      
                      {isLoading ? (
                        <div className="divide-y divide-gray-100">
                          {[...Array(10)].map((_, i) => (
                            <div key={i} className="p-4 animate-pulse">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-gray-200 rounded-lg" />
                                <div className="flex-1">
                                  <div className="h-4 bg-gray-200 rounded w-32 mb-2" />
                                  <div className="h-3 bg-gray-200 rounded w-24" />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="divide-y divide-gray-100">
                          {paginatedBrands.map((brand) => (
                            <div 
                              key={brand.id}
                              onClick={() => setLocation(`/brand/${brand.id}`)}
                              className="hover:bg-gray-50 cursor-pointer transition-colors"
                              data-testid={`row-brand-${brand.id}`}
                            >
                              <div className="md:hidden p-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-12 h-12 bg-gray-50 border border-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                    {brand.imageUrl ? (
                                      <img loading="lazy" src={brand.imageUrl} alt={brand.name} className="w-10 h-10 object-contain" />
                                    ) : (
                                      <Wine className="w-6 h-6 text-amber-400" />
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-semibold text-gray-900 truncate">{brand.name}</div>
                                    <div className="text-sm text-gray-500 truncate">{brand.region}</div>
                                    <div className="flex items-center gap-2 mt-1">
                                      <Link href={`/nom/${brand.nom}`} onClick={(e) => e.stopPropagation()}>
                                        <span className="text-brand-red text-sm font-medium">NOM {brand.nom}</span>
                                      </Link>
                                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                                        brand.status === 'In Production' 
                                          ? 'bg-green-100 text-green-700' 
                                          : 'bg-gray-100 text-gray-600'
                                      }`}>
                                        {brand.status === 'In Production' ? 'Active' : brand.status}
                                      </span>
                                    </div>
                                  </div>
                                  <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                                </div>
                              </div>
                              
                              <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-4 items-center">
                                <div className="col-span-5 flex items-center gap-3">
                                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center flex-shrink-0">
                                    {brand.imageUrl ? (
                                      <img loading="lazy" src={brand.imageUrl} alt={brand.name} className="w-8 h-8 object-contain" />
                                    ) : (
                                      <Wine className="w-5 h-5 text-amber-400" />
                                    )}
                                  </div>
                                  <span className="font-medium text-gray-900 truncate">{brand.name}</span>
                                </div>
                                <div className="col-span-3 text-gray-600 text-sm truncate">{brand.region}</div>
                                <div className="col-span-2">
                                  <Link href={`/nom/${brand.nom}`} onClick={(e) => e.stopPropagation()}>
                                    <span className="text-brand-red font-medium hover:underline">{brand.nom}</span>
                                  </Link>
                                </div>
                                <div className="col-span-2">
                                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                                    brand.status === 'In Production' 
                                      ? 'bg-green-100 text-green-700' 
                                      : 'bg-gray-100 text-gray-600'
                                  }`}>
                                    {brand.status}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : viewMode === "distilleries" ? (
                    <>
                      <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-3 bg-gray-50 border-b border-gray-200 text-sm font-medium text-gray-500">
                        <div className="col-span-2">NOM</div>
                        <div className="col-span-4">Distillery</div>
                        <div className="col-span-3">Region</div>
                        <div className="col-span-2">Active Brands</div>
                        <div className="col-span-1">Status</div>
                      </div>
                      
                      {isLoading ? (
                        <div className="divide-y divide-gray-100">
                          {[...Array(10)].map((_, i) => (
                            <div key={i} className="p-4 animate-pulse">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-gray-200 rounded-lg" />
                                <div className="flex-1">
                                  <div className="h-4 bg-gray-200 rounded w-32 mb-2" />
                                  <div className="h-3 bg-gray-200 rounded w-24" />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="divide-y divide-gray-100">
                          {paginatedDistilleries.map((distillery) => (
                            <div 
                              key={distillery.id}
                              onClick={() => setLocation(`/nom/${distillery.nom}`)}
                              className="hover:bg-gray-50 cursor-pointer transition-colors"
                              data-testid={`row-distillery-${distillery.id}`}
                            >
                              <div className="md:hidden p-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-12 h-12 bg-brand-red/10 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <span className="text-brand-red font-bold text-sm">{distillery.nom}</span>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-semibold text-gray-900 truncate">{distillery.name}</div>
                                    <div className="text-sm text-gray-500 truncate">{distillery.region}</div>
                                    <div className="flex items-center gap-2 mt-1">
                                      <span className="text-xs text-gray-600">{distillery.activeBrands || 0} brands</span>
                                      <span className={`text-xs ${
                                        distillery.status === 'Active' ? 'text-green-600' : 'text-gray-500'
                                      }`}>
                                        {distillery.status}
                                      </span>
                                    </div>
                                  </div>
                                  <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                                </div>
                              </div>
                              
                              <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-4 items-center">
                                <div className="col-span-2">
                                  <span className="font-bold text-brand-red">NOM<br/>{distillery.nom}</span>
                                </div>
                                <div className="col-span-4 text-gray-900 truncate">{distillery.name}</div>
                                <div className="col-span-3 text-gray-600 text-sm truncate">{distillery.region}</div>
                                <div className="col-span-2 text-center font-medium text-gray-900">{distillery.activeBrands || 0}</div>
                                <div className="col-span-1">
                                  <span className={`text-xs font-medium ${
                                    distillery.status === 'Active' ? 'text-green-600' : 'text-gray-500'
                                  }`}>
                                    {distillery.status}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-3 bg-gray-50 border-b border-gray-200 text-sm font-medium text-gray-500">
                        <div className="col-span-1">#</div>
                        <div className="col-span-4">Tequila</div>
                        <div className="col-span-2">Type</div>
                        <div className="col-span-2">Brand</div>
                        <div className="col-span-2">Price</div>
                        <div className="col-span-1">Rating</div>
                      </div>
                      {isLoading ? (
                        <div className="divide-y divide-gray-100">
                          {[...Array(10)].map((_, i) => (
                            <div key={i} className="p-4 animate-pulse">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-gray-200 rounded-lg" />
                                <div className="flex-1">
                                  <div className="h-4 bg-gray-200 rounded w-32 mb-2" />
                                  <div className="h-3 bg-gray-200 rounded w-24" />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="divide-y divide-gray-100">
                          {paginatedTequilas.map((tequila, idx) => (
                            <Link key={tequila.id} href={`/tequila/${tequila.id}`}>
                              <div className="hover:bg-gray-50 cursor-pointer transition-colors">
                                <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-4 items-center">
                                  <div className="col-span-1 text-gray-500 font-medium">{startIndex + idx + 1}</div>
                                  <div className="col-span-4 flex items-center gap-3">
                                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center flex-shrink-0">
                                      {tequila.imageUrl ? (
                                        <img loading="lazy" src={tequila.imageUrl} alt={tequila.name} className="w-8 h-8 object-contain" />
                                      ) : (
                                        <Wine className="w-5 h-5 text-amber-400" />
                                      )}
                                    </div>
                                    <span className="font-medium text-gray-900 truncate">{tequila.name}</span>
                                  </div>
                                  <div className="col-span-2">
                                    <span className="text-xs bg-amber-100 text-amber-800 px-2 py-1 rounded-full font-medium">{tequila.type}</span>
                                  </div>
                                  <div className="col-span-2 text-gray-600 text-sm truncate">{tequila.brand}</div>
                                  <div className="col-span-2 text-gray-600 text-sm">{tequila.priceRange || '—'}</div>
                                  <div className="col-span-1">
                                    {tequila.panelRating ? (
                                      <div className="flex items-center gap-1">
                                        <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                                        <span className="font-bold text-gray-900">{Number(tequila.panelRating).toFixed(1)}</span>
                                      </div>
                                    ) : (
                                      <span className="text-gray-400">—</span>
                                    )}
                                  </div>
                                </div>
                                <div className="md:hidden p-4">
                                  <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center flex-shrink-0 border border-gray-100">
                                      {tequila.imageUrl ? (
                                        <img loading="lazy" src={tequila.imageUrl} alt={tequila.name} className="w-10 h-10 object-contain" />
                                      ) : (
                                        <Wine className="w-6 h-6 text-amber-400" />
                                      )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <h3 className="font-semibold text-gray-900 truncate">{tequila.name}</h3>
                                      <p className="text-sm text-gray-500 truncate">{tequila.brand}</p>
                                      <div className="flex items-center gap-2 mt-1">
                                        <span className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">{tequila.type}</span>
                                        {tequila.panelRating && (
                                          <div className="flex items-center gap-0.5">
                                            <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                                            <span className="text-xs font-medium">{Number(tequila.panelRating).toFixed(1)}</span>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                    <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                                  </div>
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>

                {totalPages > 1 && (
                  <div className="flex justify-center mt-6 gap-2">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setCurrentPage(pageNum)}
                          className={`w-10 h-10 rounded-full font-medium text-sm transition-colors ${
                            currentPage === pageNum
                              ? 'bg-brand-red text-white'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <RecentlyViewedDiscoverSection />
      </div>
    </DesktopLayout>
  );
}

function MobileDiscover() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("brands");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState("name");
  const [regionFilter, setRegionFilter] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [typeFilter, setTypeFilter] = useState("All");
  const [tequilaSortBy, setTequilaSortBy] = useState("name");
  const itemsPerPage = 25;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    document.title = viewMode === "brands" 
      ? "Discover Tequila Brands | Tequila High Club" 
      : viewMode === "distilleries"
      ? "Discover Distilleries | Tequila High Club"
      : "Discover Tequilas | Tequila High Club";
  }, [viewMode]);

  const brandsQuery = useQuery<{ brands: Brand[]; total: number; page: number; totalPages: number }>({
    queryKey: ["/api/brands/paginated", { page: currentPage, q: debouncedSearch, sort: sortBy, region: regionFilter, limit: itemsPerPage }],
    queryFn: async () => {
      const url = buildPaginatedUrl("/api/brands/paginated", { page: currentPage, q: debouncedSearch, sort: sortBy, region: regionFilter, limit: itemsPerPage });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      return res.json();
    },
    enabled: viewMode === "brands",
    staleTime: 60 * 1000,
  });

  const distilleriesQuery = useQuery<{ distilleries: Distillery[]; total: number; page: number; totalPages: number }>({
    queryKey: ["/api/distilleries/paginated", { page: currentPage, q: debouncedSearch, sort: sortBy, region: regionFilter, limit: itemsPerPage }],
    queryFn: async () => {
      const url = buildPaginatedUrl("/api/distilleries/paginated", { page: currentPage, q: debouncedSearch, sort: sortBy, region: regionFilter, limit: itemsPerPage });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      return res.json();
    },
    enabled: viewMode === "distilleries",
    staleTime: 60 * 1000,
  });

  const tequilasQuery = useQuery<Tequila[]>({
    queryKey: ["/api/tequilas", { type: typeFilter === "All" ? "" : typeFilter, sort: tequilaSortBy }],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (typeFilter && typeFilter !== "All") params.type = typeFilter;
      if (tequilaSortBy) params.sort = tequilaSortBy;
      const url = buildPaginatedUrl("/api/tequilas", params);
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      return res.json();
    },
    enabled: viewMode === "tequilas",
    staleTime: 60 * 1000,
  });

  const filteredTequilas = useMemo(() => {
    const list = tequilasQuery.data || [];
    if (!debouncedSearch.trim()) return list;
    const q = debouncedSearch.toLowerCase();
    return list.filter(t => t.name.toLowerCase().includes(q) || t.brand?.toLowerCase().includes(q));
  }, [tequilasQuery.data, debouncedSearch]);

  const isLoading = viewMode === "brands" ? brandsQuery.isLoading : viewMode === "distilleries" ? distilleriesQuery.isLoading : tequilasQuery.isLoading;
  const isError = viewMode === "brands" ? brandsQuery.isError : viewMode === "distilleries" ? distilleriesQuery.isError : tequilasQuery.isError;
  const refetch = viewMode === "brands" ? brandsQuery.refetch : viewMode === "distilleries" ? distilleriesQuery.refetch : tequilasQuery.refetch;
  const paginatedBrands = brandsQuery.data?.brands || [];
  const paginatedDistilleries = distilleriesQuery.data?.distilleries || [];
  const totalItems = viewMode === "brands" ? (brandsQuery.data?.total || 0) : viewMode === "distilleries" ? (distilleriesQuery.data?.total || 0) : filteredTequilas.length;
  const totalPages = viewMode === "brands" ? (brandsQuery.data?.totalPages || 0) : viewMode === "distilleries" ? (distilleriesQuery.data?.totalPages || 0) : Math.ceil(filteredTequilas.length / itemsPerPage);
  const paginatedTequilas = filteredTequilas.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <MobileLayout>
      <main className="pb-20 bg-background min-h-screen">
        <section className="px-4 py-4 border-b border-border/50">
          <h1 className="text-xl font-bold text-foreground tracking-tight">Discover</h1>
        </section>

        <section className="px-4 py-4">
          <div className="flex items-center gap-2 mb-4">
            <button
              onClick={() => { setViewMode("brands"); setSearchQuery(""); setDebouncedSearch(""); setCurrentPage(1); setSortBy("name"); setRegionFilter(""); }}
              data-testid="toggle-brands"
              className={`flex-1 py-2.5 px-4 rounded-full font-medium text-sm transition-all duration-200 ${
                viewMode === "brands"
                  ? "bg-brand-red text-white shadow-sm"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              Brands
            </button>
            <button
              onClick={() => { setViewMode("distilleries"); setSearchQuery(""); setDebouncedSearch(""); setCurrentPage(1); setSortBy("name"); setRegionFilter(""); }}
              data-testid="toggle-distilleries"
              className={`flex-1 py-2.5 px-4 rounded-full font-medium text-sm transition-all duration-200 ${
                viewMode === "distilleries"
                  ? "bg-brand-red text-white shadow-sm"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              Distilleries
            </button>
            <button
              onClick={() => { setViewMode("tequilas"); setSearchQuery(""); setDebouncedSearch(""); setCurrentPage(1); setTypeFilter("All"); setTequilaSortBy("name"); }}
              data-testid="toggle-tequilas"
              className={`flex-1 py-2.5 px-4 rounded-full font-medium text-sm transition-all duration-200 ${
                viewMode === "tequilas"
                  ? "bg-brand-red text-white shadow-sm"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              Tequilas
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <input
                type="text"
                placeholder={viewMode === "brands" ? "Search brands or NOM..." : "Search distilleries by NOM or name..."}
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                data-testid="input-search"
                className="input-premium pl-11"
              />
            </div>
            <button 
              onClick={() => setShowFilter(!showFilter)}
              data-testid="button-filter"
              className={`p-3 rounded-xl transition-all duration-200 ${showFilter ? 'bg-brand-red text-white shadow-sm' : 'bg-muted text-muted-foreground hover:text-foreground'}`}
            >
              <Filter className="w-4 h-4" />
            </button>
          </div>

          {viewMode !== "tequilas" && (regionFilter || sortBy !== "name") && (
            <div className="flex items-center space-x-2 mt-3">
              <span className="text-sm text-gray-500">Filters:</span>
              <div className="flex flex-wrap gap-2">
                {regionFilter && (
                  <button
                    onClick={() => { setRegionFilter(""); setCurrentPage(1); }}
                    className="inline-flex items-center space-x-1 px-2 py-1 bg-brand-red/10 text-brand-red rounded-full text-xs"
                  >
                    <span>Region: {regionFilter}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {sortBy !== "name" && (
                  <button
                    onClick={() => { setSortBy("name"); setCurrentPage(1); }}
                    className="inline-flex items-center space-x-1 px-2 py-1 bg-brand-red/10 text-brand-red rounded-full text-xs"
                  >
                    <span>Sort: {sortBy}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                <button
                  onClick={() => { setRegionFilter(""); setSortBy("name"); setCurrentPage(1); }}
                  className="text-xs text-gray-500 hover:text-gray-700"
                >
                  Clear all
                </button>
              </div>
            </div>
          )}

          {viewMode === "tequilas" && (
            <div className="mt-3">
              <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2">
                {TEQUILA_TYPES.map((type) => (
                  <button
                    key={type}
                    onClick={() => { setTypeFilter(type); setCurrentPage(1); }}
                    className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                      typeFilter === type
                        ? "bg-brand-red text-white"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 mt-2">
                <select
                  value={tequilaSortBy}
                  onChange={(e) => { setTequilaSortBy(e.target.value); setCurrentPage(1); }}
                  className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs text-gray-700 outline-none"
                >
                  <option value="name">Sort by Name</option>
                  <option value="rating">Sort by Rating</option>
                  <option value="price">Sort by Price</option>
                </select>
              </div>
            </div>
          )}
        </section>

        {showFilter && viewMode !== "tequilas" && (
          <section className="px-4 pb-4">
            <div className="bg-gray-50 rounded-xl p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Filters</h3>
              
              <div className="mb-3">
                <label className="block text-sm font-medium text-gray-700 mb-2">Sort By</label>
                <select
                  value={sortBy}
                  onChange={(e) => { setSortBy(e.target.value); setCurrentPage(1); }}
                  className="w-full p-2 border border-gray-200 rounded-lg text-sm"
                >
                  <option value="name">Name</option>
                  <option value="nom">NOM</option>
                  <option value="region">Region</option>
                </select>
              </div>

              <div className="mb-3">
                <label className="block text-sm font-medium text-gray-700 mb-2">Region</label>
                <select
                  value={regionFilter}
                  onChange={(e) => { setRegionFilter(e.target.value); setCurrentPage(1); }}
                  className="w-full p-2 border border-gray-200 rounded-lg text-sm"
                >
                  <option value="">All Regions</option>
                  <option value="Jalisco">Jalisco</option>
                  <option value="Los Altos">Los Altos</option>
                  <option value="Los Valles">Los Valles</option>
                  <option value="Guanajuato">Guanajuato</option>
                  <option value="Michoacán">Michoacán</option>
                  <option value="Tamaulipas">Tamaulipas</option>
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

        <section className="px-4 pb-4">
          {viewMode === "brands" ? (
            <>
              <div className="mb-4">
                <p className="text-sm text-muted-foreground">
                  {debouncedSearch.trim() 
                    ? `${totalItems} results for "${debouncedSearch}"`
                    : `${totalItems} Tequila Brands`
                  }
                  {regionFilter && ` in ${regionFilter}`}
                </p>
              </div>

              {isLoading ? (
                <div className="space-y-3">
                  {[...Array(10)].map((_, i) => (
                    <div key={i} className="premium-card p-4 animate-pulse">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 bg-muted rounded-xl"></div>
                        <div className="flex-1">
                          <div className="h-4 bg-muted rounded mb-2 w-32"></div>
                          <div className="h-3 bg-muted rounded w-24 mb-2"></div>
                          <div className="h-3 bg-muted rounded w-20"></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {paginatedBrands.map((brand) => (
                    <div 
                      key={brand.id} 
                      onClick={() => setLocation(`/brand/${brand.id}`)}
                      className="cursor-pointer"
                      data-testid={`card-brand-${brand.id}`}
                    >
                      <div className="premium-card-interactive p-4">
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 rounded-xl bg-gradient-to-b from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 flex items-center justify-center flex-shrink-0">
                            {brand.imageUrl ? (
                              <img 
                                src={brand.imageUrl}
                                alt={brand.name}
                                className="w-14 h-14 object-contain"
                              />
                            ) : (
                              <Wine className="w-8 h-8 text-muted-foreground" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-foreground mb-1 truncate">{brand.name}</h3>
                            <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-1">
                              <MapPin className="w-3 h-3 flex-shrink-0" />
                              <span className="truncate">{brand.region}</span>
                            </div>
                            <div className="flex items-center gap-3 text-xs">
                              <Link href={`/nom/${brand.nom}`}>
                                <span className="text-brand-red font-medium hover:underline" onClick={(e) => e.stopPropagation()}>
                                  NOM {brand.nom}
                                </span>
                              </Link>
                              <div className="flex items-center gap-1">
                                <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                                <span className="text-muted-foreground">{brand.status}</span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <div className="text-lg font-bold text-foreground">{brand.likes}</div>
                            <div className="text-[11px] text-muted-foreground uppercase tracking-wide">Likes</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : viewMode === "distilleries" ? (
            <>
              <div className="mb-4">
                <p className="text-sm text-muted-foreground">
                  {debouncedSearch.trim() 
                    ? `${totalItems} results for "${debouncedSearch}"`
                    : `${totalItems} Distilleries`
                  }
                  {regionFilter && ` in ${regionFilter}`}
                </p>
              </div>

              {isLoading ? (
                <div className="space-y-3">
                  {[...Array(10)].map((_, i) => (
                    <div key={i} className="premium-card p-4 animate-pulse">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-muted rounded-xl"></div>
                        <div className="flex-1">
                          <div className="h-4 bg-muted rounded mb-2 w-24"></div>
                          <div className="h-3 bg-muted rounded w-48"></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {paginatedDistilleries.map((distillery) => (
                    <div 
                      key={distillery.id} 
                      onClick={() => setLocation(`/nom/${distillery.nom}`)}
                      className="cursor-pointer"
                      data-testid={`card-distillery-${distillery.id}`}
                    >
                      <div className="premium-card-interactive p-4">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 bg-brand-red/10 rounded-xl flex items-center justify-center flex-shrink-0">
                            <Building2 className="w-7 h-7 text-brand-red" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-xs font-bold text-brand-red">NOM {distillery.nom}</span>
                            <h3 className="font-semibold text-foreground truncate">{distillery.name}</h3>
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                              <MapPin className="w-3 h-3 flex-shrink-0" />
                              <span className="truncate">{distillery.city}, {distillery.region}</span>
                            </div>
                          </div>
                          <div className={`text-xs font-medium px-2.5 py-1 rounded-full flex-shrink-0 ${
                            distillery.status === 'Active' 
                              ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400' 
                              : 'bg-muted text-muted-foreground'
                          }`}>
                            {distillery.status}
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
                <p className="text-sm text-muted-foreground">
                  {debouncedSearch.trim() 
                    ? `${totalItems} results for "${debouncedSearch}"`
                    : `${totalItems} Tequilas`
                  }
                  {typeFilter !== "All" && ` — ${typeFilter}`}
                </p>
              </div>

              {isLoading ? (
                <div className="space-y-3">
                  {[...Array(10)].map((_, i) => (
                    <div key={i} className="premium-card p-4 animate-pulse">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-muted rounded-xl"></div>
                        <div className="flex-1">
                          <div className="h-4 bg-muted rounded mb-2 w-32"></div>
                          <div className="h-3 bg-muted rounded w-24"></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {paginatedTequilas.map((tequila) => (
                    <Link key={tequila.id} href={`/tequila/${tequila.id}`}>
                      <div className="premium-card-interactive p-4">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-xl bg-white border border-gray-100 flex items-center justify-center flex-shrink-0">
                            {tequila.imageUrl ? (
                              <img loading="lazy" src={tequila.imageUrl} alt={tequila.name} className="w-12 h-12 object-contain" />
                            ) : (
                              <Wine className="w-7 h-7 text-amber-400" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-foreground truncate">{tequila.name}</h3>
                            <p className="text-sm text-muted-foreground truncate">{tequila.brand}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-400 px-2 py-0.5 rounded-full">{tequila.type}</span>
                              {tequila.priceRange && (
                                <span className="text-xs text-muted-foreground">{tequila.priceRange}</span>
                              )}
                            </div>
                          </div>
                          {tequila.panelRating ? (
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                              <span className="font-bold text-foreground">{Number(tequila.panelRating).toFixed(1)}</span>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}

          {totalPages > 1 && (
            <div className="flex justify-center mt-6 gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-10 h-10 rounded-full font-medium text-sm transition-colors ${
                      currentPage === pageNum
                        ? 'bg-brand-red text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </section>

        <section className="px-4 pb-6">
          <RecentlyViewedDiscoverSection />
        </section>
      </main>
    </MobileLayout>
  );
}

export default function Discover() {
  const { isWeb } = usePlatform();

  if (isWeb) {
    return <DesktopDiscover />;
  }

  return <MobileDiscover />;
}
