import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import type { Masterclass } from "@shared/schema";

export default function MasterclassSection() {
  const { data: masterclasses, isLoading } = useQuery<Masterclass[]>({
    queryKey: ["/api/masterclasses"],
  });

  if (isLoading) {
    return (
      <section className="mb-6">
        <div className="flex items-center justify-between px-4 mb-4">
          <div className="h-6 bg-gray-200 rounded w-32 animate-pulse"></div>
          <div className="h-4 bg-gray-200 rounded w-16 animate-pulse"></div>
        </div>
        <div className="flex space-x-4 px-4 overflow-x-auto scrollbar-hide">
          {[1, 2].map((i) => (
            <div key={i} className="flex-shrink-0 w-64 bg-white rounded-xl shadow-sm border border-gray-100 animate-pulse">
              <div className="w-full h-32 bg-gray-200 rounded-t-xl"></div>
              <div className="p-4">
                <div className="h-4 bg-gray-200 rounded mb-1"></div>
                <div className="h-3 bg-gray-200 rounded mb-2 w-24"></div>
                <div className="flex items-center justify-between">
                  <div className="h-3 bg-gray-200 rounded w-12"></div>
                  <div className="h-5 bg-gray-200 rounded-full w-16"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="mb-6">
      <div className="flex items-center justify-between px-4 mb-4">
        <h2 className="text-lg font-bold text-gray-900">Masterclasses</h2>
        <Link href="/my-masterclasses">
          <button className="brand-red font-semibold text-sm">See All</button>
        </Link>
      </div>
      
      <div className="flex space-x-4 px-4 overflow-x-auto scrollbar-hide">
        {masterclasses?.map((masterclass) => (
          <Link key={masterclass.id} href="/my-masterclasses">
            <div className="flex-shrink-0 w-64 bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow cursor-pointer">
              <img 
                src={masterclass.imageUrl || (masterclass.id === 1 
                  ? "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&h=400"
                  : "https://images.unsplash.com/photo-1551024506-0bccd828d307?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&h=400"
                )} 
                alt={`${masterclass.title} instructor`}
                className="w-full h-32 object-cover rounded-t-xl"
              />
              <div className="p-4">
                <h3 className="font-bold text-gray-900 text-sm mb-1">{masterclass.title}</h3>
                <p className="text-gray-600 text-xs mb-2">with {masterclass.instructor}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">{masterclass.duration}</span>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    masterclass.tier === 'free' 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {masterclass.tier === 'free' ? 'Free' : 'Premium'}
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
