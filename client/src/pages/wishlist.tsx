import MobileLayout from "@/components/mobile-layout";
import { Heart, Star, Trash2, Loader2, AlertCircle } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAppUser } from "@/hooks/use-app-user";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Link } from "wouter";

interface WishlistItem {
  id: number;
  userId: number;
  tequilaId: number;
  addedAt: string;
  tequila: {
    id: number;
    name: string;
    brand: string;
    type: string;
    rating: number;
    imageUrl: string | null;
    priceRange: string | null;
  } | null;
}

export default function Wishlist() {
  const { userId } = useAppUser();

  const { data: wishlistItems = [], isLoading, isError } = useQuery<WishlistItem[]>({
    queryKey: ["/api/wishlists"],
    enabled: !!userId,
  });

  const removeMutation = useMutation({
    mutationFn: async (tequilaId: number) => {
      await apiRequest("DELETE", `/api/wishlists/${tequilaId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wishlists"] });
    },
  });

  if (!userId) {
    return (
      <MobileLayout>
        <main className="pb-20 bg-gray-50">
          <section className="px-4 py-8 text-center">
            <div className="bg-white rounded-xl p-8">
              <Heart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-900 mb-2">Sign In Required</h3>
              <p className="text-gray-600 mb-4">Sign in to start building your wishlist</p>
            </div>
          </section>
        </main>
      </MobileLayout>
    );
  }

  if (isError) {
    return (
      <MobileLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center p-6">
            <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Something went wrong</h2>
            <p className="text-gray-500 text-sm">Please try again later</p>
          </div>
        </div>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50">
        <section className="bg-white px-4 py-6 border-b border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold text-gray-900">My Wishlist</h1>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">{wishlistItems.length}</div>
              <div className="text-xs text-gray-500">Items</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">
                {wishlistItems.length > 0
                  ? (wishlistItems.reduce((sum, i) => sum + (i.tequila?.rating || 0), 0) / wishlistItems.length).toFixed(1)
                  : "—"}
              </div>
              <div className="text-xs text-gray-500">Avg Rating</div>
            </div>
          </div>
        </section>

        {isLoading ? (
          <section className="px-4 py-8 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-gray-400 mx-auto" />
          </section>
        ) : wishlistItems.length === 0 ? (
          <section className="px-4 py-8 text-center">
            <div className="bg-white rounded-xl p-8">
              <Heart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-900 mb-2">Your Wishlist is Empty</h3>
              <p className="text-gray-600 mb-4">Start adding tequilas you want to try or purchase</p>
              <Link href="/tequilas">
                <button className="bg-brand-red text-white px-6 py-3 rounded-full font-semibold">
                  Explore Tequilas
                </button>
              </Link>
            </div>
          </section>
        ) : (
          <section className="px-4 py-4 space-y-4">
            {wishlistItems.map((item) => (
              <div key={item.id} className="bg-white rounded-xl p-4 shadow-sm">
                <div className="flex items-start space-x-4">
                  <img
                    src={item.tequila?.imageUrl || "https://via.placeholder.com/80"}
                    alt={item.tequila?.name || "Tequila"}
                    className="w-20 h-20 object-cover rounded-lg"
                  />
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-semibold text-gray-900">{item.tequila?.name || "Unknown"}</h3>
                        <p className="text-gray-600 text-sm">{item.tequila?.brand} • {item.tequila?.type}</p>
                      </div>
                      <button
                        onClick={() => removeMutation.mutate(item.tequilaId)}
                        disabled={removeMutation.isPending}
                        className="p-1 text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-1">
                        <span className="brand-red font-bold text-sm">{item.tequila?.rating?.toFixed(1) || "—"}</span>
                        <Star className="brand-red w-4 h-4 fill-current" />
                      </div>
                      {item.tequila?.priceRange && (
                        <span className="text-gray-900 font-semibold text-sm">{item.tequila.priceRange}</span>
                      )}
                    </div>

                    <p className="text-gray-500 text-xs mb-3">
                      Added {new Date(item.addedAt).toLocaleDateString()}
                    </p>

                    <div className="flex space-x-3">
                      <Link href={`/tequila/${item.tequilaId}`} className="flex-1">
                        <button className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg py-2 text-sm font-medium transition-colors">
                          View Details
                        </button>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}
      </main>
    </MobileLayout>
  );
}
