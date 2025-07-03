import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import type { Tequila } from "@shared/schema";

export default function FeaturedHero() {
  const { data: featured, isLoading } = useQuery<Tequila>({
    queryKey: ["/api/tequila/featured"],
  });

  if (isLoading) {
    return (
      <section className="px-4 py-6">
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl p-6 shadow-sm animate-pulse">
          <div className="h-4 bg-gray-200 rounded mb-2 w-32"></div>
          <div className="w-full h-48 bg-gray-200 rounded-xl mb-4"></div>
          <div className="h-6 bg-gray-200 rounded mb-1 w-48"></div>
          <div className="h-4 bg-gray-200 rounded mb-3 w-64"></div>
          <div className="h-12 bg-gray-200 rounded-full w-32"></div>
        </div>
      </section>
    );
  }

  if (!featured) {
    return (
      <section className="px-4 py-6">
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-600 mb-2">FEATURED THIS WEEK</h2>
          <p className="text-gray-500">No featured tequila available</p>
        </div>
      </section>
    );
  }

  return (
    <section className="px-4 py-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h2 className="text-sm font-semibold text-gray-600 mb-2">FEATURED THIS WEEK</h2>
        <div className="relative mb-4">
          <img 
            src={featured.imageUrl || "https://images.unsplash.com/photo-1613743983303-b3e89f8a2b80?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=300"} 
            alt={`Featured ${featured.name}`}
            className="w-full h-64 object-contain rounded-xl bg-gray-50"
          />
          <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm rounded-full px-3 py-1">
            <span className="text-sm font-bold brand-red">{featured.rating} ⭐</span>
          </div>
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-1">{featured.name}</h3>
        <p className="text-gray-600 text-sm mb-3">{featured.description}</p>
        <Link href={`/tequila/${featured.id}`}>
          <button className="bg-brand-red hover:bg-brand-red-dark text-white px-6 py-3 rounded-full font-semibold touch-manipulation touch-target transition-colors">
            Learn More
          </button>
        </Link>
      </div>
    </section>
  );
}
