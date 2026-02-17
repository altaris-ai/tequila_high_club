import { useState, useCallback, useMemo } from "react";
import { Link, useLocation } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import { ArrowLeft, Gift, Wine, GlassWater, Beer, MapPin, Clock, CheckCircle2, XCircle, ChevronRight, ChevronDown, ChevronUp, Send, Inbox, Loader2, Share2, Copy, Repeat, TrendingUp, Award, Heart, Cake, PartyPopper, Trophy, Sparkles, RefreshCw } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

type ShotGift = {
  id: number;
  senderId: number;
  recipientId: number;
  venueId: number;
  tequilaId: number | null;
  message: string | null;
  amount: string;
  platformFee: string;
  venuePayout: string;
  status: string;
  redemptionCode: string | null;
  redeemedAt: string | null;
  expiresAt: string;
  createdAt: string;
  occasion?: string;
  tipAmount?: string;
};

type ShotItem = {
  id: number;
  shotGiftId: number;
  itemName: string;
  itemCategory: string;
  quantity: number;
  unitPrice: string;
  totalPrice: string;
};

type GiftingStats = {
  totalSent: number;
  totalReceived: number;
  totalSpent: number;
  totalRedeemed: number;
  favoriteVenue: string | null;
  currentStreak: number;
};

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function getStatusConfig(status: string, expiresAt: string) {
  const isExpired = new Date(expiresAt) < new Date() && status === "pending";
  if (isExpired || status === "expired") {
    return { label: "Expired", icon: XCircle, color: "text-gray-400", bg: "bg-gray-100 dark:bg-gray-800" };
  }
  switch (status) {
    case "pending":
      return { label: "Ready to Redeem", icon: Gift, color: "text-[#e05841]", bg: "bg-red-50 dark:bg-red-950" };
    case "paid":
      return { label: "Ready to Redeem", icon: Gift, color: "text-[#e05841]", bg: "bg-red-50 dark:bg-red-950" };
    case "redeemed":
      return { label: "Redeemed", icon: CheckCircle2, color: "text-green-600", bg: "bg-green-50 dark:bg-green-950" };
    case "refunded":
      return { label: "Refunded", icon: XCircle, color: "text-gray-400", bg: "bg-gray-100 dark:bg-gray-800" };
    default:
      return { label: status, icon: Clock, color: "text-gray-500", bg: "bg-gray-100 dark:bg-gray-800" };
  }
}

function getOccasionIcon(occasion?: string) {
  switch (occasion) {
    case 'birthday': return Cake;
    case 'celebration': return PartyPopper;
    case 'congrats': return Trophy;
    case 'thank-you': return Heart;
    case 'just-because': return Sparkles;
    default: return null;
  }
}

function getCategoryIcon(category: string) {
  const lower = category.toLowerCase();
  if (lower.includes("cocktail")) return GlassWater;
  if (lower.includes("bottle")) return Beer;
  return Wine;
}

function ShotCard({ shot, type }: { shot: ShotGift; type: "received" | "sent" }) {
  const [, navigate] = useLocation();
  const [expanded, setExpanded] = useState(false);
  const { toast } = useToast();
  const statusConfig = getStatusConfig(shot.status, shot.expiresAt);
  const StatusIcon = statusConfig.icon;
  const canRedeem = (shot.status === "pending" || shot.status === "paid") && new Date(shot.expiresAt) > new Date();
  const OccasionIcon = getOccasionIcon(shot.occasion);

  const { data: items, isLoading: itemsLoading } = useQuery<ShotItem[]>({
    queryKey: ["/api/shots", shot.id, "items"],
    queryFn: () => fetch(`/api/shots/${shot.id}/items`).then(r => r.json()),
    enabled: expanded,
  });

  const itemCount = items?.length;

  const handleShare = async () => {
    if (!shot.redemptionCode) return;
    const url = `${window.location.origin}/shot-voucher/${shot.redemptionCode}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Shot Gift', text: `Redeem your gift! Code: ${shot.redemptionCode}`, url });
      } catch { /* cancelled */ }
    } else {
      navigator.clipboard.writeText(url);
      toast({ title: "Link copied!", description: "Share it with the recipient" });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-xl border border-gray-100 dark:border-gray-800 overflow-hidden bg-white dark:bg-gray-900 ${canRedeem && type === "received" ? "ring-1 ring-[#e05841]/20" : ""}`}
    >
      <div
        className="p-4 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${canRedeem ? "bg-[#e05841]" : "bg-gray-200 dark:bg-gray-700"}`}>
              {OccasionIcon ? (
                <OccasionIcon className={`w-5 h-5 ${canRedeem ? "text-white" : "text-gray-500"}`} />
              ) : (
                <Wine className={`w-5 h-5 ${canRedeem ? "text-white" : "text-gray-500"}`} />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="font-semibold text-gray-900 dark:text-white text-sm">
                  ${parseFloat(shot.amount).toFixed(2)} Gift
                </p>
                {itemCount !== undefined && itemCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-[10px] font-medium text-gray-600 dark:text-gray-400">
                    {itemCount} {itemCount === 1 ? "item" : "items"}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500">{formatDate(shot.createdAt)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-right">
              <p className="font-bold text-gray-900 dark:text-white">${shot.amount}</p>
              <div className={`flex items-center gap-1 mt-0.5 ${statusConfig.color}`}>
                <StatusIcon className="w-3 h-3" />
                <span className="text-xs font-medium">{statusConfig.label}</span>
              </div>
            </div>
            <div className="text-gray-400">
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </div>
        </div>

        {shot.message && (
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2 italic">"{shot.message}"</p>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <Clock className="w-3 h-3" />
            <span>Expires {new Date(shot.expiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
          </div>
          <div className="flex items-center gap-2">
            {type === "sent" && shot.redemptionCode && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleShare();
                }}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center"
              >
                <Share2 className="w-3.5 h-3.5 text-gray-500" />
              </button>
            )}
            {canRedeem && type === "received" && shot.redemptionCode && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/shot-voucher/${shot.redemptionCode}`);
                }}
                className="flex items-center gap-1 px-3 py-1.5 bg-[#e05841] text-white text-xs font-semibold rounded-full"
              >
                Redeem
                <ChevronRight className="w-3 h-3" />
              </button>
            )}
            {type === "sent" && shot.status === "redeemed" && (
              <Link href="/send-shot">
                <button
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 px-3 py-1.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-semibold rounded-full hover:bg-gray-200 transition-colors"
                >
                  <Repeat className="w-3 h-3" />
                  Send Again
                </button>
              </Link>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-1 border-t border-gray-100 dark:border-gray-800">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Order Items</p>
              {itemsLoading ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="w-4 h-4 text-[#e05841] animate-spin" />
                </div>
              ) : items && items.length > 0 ? (
                <div className="space-y-2">
                  {items.map((item) => {
                    const CategoryIcon = getCategoryIcon(item.itemCategory);
                    return (
                      <div key={item.id} className="flex items-center justify-between py-1.5">
                        <div className="flex items-center gap-2">
                          <CategoryIcon className="w-4 h-4 text-gray-400" />
                          <div>
                            <p className="text-sm text-gray-900 dark:text-white">{item.itemName}</p>
                            <p className="text-xs text-gray-500">
                              {item.quantity > 1 ? `Qty: ${item.quantity}` : ""}{item.quantity > 1 ? " · " : ""}${item.unitPrice} each
                            </p>
                          </div>
                        </div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">${item.totalPrice}</p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-gray-400 py-2">No item details available</p>
              )}

              {shot.tipAmount && parseFloat(shot.tipAmount) > 0 && (
                <div className="mt-2 pt-2 border-t border-gray-50 dark:border-gray-800 flex items-center justify-between">
                  <span className="text-xs text-gray-500">Tip included</span>
                  <span className="text-xs font-medium text-green-600">${parseFloat(shot.tipAmount).toFixed(2)}</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function StatsCard({ stats }: { stats: GiftingStats }) {
  return (
    <div className="bg-gradient-to-br from-[#e05841] to-red-600 rounded-2xl p-4 mx-4 mb-4 text-white">
      <div className="flex items-center gap-2 mb-3">
        <TrendingUp className="w-5 h-5" />
        <h3 className="font-bold text-sm">Your Gifting Stats</h3>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="text-center">
          <p className="text-2xl font-bold">{stats.totalSent}</p>
          <p className="text-white/70 text-[10px] uppercase tracking-wider">Sent</p>
        </div>
        <div className="text-center border-x border-white/20">
          <p className="text-2xl font-bold">{stats.totalReceived}</p>
          <p className="text-white/70 text-[10px] uppercase tracking-wider">Received</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold">${stats.totalSpent.toFixed(0)}</p>
          <p className="text-white/70 text-[10px] uppercase tracking-wider">Spent</p>
        </div>
      </div>
      {stats.currentStreak > 0 && (
        <div className="mt-3 pt-3 border-t border-white/20 flex items-center justify-center gap-2">
          <Award className="w-4 h-4 text-yellow-300" />
          <p className="text-xs font-medium">
            {stats.currentStreak} week gifting streak!
          </p>
        </div>
      )}
    </div>
  );
}

export default function MyShots() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { user: authUser } = useAuth();
  const [activeTab, setActiveTab] = useState<"received" | "sent">("received");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const userId = (authUser as any)?.id || null;

  const { data: receivedShots, isLoading: loadingReceived, isError: receivedError, refetch: refetchReceived } = useQuery<ShotGift[]>({
    queryKey: ["/api/shots/received", userId],
    queryFn: () => fetch(`/api/shots/received/${userId}`).then(r => r.json()),
    enabled: !!userId,
  });

  const { data: sentShots, isLoading: loadingSent } = useQuery<ShotGift[]>({
    queryKey: ["/api/shots/sent", userId],
    queryFn: () => fetch(`/api/shots/sent/${userId}`).then(r => r.json()),
    enabled: !!userId,
  });

  const giftingStats = useMemo<GiftingStats>(() => {
    const sent = sentShots || [];
    const received = receivedShots || [];
    const totalSpent = sent.reduce((sum, s) => sum + parseFloat(s.amount), 0);
    const totalRedeemed = received.filter(s => s.status === 'redeemed').length;

    const weeksWithGifts = new Set<string>();
    sent.forEach(s => {
      const d = new Date(s.createdAt);
      const weekKey = `${d.getFullYear()}-W${Math.ceil(d.getDate() / 7)}`;
      weeksWithGifts.add(weekKey);
    });

    return {
      totalSent: sent.length,
      totalReceived: received.length,
      totalSpent,
      totalRedeemed,
      favoriteVenue: null,
      currentStreak: Math.min(weeksWithGifts.size, 4),
    };
  }, [sentShots, receivedShots]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ["/api/shots/received", userId] });
    await queryClient.invalidateQueries({ queryKey: ["/api/shots/sent", userId] });
    setTimeout(() => setIsRefreshing(false), 600);
  }, [queryClient, userId]);

  if (loadingReceived && loadingSent) return <MobileLayout><ContentSkeleton variant="card" count={3} /></MobileLayout>;
  if (receivedError) return <MobileLayout><ErrorState onRetry={() => refetchReceived()} /></MobileLayout>;

  const shots = activeTab === "received" ? receivedShots : sentShots;
  const isLoading = activeTab === "received" ? loadingReceived : loadingSent;
  const pendingCount = (receivedShots || []).filter(s => (s.status === "pending" || s.status === "paid") && new Date(s.expiresAt) > new Date()).length;

  if (!userId) {
    return (
      <MobileLayout>
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6">
          <Gift className="w-16 h-16 text-gray-300 mb-4" />
          <h2 className="text-lg font-semibold text-gray-700 mb-2">Sign in to view your shots</h2>
          <p className="text-sm text-gray-500 text-center mb-4">Log in to see gifts you've sent and received.</p>
          <Link href="/login">
            <button className="px-6 py-3 bg-[#e05841] text-white rounded-xl font-medium">Sign In</button>
          </Link>
        </div>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout>
      <div className="min-h-screen bg-white dark:bg-gray-950">
        <div className="sticky top-0 z-10 bg-white dark:bg-gray-950 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center justify-between px-4 py-3">
            <button onClick={() => navigate("/profile")} className="p-1">
              <ArrowLeft className="w-5 h-5 text-gray-900 dark:text-white" />
            </button>
            <h1 className="font-bold text-lg text-gray-900 dark:text-white">My Shots</h1>
            <div className="flex items-center gap-2">
              <button
                onClick={handleRefresh}
                className={`p-2 rounded-full transition-colors ${isRefreshing ? 'bg-[#e05841]/10' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                disabled={isRefreshing}
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'text-[#e05841] animate-spin' : 'text-gray-500'}`} />
              </button>
              <Link href="/send-shot">
                <button className="p-2 rounded-full bg-[#e05841] text-white">
                  <Gift className="w-4 h-4" />
                </button>
              </Link>
            </div>
          </div>

          <div className="flex px-4 gap-1">
            <button
              onClick={() => setActiveTab("received")}
              className={`flex-1 py-2.5 text-sm font-semibold text-center border-b-2 transition-colors flex items-center justify-center gap-2 ${
                activeTab === "received"
                  ? "border-[#e05841] text-[#e05841]"
                  : "border-transparent text-gray-500"
              }`}
            >
              <Inbox className="w-4 h-4" />
              Received
              {pendingCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-[#e05841] text-white text-[10px] font-bold flex items-center justify-center">
                  {pendingCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("sent")}
              className={`flex-1 py-2.5 text-sm font-semibold text-center border-b-2 transition-colors flex items-center justify-center gap-2 ${
                activeTab === "sent"
                  ? "border-[#e05841] text-[#e05841]"
                  : "border-transparent text-gray-500"
              }`}
            >
              <Send className="w-4 h-4" />
              Sent
            </button>
          </div>
        </div>

        {(giftingStats.totalSent > 0 || giftingStats.totalReceived > 0) && (
          <div className="pt-4">
            <StatsCard stats={giftingStats} />
          </div>
        )}

        <div className="p-4 space-y-3">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-6 h-6 text-[#e05841] animate-spin" />
            </div>
          ) : shots && shots.length > 0 ? (
            <AnimatePresence mode="popLayout">
              {shots.map((shot) => (
                <ShotCard key={shot.id} shot={shot} type={activeTab} />
              ))}
            </AnimatePresence>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-4">
                {activeTab === "received" ? (
                  <Inbox className="w-8 h-8 text-gray-400" />
                ) : (
                  <Send className="w-8 h-8 text-gray-400" />
                )}
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                {activeTab === "received" ? "No shots received yet" : "No shots sent yet"}
              </h3>
              <p className="text-sm text-gray-500 mb-4 max-w-[240px]">
                {activeTab === "received"
                  ? "When someone sends you a shot, it will appear here for you to redeem."
                  : "Send a friend a shot at a partner venue - they'll love it."}
              </p>
              <Link href="/send-shot">
                <button className="px-5 py-2.5 bg-[#e05841] text-white text-sm font-semibold rounded-full flex items-center gap-2">
                  <Gift className="w-4 h-4" />
                  Send Your First Shot
                </button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </MobileLayout>
  );
}

