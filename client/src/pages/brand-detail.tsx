import { useParams, Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import MobileLayout from "@/components/mobile-layout";
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";
import { Star, ArrowLeft, Heart, MapPin, Award } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { getBrandImageUrl, getTequilaImageUrl, IMAGE_PLACEHOLDERS } from "@/lib/image-utils";

interface Brand {
  id: number;
  name: string;
  region: string;
  nom: string;
  status: string;
  imageUrl: string;
  description: string;
  likes: number;
}

interface BrandTequila {
  id: number;
  name: string;
  type: string;
  panelRating: number;
  communityRating: number;
  imageUrl: string;
  priceRange: string;
}

export default function BrandDetail() {
  const { brandId } = useParams();
  const [selectedType, setSelectedType] = useState<string>("All");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: brand, isLoading: brandLoading, isError: brandError, refetch: refetchBrand } = useQuery<Brand>({
    queryKey: [`/api/brands/${brandId}`],
  });

  const { data: allTequilas, isLoading: tequilasLoading } = useQuery<BrandTequila[]>({
    queryKey: [`/api/brands/${brandId}/tequilas`],
  });

  // Mutation to like a tequila (this will be for individual tequilas, but for now we'll use the first tequila as example)
  const likeMutation = useMutation({
    mutationFn: async (tequilaId: number) => {
      return apiRequest("POST", `/api/tequilas/${tequilaId}/like`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Added to your liked tequilas!",
      });
      // Invalidate brand data to refresh likes count
      queryClient.invalidateQueries({ queryKey: [`/api/brands/${brandId}`] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to like tequila. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleLikeTequila = () => {
    // For now, we'll like the first tequila from this brand
    if (allTequilas && allTequilas.length > 0) {
      likeMutation.mutate(allTequilas[0].id);
    }
  };

  // Filter and sort tequilas based on selected type
  const tequilas = useMemo(() => {
    let filtered = allTequilas?.filter(tequila => 
      selectedType === "All" || tequila.type === selectedType
    ) || [];

    // When "All" is selected, sort by price (highest to lowest)
    if (selectedType === "All" && filtered.length > 0) {
      filtered = [...filtered].sort((a, b) => {
        // Extract numeric price from price range strings like "$110 - $165"
        const getPriceValue = (priceRange: string | null | undefined) => {
          if (!priceRange) return 0;
          const match = priceRange.match(/\$(\d+)/);
          return match ? parseInt(match[1]) : 0;
        };
        
        const priceA = getPriceValue(a.priceRange);
        const priceB = getPriceValue(b.priceRange);
        
        return priceB - priceA; // Sort highest to lowest
      });
    } else {
      // For specific type filters, maintain original order (by type hierarchy)
      filtered = [...filtered].sort((a, b) => {
        const typeOrder = ['Blanco', 'Rosa', 'Reposado', 'Añejo', 'Extra Añejo'];
        return typeOrder.indexOf(a.type) - typeOrder.indexOf(b.type);
      });
    }

    return filtered;
  }, [allTequilas, selectedType]);

  // Get unique types for filter buttons in correct order
  const availableTypes = allTequilas ? Array.from(new Set(allTequilas.map(t => t.type))) : [];
  const typeOrder = ['Blanco', 'Rosa', 'Reposado', 'Añejo', 'Extra Añejo'];
  const orderedTypes = typeOrder.filter(type => availableTypes.includes(type));
  const tequilaTypes = ["All", ...orderedTypes];

  if (brandLoading || tequilasLoading) return <MobileLayout><ContentSkeleton variant="detail" count={1} /></MobileLayout>;
  if (brandError) return <MobileLayout><ErrorState onRetry={() => refetchBrand()} /></MobileLayout>;

  if (!brand) {
    return (
      <MobileLayout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-xl font-bold text-gray-900 mb-2">Brand Not Found</h2>
            <p className="text-gray-600 mb-4">The brand you're looking for doesn't exist.</p>
            <Link href="/discover">
              <button className="bg-brand-red text-white px-6 py-3 rounded-full font-semibold">
                Explore Brands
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
            <Link href="/discover">
              <button className="p-2 -ml-2">
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
            </Link>
            <h1 className="font-bold text-gray-900">Brand Details</h1>
            <button className="p-2 -mr-2">
              <Heart className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          {/* Brand Hero */}
          <div className="p-6 text-center">
            <div className="w-24 h-24 mx-auto mb-4 rounded-xl overflow-hidden bg-gray-100">
              <img 
                src={getBrandImageUrl(brand.imageUrl)}
                alt={brand.name}
                className="w-full h-full object-cover"
                onError={(e) => { e.currentTarget.src = IMAGE_PLACEHOLDERS.brand; }}
              />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">{brand.name}</h2>
            <div className="flex items-center justify-center space-x-4 text-sm text-gray-600 mb-4">
              <div className="flex items-center space-x-1">
                <MapPin className="w-4 h-4" />
                <span>{brand.region}</span>
              </div>
              <Link href={`/nom/${brand.nom}`}>
                <div className="flex items-center space-x-1 hover:text-brand-red transition-colors cursor-pointer">
                  <Award className="w-4 h-4" />
                  <span>NOM {brand.nom}</span>
                </div>
              </Link>
            </div>
            <div className="inline-flex items-center space-x-2 bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>{brand.status}</span>
            </div>
          </div>

          {/* Brand Stats */}
          <div className="px-6 pb-6">
            <div className="grid grid-cols-3 gap-4 bg-gray-50 rounded-xl p-4">
              <div className="text-center">
                <div className="text-lg font-bold text-gray-900">{allTequilas?.length || 0}</div>
                <div className="text-xs text-gray-500">Products</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-gray-900">{brand.likes}</div>
                <div className="text-xs text-gray-500">Likes</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-gray-900">
                  {tequilas ? (tequilas.reduce((sum, t) => sum + t.communityRating, 0) / tequilas.length).toFixed(1) : '0'}
                </div>
                <div className="text-xs text-gray-500">Avg Rating</div>
              </div>
            </div>
          </div>

          {/* Description */}
          {brand.description && (
            <div className="px-6 pb-6">
              <h3 className="font-bold text-gray-900 mb-2">About {brand.name}</h3>
              <p className="text-gray-700 text-sm leading-relaxed">{brand.description}</p>
            </div>
          )}
        </section>

        {/* Tequila Types Filter */}
        <section className="bg-white px-4 py-3 border-b border-gray-100 mt-1">
          <div className="flex space-x-3 overflow-x-auto scrollbar-hide">
            {tequilaTypes.map((filter) => (
              <button
                key={filter}
                onClick={() => setSelectedType(filter)}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap ${
                  filter === selectedType 
                    ? 'bg-brand-red text-white' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </section>

        {/* Tequila Products */}
        <section className="px-4 py-4">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Products</h3>
          
          {!tequilas || tequilas.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-gray-500 mb-2">No tequilas found for this brand</div>
              <p className="text-sm text-gray-400">Check back later for updates</p>
            </div>
          ) : (
            <div className="space-y-4">
              {tequilas.map((tequila) => (
                <Link key={tequila.id} href={`/tequila/${tequila.id}`}>
                  <div className="bg-white rounded-xl p-4 shadow-sm">
                    <div className="flex items-center space-x-4">
                      <div className="w-16 h-20 bg-white rounded-lg flex items-center justify-center overflow-hidden">
                        <img 
                          src={getTequilaImageUrl(tequila.imageUrl)}
                          alt={tequila.name}
                          className="w-full h-full object-contain"
                          onError={(e) => { e.currentTarget.src = IMAGE_PLACEHOLDERS.tequila; }}
                        />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900">{tequila.name}</h4>
                        <p className="text-gray-600 text-sm">{tequila.type}</p>
                        <p className="text-gray-500 text-xs mt-1">{tequila.priceRange}</p>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center space-x-2">
                          <div className="text-center">
                            <div className="text-sm font-bold brand-red">{tequila.panelRating}</div>
                            <div className="text-xs text-gray-500">Panel</div>
                          </div>
                          <div className="text-center">
                            <div className="flex items-center space-x-1">
                              <span className="text-sm font-bold brand-red">{tequila.communityRating}</span>
                              <Star className="w-3 h-3 brand-red fill-current" />
                            </div>
                            <div className="text-xs text-gray-500">Community</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Action Buttons */}
        <section className="px-4 py-4">
          <div className="space-y-3">
            <button 
              onClick={handleLikeTequila}
              disabled={likeMutation.isPending}
              className="w-full bg-brand-red hover:bg-brand-red-dark text-white rounded-xl py-3 font-semibold transition-colors disabled:opacity-50"
            >
              {likeMutation.isPending ? 'Adding...' : 'I Like This Tequila'}
            </button>
            <Link href="/club">
              <button className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl py-3 font-semibold transition-colors">
                View All Reviews
              </button>
            </Link>
          </div>
        </section>
      </main>
    </MobileLayout>
  );
}