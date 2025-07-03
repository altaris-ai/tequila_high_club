import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Star } from "lucide-react";
import type { Tequila } from "@shared/schema";

export default function TopTequilasSection() {
  const { data: topTequilas, isLoading } = useQuery<Tequila[]>({
    queryKey: ["/api/tequilas/top"],
  });

  if (isLoading) {
    return (
      <section className="px-4 mb-6">
        <div className="h-6 bg-gray-200 rounded w-48 mb-4 animate-pulse"></div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center space-x-4 animate-pulse">
              <div className="w-8 h-8 bg-gray-200 rounded-full flex-shrink-0"></div>
              <div className="w-12 h-12 bg-gray-200 rounded-lg flex-shrink-0"></div>
              <div className="flex-grow min-w-0">
                <div className="h-4 bg-gray-200 rounded mb-1"></div>
                <div className="h-3 bg-gray-200 rounded mb-1 w-24"></div>
                <div className="h-3 bg-gray-200 rounded w-20"></div>
              </div>
              <div className="h-4 bg-gray-200 rounded w-8 flex-shrink-0"></div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!topTequilas || topTequilas.length === 0) {
    return (
      <section className="px-4 mb-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">This Week's Top 10</h2>
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <p className="text-gray-500">No tequilas available</p>
        </div>
      </section>
    );
  }

  const getRankColor = (index: number) => {
    if (index === 0) return "bg-brand-red";
    if (index === 1) return "bg-gray-400";
    if (index === 2) return "bg-amber-600";
    return "bg-gray-300";
  };

  return (
    <section className="px-4 mb-6">
      <h2 className="text-lg font-bold text-gray-900 mb-4">This Week's Top 10</h2>
      
      <div className="space-y-3">
        {topTequilas.slice(0, 3).map((tequila, index) => (
          <Link key={tequila.id} href={`/tequila/${tequila.id}`}>
            <div className="bg-white rounded-xl border border-gray-100 p-4 flex items-center space-x-4 hover:shadow-md transition-shadow cursor-pointer">
              <div className={`w-8 h-8 ${getRankColor(index)} rounded-full flex items-center justify-center flex-shrink-0`}>
                <span className="text-white font-bold text-sm">{index + 1}</span>
              </div>
              <img 
                src={tequila.imageUrl || "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?ixlib=rb-4.0.3&auto=format&fit=crop&w=80&h=80"} 
                alt={`${tequila.name} bottle`}
                className="w-12 h-12 object-cover rounded-lg flex-shrink-0"
              />
              <div className="flex-grow min-w-0">
                <h3 className="font-semibold text-gray-900 text-sm truncate">{tequila.name}</h3>
                <p className="text-gray-600 text-xs truncate">{tequila.type}</p>
                <p className="text-gray-500 text-xs">{tequila.priceRange}</p>
              </div>
              <div className="flex items-center space-x-1 flex-shrink-0">
                <span className="brand-red font-bold text-sm">{tequila.rating}</span>
                <Star className="brand-red w-4 h-4 fill-current" />
              </div>
            </div>
          </Link>
        ))}
      </div>
      
      <Link href="/tequilas">
        <button className="w-full mt-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl py-3 font-semibold touch-manipulation touch-target transition-colors">
          View Complete Rankings
        </button>
      </Link>
    </section>
  );
}
