import MobileLayout from "@/components/mobile-layout";
import { Search, MapPin, Wine, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useState, useEffect } from "react";
import type { Brand } from "@shared/schema";
import { queryClient } from "@/lib/queryClient";

export default function NomLookup() {
  const [searchQuery, setSearchQuery] = useState("");

  // Force refetch on mount to get fresh data
  useEffect(() => {
    queryClient.invalidateQueries({ queryKey: ["/api/brands"] });
  }, []);

  const { data: brands, isLoading } = useQuery<Brand[]>({
    queryKey: ["/api/brands"],
    staleTime: 0,
    refetchOnMount: 'always',
  });

  // Group brands by NOM and filter by search
  const nomGroups = brands?.reduce((groups, brand) => {
    const nom = brand.nom;
    if (!groups[nom]) {
      groups[nom] = {
        nom,
        brands: [],
        region: brand.region,
        totalBrands: 0
      };
    }
    groups[nom].brands.push(brand);
    groups[nom].totalBrands++;
    return groups;
  }, {} as Record<string, { nom: string; brands: Brand[]; region: string; totalBrands: number }>);

  // Filter NOMs based on search
  const filteredNoms = Object.values(nomGroups || {}).filter(nomGroup => {
    return nomGroup.nom.toLowerCase().includes(searchQuery.toLowerCase()) ||
           nomGroup.brands.some(brand => brand.name.toLowerCase().includes(searchQuery.toLowerCase()));
  });

  // Sort by NOM number
  const sortedNoms = filteredNoms.sort((a, b) => a.nom.localeCompare(b.nom));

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
              {sortedNoms.length} Distilleries Found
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
              {sortedNoms.map((nomGroup) => (
                <Link key={nomGroup.nom} href={`/nom/${nomGroup.nom}`}>
                  <div className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow border border-gray-100">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-bold text-lg text-gray-900">NOM {nomGroup.nom}</h3>
                        <div className="flex items-center space-x-2 text-sm text-gray-600 mt-1">
                          <MapPin className="w-3 h-3" />
                          <span>{nomGroup.region}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-gray-500 mt-2">
                          <Wine className="w-3 h-3" />
                          <span>{nomGroup.totalBrands} Brand{nomGroup.totalBrands !== 1 ? 's' : ''}</span>
                        </div>
                        <div className="mt-2">
                          <p className="text-xs text-gray-600">
                            {nomGroup.brands.slice(0, 3).map(b => b.name).join(', ')}
                            {nomGroup.brands.length > 3 && `, +${nomGroup.brands.length - 3} more`}
                          </p>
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