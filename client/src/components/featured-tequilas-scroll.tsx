import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import type { Tequila } from "@shared/schema";

export default function FeaturedTequilasScroll() {
  const { data: tequilas, isLoading } = useQuery<Tequila[]>({
    queryKey: ["/api/tequilas/top", 5],
  });

  if (isLoading) {
    return (
      <section className="mb-6">
        <div className="px-4 mb-4">
          <h2 className="text-lg font-bold text-gray-900">Featured Tequilas</h2>
        </div>
        <div className="flex space-x-4 px-4 overflow-x-auto scrollbar-hide">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex-shrink-0 w-48 bg-gray-100 rounded-xl animate-pulse">
              <div className="h-48 bg-gray-200 rounded-t-xl"></div>
              <div className="p-4">
                <div className="h-4 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 bg-gray-200 rounded mb-2"></div>
                <div className="h-8 bg-gray-200 rounded"></div>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!tequilas || tequilas.length === 0) {
    return (
      <section className="mb-6">
        <div className="px-4 mb-4">
          <h2 className="text-lg font-bold text-gray-900">Featured Tequilas</h2>
        </div>
        <div className="px-4">
          <p className="text-gray-500">No featured tequilas available</p>
        </div>
      </section>
    );
  }

  return (
    <section className="mb-6">
      <div className="px-4 mb-4">
        <h2 className="text-lg font-bold text-gray-900">Featured Tequilas</h2>
      </div>
      
      <div className="flex space-x-3 pl-4 overflow-x-auto scrollbar-hide">
        {tequilas.slice(0, 5).map((tequila) => (
          <Link key={tequila.id} href={`/tequila/${tequila.id}`}>
            <div className="flex-shrink-0 w-36 bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow cursor-pointer">
              <div className="relative">
                <img 
                  src={tequila.imageUrl || "https://images.unsplash.com/photo-1613743983303-b3e89f8a2b80?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=300"} 
                  alt={tequila.name}
                  className="w-full h-52 object-contain rounded-t-xl bg-gray-50"
                />
                <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm rounded-full px-2 py-1">
                  <span className="text-sm font-bold brand-red">{tequila.rating} ⭐</span>
                </div>
              </div>
              <div className="p-3">
                <h3 className="font-bold text-gray-900 text-sm mb-1 line-clamp-1">{tequila.name}</h3>
                <p className="text-gray-600 text-xs mb-1 line-clamp-1">{tequila.brand}</p>
                <span className="text-xs text-gray-500">{tequila.type}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}