import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { ArrowLeft, Clock, Calendar, ShoppingBag, Bell, BellOff, ExternalLink, Tag, Users, Star, Share2, X, Send, Eye, Trophy, MessageCircle, Plus, Zap, ShoppingCart } from "lucide-react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import MobileLayout from "@/components/mobile-layout";
import PageTransition from "@/components/page-transition";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { hapticFeedback } from "@/lib/haptics";
import { useLiveStream, type FloatingReaction as LiveFloatingReaction } from "@/hooks/use-live-stream";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { CartBadge, LiveShoppingCartDrawer, useCart } from "@/components/live-shopping-cart";

type RawStreamProduct = {
  id: number;
  productId: number;
  productName: string;
  productDescription?: string;
  productImageUrl?: string;
  productPrice: number;
  productCompareAtPrice?: number;
  productCategory?: string;
  productStock?: number;
  specialPrice?: number;
  isFlashDeal?: boolean;
  flashDealEndsAt?: string;
  displayOrder?: number;
};

type StreamProduct = {
  id: number;
  productId: number;
  name: string;
  description?: string;
  imageUrl?: string;
  price: number;
  compareAtPrice?: number;
  category?: string;
  stock?: number;
  specialPrice?: number;
  isFlashDeal?: boolean;
  flashDealEndsAt?: string;
  displayOrder?: number;
};

type RawStreamDetail = {
  id: number;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  status: string;
  scheduledAt?: string;
  startedAt?: string;
  endedAt?: string;
  viewerCount: number;
  peakViewers?: number;
  category?: string;
  replayUrl?: string;
  sellerId?: number;
  sellerBusinessName?: string;
  sellerBusinessType?: string;
  sellerDescription?: string;
  sellerLogoUrl?: string;
  sellerWebsiteUrl?: string;
  hostUsername?: string;
  hostDisplayName?: string;
  hostAvatar?: string;
  products?: RawStreamProduct[];
};

type StreamDetail = {
  id: number;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  status: string;
  scheduledAt?: string;
  startedAt?: string;
  endedAt?: string;
  viewerCount: number;
  peakViewers?: number;
  category?: string;
  replayUrl?: string;
  hostUsername?: string;
  hostDisplayName?: string;
  hostAvatar?: string;
  seller?: {
    id: number;
    businessName: string;
    businessType: string;
    description?: string;
    logoUrl?: string;
    websiteUrl?: string;
    status: string;
  };
  products?: StreamProduct[];
};

type FloatingReaction = {
  id: string;
  emoji: string;
  x: number;
  startTime: number;
};

const REACTION_EMOJIS = [
  { emoji: "🔥", label: "fire" },
  { emoji: "🌵", label: "agave" },
  { emoji: "🥃", label: "shot glass" },
  { emoji: "❤️", label: "heart" },
  { emoji: "👏", label: "clap" },
];

function mapRawToStreamDetail(raw: RawStreamDetail): StreamDetail {
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description,
    thumbnailUrl: raw.thumbnailUrl,
    status: raw.status,
    scheduledAt: raw.scheduledAt,
    startedAt: raw.startedAt,
    endedAt: raw.endedAt,
    viewerCount: raw.viewerCount,
    peakViewers: raw.peakViewers,
    category: raw.category,
    replayUrl: raw.replayUrl,
    hostUsername: raw.hostUsername,
    hostDisplayName: raw.hostDisplayName,
    hostAvatar: raw.hostAvatar,
    seller: raw.sellerId ? {
      id: raw.sellerId,
      businessName: raw.sellerBusinessName || "",
      businessType: raw.sellerBusinessType || "",
      description: raw.sellerDescription,
      logoUrl: raw.sellerLogoUrl,
      websiteUrl: raw.sellerWebsiteUrl,
      status: "approved",
    } : undefined,
    products: raw.products?.map((p) => ({
      id: p.id,
      productId: p.productId,
      name: p.productName,
      description: p.productDescription,
      imageUrl: p.productImageUrl,
      price: p.productPrice,
      compareAtPrice: p.productCompareAtPrice,
      category: p.productCategory,
      stock: p.productStock,
      specialPrice: p.specialPrice,
      isFlashDeal: p.isFlashDeal,
      flashDealEndsAt: p.flashDealEndsAt,
      displayOrder: p.displayOrder,
    })),
  };
}

function formatDateTime(dateStr: string) {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatPrice(price: number) {
  return `$${price.toFixed(2)}`;
}

function getTimeUntil(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();

  if (diffMs < 0) return null;

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  if (hours > 24) {
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? "s" : ""}`;
  }
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function formatDuration(startStr?: string, endStr?: string) {
  if (!startStr || !endStr) return "N/A";
  const start = new Date(startStr);
  const end = new Date(endStr);
  const diffMs = end.getTime() - start.getTime();
  const minutes = Math.floor(diffMs / (1000 * 60));
  const hours = Math.floor(minutes / 60);
  const remainingMins = minutes % 60;
  if (hours > 0) return `${hours}h ${remainingMins}m`;
  return `${minutes}m`;
}

function FlashDealCountdown({ endsAt }: { endsAt: string }) {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const update = () => {
      const end = new Date(endsAt).getTime();
      const now = Date.now();
      const diff = end - now;
      if (diff <= 0) {
        setTimeLeft("Ended");
        return;
      }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`);
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [endsAt]);

  if (timeLeft === "Ended") return null;

  return (
    <div className="flex items-center gap-1 bg-red-600/90 px-1.5 py-0.5 rounded-full mt-1">
      <Zap className="w-2.5 h-2.5 text-yellow-300" />
      <span className="text-white text-[9px] font-bold">{timeLeft}</span>
    </div>
  );
}

function ProductQuickDetailModal({
  product,
  streamId,
  open,
  onClose,
}: {
  product: StreamProduct;
  streamId: number;
  open: boolean;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const { user } = useAuth();
  const effectivePrice = product.specialPrice ?? product.price;
  const hasDiscount = product.compareAtPrice && product.compareAtPrice > effectivePrice;
  const discountPct = hasDiscount
    ? Math.round(((product.compareAtPrice! - effectivePrice) / product.compareAtPrice!) * 100)
    : 0;

  const addToCart = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/live-shopping/cart/items", {
        productId: product.productId,
        quantity: 1,
        streamId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/cart"] });
      hapticFeedback("medium");
      toast({ title: "Added to cart!", description: product.name });
      onClose();
    },
    onError: (error: Error) => {
      toast({ title: "Failed to add", description: error.message, variant: "destructive" });
    },
  });

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[70] bg-black/60"
          />
          <motion.div
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed bottom-0 left-0 right-0 z-[71] bg-white dark:bg-gray-950 rounded-t-2xl p-4 max-h-[70vh] overflow-y-auto"
          >
            <div className="w-10 h-1 bg-gray-300 dark:bg-gray-700 rounded-full mx-auto mb-4" />
            <div className="flex gap-4">
              <div className="w-24 h-24 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 flex-shrink-0">
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ShoppingBag className="w-8 h-8 text-gray-300 dark:text-gray-600" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-lg dark:text-white">{product.name}</h3>
                {product.category && (
                  <Badge variant="outline" className="text-[10px] mt-1">{product.category}</Badge>
                )}
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xl font-bold text-[#e05841]">{formatPrice(effectivePrice)}</span>
                  {hasDiscount && (
                    <>
                      <span className="text-sm text-gray-400 line-through">{formatPrice(product.compareAtPrice!)}</span>
                      <Badge variant="secondary" className="text-[10px]">-{discountPct}%</Badge>
                    </>
                  )}
                </div>
                {product.isFlashDeal && product.flashDealEndsAt && (
                  <FlashDealCountdown endsAt={product.flashDealEndsAt} />
                )}
              </div>
            </div>
            {product.description && (
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-4 leading-relaxed">{product.description}</p>
            )}
            {product.stock !== undefined && product.stock !== null && product.stock <= 5 && product.stock > 0 && (
              <p className="text-xs text-orange-500 font-medium mt-2">Only {product.stock} left in stock</p>
            )}
            <Button
              onClick={() => {
                if (!user) {
                  toast({ title: "Sign in required", description: "Please sign in to add items to your cart." });
                  return;
                }
                addToCart.mutate();
              }}
              disabled={addToCart.isPending || (product.stock !== undefined && product.stock !== null && product.stock <= 0)}
              className="w-full mt-4 bg-[#e05841] hover:bg-[#c94a36] text-white h-12 text-base font-semibold"
            >
              {addToCart.isPending ? "Adding..." : product.stock !== undefined && product.stock !== null && product.stock <= 0 ? "Out of Stock" : "Add to Cart"}
            </Button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function LiveProductCard({ product, streamId, onTap }: { product: StreamProduct; streamId: number; onTap: () => void }) {
  const { toast } = useToast();
  const { user } = useAuth();
  const effectivePrice = product.specialPrice ?? product.price;
  const hasDiscount = product.compareAtPrice && product.compareAtPrice > effectivePrice;

  const addToCart = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/live-shopping/cart/items", {
        productId: product.productId,
        quantity: 1,
        streamId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/cart"] });
      hapticFeedback("medium");
      toast({ title: "Added to cart!", description: product.name });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to add", description: error.message, variant: "destructive" });
    },
  });

  return (
    <div className="flex-shrink-0 w-32 snap-start">
      <div className="bg-white/10 backdrop-blur-md rounded-xl overflow-hidden border border-white/20">
        <div className="w-32 h-24 bg-black/30 relative cursor-pointer" onClick={onTap}>
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <ShoppingBag className="w-6 h-6 text-white/40" />
            </div>
          )}
          {product.isFlashDeal && (
            <div className="absolute top-1 left-1 flex items-center gap-0.5 bg-red-600/90 px-1.5 py-0.5 rounded-full">
              <Zap className="w-2.5 h-2.5 text-yellow-300" />
              <span className="text-white text-[8px] font-bold">FLASH</span>
            </div>
          )}
        </div>
        <div className="p-2">
          <p className="text-white text-xs font-medium truncate cursor-pointer" onClick={onTap}>{product.name}</p>
          <div className="flex items-center gap-1 mt-1">
            <span className="text-[#e05841] text-xs font-bold">{formatPrice(effectivePrice)}</span>
            {hasDiscount && (
              <span className="text-white/40 text-[10px] line-through">{formatPrice(product.compareAtPrice!)}</span>
            )}
          </div>
          {product.isFlashDeal && product.flashDealEndsAt && (
            <FlashDealCountdown endsAt={product.flashDealEndsAt} />
          )}
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={(e) => {
              e.stopPropagation();
              if (!user) {
                toast({ title: "Sign in required", description: "Please sign in to add items to your cart." });
                return;
              }
              addToCart.mutate();
            }}
            disabled={addToCart.isPending}
            className="w-full mt-1.5 bg-[#e05841] hover:bg-[#c94a36] text-white text-[10px] font-bold py-1.5 rounded-lg flex items-center justify-center gap-1 disabled:opacity-50"
          >
            <Plus className="w-3 h-3" />
            {addToCart.isPending ? "..." : "Add"}
          </motion.button>
        </div>
      </div>
    </div>
  );
}

function ProductCard({ product }: { product: StreamProduct }) {
  const effectivePrice = product.specialPrice ?? product.price;
  const hasDiscount = product.compareAtPrice && product.compareAtPrice > effectivePrice;
  const discountPct = hasDiscount
    ? Math.round(((product.compareAtPrice! - effectivePrice) / product.compareAtPrice!) * 100)
    : 0;

  return (
    <Card className="overflow-hidden border-gray-200 dark:border-gray-800">
      <div className="flex">
        <div className="w-28 h-28 flex-shrink-0 bg-gray-100 dark:bg-gray-800">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <ShoppingBag className="w-8 h-8 text-gray-300 dark:text-gray-600" />
            </div>
          )}
        </div>
        <CardContent className="flex-1 p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h4 className="font-semibold text-sm truncate dark:text-white">{product.name}</h4>
              {product.category && (
                <Badge variant="outline" className="text-[10px] mt-1">{product.category}</Badge>
              )}
              {product.description && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">{product.description}</p>
              )}
            </div>
            {product.isFlashDeal && (
              <Badge className="bg-[#e05841] text-white text-[10px] flex-shrink-0">Flash Deal</Badge>
            )}
          </div>
          <div className="flex items-center gap-2 mt-2">
            <span className="font-bold text-[#e05841]">{formatPrice(effectivePrice)}</span>
            {hasDiscount && (
              <>
                <span className="text-xs text-gray-400 line-through">{formatPrice(product.compareAtPrice!)}</span>
                <Badge variant="secondary" className="text-[10px]">-{discountPct}%</Badge>
              </>
            )}
          </div>
        </CardContent>
      </div>
    </Card>
  );
}

function FloatingReactionAnimation({ reaction }: { reaction: FloatingReaction | LiveFloatingReaction }) {
  return (
    <motion.div
      className="absolute text-3xl pointer-events-none"
      style={{ left: `${reaction.x}%`, bottom: 120 }}
      initial={{ opacity: 1, y: 0, scale: 0.5 }}
      animate={{ opacity: 0, y: -300, scale: 1.2 }}
      transition={{ duration: 2, ease: "easeOut" }}
    >
      {reaction.emoji}
    </motion.div>
  );
}

function LiveStreamViewer({ stream }: { stream: StreamDetail }) {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const [chatInput, setChatInput] = useState("");
  const [showProducts, setShowProducts] = useState(true);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<StreamProduct | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const products = stream.products || [];
  const { itemCount } = useCart();

  const {
    isConnected,
    messages: liveMessages,
    viewerCount,
    reactions: floatingReactions,
    chatContainerRef,
    sendChat,
    sendReaction,
  } = useLiveStream({
    streamId: stream.id,
    userId: user?.id || 0,
    username: user?.username || "guest",
    avatar: user?.profileImageUrl || undefined,
  });

  const handleSendChat = useCallback(() => {
    if (!chatInput.trim()) return;
    hapticFeedback("light");
    sendChat(chatInput.trim());
    setChatInput("");
  }, [chatInput, sendChat]);

  const handleReaction = useCallback((emoji: string) => {
    hapticFeedback("light");
    sendReaction(emoji);
  }, [sendReaction]);

  const handleClose = () => {
    hapticFeedback("medium");
    navigate("/club");
  };

  const sellerName = stream.seller?.businessName || stream.hostDisplayName || "Host";
  const sellerAvatar = stream.seller?.logoUrl || stream.hostAvatar;

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      <div className="absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(135deg, #1a0a2e 0%, #16213e 25%, #0f3460 50%, #1a1a2e 75%, #16213e 100%)",
            backgroundSize: "400% 400%",
            animation: "liveGradient 8s ease infinite",
          }}
        />
        <div className="absolute inset-0 opacity-20"
          style={{
            background: "radial-gradient(circle at 30% 50%, rgba(224, 88, 65, 0.3) 0%, transparent 50%), radial-gradient(circle at 70% 30%, rgba(255, 165, 0, 0.2) 0%, transparent 40%)",
          }}
        />
        <div className="absolute inset-0 opacity-5"
          style={{
            backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.03) 2px, rgba(255,255,255,0.03) 4px)",
          }}
        />
      </div>

      <style>{`
        @keyframes liveGradient {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
      `}</style>

      <div className="relative z-10 flex items-center justify-between px-4 pt-12 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-[#e05841] flex-shrink-0">
            {sellerAvatar ? (
              <img src={sellerAvatar} alt={sellerName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#e05841] to-orange-400 flex items-center justify-center">
                <ShoppingBag className="w-5 h-5 text-white" />
              </div>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-white font-semibold text-sm">{sellerName}</span>
              <div className="flex items-center gap-1 bg-red-600 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                <span className="text-white text-[10px] font-bold">LIVE</span>
              </div>
            </div>
            <p className="text-white/60 text-xs truncate max-w-[180px]">{stream.title}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-black/40 backdrop-blur-sm px-2.5 py-1 rounded-full">
            <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? "bg-green-400" : "bg-yellow-400 animate-pulse"}`} />
            <Eye className="w-3.5 h-3.5 text-white/80" />
            <span className="text-white text-xs font-medium">{viewerCount.toLocaleString()}</span>
          </div>
          {itemCount > 0 && (
            <CartBadge onClick={() => setCartOpen(true)} />
          )}
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>

      <div className="flex-1 relative z-10 flex flex-col justify-end overflow-hidden">
        <AnimatePresence>
          {floatingReactions.map(reaction => (
            <FloatingReactionAnimation
              key={reaction.id}
              reaction={reaction}
            />
          ))}
        </AnimatePresence>

        <div
          ref={chatContainerRef}
          className="px-4 mb-2 max-h-[35vh] overflow-y-auto scrollbar-hide"
          style={{ maskImage: "linear-gradient(to bottom, transparent 0%, black 20%)" }}
        >
          {liveMessages.length === 0 && (
            <div className="mb-1.5">
              <div className="inline-block bg-black/30 backdrop-blur-sm rounded-xl px-3 py-1.5 max-w-[85%]">
                <span className="text-white/60 text-xs">Welcome to the live stream! 🥃</span>
              </div>
            </div>
          )}
          {liveMessages.map((msg, idx) => (
            <div key={msg.id || idx} className="mb-1.5">
              <div className="inline-block bg-black/30 backdrop-blur-sm rounded-xl px-3 py-1.5 max-w-[85%]">
                <span className="text-[#e05841] text-xs font-semibold mr-1.5">
                  {msg.username}
                </span>
                <span className="text-white text-xs">{msg.message}</span>
              </div>
            </div>
          ))}
        </div>

        {showProducts && products.length > 0 && (
          <div className="px-4 mb-3">
            <div className="flex items-center gap-2 mb-2">
              <ShoppingBag className="w-3.5 h-3.5 text-white/60" />
              <span className="text-white/60 text-xs font-medium">Products ({products.length})</span>
            </div>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-1">
              {products
                .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
                .map((product) => (
                  <LiveProductCard key={product.id} product={product} streamId={stream.id} onTap={() => setSelectedProduct(product)} />
                ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5 px-3 mb-2">
          {REACTION_EMOJIS.map(({ emoji, label }) => (
            <motion.button
              key={label}
              onClick={() => handleReaction(emoji)}
              className="w-10 h-10 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center border border-white/10"
              whileTap={{ scale: 1.3 }}
              aria-label={`React with ${label}`}
            >
              <span className="text-lg">{emoji}</span>
            </motion.button>
          ))}
          <button
            onClick={() => setShowProducts(!showProducts)}
            className="w-10 h-10 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center border border-white/10 ml-auto"
          >
            <ShoppingBag className={`w-4 h-4 ${showProducts ? "text-[#e05841]" : "text-white/60"}`} />
          </button>
          <button
            onClick={() => setCartOpen(true)}
            className="relative w-10 h-10 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center border border-white/10"
          >
            <ShoppingCart className="w-4 h-4 text-white/60" />
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#e05841] text-white text-[8px] font-bold rounded-full flex items-center justify-center">
                {itemCount}
              </span>
            )}
          </button>
        </div>

        <div className="px-3 pb-6">
          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md rounded-full px-4 py-2 border border-white/10">
            <input
              ref={inputRef}
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendChat()}
              placeholder={user ? "Say something..." : "Sign in to chat"}
              disabled={!user}
              className="flex-1 bg-transparent text-white text-sm placeholder-white/40 outline-none disabled:opacity-50"
            />
            <button
              onClick={handleSendChat}
              disabled={!chatInput.trim() || !user}
              className="w-8 h-8 rounded-full bg-[#e05841] flex items-center justify-center disabled:opacity-40"
            >
              <Send className="w-3.5 h-3.5 text-white" />
            </button>
          </div>
        </div>
      </div>

      <LiveShoppingCartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />

      {selectedProduct && (
        <ProductQuickDetailModal
          product={selectedProduct}
          streamId={stream.id}
          open={!!selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
}

function EndedStreamView({ stream }: { stream: StreamDetail }) {
  const products = stream.products || [];
  const duration = formatDuration(stream.startedAt, stream.endedAt);
  const hasReplay = !!stream.replayUrl;

  return (
    <MobileLayout>
      <PageTransition>
        <div className="bg-white dark:bg-gray-950 min-h-screen pb-24">
          <div className="sticky top-0 z-20 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center">
                <Link href="/club">
                  <button className="p-2 -ml-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
                    <ArrowLeft className="w-5 h-5 dark:text-white" />
                  </button>
                </Link>
                <span className="ml-2 font-semibold dark:text-white">Stream Replay</span>
              </div>
            </div>
          </div>

          {hasReplay ? (
            <div className="relative bg-black">
              <video
                src={stream.replayUrl}
                controls
                poster={stream.thumbnailUrl || undefined}
                className="w-full aspect-video object-contain"
                preload="metadata"
              />
            </div>
          ) : (
            <div className="relative">
              <img
                src={stream.thumbnailUrl || "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=800"}
                alt={stream.title}
                className="w-full h-48 object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/30 flex items-center justify-center">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center mx-auto mb-2">
                    <div className="w-0 h-0 border-l-[18px] border-l-white border-t-[12px] border-t-transparent border-b-[12px] border-b-transparent ml-1" />
                  </div>
                  <p className="text-white/80 text-sm">Replay coming soon</p>
                </div>
              </div>
              <Badge className="absolute top-3 left-3 bg-gray-600 text-white text-xs">
                Ended
              </Badge>
            </div>
          )}

          <div className="p-4 space-y-4">
            <div>
              <h1 className="text-xl font-bold dark:text-white">{stream.title}</h1>
              {stream.startedAt && (
                <div className="flex items-center gap-1.5 mt-2 text-sm text-gray-500 dark:text-gray-400">
                  <Calendar className="w-4 h-4" />
                  <span>{formatDateTime(stream.startedAt)}</span>
                </div>
              )}
              {stream.description && (
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-3 leading-relaxed">{stream.description}</p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="bg-gray-50 dark:bg-gray-900 rounded-xl p-3 text-center">
                <Eye className="w-5 h-5 text-[#e05841] mx-auto mb-1" />
                <p className="text-lg font-bold dark:text-white">{stream.peakViewers || stream.viewerCount}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Peak Viewers</p>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900 rounded-xl p-3 text-center">
                <Clock className="w-5 h-5 text-[#e05841] mx-auto mb-1" />
                <p className="text-lg font-bold dark:text-white">{duration}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Duration</p>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900 rounded-xl p-3 text-center">
                <ShoppingBag className="w-5 h-5 text-[#e05841] mx-auto mb-1" />
                <p className="text-lg font-bold dark:text-white">{products.length}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Products</p>
              </div>
            </div>

            {stream.seller && (
              <Card className="border-gray-200 dark:border-gray-800">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    {stream.seller.logoUrl ? (
                      <img
                        src={stream.seller.logoUrl}
                        alt={stream.seller.businessName}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#e05841] to-orange-400 flex items-center justify-center">
                        <ShoppingBag className="w-6 h-6 text-white" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold dark:text-white">{stream.seller.businessName}</h3>
                      <Badge variant="outline" className="text-[10px] mt-0.5 capitalize">
                        {stream.seller.businessType?.replace(/_/g, " ")}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {products.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Tag className="w-4 h-4 text-[#e05841]" />
                  <h2 className="font-bold dark:text-white">Featured Products ({products.length})</h2>
                </div>
                <div className="space-y-3">
                  {products
                    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
                    .map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </PageTransition>
    </MobileLayout>
  );
}

export default function LiveStreamDetail() {
  const [, params] = useRoute("/live/:id");
  const streamId = params?.id;
  const { toast } = useToast();
  const [notifyMe, setNotifyMe] = useState(false);

  const { data: stream, isLoading } = useQuery<StreamDetail>({
    queryKey: ["/api/live-shopping/streams", streamId],
    queryFn: async () => {
      const res = await fetch(`/api/live-shopping/streams/${streamId}`);
      if (!res.ok) {
        const liveRes = await fetch(`/api/live-streams/${streamId}`);
        if (!liveRes.ok) throw new Error("Stream not found");
        return liveRes.json();
      }
      const raw: RawStreamDetail = await res.json();
      return mapRawToStreamDetail(raw);
    },
    enabled: !!streamId,
  });

  const handleNotify = () => {
    hapticFeedback("medium");
    setNotifyMe(!notifyMe);
    toast({
      title: notifyMe ? "Notification removed" : "You'll be notified!",
      description: notifyMe
        ? "You won't receive a reminder for this stream."
        : "We'll send you a reminder when this stream goes live.",
    });
  };

  const handleShare = () => {
    hapticFeedback("light");
    if (navigator.share) {
      navigator.share({
        title: stream?.title || "Live Stream",
        url: `${window.location.origin}/live/${streamId}`,
      });
    } else {
      navigator.clipboard.writeText(`${window.location.origin}/live/${streamId}`);
      toast({ title: "Link copied!" });
    }
  };

  if (isLoading) {
    return (
      <MobileLayout>
        <div className="bg-white dark:bg-gray-950 min-h-screen">
          <div className="sticky top-0 z-20 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center px-4 py-3">
              <Link href="/club">
                <button className="p-2 -ml-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
                  <ArrowLeft className="w-5 h-5 dark:text-white" />
                </button>
              </Link>
              <Skeleton className="h-5 w-40 ml-2" />
            </div>
          </div>
          <Skeleton className="w-full h-48" />
          <div className="p-4 space-y-4">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </MobileLayout>
    );
  }

  if (!stream) {
    return (
      <MobileLayout>
        <div className="bg-white dark:bg-gray-950 min-h-screen flex items-center justify-center">
          <div className="text-center p-8">
            <ShoppingBag className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <h2 className="text-lg font-bold dark:text-white mb-2">Stream not found</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">This stream may have ended or been removed.</p>
            <Link href="/club">
              <Button variant="outline">Back to Club</Button>
            </Link>
          </div>
        </div>
      </MobileLayout>
    );
  }

  if (stream.status === "live") {
    return <LiveStreamViewer stream={stream} />;
  }

  if (stream.status === "ended") {
    return <EndedStreamView stream={stream} />;
  }

  const isScheduled = stream.status === "scheduled";
  const timeUntil = stream.scheduledAt ? getTimeUntil(stream.scheduledAt) : null;
  const products = stream.products || [];

  return (
    <MobileLayout>
      <PageTransition>
        <div className="bg-white dark:bg-gray-950 min-h-screen pb-24">
          <div className="sticky top-0 z-20 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center">
                <Link href="/club">
                  <button className="p-2 -ml-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
                    <ArrowLeft className="w-5 h-5 dark:text-white" />
                  </button>
                </Link>
                <span className="ml-2 font-semibold dark:text-white truncate max-w-[200px]">
                  Upcoming Stream
                </span>
              </div>
              <button
                onClick={handleShare}
                className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <Share2 className="w-5 h-5 dark:text-white" />
              </button>
            </div>
          </div>

          <div className="relative">
            <img
              src={stream.thumbnailUrl || "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=800"}
              alt={stream.title}
              className="w-full h-48 object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
            {isScheduled && timeUntil && (
              <div className="absolute top-3 left-3 flex items-center space-x-1 bg-black/70 text-white px-3 py-1 rounded-full text-xs font-medium">
                <Clock className="w-3.5 h-3.5" />
                <span>Starts in {timeUntil}</span>
              </div>
            )}
          </div>

          <div className="p-4 space-y-4">
            <div>
              <h1 className="text-xl font-bold dark:text-white">{stream.title}</h1>
              {stream.scheduledAt && (
                <div className="flex items-center gap-1.5 mt-2 text-sm text-gray-500 dark:text-gray-400">
                  <Calendar className="w-4 h-4" />
                  <span>{formatDateTime(stream.scheduledAt)}</span>
                </div>
              )}
              {stream.description && (
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-3 leading-relaxed">{stream.description}</p>
              )}
            </div>

            {isScheduled && (
              <Button
                onClick={handleNotify}
                className={`w-full ${
                  notifyMe
                    ? "bg-gray-200 dark:bg-gray-800 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-700"
                    : "bg-[#e05841] hover:bg-[#c94a36] text-white"
                }`}
              >
                {notifyMe ? (
                  <>
                    <BellOff className="w-4 h-4 mr-2" />
                    Notification Set
                  </>
                ) : (
                  <>
                    <Bell className="w-4 h-4 mr-2" />
                    Notify Me
                  </>
                )}
              </Button>
            )}

            {stream.seller && (
              <Card className="border-gray-200 dark:border-gray-800">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    {stream.seller.logoUrl ? (
                      <img
                        src={stream.seller.logoUrl}
                        alt={stream.seller.businessName}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#e05841] to-orange-400 flex items-center justify-center">
                        <ShoppingBag className="w-6 h-6 text-white" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold dark:text-white">{stream.seller.businessName}</h3>
                      <Badge variant="outline" className="text-[10px] mt-0.5 capitalize">
                        {stream.seller.businessType?.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    {stream.seller.status === "approved" && (
                      <Badge className="bg-green-100 text-green-700 text-[10px] dark:bg-green-900/30 dark:text-green-400">
                        Verified
                      </Badge>
                    )}
                  </div>
                  {stream.seller.description && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-3 line-clamp-2">{stream.seller.description}</p>
                  )}
                  {stream.seller.websiteUrl && (
                    <a
                      href={stream.seller.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-[#e05841] font-medium mt-2 hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Visit Website
                    </a>
                  )}
                </CardContent>
              </Card>
            )}

            {products.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-[#e05841]" />
                    <h2 className="font-bold dark:text-white">Products ({products.length})</h2>
                  </div>
                </div>
                <div className="space-y-3">
                  {products
                    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
                    .map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                </div>
              </div>
            )}

            {products.length === 0 && stream.seller && (
              <div className="text-center py-8 bg-gray-50 dark:bg-gray-900 rounded-xl">
                <ShoppingBag className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                <p className="text-sm text-gray-500 dark:text-gray-400">Products will be revealed during the stream</p>
              </div>
            )}
          </div>
        </div>
      </PageTransition>
    </MobileLayout>
  );
}