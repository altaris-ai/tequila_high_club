import MobileLayout from "@/components/mobile-layout";
import { Search, Filter, Star, MapPin, Award } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useState } from "react";
import type { Tequila, Brand } from "@shared/schema";

export default function Discover() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState<{
    type?: string;
    priceRange?: string;
    region?: string;
  }>({});

  const { data: tequilas, isLoading: tequilasLoading } = useQuery<Tequila[]>({
    queryKey: ["/api/tequilas"],
  });

  const { data: brands, isLoading: brandsLoading } = useQuery<Brand[]>({
    queryKey: ["/api/brands"],
  });

  // Featured tequilas - only Clase Azul Reposado and Don Julio 1942
  const featuredTequilas = tequilas?.filter(t => 
    t.name.includes("Clase Azul Reposado") || t.name.includes("Don Julio 1942")
  ) || [];

  // Filter brands based on selected type filter
  const filteredBrands = brands?.filter(brand => {
    if (!selectedFilters.type) return true;
    
    // Check if brand has any tequilas of the selected type
    const brandTequilas = tequilas?.filter(t => t.brandId === brand.id) || [];
    return brandTequilas.some(t => t.type === selectedFilters.type);
  }) || [];

  const handleFilterApply = (filters: typeof selectedFilters) => {
    setSelectedFilters(filters);
    setShowFilter(false);
  };

  const clearFilters = () => {
    setSelectedFilters({});
  };

  return (
    <MobileLayout>
      <main className="pb-20 bg-white">
        {/* Search Header */}
        <section className="px-4 py-4">
          <div className="flex items-center space-x-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search tequilas..."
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
        </section>

        {/* Navigation Tabs - Correct Order: BRANDS BLANCO ROSA REPOSADO */}
        <section className="px-4 mb-6">
          <div className="flex space-x-3 overflow-x-auto scrollbar-hide">
            {['Brands', 'Blanco', 'Rosa', 'Reposado'].map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === category 
                    ? 'bg-brand-red text-white' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </section>

        {/* Featured Tequilas - Only Clase Azul Reposado and Don Julio 1942 */}
        <section className="px-4 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Featured Tequilas</h2>
            <Link href="/tequilas">
              <button className="text-brand-red font-medium text-sm">View All</button>
            </Link>
          </div>
          
          {tequilasLoading ? (
            <div className="grid grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <div key={i} className="bg-white rounded-xl border border-gray-100 p-3 animate-pulse">
                  <div className="w-full h-32 bg-gray-200 rounded-lg mb-3"></div>
                  <div className="h-4 bg-gray-200 rounded mb-1"></div>
                  <div className="h-3 bg-gray-200 rounded mb-2 w-16"></div>
                  <div className="h-3 bg-gray-200 rounded w-12"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {featuredTequilas.slice(0, 2).map((tequila) => (
                <Link key={tequila.id} href={`/tequila/${tequila.id}`}>
                  <div className="bg-white rounded-xl border border-gray-100 p-3 shadow-sm hover:shadow-md transition-shadow">
                    <img 
                      src={tequila.imageUrl || "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=200"} 
                      alt={tequila.name}
                      className="w-full h-32 object-cover rounded-lg mb-3"
                    />
                    <h3 className="font-semibold text-gray-900 text-sm mb-1 truncate">{tequila.name}</h3>
                    <p className="text-gray-600 text-xs mb-1 truncate">{tequila.brand}</p>
                    <p className="text-gray-500 text-xs mb-2">{tequila.type}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-1">
                        <span className="text-brand-red font-bold text-sm">{tequila.communityRating || tequila.rating}</span>
                        <Star className="w-3 h-3 text-brand-red fill-current" />
                      </div>
                      <span className="text-gray-500 text-xs">{tequila.priceRange}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Premium Brands - Show 10 brands */}
        <section className="px-4 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Premium Brands</h2>
            <Link href="/brands">
              <button className="text-brand-red font-medium text-sm">View All</button>
            </Link>
          </div>
          
          {brandsLoading ? (
            <div className="space-y-4">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="bg-white rounded-xl p-4 shadow-sm animate-pulse">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-gray-200 rounded-lg"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded mb-2 w-32"></div>
                      <div className="h-3 bg-gray-200 rounded w-24"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {brands?.slice(0, 10).map((brand) => (
                <Link key={brand.id} href={`/brand/${brand.id}`}>
                  <div className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center space-x-4">
                      <img 
                        src={brand.imageUrl || "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?ixlib=rb-4.0.3&auto=format&fit=crop&w=80&h=80"}
                        alt={brand.name}
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-1">{brand.name}</h3>
                        <div className="flex items-center space-x-2 text-sm text-gray-600 mb-1">
                          <MapPin className="w-3 h-3" />
                          <span className="text-xs">{brand.region}</span>
                        </div>
                        <div className="flex items-center space-x-4 text-xs text-gray-500">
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
                        <div className="text-sm font-bold text-gray-900">{brand.likes}</div>
                        <div className="text-xs text-gray-500">Likes</div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </MobileLayout>
  );
}