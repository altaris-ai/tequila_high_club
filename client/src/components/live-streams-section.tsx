import { useQuery } from "@tanstack/react-query";
import { Radio, Eye, Users, Crown, Lock, ShoppingBag, Calendar, Clock, ChevronRight } from "lucide-react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";

type LiveStream = {
  id: number;
  userId: number;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  status: string;
  category?: string;
  viewerCount: number;
  requiredTier: string;
  scheduledAt?: string;
  user: {
    id: number;
    username: string;
    avatar?: string;
  };
};

type LiveShoppingStream = {
  id: number;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  status: string;
  scheduledAt?: string;
  viewerCount: number;
  sellerId?: number;
  sellerBusinessName?: string;
  sellerLogoUrl?: string;
  hostUsername?: string;
  hostDisplayName?: string;
  hostAvatar?: string;
  productCount?: number;
};

function formatScheduledTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMs < 0) return "Started";
  if (diffHours < 1) return "Starting soon";
  if (diffHours < 24) return `In ${diffHours}h`;
  if (diffDays === 1) return "Tomorrow";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function LiveStreamsSection({ userTier = "free" }: { userTier?: string }) {
  const { data: liveStreams = [] } = useQuery<LiveStream[]>({
    queryKey: ["/api/live-streams", "live"],
    queryFn: async () => {
      const res = await fetch("/api/live-streams?status=live");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: shoppingStreams = [] } = useQuery<LiveShoppingStream[]>({
    queryKey: ["/api/live-shopping/streams"],
    queryFn: async () => {
      const res = await fetch("/api/live-shopping/streams");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const canAccess = (streamTier: string) => {
    const tiers = ["free", "premium", "pro"];
    return tiers.indexOf(userTier) >= tiers.indexOf(streamTier);
  };

  const hasLive = liveStreams.length > 0;
  const hasShopping = shoppingStreams.length > 0;

  if (!hasLive && !hasShopping) {
    return null;
  }

  return (
    <section className="mb-4">
      {hasLive && (
        <div className="mb-4">
          <div className="px-4 mb-3">
            <div className="flex items-center space-x-2">
              <Radio className="w-5 h-5 text-red-500 animate-pulse" />
              <h2 className="text-lg font-bold dark:text-white">Live Now</h2>
              <Badge variant="destructive" className="animate-pulse">
                {liveStreams.length} LIVE
              </Badge>
            </div>
          </div>

          <div className="flex space-x-3 px-4 overflow-x-auto scrollbar-hide">
            {liveStreams.map((stream) => {
              const hasAccess = canAccess(stream.requiredTier);
              return (
                <Link
                  key={stream.id}
                  href={hasAccess ? `/live/${stream.id}` : "#"}
                  className={!hasAccess ? "pointer-events-none" : ""}
                >
                  <div className="w-64 flex-shrink-0 rounded-xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 relative">
                    {!hasAccess && (
                      <div className="absolute inset-0 bg-black/60 z-10 flex items-center justify-center">
                        <div className="text-center text-white">
                          <Lock className="w-8 h-8 mx-auto mb-2" />
                          <p className="text-sm font-medium">
                            {stream.requiredTier === "pro" ? "Pro" : "Premium"} Only
                          </p>
                        </div>
                      </div>
                    )}
                    <div className="relative h-28">
                      <img
                        src={stream.thumbnailUrl || "https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?w=400"}
                        alt={stream.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 left-2 flex items-center space-x-1 bg-red-600 text-white px-2 py-0.5 rounded-full text-xs font-medium">
                        <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                        <span>LIVE</span>
                      </div>
                      <div className="absolute top-2 right-2 flex items-center space-x-1 bg-black/60 text-white px-2 py-0.5 rounded-full text-xs">
                        <Eye className="w-3 h-3" />
                        <span>{stream.viewerCount}</span>
                      </div>
                    </div>
                    <div className="p-3">
                      <div className="flex items-start space-x-2">
                        <img
                          src={stream.user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${stream.user.username}`}
                          alt={stream.user.username}
                          className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-sm truncate dark:text-white">{stream.title}</h3>
                          <p className="text-xs text-gray-500 dark:text-gray-400">@{stream.user.username}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {hasShopping && (
        <div>
          <div className="px-4 mb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <ShoppingBag className="w-5 h-5 text-[#e05841]" />
                <h2 className="text-lg font-bold dark:text-white">Live Shopping</h2>
              </div>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Upcoming seller live streams with exclusive deals</p>
          </div>

          <div className="flex space-x-3 px-4 overflow-x-auto scrollbar-hide pb-2">
            {shoppingStreams.map((stream) => (
              <Link key={stream.id} href={`/live/${stream.id}`}>
                <div className="w-64 flex-shrink-0 rounded-xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
                  <div className="relative h-28">
                    <img
                      src={stream.thumbnailUrl || "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=400"}
                      alt={stream.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    {stream.status === "live" ? (
                      <div className="absolute top-2 left-2 flex items-center space-x-1 bg-red-600 text-white px-2 py-0.5 rounded-full text-xs font-medium">
                        <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                        <span>LIVE</span>
                      </div>
                    ) : stream.scheduledAt ? (
                      <div className="absolute top-2 left-2 flex items-center space-x-1 bg-black/70 text-white px-2 py-0.5 rounded-full text-xs font-medium">
                        <Clock className="w-3 h-3" />
                        <span>{formatScheduledTime(stream.scheduledAt)}</span>
                      </div>
                    ) : null}
                    {stream.productCount != null && stream.productCount > 0 && (
                      <div className="absolute bottom-2 right-2 flex items-center space-x-1 bg-[#e05841] text-white px-2 py-0.5 rounded-full text-xs font-medium">
                        <ShoppingBag className="w-3 h-3" />
                        <span>{stream.productCount} items</span>
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <div className="flex items-start space-x-2">
                      {stream.sellerLogoUrl ? (
                        <img
                          src={stream.sellerLogoUrl}
                          alt={stream.sellerBusinessName || "Seller"}
                          className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#e05841] to-orange-400 flex items-center justify-center flex-shrink-0">
                          <ShoppingBag className="w-4 h-4 text-white" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-sm truncate dark:text-white">{stream.title}</h3>
                        {stream.sellerBusinessName && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{stream.sellerBusinessName}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
