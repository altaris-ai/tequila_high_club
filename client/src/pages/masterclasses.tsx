import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { ChevronLeft, Clock, Lock, Play } from "lucide-react";
import MobileLayout from "@/components/mobile-layout";
import type { Masterclass } from "@shared/schema";

export default function Masterclasses() {
  const [, setLocation] = useLocation();
  const { data: masterclasses, isLoading } = useQuery<Masterclass[]>({
    queryKey: ["/api/masterclasses"],
  });

  const tiers = ["all", "free", "premium", "vip"];
  const [selectedTier, setSelectedTier] = useState<string>("all");

  const filtered = masterclasses?.filter(
    (m) => selectedTier === "all" || m.tier === selectedTier
  );

  return (
    <MobileLayout>
      <main className="pb-20 bg-white min-h-screen">
        <section className="px-4 py-4 border-b border-gray-100">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setLocation("/")}
              className="p-2 -ml-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-xl font-bold text-gray-900">Masterclasses</h1>
          </div>
        </section>

        <section className="px-4 py-3">
          <div className="flex space-x-2 overflow-x-auto scrollbar-hide">
            {tiers.map((tier) => (
              <button
                key={tier}
                onClick={() => setSelectedTier(tier)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  selectedTier === tier
                    ? "bg-[#e05841] text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {tier === "all" ? "All" : tier.charAt(0).toUpperCase() + tier.slice(1)}
              </button>
            ))}
          </div>
        </section>

        <section className="px-4 py-2">
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 animate-pulse">
                  <div className="w-full h-40 bg-gray-200 rounded-t-xl" />
                  <div className="p-4 space-y-2">
                    <div className="h-5 bg-gray-200 rounded w-3/4" />
                    <div className="h-4 bg-gray-200 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered && filtered.length > 0 ? (
            <div className="space-y-4">
              {filtered.map((mc) => (
                <Link key={mc.id} href={`/masterclass/${mc.id}`}>
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow cursor-pointer">
                    <div className="relative">
                      <img
                        src={mc.imageUrl || "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400&h=225&fit=crop"}
                        alt={mc.title}
                        className="w-full h-40 object-cover"
                      />
                      <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                        <div className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center">
                          {mc.tier !== "free" ? (
                            <Lock className="w-5 h-5 text-gray-600" />
                          ) : (
                            <Play className="w-5 h-5 text-[#e05841] ml-0.5" />
                          )}
                        </div>
                      </div>
                      {mc.tier !== "free" && (
                        <span className="absolute top-2 right-2 bg-amber-500 text-white text-xs font-semibold px-2 py-0.5 rounded-full uppercase">
                          {mc.tier}
                        </span>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-gray-900 mb-1">{mc.title}</h3>
                      {mc.description && (
                        <p className="text-sm text-gray-500 mb-2 line-clamp-2">{mc.description}</p>
                      )}
                      <div className="flex items-center text-xs text-gray-400 space-x-3">
                        {mc.duration && (
                          <span className="flex items-center">
                            <Clock className="w-3.5 h-3.5 mr-1" />
                            {mc.duration}
                          </span>
                        )}
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          mc.tier === "free"
                            ? "bg-green-100 text-green-700"
                            : mc.tier === "premium"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-purple-100 text-purple-700"
                        }`}>
                          {mc.tier === "free" ? "Free" : mc.tier?.charAt(0).toUpperCase() + mc.tier?.slice(1)}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-400">
              <p className="text-lg font-medium">No masterclasses found</p>
              <p className="text-sm mt-1">Check back soon for new content</p>
            </div>
          )}
        </section>
      </main>
    </MobileLayout>
  );
}
