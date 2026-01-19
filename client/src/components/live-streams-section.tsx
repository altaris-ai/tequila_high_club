import { useQuery } from "@tanstack/react-query";
import { Radio, Eye, Users, Crown, Lock } from "lucide-react";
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
  user: {
    id: number;
    username: string;
    avatar?: string;
  };
};

export default function LiveStreamsSection({ userTier = "free" }: { userTier?: string }) {
  const { data: streams = [], isLoading } = useQuery<LiveStream[]>({
    queryKey: ["/api/live-streams", "live"],
    queryFn: async () => {
      const res = await fetch("/api/live-streams?status=live");
      if (!res.ok) throw new Error("Failed to fetch live streams");
      return res.json();
    },
  });

  const canAccess = (streamTier: string) => {
    const tiers = ["free", "premium", "pro"];
    return tiers.indexOf(userTier) >= tiers.indexOf(streamTier);
  };

  if (isLoading) {
    return (
      <section className="mb-6">
        <div className="px-4 mb-3">
          <div className="flex items-center space-x-2">
            <Radio className="w-5 h-5 text-red-500" />
            <h2 className="text-lg font-bold">Live Now</h2>
          </div>
        </div>
        <div className="flex space-x-3 px-4 overflow-x-auto scrollbar-hide">
          {[1, 2, 3].map((i) => (
            <div key={i} className="w-64 flex-shrink-0 bg-gray-100 rounded-xl animate-pulse h-40" />
          ))}
        </div>
      </section>
    );
  }

  if (streams.length === 0) {
    return null;
  }

  return (
    <section className="mb-6">
      <div className="px-4 mb-3">
        <div className="flex items-center space-x-2">
          <Radio className="w-5 h-5 text-red-500 animate-pulse" />
          <h2 className="text-lg font-bold">Live Now</h2>
          <Badge variant="destructive" className="animate-pulse">
            {streams.length} LIVE
          </Badge>
        </div>
      </div>

      <div className="flex space-x-3 px-4 overflow-x-auto scrollbar-hide">
        {streams.map((stream) => {
          const hasAccess = canAccess(stream.requiredTier);
          
          return (
            <Link
              key={stream.id}
              href={hasAccess ? `/live/${stream.id}` : "#"}
              className={!hasAccess ? "pointer-events-none" : ""}
            >
              <div className="w-64 flex-shrink-0 rounded-xl overflow-hidden shadow-sm border border-gray-100 bg-white relative">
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
                  {stream.requiredTier !== "free" && (
                    <div className="absolute bottom-2 right-2">
                      <Crown className={`w-5 h-5 ${stream.requiredTier === "pro" ? "text-purple-400" : "text-amber-400"}`} />
                    </div>
                  )}
                </div>
                
                <div className="p-3">
                  <div className="flex items-start space-x-2">
                    <img
                      src={stream.user.avatar || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100"}
                      alt={stream.user.username}
                      className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-sm truncate">{stream.title}</h3>
                      <p className="text-xs text-gray-500">@{stream.user.username}</p>
                      {stream.category && (
                        <Badge variant="outline" className="mt-1 text-xs">
                          {stream.category.replace(/_/g, " ")}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}