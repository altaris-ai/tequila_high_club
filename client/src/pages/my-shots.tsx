import { useState } from "react";
import { Link, useLocation } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import { ArrowLeft, Gift, Wine, GlassWater, Beer, MapPin, Clock, CheckCircle2, XCircle, ChevronRight, ChevronDown, ChevronUp, Send, Inbox, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";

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

const TIER_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  "5.00": { label: "House Blanco", color: "text-gray-600", bg: "bg-gray-100" },
  "10.00": { label: "Select Reposado", color: "text-[#e05841]", bg: "bg-red-50" },
  "15.00": { label: "Premium Reposado", color: "text-[#e05841]", bg: "bg-red-50" },
  "25.00": { label: "Ultra Premium", color: "text-gray-900", bg: "bg-gray-100" },
  "50.00": { label: "Extra Anejo Reserve", color: "text-gray-900", bg: "bg-gray-200" },
};

function getTier(amount: string) {
  return TIER_CONFIG[amount] || { label: `$${amount} Shot`, color: "text-gray-600", bg: "bg-gray-100" };
}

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

function getCategoryIcon(category: string) {
  const lower = category.toLowerCase();
  if (lower.includes("cocktail")) return GlassWater;
  if (lower.includes("bottle")) return Beer;
  return Wine;
}

function ShotCard({ shot, type }: { shot: ShotGift; type: "received" | "sent" }) {
  const [, navigate] = useLocation();
  const [expanded, setExpanded] = useState(false);
  const tier = getTier(shot.amount);
  const statusConfig = getStatusConfig(shot.status, shot.expiresAt);
  const StatusIcon = statusConfig.icon;
  const canRedeem = (shot.status === "pending" || shot.status === "paid") && new Date(shot.expiresAt) > new Date();

  const { data: items, isLoading: itemsLoading } = useQuery<ShotItem[]>({
    queryKey: ["/api/shots", shot.id, "items"],
    queryFn: () => fetch(`/api/shots/${shot.id}/items`).then(r => r.json()),
    enabled: expanded,
  });

  const itemCount = items?.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-xl border border-gray-100 dark:border-gray-800 overflow-hidden ${canRedeem && type === "received" ? "ring-1 ring-[#e05841]/20" : ""}`}
    >
      <div
        className="p-4 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${canRedeem ? "bg-[#e05841]" : "bg-gray-200 dark:bg-gray-700"}`}>
              <Wine className={`w-5 h-5 ${canRedeem ? "text-white" : "text-gray-500"}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="font-semibold text-gray-900 dark:text-white text-sm">{tier.label}</p>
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
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function MyShots() {
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState<"received" | "sent">("received");
  // TODO: Replace with actual auth user ID when auth is re-enabled
  const userId = 1;

  const { data: receivedShots, isLoading: loadingReceived } = useQuery<ShotGift[]>({
    queryKey: ["/api/shots/received", userId],
    queryFn: () => fetch(`/api/shots/received/${userId}`).then(r => r.json()),
  });

  const { data: sentShots, isLoading: loadingSent } = useQuery<ShotGift[]>({
    queryKey: ["/api/shots/sent", userId],
    queryFn: () => fetch(`/api/shots/sent/${userId}`).then(r => r.json()),
  });

  const shots = activeTab === "received" ? receivedShots : sentShots;
  const isLoading = activeTab === "received" ? loadingReceived : loadingSent;
  const pendingCount = (receivedShots || []).filter(s => (s.status === "pending" || s.status === "paid") && new Date(s.expiresAt) > new Date()).length;

  return (
    <MobileLayout>
      <div className="min-h-screen bg-white dark:bg-gray-950">
        <div className="sticky top-0 z-10 bg-white dark:bg-gray-950 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center justify-between px-4 py-3">
            <button onClick={() => navigate("/profile")} className="p-1">
              <ArrowLeft className="w-5 h-5 text-gray-900 dark:text-white" />
            </button>
            <h1 className="font-bold text-lg text-gray-900 dark:text-white">My Shots</h1>
            <Link href="/send-shot">
              <button className="p-2 rounded-full bg-[#e05841] text-white">
                <Gift className="w-4 h-4" />
              </button>
            </Link>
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
