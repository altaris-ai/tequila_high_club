import MobileLayout from "@/components/mobile-layout";
import { MapPin, Wine, ChevronLeft, Award } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useRoute } from "wouter";
import type { Brand } from "@shared/schema";

export default function NomDetail() {
  const [match, params] = useRoute("/nom/:nom");
  const nom = params?.nom;

  const { data: brands, isLoading } = useQuery<Brand[]>({
    queryKey: ["/api/brands"],
  });

  // Filter brands for this NOM
  const nomBrands = brands?.filter(brand => brand.nom === nom) || [];

  // Get region from first brand (all brands with same NOM should have same region)
  const region = nomBrands[0]?.region || "Unknown";

  return (
    <MobileLayout>
      <main className="pb-20 bg-white min-h-screen">
        {/* Header */}
        <section className="px-4 py-4 border-b border-gray-100">
          <div className="flex items-center space-x-4">
            <Link href="/nom-lookup">
              <button className="p-2 -ml-2 hover:bg-gray-100 rounded-lg transition-colors">
                <ChevronLeft className="w-5 h-5" />
              </button>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-gray-900">NOM {nom}</h1>
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <MapPin className="w-3 h-3" />
                <span>{region}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Distillery Info */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-r from-brand-red to-orange-500 text-white rounded-xl p-6">
            <div className="flex items-center space-x-3 mb-4">
              <Award className="w-8 h-8" />
              <h2 className="text-lg font-bold">Distillery NOM {nom}</h2>
            </div>
            <p className="text-white/90 text-sm mb-2">
              This distillery produces {nomBrands.length} different tequila brand{nomBrands.length !== 1 ? 's' : ''}.
            </p>
            <p className="text-white/80 text-xs">
              NOM (Norma Oficial Mexicana) is the official standard that regulates tequila production in Mexico. 
              Each distillery has a unique NOM number that appears on every bottle they produce.
            </p>
          </div>
        </section>

        {/* Brands from this NOM */}
        <section className="px-4">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Brands from this Distillery</h3>

          {isLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="bg-white rounded-xl p-4 shadow-sm animate-pulse border border-gray-100">
                  <div className="flex items-center space-x-4">
                    <div className="w-20 h-20 bg-gray-200 rounded-lg"></div>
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
              {nomBrands.map((brand) => (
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
                        <div className="flex items-center space-x-4 text-sm text-gray-500">
                          <div className="flex items-center space-x-1">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <span>{brand.status}</span>
                          </div>
                        </div>
                        <p className="text-sm text-gray-600 mt-2 line-clamp-2">{brand.description}</p>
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

        {/* Educational Content */}
        <section className="px-4 py-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">About NOM Certification</h3>
          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
            <p className="text-sm text-gray-700">
              The NOM certification ensures that all tequila is produced according to strict standards set by the Mexican government.
            </p>
            <p className="text-sm text-gray-700">
              When you see the same NOM number on different brands, it means they're produced at the same distillery, 
              though they may use different recipes and aging processes.
            </p>
            <p className="text-sm text-gray-700">
              Understanding NOMs can help you discover new tequilas that share production facilities with your favorites.
            </p>
          </div>
        </section>
      </main>
    </MobileLayout>
  );
}