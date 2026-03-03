import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { ArrowLeft, Clock, Calendar, ShoppingBag, Bell, BellOff, ExternalLink, Tag, Users, Star, Share2 } from "lucide-react";
import { Link } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import PageTransition from "@/components/page-transition";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { hapticFeedback } from "@/lib/haptics";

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
  displayOrder?: number;
};

type StreamProduct = {
  id: number;
  name: string;
  description?: string;
  imageUrl?: string;
  price: number;
  compareAtPrice?: number;
  category?: string;
  specialPrice?: number;
  isFlashDeal?: boolean;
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
  viewerCount: number;
  category?: string;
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
  viewerCount: number;
  category?: string;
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

function mapRawToStreamDetail(raw: RawStreamDetail): StreamDetail {
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description,
    thumbnailUrl: raw.thumbnailUrl,
    status: raw.status,
    scheduledAt: raw.scheduledAt,
    startedAt: raw.startedAt,
    viewerCount: raw.viewerCount,
    category: raw.category,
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
      name: p.productName,
      description: p.productDescription,
      imageUrl: p.productImageUrl,
      price: p.productPrice,
      compareAtPrice: p.productCompareAtPrice,
      category: p.productCategory,
      specialPrice: p.specialPrice,
      isFlashDeal: p.isFlashDeal,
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

  const isLive = stream.status === "live";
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
                  {isLive ? "Live Now" : "Upcoming Stream"}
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
            {isLive && (
              <div className="absolute top-3 left-3 flex items-center space-x-1 bg-red-600 text-white px-3 py-1 rounded-full text-xs font-bold">
                <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                <span>LIVE</span>
              </div>
            )}
            {isScheduled && timeUntil && (
              <div className="absolute top-3 left-3 flex items-center space-x-1 bg-black/70 text-white px-3 py-1 rounded-full text-xs font-medium">
                <Clock className="w-3.5 h-3.5" />
                <span>Starts in {timeUntil}</span>
              </div>
            )}
            {isLive && stream.viewerCount > 0 && (
              <div className="absolute top-3 right-3 flex items-center space-x-1 bg-black/60 text-white px-2.5 py-1 rounded-full text-xs">
                <Users className="w-3.5 h-3.5" />
                <span>{stream.viewerCount}</span>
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
