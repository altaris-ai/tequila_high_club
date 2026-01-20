import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Star } from "lucide-react";
import type { Tequila } from "@shared/schema";

export default function TopTequilasSection() {
  const { data: topTequilas, isLoading } = useQuery<Tequila[]>({
    queryKey: ["/api/tequilas/top", 10],
  });

  if (isLoading) {
    return (
      <section className="px-4 mb-6">
        <div className="h-6 bg-gray-200 rounded w-48 mb-4 animate-pulse"></div>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center space-x-4 animate-pulse">
              <div className="w-8 h-8 bg-gray-200 rounded-full flex-shrink-0"></div>
              <div className="w-16 h-16 bg-gray-200 rounded-lg flex-shrink-0"></div>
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
      <div className="section-header mb-4">
        <h2 className="section-title">This Week's Top 10</h2>
        <Link href="/discover">
          <span className="section-link">View All</span>
        </Link>
      </div>
      
      <div className="space-y-2.5">
        {topTequilas.slice(0, 10).map((tequila, index) => (
          <Link key={tequila.id} href={`/tequila/${tequila.id}`}>
            <div className="premium-card-interactive p-3.5 flex items-center gap-3">
              <div className={`w-7 h-7 ${getRankColor(index)} rounded-full flex items-center justify-center flex-shrink-0 shadow-sm`}>
                <span className="text-white font-bold text-xs">{index + 1}</span>
              </div>
              <div className="w-14 h-14 rounded-lg bg-gradient-to-b from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 flex items-center justify-center flex-shrink-0">
                <img 
                  src={tequila.imageUrl || "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?ixlib=rb-4.0.3&auto=format&fit=crop&w=80&h=80"} 
                  alt={`${tequila.name} bottle`}
                  className="w-12 h-12 object-contain"
                />
              </div>
              <div className="flex-grow min-w-0">
                <h3 className="font-semibold text-foreground text-sm truncate">{tequila.name}</h3>
                <p className="text-muted-foreground text-xs truncate">{tequila.type}</p>
                <p className="text-muted-foreground/70 text-[11px]">{tequila.priceRange}</p>
              </div>
              <div className="flex items-center gap-1 bg-brand-red/10 px-2 py-1 rounded-full flex-shrink-0">
                <span className="text-brand-red font-bold text-sm">{tequila.rating}</span>
                <Star className="text-brand-red w-3.5 h-3.5 fill-current" />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
