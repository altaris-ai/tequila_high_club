import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Star, ChevronRight, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import type { Tequila } from "@shared/schema";

interface RecommendationsSectionProps {
  userId?: number;
}

export default function RecommendationsSection({ userId = 1 }: RecommendationsSectionProps) {
  const { data: recommendations, isLoading } = useQuery<Tequila[]>({
    queryKey: [`/api/recommendations/${userId}`],
    enabled: !!userId,
  });

  if (isLoading) {
    return (
      <div className="p-4">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-5 h-5 text-[#e1573f]" />
          <h2 className="text-lg font-bold">Tequilas You'll Love</h2>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
          {[1, 2, 3].map((i) => (
            <div key={i} className="w-40 flex-shrink-0 animate-pulse">
              <div className="aspect-[3/4] bg-muted rounded-xl mb-2" />
              <div className="h-4 bg-muted rounded w-3/4 mb-1" />
              <div className="h-3 bg-muted rounded w-1/2" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!recommendations || recommendations.length === 0) {
    return null;
  }

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#e1573f]" />
          <h2 className="text-lg font-bold">Tequilas You'll Love</h2>
        </div>
        <Link href="/taste-profile">
          <button className="text-sm text-[#e1573f] flex items-center gap-1">
            View Profile
            <ChevronRight className="w-4 h-4" />
          </button>
        </Link>
      </div>
      
      <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
        {recommendations.slice(0, 10).map((tequila, index) => (
          <motion.div
            key={tequila.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Link href={`/tequila/${tequila.id}`}>
              <div className="w-40 flex-shrink-0 group cursor-pointer">
                <div className="aspect-[3/4] rounded-xl overflow-hidden bg-gradient-to-b from-[#e1573f]/10 to-[#e1573f]/5 mb-2 relative">
                  {tequila.imageUrl ? (
                    <img 
                      src={tequila.imageUrl} 
                      alt={tequila.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="text-4xl">🥃</span>
                    </div>
                  )}
                  <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-sm rounded-full px-2 py-1 flex items-center gap-1">
                    <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                    <span className="text-xs text-white font-medium">{tequila.rating?.toFixed(1)}</span>
                  </div>
                  <div className="absolute bottom-2 left-2 bg-white/90 dark:bg-black/70 backdrop-blur-sm rounded-full px-2 py-0.5">
                    <span className="text-xs font-medium">{tequila.type}</span>
                  </div>
                </div>
                <h3 className="font-semibold text-sm line-clamp-2 mb-1 group-hover:text-[#e1573f] transition-colors">
                  {tequila.name}
                </h3>
                <p className="text-xs text-muted-foreground">{tequila.brand}</p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
