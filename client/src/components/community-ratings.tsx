import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { format } from "date-fns";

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
  createdAt: Date;
  username: string;
  avatar?: string;
}

interface CommunityRatingsProps {
  tequilaId: number;
}

export default function CommunityRatings({ tequilaId }: CommunityRatingsProps) {
  const { data: reviews, isLoading } = useQuery<TequilaReview[]>({
    queryKey: [`/api/tequilas/${tequilaId}/reviews`],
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
      {reviews.map((review) => (
        <div key={review.id} className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            {/* User Avatar */}
            <div className="flex-shrink-0">
              {review.avatar ? (
                <img 
                  src={review.avatar} 
                  alt={review.username}
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[#e2664b] flex items-center justify-center text-white font-bold">
                  {review.username.charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            {/* Review Content */}
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <div>
                  <h4 className="font-semibold text-gray-900">{review.username}</h4>
                  <p className="text-xs text-gray-500">Club Member</p>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold text-gray-900">{review.totalRating}</div>
                  <div className="text-xs text-gray-500">Rating</div>
                </div>
              </div>

              {/* Review Text */}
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

              {/* Footer */}
              <div className="flex items-center justify-between mt-3">
                <button className="text-xs text-gray-500 hover:text-[#e2664b] transition-colors">
                  I recommend this
                </button>
                <p className="text-xs text-gray-400">
                  {format(new Date(review.createdAt), "MMM dd, yyyy")}
                </p>
              </div>
            </div>
          </div>
        </div>
      ))}

      {/* View More Button */}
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