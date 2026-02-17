import { useState, useEffect } from "react";
import { useParams, Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import MobileLayout from "@/components/mobile-layout";
import TequilaRatingModal from "@/components/tequila-rating-modal";
import CommunityRatings from "@/components/community-ratings";
import { Star, ArrowLeft, Heart, ShoppingCart, Award, Beaker, Eye, Palette } from "lucide-react";
import { getTequilaImageUrl, IMAGE_PLACEHOLDERS } from "@/lib/image-utils";
import { useRecentlyViewed } from "@/hooks/use-recently-viewed";

interface TequilaDetail {
  id: number;
  name: string;
  brand: string;
  brandId: number;
  type: string;
  category: string;
  description: string;
  panelRating: number;
  communityRating: number;
  totalRatings: number;
  priceRange: string;
  imageUrl: string;
  isFeatured: boolean;
  
  // Production details
  nom: string;
  agaveType: string;
  agaveRegion: string;
  region: string;
  cooking: string;
  extraction: string;
  waterSource: string;
  fermentation: string;
  distillation: string;
  still: string;
  aging: string;
  abv: number;
  proof: number;
  other: string;
  
  // Flavor profiles
  aromas: string[];
  flavors: string[];
}

export default function TequilaDetail() {
  const { tequilaId } = useParams();
  const { addRecentItem } = useRecentlyViewed();
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: tequila, isLoading } = useQuery<TequilaDetail>({
    queryKey: [`/api/tequilas/${tequilaId}`],
  });

  useEffect(() => {
    if (tequila) {
      addRecentItem({
        id: tequila.id,
        name: tequila.name,
        type: tequila.type,
        imageUrl: tequila.imageUrl || '',
      });
    }
  }, [tequila?.id]);

  const submitRatingMutation = useMutation({
    mutationFn: async (ratings: { aroma: number; flavor: number; finish: number; recommend: number; value: number; title?: string; content?: string }) => {
      return apiRequest(`/api/tequilas/${tequilaId}/reviews`, 'POST', {
        aromaRating: ratings.aroma,
        flavorRating: ratings.flavor,
        finishRating: ratings.finish,
        recommendRating: ratings.recommend,
        valueRating: ratings.value,
        totalRating: ratings.aroma + ratings.flavor + ratings.finish + ratings.recommend + ratings.value,
        title: ratings.title || null,
        content: ratings.content || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/tequilas/${tequilaId}/reviews`] });
      queryClient.invalidateQueries({ queryKey: [`/api/tequilas/${tequilaId}`] });
      setIsRatingModalOpen(false);
    },
  });

  if (isLoading) {
    return (
      <MobileLayout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-red"></div>
        </div>
      </MobileLayout>
    );
  }

  if (!tequila) {
    return (
      <MobileLayout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-xl font-bold text-gray-900 mb-2">Tequila Not Found</h2>
            <p className="text-gray-600 mb-4">The tequila you're looking for doesn't exist.</p>
            <Link href="/discover">
              <button className="bg-brand-red text-white px-6 py-3 rounded-full font-semibold">
                Explore Tequilas
              </button>
            </Link>
          </div>
        </div>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50">
        {/* Header */}
        <section className="bg-white">
          <div className="flex items-center justify-between p-4 border-b border-gray-100">
            <Link href={`/brand/${tequila.brandId}`}>
              <button className="p-2 -ml-2">
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
            </Link>
            <h1 className="font-bold text-gray-900">Tequila Details</h1>
            <button className="p-2 -mr-2">
              <Heart className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          {/* Product Hero */}
          <div className="p-6">
            <div className="text-center mb-6">
              <div className="w-32 h-40 mx-auto mb-4 rounded-xl overflow-hidden bg-gray-50 flex items-center justify-center">
                <img 
                  src={getTequilaImageUrl(tequila.imageUrl)}
                  alt={tequila.name}
                  className="w-full h-full object-contain"
                  onError={(e) => { e.currentTarget.src = IMAGE_PLACEHOLDERS.tequila; }}
                />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-1">{tequila.name}</h2>
              <Link href={`/brand/${tequila.brandId}`}>
                <p className="brand-red font-medium text-sm mb-2">{tequila.brand}</p>
              </Link>
              <div className="inline-flex items-center space-x-2 bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm mb-4">
                <span>{tequila.type}</span>
                <span>•</span>
                <span>NOM {tequila.nom}</span>
              </div>
            </div>

            {/* Ratings */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-orange-50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-orange-600 mb-1">{tequila.panelRating}</div>
                <div className="text-sm text-orange-600 font-medium">Panel Rating</div>
                <div className="text-xs text-gray-500">Expert Score</div>
              </div>
              <div className="bg-yellow-50 rounded-xl p-4 text-center">
                <div className="flex items-center justify-center space-x-1 mb-1">
                  <span className="text-2xl font-bold text-yellow-600">{tequila.communityRating}</span>
                  <Star className="w-5 h-5 text-yellow-500 fill-current" />
                </div>
                <div className="text-sm text-yellow-600 font-medium">Community</div>
                <div className="text-xs text-gray-500">{tequila.totalRatings} ratings</div>
              </div>
            </div>

            {/* Price and Actions */}
            <div className="mb-6">
              <div className="text-center mb-4">
                <div className="text-lg font-bold text-gray-900">{tequila.priceRange}</div>
                <div className="text-sm text-gray-500">Average retail price</div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Link href="/find-store">
                  <button className="bg-brand-red hover:bg-brand-red-dark text-white rounded-xl py-3 font-semibold transition-colors flex items-center justify-center space-x-2 w-full">
                    <ShoppingCart className="w-4 h-4" />
                    <span>Find Store</span>
                  </button>
                </Link>
                <button 
                  onClick={() => setIsRatingModalOpen(true)}
                  className="bg-yellow-500 hover:bg-yellow-600 text-white rounded-xl py-3 font-semibold transition-colors flex items-center justify-center space-x-2"
                >
                  <Star className="w-4 h-4" />
                  <span>Rate Tequila</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Production Details */}
        <section className="bg-white mt-1 p-6">
          <div className="flex items-center space-x-2 mb-4">
            <Beaker className="w-5 h-5 brand-red" />
            <h3 className="text-lg font-bold text-gray-900">Production Details</h3>
          </div>
          
          <div className="space-y-3">
            {[
              { label: "Region", value: tequila.region },
              { label: "Agave Type", value: tequila.agaveType },
              { label: "Agave Region", value: tequila.agaveRegion },
              { label: "Cooking", value: tequila.cooking },
              { label: "Extraction", value: tequila.extraction },
              { label: "Water Source", value: tequila.waterSource },
              { label: "Fermentation", value: tequila.fermentation },
              { label: "Distillation", value: tequila.distillation },
              { label: "Still", value: tequila.still },
              { label: "Aging", value: tequila.aging || "None" },
              { label: "ABV/Proof", value: `${tequila.abv}% (${tequila.proof}-proof)` },
              { label: "Other", value: tequila.other }
            ].filter(item => item.value).map((item, index) => (
              <div key={index} className="flex justify-between items-start py-2 border-b border-gray-100 last:border-b-0">
                <span className="text-sm font-medium text-gray-600 flex-shrink-0">{item.label}</span>
                <span className="text-sm text-gray-900 text-right ml-4">{item.value}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Aroma Profile */}
        {tequila.aromas && tequila.aromas.length > 0 && (
          <section className="bg-white mt-1 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-1 text-center">AROMAS DETECTED</h3>
            
            <div className="flex space-x-4 overflow-x-auto pb-4 pt-4">
              {tequila.aromas.map((aroma, index) => {
                // Color mapping for different aromas
                const getAromaColor = (aromaName: string) => {
                  const name = aromaName.toLowerCase();
                  if (name.includes('agave') || name.includes('cooked')) return 'bg-amber-700';
                  if (name.includes('pepper') || name.includes('black')) return 'bg-gray-800';
                  if (name.includes('mint') || name.includes('vegetal')) return 'bg-green-400';
                  if (name.includes('citrus')) return 'bg-orange-500';
                  if (name.includes('vanilla')) return 'bg-yellow-100 border-2 border-yellow-300';
                  if (name.includes('alcohol')) return 'bg-gray-300';
                  if (name.includes('wine')) return 'bg-red-500';
                  if (name.includes('berry') || name.includes('strawberry')) return 'bg-pink-500';
                  if (name.includes('floral')) return 'bg-pink-400';
                  if (name.includes('caramel') || name.includes('oak')) return 'bg-amber-600';
                  if (name.includes('coffee') || name.includes('chocolate')) return 'bg-amber-900';
                  if (name.includes('mineral') || name.includes('herbal')) return 'bg-gray-600';
                  return 'bg-blue-500';
                };
                
                const getTextColor = (aromaName: string) => {
                  const name = aromaName.toLowerCase();
                  if (name.includes('vanilla')) return 'text-yellow-800';
                  if (name.includes('alcohol')) return 'text-gray-800';
                  return 'text-white';
                };
                
                return (
                  <div key={index} className="flex flex-col items-center flex-shrink-0">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center ${getAromaColor(aroma)} ${getTextColor(aroma)}`}>
                      <Eye className="w-5 h-5" />
                    </div>
                    <div className="text-xs text-gray-700 mt-2 text-center max-w-16 leading-tight">
                      {aroma}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Flavor Profile */}
        {tequila.flavors && tequila.flavors.length > 0 && (
          <section className="bg-white mt-1 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-1 text-center">FLAVORS DETECTED</h3>
            
            <div className="flex space-x-4 overflow-x-auto pb-4 pt-4">
              {tequila.flavors.map((flavor, index) => {
                const getFlavorColor = (flavorName: string) => {
                  const name = flavorName.toLowerCase();
                  if (name.includes('agave') || name.includes('cooked')) return 'bg-amber-700';
                  if (name.includes('pepper') || name.includes('black')) return 'bg-gray-800';
                  if (name.includes('mint') || name.includes('vegetal')) return 'bg-green-400';
                  if (name.includes('citrus')) return 'bg-orange-500';
                  if (name.includes('vanilla')) return 'bg-yellow-100 border-2 border-yellow-300';
                  if (name.includes('alcohol')) return 'bg-gray-300';
                  if (name.includes('wine')) return 'bg-red-500';
                  if (name.includes('strawberry') || name.includes('berry')) return 'bg-pink-500';
                  if (name.includes('smooth') || name.includes('clean')) return 'bg-blue-100 border-2 border-blue-300';
                  if (name.includes('caramel') || name.includes('oak')) return 'bg-amber-600';
                  if (name.includes('coffee') || name.includes('chocolate')) return 'bg-amber-900';
                  return 'bg-green-600';
                };
                
                const getTextColor = (flavorName: string) => {
                  const name = flavorName.toLowerCase();
                  if (name.includes('vanilla') || name.includes('smooth') || name.includes('clean')) return 'text-gray-800';
                  if (name.includes('alcohol')) return 'text-gray-800';
                  return 'text-white';
                };
                
                return (
                  <div key={index} className="flex flex-col items-center flex-shrink-0">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center ${getFlavorColor(flavor)} ${getTextColor(flavor)}`}>
                      <Palette className="w-5 h-5" />
                    </div>
                    <div className="text-xs text-gray-700 mt-2 text-center max-w-16 leading-tight">
                      {flavor}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Description */}
        {tequila.description && (
          <section className="bg-white mt-1 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-3">About This Tequila</h3>
            <p className="text-gray-700 leading-relaxed">{tequila.description}</p>
          </section>
        )}

        {/* View All Brand Button */}
        <section className="bg-white mt-1 p-6">
          <div className="text-center">
            <Link href={`/brand/${tequila.brandId}`}>
              <button className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 py-3 rounded-full font-medium transition-colors">
                VIEW ALL {tequila.brand.toUpperCase()}
              </button>
            </Link>
          </div>
        </section>

        {/* Club Ratings */}
        <section className="bg-white mt-1 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-1 text-center">Ratings</h3>
          <p className="text-sm text-gray-600 text-center mb-6">Personal Scores & Reviews From Our Club</p>
          
          <CommunityRatings tequilaId={tequila.id} />
        </section>

      </main>

      {/* Rating Modal */}
      <TequilaRatingModal
        isOpen={isRatingModalOpen}
        onClose={() => setIsRatingModalOpen(false)}
        tequilaName={tequila.name}
        onSubmitRating={(ratings) => {
          submitRatingMutation.mutate(ratings);
        }}
      />
    </MobileLayout>
  );
}