import MobileLayout from "@/components/mobile-layout";
import { Search, MapPin, Wine, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useState, useEffect } from "react";
import type { Distillery } from "@shared/schema";
import { queryClient } from "@/lib/queryClient";
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";

export default function NomLookup() {
  const [searchQuery, setSearchQuery] = useState("");

  // Force refetch on mount to get fresh data
  useEffect(() => {
    queryClient.invalidateQueries({ queryKey: ["/api/distilleries"] });
  }, []);

  const { data: distilleries, isLoading, isError, refetch } = useQuery<Distillery[]>({
    queryKey: ["/api/distilleries"],
    staleTime: 0,
    refetchOnMount: 'always',
  });

  if (isLoading) return <MobileLayout><ContentSkeleton variant="list" count={6} /></MobileLayout>;
  if (isError) return <MobileLayout><ErrorState onRetry={() => refetch()} /></MobileLayout>;

  // Filter distilleries based on search
  const filteredDistilleries = distilleries?.filter(distillery => {
    return distillery.nom.toLowerCase().includes(searchQuery.toLowerCase()) ||
           distillery.name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  // Sort by NOM number
  const sortedDistilleries = filteredDistilleries?.sort((a, b) => a.nom.localeCompare(b.nom)) || [];

  return (
    <MobileLayout>
      <main className="pb-20 bg-white min-h-screen">
        {/* Header */}
        <section className="px-4 py-4 border-b border-gray-100">
          <h1 className="text-xl font-bold text-gray-900">Look Up NOM</h1>
          <p className="text-sm text-gray-600 mt-1">Search distilleries by NOM number</p>
        </section>

        {/* Search */}
        <section className="px-4 py-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search NOM or brand name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-gray-50 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/20"
            />
          </div>
        </section>

        {/* NOM List */}
        <section className="px-4">
          <div className="mb-4">
            <p className="text-sm text-gray-600">
              {sortedDistilleries.length} Distilleries Found
            </p>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="bg-white rounded-xl p-4 shadow-sm animate-pulse border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="h-5 bg-gray-200 rounded mb-2 w-20"></div>
                      <div className="h-4 bg-gray-200 rounded mb-2 w-32"></div>
                      <div className="h-3 bg-gray-200 rounded w-24"></div>
                    </div>
                    <div className="w-6 h-6 bg-gray-200 rounded"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {sortedDistilleries.map((distillery) => (
                <Link key={distillery.nom} href={`/nom/${distillery.nom}`}>
                  <div className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow border border-gray-100">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-bold text-lg text-gray-900">NOM {distillery.nom}</h3>
                        <p className="text-sm text-gray-700 mt-1">{distillery.name}</p>
                        <div className="flex items-center space-x-2 text-sm text-gray-600 mt-2">
                          <MapPin className="w-3 h-3" />
                          <span>{distillery.region}</span>
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <div className="flex items-center space-x-2 text-sm text-gray-500">
                            <Wine className="w-3 h-3" />
                            <span>{distillery.activeBrands} Active Brand{distillery.activeBrands !== 1 ? 's' : ''}</span>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            distillery.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                          }`}>
                            {distillery.status}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-400" />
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