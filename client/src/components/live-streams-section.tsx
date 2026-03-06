import { useQuery } from "@tanstack/react-query";
import { Radio, Eye, Users, Crown, Lock, ShoppingBag, Calendar, Clock, ChevronRight, Play, Star, Sparkles, Video, Store, ArrowRight } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppUser } from "@/hooks/use-app-user";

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

type ReplayStream = {
  id: number;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  replayUrl?: string;
  category?: string;
  peakViewers?: number;
  viewerCount: number;
  startedAt?: string;
  endedAt?: string;
  sellerId?: number;
  sellerBusinessName?: string;
  sellerLogoUrl?: string;
  hostUsername?: string;
  hostDisplayName?: string;
  hostAvatar?: string;
  productCount?: number;
};

type FeaturedStream = {
  id: number;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  status: string;
  scheduledAt?: string;
  viewerCount: number;
  peakViewers?: number;
  isFeatured: boolean;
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

function formatReplayDuration(startStr?: string, endStr?: string) {
  if (!startStr || !endStr) return "";
  const start = new Date(startStr);
  const end = new Date(endStr);
  const diffMs = end.getTime() - start.getTime();
  const minutes = Math.floor(diffMs / (1000 * 60));
  const hours = Math.floor(minutes / 60);
  const remainingMins = minutes % 60;
  if (hours > 0) return `${hours}h ${remainingMins}m`;
  return `${minutes}m`;
}

export default function LiveStreamsSection({ userTier = "free", showGoLive = false }: { userTier?: string; showGoLive?: boolean }) {
  const { user: appUser } = useAppUser();
  const [, navigate] = useLocation();

  const { data: sellerProfile } = useQuery<{ id: number; status: string } | null>({
    queryKey: ["/api/live-shopping/sellers/me"],
    queryFn: async () => {
      const res = await fetch("/api/live-shopping/sellers/me");
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!appUser && showGoLive,
  });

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

  const { data: replayStreams = [] } = useQuery<ReplayStream[]>({
    queryKey: ["/api/live-streams/replays"],
    queryFn: async () => {
      const res = await fetch("/api/live-streams/replays");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: recommendedStreams = [] } = useQuery<ReplayStream[]>({
    queryKey: ["/api/live-streams/recommended"],
    queryFn: async () => {
      const res = await fetch("/api/live-streams/recommended");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: featuredStreams = [] } = useQuery<FeaturedStream[]>({
    queryKey: ["/api/live-streams/featured"],
    queryFn: async () => {
      const res = await fetch("/api/live-streams/featured");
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
  const hasReplays = replayStreams.length > 0;
  const hasRecommended = recommendedStreams.length > 0;
  const hasFeatured = featuredStreams.length > 0;
  const hasAnyContent = hasLive || hasShopping || hasReplays || hasRecommended || hasFeatured;
  const isApprovedSeller = sellerProfile?.status === "approved";

  if (!showGoLive && !hasAnyContent) {
    return null;
  }

  return (
    <section className="mb-4">
      {showGoLive && (
        <div className="px-4 py-3 bg-gradient-to-r from-[#e05841] to-orange-500 mx-4 rounded-xl mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <Video className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-white font-bold text-base">Live Shopping</h2>
                <p className="text-white/80 text-xs">
                  {isApprovedSeller ? "Go live and sell to your audience" : "Shop live with exclusive deals"}
                </p>
              </div>
            </div>
            {isApprovedSeller ? (
              <Button
                size="sm"
                className="bg-white text-[#e05841] hover:bg-white/90 font-bold shadow-lg min-h-[44px] px-4"
                onClick={() => navigate("/seller-dashboard")}
              >
                <Radio className="w-4 h-4 mr-1.5" />
                Go Live
              </Button>
            ) : (
              <Button
                size="sm"
                className="bg-white text-[#e05841] hover:bg-white/90 font-bold shadow-lg min-h-[44px] px-4"
                onClick={() => navigate("/seller-dashboard")}
              >
                <Store className="w-4 h-4 mr-1.5" />
                Start Selling
              </Button>
            )}
          </div>
        </div>
      )}

      {showGoLive && !hasAnyContent && (
        <div className="mx-4 mb-4 p-6 bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-[#e05841]/10 to-orange-500/10 rounded-full flex items-center justify-center mx-auto mb-3">
            <ShoppingBag className="w-8 h-8 text-[#e05841]" />
          </div>
          <h3 className="font-semibold text-gray-900 dark:text-white mb-1">No Live Streams Yet</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            Be the first to go live! Sell tequila, share tastings, and connect with the community in real-time.
          </p>
          <Button
            variant="outline"
            className="border-[#e05841] text-[#e05841] hover:bg-[#e05841]/5 min-h-[44px]"
            onClick={() => navigate("/seller-dashboard")}
          >
            <Store className="w-4 h-4 mr-2" />
            Become a Seller
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      )}

      {hasFeatured && (
        <div className="mb-4">
          <div className="px-4 mb-3">
            <div className="flex items-center space-x-2">
              <Star className="w-5 h-5 text-yellow-500" />
              <h2 className="text-lg font-bold dark:text-white">Featured</h2>
              <Badge className="bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 text-[10px]">
                PROMOTED
              </Badge>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Spotlight streams from top sellers</p>
          </div>

          <div className="flex space-x-3 px-4 overflow-x-auto scrollbar-hide pb-2">
            {featuredStreams.map((stream) => (
              <Link key={stream.id} href={`/live/${stream.id}`}>
                <div className="w-72 flex-shrink-0 rounded-xl overflow-hidden shadow-md border border-yellow-200 dark:border-yellow-800/30 bg-white dark:bg-gray-900 relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/5 to-transparent pointer-events-none z-[1]" />
                  <div className="relative h-36">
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
                    <div className="absolute top-2 right-2">
                      <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                    </div>
                    {stream.peakViewers != null && stream.peakViewers > 0 && (
                      <div className="absolute bottom-2 left-2 flex items-center space-x-1 bg-black/60 text-white px-2 py-0.5 rounded-full text-xs">
                        <Eye className="w-3 h-3" />
                        <span>{stream.peakViewers.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                  <div className="p-3 relative z-[2]">
                    <div className="flex items-start space-x-2">
                      {stream.sellerLogoUrl ? (
                        <img
                          src={stream.sellerLogoUrl}
                          alt={stream.sellerBusinessName || "Seller"}
                          className="w-8 h-8 rounded-full object-cover flex-shrink-0 ring-2 ring-yellow-400"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center flex-shrink-0">
                          <Star className="w-4 h-4 text-white" />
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

      {hasRecommended && (
        <div className="mb-4">
          <div className="px-4 mb-3">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-purple-500" />
              <h2 className="text-lg font-bold dark:text-white">Recommended for You</h2>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Based on your interests and who you follow</p>
          </div>

          <div className="flex space-x-3 px-4 overflow-x-auto scrollbar-hide pb-2">
            {recommendedStreams.map((stream) => (
              <Link key={stream.id} href={`/live/${stream.id}`}>
                <div className="w-64 flex-shrink-0 rounded-xl overflow-hidden shadow-sm border border-purple-100 dark:border-purple-800/20 bg-white dark:bg-gray-900">
                  <div className="relative h-28">
                    <img
                      src={stream.thumbnailUrl || "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=400"}
                      alt={stream.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    {stream.replayUrl && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                          <Play className="w-5 h-5 text-white ml-0.5" />
                        </div>
                      </div>
                    )}
                    {stream.peakViewers != null && stream.peakViewers > 0 && (
                      <div className="absolute bottom-2 left-2 flex items-center space-x-1 bg-black/60 text-white px-2 py-0.5 rounded-full text-xs">
                        <Eye className="w-3 h-3" />
                        <span>{stream.peakViewers.toLocaleString()}</span>
                      </div>
                    )}
                    {stream.startedAt && stream.endedAt && (
                      <div className="absolute bottom-2 right-2 bg-black/60 text-white px-2 py-0.5 rounded-full text-xs">
                        {formatReplayDuration(stream.startedAt, stream.endedAt)}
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
                      ) : stream.hostAvatar ? (
                        <img
                          src={stream.hostAvatar}
                          alt={stream.hostDisplayName || stream.hostUsername || "Host"}
                          className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-400 flex items-center justify-center flex-shrink-0">
                          <Sparkles className="w-4 h-4 text-white" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-sm truncate dark:text-white">{stream.title}</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                          {stream.sellerBusinessName || stream.hostDisplayName || stream.hostUsername}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {hasReplays && (
        <div className="mb-4">
          <div className="px-4 mb-3">
            <div className="flex items-center space-x-2">
              <Play className="w-5 h-5 text-[#e05841]" />
              <h2 className="text-lg font-bold dark:text-white">Replays</h2>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Watch past streams you may have missed</p>
          </div>

          <div className="flex space-x-3 px-4 overflow-x-auto scrollbar-hide pb-2">
            {replayStreams.map((stream) => (
              <Link key={stream.id} href={`/live/${stream.id}`}>
                <div className="w-64 flex-shrink-0 rounded-xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
                  <div className="relative h-28">
                    <img
                      src={stream.thumbnailUrl || "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=400"}
                      alt={stream.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                        <Play className="w-5 h-5 text-white ml-0.5" />
                      </div>
                    </div>
                    {stream.peakViewers != null && stream.peakViewers > 0 && (
                      <div className="absolute bottom-2 left-2 flex items-center space-x-1 bg-black/60 text-white px-2 py-0.5 rounded-full text-xs">
                        <Eye className="w-3 h-3" />
                        <span>{stream.peakViewers.toLocaleString()}</span>
                      </div>
                    )}
                    {stream.startedAt && stream.endedAt && (
                      <div className="absolute bottom-2 right-2 bg-black/60 text-white px-2 py-0.5 rounded-full text-xs">
                        {formatReplayDuration(stream.startedAt, stream.endedAt)}
                      </div>
                    )}
                    {stream.productCount != null && stream.productCount > 0 && (
                      <div className="absolute top-2 right-2 flex items-center space-x-1 bg-[#e05841] text-white px-2 py-0.5 rounded-full text-xs font-medium">
                        <ShoppingBag className="w-3 h-3" />
                        <span>{stream.productCount}</span>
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
                      ) : stream.hostAvatar ? (
                        <img
                          src={stream.hostAvatar}
                          alt={stream.hostDisplayName || stream.hostUsername || "Host"}
                          className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#e05841] to-orange-400 flex items-center justify-center flex-shrink-0">
                          <Play className="w-4 h-4 text-white" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-sm truncate dark:text-white">{stream.title}</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                          {stream.sellerBusinessName || stream.hostDisplayName || stream.hostUsername}
                        </p>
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
