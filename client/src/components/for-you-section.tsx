import { useQuery, useMutation } from "@tanstack/react-query";
import { Sparkles, Star, RefreshCw } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAppUser } from "@/hooks/use-app-user";

type Recommendation = {
  id: number;
  userId: number;
  recommendationType: string;
  targetId: number;
  score: number;
  reason?: string;
  isViewed: boolean;
  isActedOn: boolean;
};

type Tequila = {
  id: number;
  name: string;
  brand: string;
  type: string;
  rating: number;
  imageUrl?: string;
  priceRange?: string;
};

export default function ForYouSection() {
  const { userId } = useAppUser();
  const { data: recommendations = [], isLoading, refetch } = useQuery<Recommendation[]>({
    queryKey: ["/api/users", userId, "/recommendations"],
    queryFn: async () => {
      const res = await fetch(`/api/users/${userId}/recommendations?type=tequila`);
      if (!res.ok) throw new Error("Failed to fetch recommendations");
      return res.json();
    },
    enabled: !!userId,
  });

  const { data: tequilas = [] } = useQuery<Tequila[]>({
    queryKey: ["/api/tequilas"],
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      if (!userId) return;
      await apiRequest("POST", `/api/users/${userId}/recommendations/generate`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", userId, "/recommendations"] });
    },
  });

  const recommendedTequilas = recommendations
    .filter((r) => r.recommendationType === "tequila")
    .map((r) => {
      const tequila = tequilas.find((t) => t.id === r.targetId);
      return { recommendation: r, tequila };
    })
    .filter((item) => item.tequila)
    .slice(0, 6);

  if (isLoading) {
    return (
      <section className="mb-6">
        <div className="px-4 mb-3">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-bold">For You</h2>
          </div>
        </div>
        <div className="flex gap-3 px-4 overflow-x-auto scrollbar-hide pb-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex-shrink-0 w-[160px] bg-gray-100 dark:bg-gray-700 rounded-xl h-48 animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="mb-6">
      <div className="px-4 mb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-bold">For You</h2>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => generateMutation.mutate()}
            disabled={generateMutation.isPending}
          >
            <RefreshCw className={`w-4 h-4 mr-1 ${generateMutation.isPending ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
        <p className="text-sm text-gray-500">AI-powered picks based on your taste</p>
      </div>

      {recommendedTequilas.length === 0 ? (
        <div className="px-4">
          <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-6 text-center">
            <Sparkles className="w-12 h-12 text-amber-400 mx-auto mb-3" />
            <h3 className="font-semibold text-gray-800 mb-2">Discover Your Perfect Tequila</h3>
            <p className="text-sm text-gray-600 mb-4">
              Like and rate tequilas to get personalized recommendations
            </p>
            <Button onClick={() => generateMutation.mutate()} disabled={generateMutation.isPending}>
              <Sparkles className="w-4 h-4 mr-2" />
              Generate Recommendations
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex gap-3 px-4 overflow-x-auto scrollbar-hide pb-2">
          {recommendedTequilas.map(({ recommendation, tequila }) => (
            <Link key={recommendation.id} href={`/tequila/${tequila!.id}`}>
              <div className="flex-shrink-0 w-[160px] bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow">
                <div className="relative bg-white dark:bg-gray-800 p-3">
                  <img
                    src={tequila!.imageUrl || "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=400"}
                    alt={tequila!.name}
                    className="w-full h-28 object-contain mx-auto"
                  />
                  <div className="absolute top-2 right-2 bg-amber-500 text-white px-2 py-0.5 rounded-full text-xs font-medium flex items-center space-x-1">
                    <Sparkles className="w-3 h-3" />
                    <span>{Math.round(recommendation.score * 100)}%</span>
                  </div>
                </div>
                <div className="p-3">
                  <h3 className="font-semibold text-sm truncate">{tequila!.name}</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{tequila!.brand}</p>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">{tequila!.type}</span>
                    {tequila!.rating > 0 && (
                      <div className="flex items-center space-x-0.5">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        <span className="text-xs font-medium">{tequila!.rating.toFixed(1)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}