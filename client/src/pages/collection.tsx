import MobileLayout from "@/components/mobile-layout";
import { Star, Trash2, Loader2, AlertCircle } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAppUser } from "@/hooks/use-app-user";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Link } from "wouter";

interface CollectionItem {
  id: number;
  userId: number;
  tequilaId: number;
  userRating: number | null;
  notes: string | null;
  addedAt: string;
  tequila: {
    id: number;
    name: string;
    brand: string;
    type: string;
    rating: number;
    imageUrl: string | null;
  } | null;
}

export default function Collection() {
  const { userId } = useAppUser();

  const { data: collectionItems = [], isLoading, isError } = useQuery<CollectionItem[]>({
    queryKey: ["/api/user-collections"],
    enabled: !!userId,
  });

  const removeMutation = useMutation({
    mutationFn: async (tequilaId: number) => {
      await apiRequest("DELETE", `/api/user-collections/${tequilaId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user-collections"] });
    },
  });

  if (!userId) {
    return (
      <MobileLayout>
        <main className="pb-20 bg-gray-50">
          <section className="px-4 py-8 text-center">
            <div className="bg-white rounded-xl p-8">
              <Star className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-900 mb-2">Sign In Required</h3>
              <p className="text-gray-600 mb-4">Sign in to start building your collection</p>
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
            <h1 className="text-xl font-bold text-gray-900">My Collection</h1>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">{collectionItems.length}</div>
              <div className="text-xs text-gray-500">Bottles</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">
                {collectionItems.length > 0
                  ? (collectionItems.reduce((sum, i) => sum + (i.userRating || 0), 0) / collectionItems.filter(i => i.userRating).length || 0).toFixed(1)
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
        ) : collectionItems.length === 0 ? (
          <section className="px-4 py-8 text-center">
            <div className="bg-white rounded-xl p-8">
              <h3 className="text-lg font-bold text-gray-900 mb-2">Start Your Collection</h3>
              <p className="text-gray-600 mb-4">Scan bottles or search to add tequilas to your personal collection</p>
              <Link href="/tequilas">
                <button className="bg-brand-red text-white px-6 py-3 rounded-full font-semibold">
                  Add Your First Bottle
                </button>
              </Link>
            </div>
          </section>
        ) : (
          <section className="px-4 py-4 space-y-4">
            {collectionItems.map((item) => (
              <div key={item.id} className="bg-white rounded-xl p-4 shadow-sm">
                <div className="flex items-center space-x-4">
                  <img
                    src={item.tequila?.imageUrl || "https://via.placeholder.com/64"}
                    alt={item.tequila?.name || "Tequila"}
                    className="w-16 h-16 object-cover rounded-lg"
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">{item.tequila?.name || "Unknown"}</h3>
                    <p className="text-gray-600 text-sm">{item.tequila?.type}</p>
                    <p className="text-gray-500 text-xs">Added {new Date(item.addedAt).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    {item.userRating && (
                      <div className="flex items-center space-x-1 mb-1">
                        <span className="brand-red font-bold text-sm">{item.userRating}</span>
                        <Star className="brand-red w-4 h-4 fill-current" />
                      </div>
                    )}
                    <p className="text-gray-500 text-xs">Community: {item.tequila?.rating?.toFixed(1) || "—"}</p>
                  </div>
                </div>

                <div className="mt-4 flex space-x-3">
                  <Link href={`/tequila/${item.tequilaId}`} className="flex-1">
                    <button className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg py-2 text-sm font-medium transition-colors">
                      View Details
                    </button>
                  </Link>
                  <button
                    onClick={() => removeMutation.mutate(item.tequilaId)}
                    disabled={removeMutation.isPending}
                    className="px-4 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg py-2 text-sm font-medium transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </section>
        )}
      </main>
    </MobileLayout>
  );
}
