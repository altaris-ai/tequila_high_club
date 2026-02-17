import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Star, ThumbsUp, ThumbsDown, CheckCircle } from "lucide-react";
import { ContentSkeleton } from "@/components/content-skeleton";
import { ErrorState } from "@/components/error-state";
import { EmptyState } from "@/components/empty-state-generic";

interface Review {
  id: number;
  userId: number;
  tequilaId: number;
  aromaRating: number;
  flavorRating: number;
  finishRating: number;
  recommendRating: number;
  valueRating: number;
  totalRating: number;
  title: string | null;
  content: string | null;
  createdAt: string;
  username: string;
  displayName: string | null;
  avatar: string | null;
  helpfulCount: number;
  unhelpfulCount: number;
  isVerified: boolean;
}

interface ReviewFormData {
  title: string;
  content: string;
  aromaRating: number;
  flavorRating: number;
  finishRating: number;
  recommendRating: number;
  valueRating: number;
}

function RatingSlider({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{value}/{max}</span>
      </div>
      <input
        type="range"
        min={0}
        max={max}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value))}
        className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-amber-500"
      />
    </div>
  );
}

function ReviewCard({ review, onVote }: { review: Review; onVote: (id: number, isHelpful: boolean) => void }) {
  const totalMax = 100;
  const percentage = Math.round((review.totalRating / totalMax) * 100);
  
  return (
    <div className="border rounded-xl p-4 space-y-3 bg-card">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center text-amber-500 text-sm font-bold">
            {review.avatar ? (
              <img loading="lazy" src={review.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
            ) : (
              (review.displayName || review.username || '?')[0].toUpperCase()
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-medium text-sm">{review.displayName || review.username}</span>
              {review.isVerified && (
                <span className="flex items-center gap-0.5 text-xs text-emerald-500">
                  <CheckCircle className="w-3 h-3" />
                  Verified
                </span>
              )}
            </div>
            <span className="text-xs text-muted-foreground">
              {new Date(review.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-amber-500/10 px-2 py-1 rounded-full">
          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
          <span className="text-sm font-bold text-amber-500">{percentage}</span>
        </div>
      </div>
      
      {review.title && <h4 className="font-semibold text-sm">{review.title}</h4>}
      {review.content && <p className="text-sm text-muted-foreground">{review.content}</p>}
      
      <div className="grid grid-cols-5 gap-1 text-xs text-center">
        {[
          { label: 'Aroma', val: review.aromaRating, max: 20 },
          { label: 'Flavor', val: review.flavorRating, max: 25 },
          { label: 'Finish', val: review.finishRating, max: 20 },
          { label: 'Recommend', val: review.recommendRating, max: 20 },
          { label: 'Value', val: review.valueRating, max: 15 },
        ].map(({ label, val, max }) => (
          <div key={label} className="space-y-0.5">
            <div className="text-muted-foreground">{label}</div>
            <div className="font-medium">{val}/{max}</div>
          </div>
        ))}
      </div>
      
      <div className="flex items-center gap-3 pt-1 border-t">
        <button onClick={() => onVote(review.id, true)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-emerald-500 transition-colors min-h-[44px]">
          <ThumbsUp className="w-3.5 h-3.5" />
          <span>{review.helpfulCount}</span>
        </button>
        <button onClick={() => onVote(review.id, false)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-red-500 transition-colors min-h-[44px]">
          <ThumbsDown className="w-3.5 h-3.5" />
          <span>{review.unhelpfulCount}</span>
        </button>
      </div>
    </div>
  );
}

export function ReviewSection({ tequilaId }: { tequilaId: number }) {
  const [showForm, setShowForm] = useState(false);
  const [sort, setSort] = useState('newest');
  const [form, setForm] = useState<ReviewFormData>({
    title: '', content: '',
    aromaRating: 10, flavorRating: 13, finishRating: 10,
    recommendRating: 10, valueRating: 8,
  });
  
  const { data: reviews, isLoading, isError, refetch } = useQuery<Review[]>({
    queryKey: ['/api/tequilas', tequilaId, 'reviews', sort],
    queryFn: () => fetch(`/api/tequilas/${tequilaId}/reviews?sort=${sort}`).then(r => r.json()),
  });
  
  const submitMutation = useMutation({
    mutationFn: async (data: ReviewFormData) => {
      const totalRating = data.aromaRating + data.flavorRating + data.finishRating + data.recommendRating + data.valueRating;
      return apiRequest('POST', `/api/tequilas/${tequilaId}/reviews`, { ...data, totalRating });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tequilas', tequilaId, 'reviews'] });
      setShowForm(false);
      setForm({ title: '', content: '', aromaRating: 10, flavorRating: 13, finishRating: 10, recommendRating: 10, valueRating: 8 });
    },
  });
  
  const voteMutation = useMutation({
    mutationFn: async ({ reviewId, isHelpful }: { reviewId: number; isHelpful: boolean }) => {
      return apiRequest('POST', `/api/reviews/${reviewId}/helpful`, { isHelpful });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tequilas', tequilaId, 'reviews'] });
    },
  });
  
  const totalRating = form.aromaRating + form.flavorRating + form.finishRating + form.recommendRating + form.valueRating;
  
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold">Reviews</h3>
        <Button size="sm" variant="outline" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'Write Review'}
        </Button>
      </div>
      
      {showForm && (
        <div className="border rounded-xl p-4 space-y-4 bg-card">
          <input
            type="text"
            placeholder="Review title (optional)"
            value={form.title}
            onChange={(e) => setForm(p => ({ ...p, title: e.target.value }))}
            className="w-full bg-background border rounded-lg px-3 py-2 text-sm"
          />
          <textarea
            placeholder="Share your thoughts..."
            value={form.content}
            onChange={(e) => setForm(p => ({ ...p, content: e.target.value }))}
            className="w-full bg-background border rounded-lg px-3 py-2 text-sm min-h-[80px] resize-none"
          />
          <RatingSlider label="Aroma" value={form.aromaRating} max={20} onChange={v => setForm(p => ({ ...p, aromaRating: v }))} />
          <RatingSlider label="Flavor" value={form.flavorRating} max={25} onChange={v => setForm(p => ({ ...p, flavorRating: v }))} />
          <RatingSlider label="Finish" value={form.finishRating} max={20} onChange={v => setForm(p => ({ ...p, finishRating: v }))} />
          <RatingSlider label="Recommend" value={form.recommendRating} max={20} onChange={v => setForm(p => ({ ...p, recommendRating: v }))} />
          <RatingSlider label="Value" value={form.valueRating} max={15} onChange={v => setForm(p => ({ ...p, valueRating: v }))} />
          
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Total: {totalRating}/100</span>
            <Button
              size="sm"
              onClick={() => submitMutation.mutate(form)}
              disabled={submitMutation.isPending}
            >
              {submitMutation.isPending ? 'Submitting...' : 'Submit Review'}
            </Button>
          </div>
        </div>
      )}
      
      <div className="flex gap-2">
        {['newest', 'highest', 'lowest', 'helpful'].map(s => (
          <button
            key={s}
            onClick={() => setSort(s)}
            className={`text-xs px-3 py-1.5 rounded-full transition-colors min-h-[44px] ${
              sort === s ? 'bg-amber-500 text-white' : 'bg-muted text-muted-foreground'
            }`}
          >
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>
      
      {isLoading && <ContentSkeleton variant="card" count={2} />}
      {isError && <ErrorState onRetry={() => refetch()} />}
      
      {reviews && reviews.length === 0 && (
        <EmptyState
          icon={Star}
          title="No reviews yet"
          message="Be the first to review this tequila"
          actionLabel="Write Review"
          onAction={() => setShowForm(true)}
        />
      )}
      
      {reviews && reviews.length > 0 && (
        <div className="space-y-3">
          {reviews.map(review => (
            <ReviewCard
              key={review.id}
              review={review}
              onVote={(id, isHelpful) => voteMutation.mutate({ reviewId: id, isHelpful })}
            />
          ))}
        </div>
      )}
    </div>
  );
}
