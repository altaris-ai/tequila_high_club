import { useState, useEffect } from "react";
import { useParams, Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import MobileLayout from "@/components/mobile-layout";
import TequilaRatingModal from "@/components/tequila-rating-modal";
import CommunityRatings from "@/components/community-ratings";
import PageError from "@/components/page-error";
import { ShimmerSkeleton } from "@/components/shimmer-skeleton";
import { Star, ArrowLeft, Heart, ShoppingCart, Award, Beaker, Eye, Palette, Wine } from "lucide-react";
import { getTequilaImageUrl, IMAGE_PLACEHOLDERS } from "@/lib/image-utils";
import { useRecentlyViewed } from "@/hooks/use-recently-viewed";
import { motion } from "framer-motion";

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
  aromas: string[];
  flavors: string[];
}

function TequilaDetailSkeleton() {
  return (
    <main className="pb-20 bg-gray-50">
      <section className="bg-white">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <ShimmerSkeleton className="w-9 h-9" rounded="lg" />
          <ShimmerSkeleton className="h-5 w-28" />
          <ShimmerSkeleton className="w-9 h-9" rounded="lg" />
        </div>
        <div className="p-6">
          <div className="text-center mb-6">
            <ShimmerSkeleton className="w-32 h-40 mx-auto mb-4" rounded="lg" />
            <ShimmerSkeleton className="h-6 w-48 mx-auto mb-2" />
            <ShimmerSkeleton className="h-4 w-32 mx-auto mb-3" />
            <ShimmerSkeleton className="h-7 w-40 mx-auto" rounded="full" />
          </div>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <ShimmerSkeleton className="h-24" rounded="lg" />
            <ShimmerSkeleton className="h-24" rounded="lg" />
          </div>
          <ShimmerSkeleton className="h-5 w-24 mx-auto mb-3" />
          <div className="grid grid-cols-2 gap-3">
            <ShimmerSkeleton className="h-12" rounded="lg" />
            <ShimmerSkeleton className="h-12" rounded="lg" />
          </div>
        </div>
      </section>
      <section className="bg-white mt-2 p-6">
        <ShimmerSkeleton className="h-5 w-40 mb-4" />
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex justify-between py-3">
            <ShimmerSkeleton className="h-4 w-24" />
            <ShimmerSkeleton className="h-4 w-32" />
          </div>
        ))}
      </section>
    </main>
  );
}

export default function TequilaDetail() {
  const { tequilaId } = useParams();
  const { addRecentItem } = useRecentlyViewed();
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: tequila, isLoading, isError, refetch } = useQuery<TequilaDetail>({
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
        <TequilaDetailSkeleton />
      </MobileLayout>
    );
  }

  if (isError) {
    return (
      <MobileLayout>
        <main className="pb-20 min-h-screen flex items-center justify-center bg-gray-50">
          <PageError message="Couldn't load this tequila. Please try again." onRetry={() => refetch()} />
        </main>
      </MobileLayout>
    );
  }

  if (!tequila) {
    return (
      <MobileLayout>
        <main className="pb-20 min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
            <Wine className="w-8 h-8 text-gray-300" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Tequila Not Found</h2>
          <p className="text-gray-500 text-sm text-center mb-6 max-w-xs">The tequila you're looking for doesn't exist or may have been removed.</p>
          <Link href="/discover">
            <button className="bg-brand-red text-white px-6 py-3 rounded-full font-semibold text-sm shadow-sm">
              Explore Tequilas
            </button>
          </Link>
        </main>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout>
      <main className="pb-24 bg-gray-50">
        <section className="bg-white">
          <div className="flex items-center justify-between p-4 border-b border-gray-100">
            <Link href={`/brand/${tequila.brandId}`}>
              <button className="p-2 -ml-2 rounded-lg hover:bg-gray-100 transition-colors">
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
            </Link>
            <h1 className="font-bold text-gray-900 text-[15px]">Tequila Details</h1>
            <button className="p-2 -mr-2 rounded-lg hover:bg-gray-100 transition-colors">
              <Heart className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          <div className="p-6">
            <motion.div 
              className="text-center mb-6"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className="w-32 h-40 mx-auto mb-4 rounded-xl overflow-hidden bg-gray-50 flex items-center justify-center shadow-sm">
                <img 
                  src={getTequilaImageUrl(tequila.imageUrl)}
                  alt={tequila.name}
                  className="w-full h-full object-contain"
                  onError={(e) => { e.currentTarget.src = IMAGE_PLACEHOLDERS.tequila; }}
                />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-1">{tequila.name}</h2>
              <Link href={`/brand/${tequila.brandId}`}>
                <p className="brand-red font-medium text-sm mb-2 hover:underline">{tequila.brand}</p>
              </Link>
              <div className="inline-flex items-center gap-2 bg-gray-100 text-gray-700 px-3 py-1.5 rounded-full text-sm">
                <span>{tequila.type}</span>
                {tequila.nom && (
                  <>
                    <span className="text-gray-300">•</span>
                    <span>NOM {tequila.nom}</span>
                  </>
                )}
              </div>
            </motion.div>

            <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="bg-orange-50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-orange-600 mb-0.5">{tequila.panelRating}</div>
                <div className="text-sm text-orange-700 font-medium">Panel Rating</div>
                <div className="text-xs text-orange-500/70">Expert Score</div>
              </div>
              <div className="bg-yellow-50 rounded-xl p-4 text-center">
                <div className="flex items-center justify-center gap-1 mb-0.5">
                  <span className="text-2xl font-bold text-yellow-600">{tequila.communityRating}</span>
                  <Star className="w-5 h-5 text-yellow-500 fill-current" />
                </div>
                <div className="text-sm text-yellow-700 font-medium">Community</div>
                <div className="text-xs text-yellow-500/70">{tequila.totalRatings} ratings</div>
              </div>
            </div>

            <div className="mb-2">
              <div className="text-center mb-4">
                <div className="text-lg font-bold text-gray-900">{tequila.priceRange}</div>
                <div className="text-sm text-gray-500">Average retail price</div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Link href="/find-store">
                  <motion.button 
                    className="bg-brand-red text-white rounded-xl py-3 font-semibold text-sm flex items-center justify-center gap-2 w-full shadow-sm"
                    whileTap={{ scale: 0.97 }}
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>Find Store</span>
                  </motion.button>
                </Link>
                <motion.button 
                  onClick={() => setIsRatingModalOpen(true)}
                  className="bg-yellow-500 text-white rounded-xl py-3 font-semibold text-sm flex items-center justify-center gap-2 shadow-sm"
                  whileTap={{ scale: 0.97 }}
                >
                  <Star className="w-4 h-4" />
                  <span>Rate Tequila</span>
                </motion.button>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white mt-2 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Beaker className="w-5 h-5 brand-red" />
            <h3 className="text-lg font-bold text-gray-900">Production Details</h3>
          </div>
          
          <div className="space-y-0">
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
              <div key={index} className="flex justify-between items-start py-3 border-b border-gray-100 last:border-b-0">
                <span className="text-sm font-medium text-gray-500 flex-shrink-0">{item.label}</span>
                <span className="text-sm text-gray-900 text-right ml-4 max-w-[60%]">{item.value}</span>
              </div>
            ))}
          </div>
        </section>

        {tequila.aromas && tequila.aromas.length > 0 && (
          <section className="bg-white mt-2 p-6">
            <h3 className="text-base font-bold text-gray-900 mb-4 text-center uppercase tracking-wide">Aromas Detected</h3>
            
            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
              {tequila.aromas.map((aroma, index) => {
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
                    <div className={`w-14 h-14 rounded-full flex items-center justify-center shadow-sm ${getAromaColor(aroma)} ${getTextColor(aroma)}`}>
                      <Eye className="w-5 h-5" />
                    </div>
                    <div className="text-xs text-gray-700 mt-2 text-center w-16 leading-tight">
                      {aroma}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {tequila.flavors && tequila.flavors.length > 0 && (
          <section className="bg-white mt-2 p-6">
            <h3 className="text-base font-bold text-gray-900 mb-4 text-center uppercase tracking-wide">Flavors Detected</h3>
            
            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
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
                    <div className={`w-14 h-14 rounded-full flex items-center justify-center shadow-sm ${getFlavorColor(flavor)} ${getTextColor(flavor)}`}>
                      <Palette className="w-5 h-5" />
                    </div>
                    <div className="text-xs text-gray-700 mt-2 text-center w-16 leading-tight">
                      {flavor}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {tequila.description && (
          <section className="bg-white mt-2 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-3">About This Tequila</h3>
            <p className="text-gray-600 leading-relaxed text-[15px]">{tequila.description}</p>
          </section>
        )}

        <section className="bg-white mt-2 p-6">
          <div className="text-center">
            <Link href={`/brand/${tequila.brandId}`}>
              <motion.button 
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 py-3 rounded-full font-medium text-sm transition-colors"
                whileTap={{ scale: 0.97 }}
              >
                VIEW ALL {tequila.brand.toUpperCase()}
              </motion.button>
            </Link>
          </div>
        </section>

        <section className="bg-white mt-2 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-1 text-center">Ratings</h3>
          <p className="text-sm text-gray-500 text-center mb-6">Personal Scores & Reviews From Our Club</p>
          <CommunityRatings tequilaId={tequila.id} />
        </section>
      </main>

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
