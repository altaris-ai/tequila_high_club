import MobileLayout from "@/components/mobile-layout";
import { MapPin, Wine, ChevronLeft, Award } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useRoute } from "wouter";
import type { Brand, Distillery } from "@shared/schema";

export default function NomDetail() {
  const [match, params] = useRoute("/nom/:nom");
  const nom = params?.nom;

  const { data: distillery, isLoading: isLoadingDistillery } = useQuery<Distillery>({
    queryKey: [`/api/distilleries/nom/${nom}`],
    enabled: !!nom,
  });

  const { data: brands, isLoading: isLoadingBrands } = useQuery<Brand[]>({
    queryKey: [`/api/distilleries/${distillery?.id}/brands`],
    enabled: !!distillery?.id,
  });

  const isLoading = isLoadingDistillery || isLoadingBrands;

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
                <span>{distillery?.region || "Loading..."}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Distillery Info */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-r from-brand-red to-orange-500 text-white rounded-xl p-6">
            <div className="flex items-center space-x-3 mb-4">
              <Award className="w-8 h-8" />
              <h2 className="text-lg font-bold">{distillery?.name || `Distillery NOM ${nom}`}</h2>
            </div>
            <p className="text-white/90 text-sm mb-2">
              This distillery {distillery?.status === 'Active' ? 'produces' : 'produced'} {distillery?.activeBrands || 0} different tequila brand{distillery?.activeBrands !== 1 ? 's' : ''}.
            </p>
            <div className="text-white/90 text-xs space-y-1 mb-3">
              <p>Location: {distillery?.city || "Tequila"}, {distillery?.state || "Jalisco"}</p>
              <p>Region: {distillery?.region || "Unknown"}</p>
              <p>Status: {distillery?.status || "Unknown"}</p>
            </div>
            <p className="text-white/80 text-xs">
              NOM (Norma Oficial Mexicana) is the official standard that regulates tequila production in Mexico. 
              Each distillery has a unique NOM number that appears on every bottle they produce.
            </p>
          </div>
        </section>

        {/* Production Details */}
        {distillery && (
          <section className="px-4 pb-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Production Methods</h3>
              <div className="space-y-3 text-sm">
                <div>
                  <span className="font-medium text-gray-700">Cooking:</span>
                  <p className="text-gray-600 mt-1">
                    {distillery.cookingMethods?.length > 0 
                      ? distillery.cookingMethods.join(", ")
                      : "Stone/Brick Ovens, Acid-Thermal Hydrolysis"}
                  </p>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Extraction:</span>
                  <p className="text-gray-600 mt-1">
                    {distillery.extractionMethods?.length > 0 
                      ? distillery.extractionMethods.join(", ")
                      : "Tahona, Roller Mill"}
                  </p>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Fermentation:</span>
                  <p className="text-gray-600 mt-1">
                    {distillery.fermentationMethods?.length > 0 
                      ? distillery.fermentationMethods.join(", ")
                      : "Stainless steel tanks, 100% agave"}
                  </p>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Distillation:</span>
                  <p className="text-gray-600 mt-1">
                    {distillery.distillationMethods?.length > 0 
                      ? distillery.distillationMethods.join(", ")
                      : "Copper Pot"}
                  </p>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Aging:</span>
                  <p className="text-gray-600 mt-1">
                    {distillery.agingMethods?.length > 0 
                      ? distillery.agingMethods.join(", ")
                      : "American White Oak barrels"}
                  </p>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Water Source:</span>
                  <p className="text-gray-600 mt-1">{distillery.waterSource || "Deep well water"}</p>
                </div>
              </div>
              
              {/* Additional Info */}
              <div className="mt-6 pt-6 border-t border-gray-200 space-y-2">
                {distillery.ranking && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-700">Distillery Ranking:</span>
                    <span className="text-gray-600">#{distillery.ranking} of top 139 distilleries</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-gray-700">Private Labels:</span>
                  <span className="text-gray-600">
                    {distillery.privateLabelsAvailable ? "Open to contracts" : "Not available"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-gray-700">Tours:</span>
                  <span className="text-gray-600">
                    {distillery.toursAvailable ? "Available" : "Not available"}
                  </span>
                </div>
              </div>
            </div>
          </section>
        )}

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
          ) : brands && brands.length > 0 ? (
            <div className="space-y-4">
              {brands.map((brand) => (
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
          ) : (
            <div className="bg-gray-50 rounded-xl p-6 text-center">
              <Wine className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600 font-medium mb-2">No Brands Currently Listed</p>
              <p className="text-sm text-gray-500">
                {distillery?.status === 'Active' 
                  ? "This distillery is active but we haven't catalogued their brands yet."
                  : "This distillery is no longer actively producing tequila."}
              </p>
              <p className="text-sm text-gray-500 mt-4">
                The distillery records show {distillery?.activeBrands || 0} active brand{distillery?.activeBrands !== 1 ? 's' : ''}.
              </p>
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