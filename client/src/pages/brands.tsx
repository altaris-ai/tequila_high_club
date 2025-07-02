import MobileLayout from "@/components/mobile-layout";
import { Search, MapPin, Award, ChevronLeft } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import type { Brand } from "@shared/schema";

export default function Brands() {
  const { data: brands, isLoading } = useQuery<Brand[]>({
    queryKey: ["/api/brands"],
  });
  const [, setLocation] = useLocation();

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

        {/* Search */}
        <section className="px-4 py-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search brands..."
              className="w-full pl-10 pr-4 py-3 bg-gray-50 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/20"
            />
          </div>
        </section>

        {/* Brands List */}
        <section className="px-4">
          <div className="mb-4">
            <p className="text-sm text-gray-600">
              {brands?.length || 0} Premium Tequila Brands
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
              {brands?.map((brand) => (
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
      </main>
    </MobileLayout>
  );
}