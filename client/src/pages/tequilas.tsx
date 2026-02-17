import MobileLayout from "@/components/mobile-layout";
import { Search, Star, ChevronLeft, Filter } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import type { Tequila } from "@shared/schema";
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";

export default function Tequilas() {
  const { data: tequilas, isLoading, isError, refetch } = useQuery<Tequila[]>({
    queryKey: ["/api/tequilas"],
  });
  const [, setLocation] = useLocation();
  const [selectedType, setSelectedType] = useState<string>("ALL");

  const types = ["ALL", "Blanco", "Rosa", "Reposado", "Añejo", "Extra Añejo"];

  if (isLoading) return <MobileLayout><ContentSkeleton variant="card" count={4} /></MobileLayout>;
  if (isError) return <MobileLayout><ErrorState onRetry={() => refetch()} /></MobileLayout>;

  const filteredTequilas = tequilas?.filter(tequila => 
    selectedType === "ALL" || tequila.type === selectedType
  );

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
            <h1 className="text-xl font-bold text-gray-900">All Tequilas</h1>
          </div>
        </section>

        {/* Search and Filter */}
        <section className="px-4 py-4">
          <div className="flex items-center space-x-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search tequilas..."
                className="w-full pl-10 pr-4 py-3 bg-gray-50 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/20"
              />
            </div>
            <button className="p-3 bg-gray-50 rounded-full">
              <Filter className="w-4 h-4 text-gray-600" />
            </button>
          </div>
        </section>

        {/* Type Filters */}
        <section className="px-4 mb-4">
          <div className="flex space-x-2 overflow-x-auto scrollbar-hide">
            {types.map((type) => (
              <button
                key={type}
                onClick={() => setSelectedType(type)}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  selectedType === type
                    ? 'bg-brand-red text-white' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </section>

        {/* Results Count */}
        <section className="px-4 mb-4">
          <p className="text-sm text-gray-600">
            {filteredTequilas?.length || 0} Tequilas
          </p>
        </section>

        {/* Tequilas Grid */}
        <section className="px-4">
          {isLoading ? (
            <div className="grid grid-cols-2 gap-4">
              {[...Array(8)].map((_, i) => (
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
              {filteredTequilas?.map((tequila) => (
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
      </main>
    </MobileLayout>
  );
}