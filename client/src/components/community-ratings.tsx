import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { format } from "date-fns";
import { ThumbsUp, ArrowUpDown, Check } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAppUser } from "@/hooks/use-app-user";

interface TequilaReview {
  id: number;
  userId: number;
  tequilaId: number;
  aromaRating: number;
  flavorRating: number;
  finishRating: number;
  recommendRating: number;
  valueRating: number;
  totalRating: number;
  title?: string;
  content?: string;
  helpfulCount?: number;
  isInCollection?: boolean;
  createdAt: Date;
  username: string;
  avatar?: string;
}

interface CommunityRatingsProps {
  tequilaId: number;
}

export default function CommunityRatings({ tequilaId }: CommunityRatingsProps) {
  const [sortBy, setSortBy] = useState("newest");
  const { userId } = useAppUser();

  const { data: reviews, isLoading } = useQuery<TequilaReview[]>({
    queryKey: ["/api/tequilas", tequilaId, "reviews", sortBy],
    queryFn: async () => {
      const res = await fetch(`/api/tequilas/${tequilaId}/reviews?sort=${sortBy}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load reviews");
      return res.json();
    },
  });

  const helpfulMutation = useMutation({
    mutationFn: async (reviewId: number) => {
      const res = await apiRequest("POST", `/api/reviews/${reviewId}/helpful`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tequilas", tequilaId, "reviews"] });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse">
            <div className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg">
              <div className="w-12 h-12 bg-gray-300 rounded-full"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-300 rounded w-1/4"></div>
                <div className="h-3 bg-gray-300 rounded w-1/3"></div>
                <div className="h-16 bg-gray-300 rounded w-full"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!reviews || reviews.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500 mb-4">No ratings yet. Be the first to rate this tequila!</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">{reviews.length} Review{reviews.length !== 1 ? 's' : ''}</h3>
        <div className="flex items-center gap-1">
          <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="text-sm text-gray-600 bg-transparent border-none focus:ring-0 cursor-pointer pr-6"
          >
            <option value="newest">Newest</option>
            <option value="highest">Highest Rated</option>
            <option value="helpful">Most Helpful</option>
          </select>
        </div>
      </div>

      {reviews.map((review) => (
        <div key={review.id} className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              {review.avatar ? (
                <img 
                  src={review.avatar} 
                  alt={review.username}
                  className="w-12 h-12 rounded-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[#e2664b] flex items-center justify-center text-white font-bold">
                  {review.username.charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <div>
                  <h4 className="font-semibold text-gray-900">{review.username}</h4>
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs text-gray-500">Club Member</p>
                    {review.isInCollection && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-medium">
                        <Check className="w-3 h-3" /> Verified
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold text-gray-900">{review.totalRating}</div>
                  <div className="text-xs text-gray-500">Rating</div>
                </div>
              </div>

              {(review.title || review.content) && (
                <div className="mt-3">
                  {review.title && (
                    <h5 className="text-sm font-semibold text-gray-900 mb-1">{review.title}</h5>
                  )}
                  {review.content && (
                    <p className="text-sm text-gray-700 leading-relaxed">{review.content}</p>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between mt-3">
                {userId ? (
                  <button
                    onClick={() => helpfulMutation.mutate(review.id)}
                    disabled={helpfulMutation.isPending}
                    className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-[#e2664b] transition-colors"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    Helpful {review.helpfulCount ? `(${review.helpfulCount})` : ''}
                  </button>
                ) : (
                  <span className="text-xs text-gray-400">
                    {review.helpfulCount ? `${review.helpfulCount} found helpful` : ''}
                  </span>
                )}
                <p className="text-xs text-gray-400">
                  {format(new Date(review.createdAt), "MMM dd, yyyy")}
                </p>
              </div>
            </div>
          </div>
        </div>
      ))}

      <div className="text-center pt-4">
        <Link href="/club">
          <button className="bg-gray-900 text-white px-6 py-2 rounded-full text-sm font-medium hover:bg-gray-800 transition-colors">
            View All Club Posts
          </button>
        </Link>
      </div>
    </div>
  );
}
