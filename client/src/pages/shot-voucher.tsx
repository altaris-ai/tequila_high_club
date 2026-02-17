import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  Wine, Check, X, Clock, Gift, MapPin, User, Sparkles, AlertCircle,
  GlassWater, Beer, Share2, Copy, Link2, Heart, Cake, PartyPopper, Trophy,
  CheckCircle2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import QRCode from "react-qr-code";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";

interface ShotGiftItem {
  id: number;
  shotGiftId: number;
  itemName: string;
  itemCategory: string;
  quantity: number;
  unitPrice: string;
  totalPrice: string;
  description?: string;
}

interface Venue {
  id: number;
  name: string;
  address: string;
  city: string;
  country: string;
  logo?: string;
}

interface ShotGift {
  id: number;
  senderId: number;
  recipientId: number;
  venueId: number;
  message?: string;
  amount: string;
  status: string;
  redemptionCode: string;
  expiresAt: string;
  redeemedAt?: string;
  createdAt: string;
  occasion?: string;
  tipAmount?: string;
  items?: ShotGiftItem[];
  venue?: Venue;
}

function getCategoryIcon(category: string) {
  switch (category) {
    case "cocktails":
      return <GlassWater className="w-5 h-5 text-[#e05841]" />;
    case "bottles":
      return <Beer className="w-5 h-5 text-[#e05841]" />;
    default:
      return <Wine className="w-5 h-5 text-[#e05841]" />;
  }
}

function getOccasionDisplay(occasion: string) {
  switch (occasion) {
    case 'birthday': return { icon: Cake, label: 'Happy Birthday!', color: 'bg-pink-50 text-pink-700 border-pink-200' };
    case 'celebration': return { icon: PartyPopper, label: 'Celebration!', color: 'bg-purple-50 text-purple-700 border-purple-200' };
    case 'congrats': return { icon: Trophy, label: 'Congratulations!', color: 'bg-yellow-50 text-yellow-700 border-yellow-200' };
    case 'thank-you': return { icon: Heart, label: 'Thank You!', color: 'bg-red-50 text-red-700 border-red-200' };
    case 'just-because': return { icon: Sparkles, label: 'Just Because!', color: 'bg-blue-50 text-blue-700 border-blue-200' };
    default: return null;
  }
}

export default function ShotVoucher() {
  const { code } = useParams<{ code: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [redeemed, setRedeemed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);

  const { data: shot, isLoading, error } = useQuery<ShotGift>({
    queryKey: ["/api/shots/redeem", code],
    queryFn: async () => {
      const res = await fetch(`/api/shots/redeem/${code}`);
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
    enabled: !!code,
  });

  const confirmMutation = useMutation({
    mutationFn: async () => {
      if (!shot) return;
      return await apiRequest("POST", `/api/shots/confirm/${shot.id}`);
    },
    onSuccess: () => {
      setRedeemed(true);
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 },
        colors: ["#e05841", "#ffffff", "#22c55e"],
      });
      queryClient.invalidateQueries({ queryKey: ["/api/shots/redeem", code] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to redeem shot",
        variant: "destructive",
      });
    },
  });

  const handleConfirm = () => {
    setIsRedeeming(true);
    confirmMutation.mutate();
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}/shot-voucher/${code}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      toast({ title: "Link copied!", description: "Share it with the recipient" });
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleCopyCode = () => {
    if (!shot) return;
    navigator.clipboard.writeText(shot.redemptionCode).then(() => {
      toast({ title: "Code copied!", description: shot.redemptionCode });
    });
  };

  const handleNativeShare = async () => {
    if (!shot || !navigator.share) {
      handleCopyLink();
      return;
    }
    try {
      await navigator.share({
        title: 'Tequila High Club - Gift Voucher',
        text: `You've been gifted drinks at ${shot.venue?.name || 'a partner venue'}! Redeem with code: ${shot.redemptionCode}`,
        url: `${window.location.origin}/shot-voucher/${code}`,
      });
    } catch {
      handleCopyLink();
    }
  };

  const isExpired = shot ? new Date(shot.expiresAt) < new Date() : false;
  const isAlreadyRedeemed = shot?.status === "redeemed";
  const hasItems = shot?.items && shot.items.length > 0;
  const daysLeft = shot ? Math.max(0, Math.ceil((new Date(shot.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : 0;
  const occasionDisplay = shot?.occasion ? getOccasionDisplay(shot.occasion) : null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#e05841] to-[#c94a36] flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
        >
          <Wine className="w-12 h-12 text-white" />
        </motion.div>
      </div>
    );
  }

  if (error || !shot) {
    return (
      <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="max-w-md w-full"
        >
          <Card className="border-0 shadow-xl">
            <CardContent className="pt-10 pb-10 text-center">
              <div className="w-20 h-20 bg-red-50 rounded-full mx-auto flex items-center justify-center mb-5">
                <AlertCircle className="w-10 h-10 text-[#e05841]" />
              </div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Voucher Not Found</h1>
              <p className="text-gray-500 dark:text-gray-400 text-sm">This voucher doesn't exist or has been removed.</p>
              <Button
                className="mt-6 bg-[#e05841] hover:bg-[#c94a36]"
                onClick={() => setLocation("/")}
              >
                Go Home
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#e05841] to-[#c94a36] p-4">
      <div className="max-w-md mx-auto pt-6 pb-8">
        <div className="text-center mb-6">
          <Wine className="w-10 h-10 text-white mx-auto mb-1" />
          <h1 className="text-xl font-bold text-white tracking-wide">Tequila High Club</h1>
          <p className="text-white/60 text-xs mt-1">Digital Voucher</p>
        </div>

        <AnimatePresence mode="wait">
          {redeemed || isAlreadyRedeemed ? (
            <motion.div
              key="redeemed"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-center"
            >
              <Card className="bg-emerald-500 border-0 text-white overflow-hidden shadow-2xl">
                <CardContent className="pt-12 pb-12">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                  >
                    <div className="w-24 h-24 bg-white rounded-full mx-auto flex items-center justify-center mb-6">
                      <Check className="w-14 h-14 text-emerald-500" />
                    </div>
                  </motion.div>
                  <h2 className="text-3xl font-bold mb-2">REDEEMED</h2>
                  <p className="text-white/80 text-sm">Enjoy your drinks!</p>
                  <p className="text-2xl font-bold mt-4">${parseFloat(shot.amount).toFixed(2)}</p>
                  {shot.redeemedAt && (
                    <p className="text-sm text-white/60 mt-4">
                      {new Date(shot.redeemedAt).toLocaleString()}
                    </p>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ) : isExpired ? (
            <motion.div
              key="expired"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <Card className="bg-gray-800 border-0 text-white shadow-2xl">
                <CardContent className="pt-12 pb-12 text-center">
                  <div className="w-20 h-20 bg-gray-700 rounded-full mx-auto flex items-center justify-center mb-5">
                    <Clock className="w-10 h-10 text-gray-400" />
                  </div>
                  <h2 className="text-2xl font-bold mb-2">Expired</h2>
                  <p className="text-gray-400 text-sm">This voucher is no longer valid</p>
                  <p className="text-sm text-gray-500 mt-3">
                    Expired: {new Date(shot.expiresAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              key="active"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="bg-white border-0 overflow-hidden shadow-2xl rounded-2xl">
                <div className="bg-gradient-to-r from-[#e05841] to-[#d04e3a] px-5 py-4 text-white">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                        <Gift className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-semibold">Gift Voucher</h2>
                        <p className="text-white/70 text-xs">Present to bartender to redeem</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowShareMenu(!showShareMenu)}
                      className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>

                  <AnimatePresence>
                    {showShareMenu && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="flex gap-2 mt-3 pt-3 border-t border-white/20">
                          <button
                            onClick={handleNativeShare}
                            className="flex-1 flex items-center justify-center gap-2 py-2 bg-white/20 rounded-lg text-xs font-medium hover:bg-white/30 transition-colors"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            Share
                          </button>
                          <button
                            onClick={handleCopyLink}
                            className="flex-1 flex items-center justify-center gap-2 py-2 bg-white/20 rounded-lg text-xs font-medium hover:bg-white/30 transition-colors"
                          >
                            {copied ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                            {copied ? 'Copied!' : 'Copy Link'}
                          </button>
                          <button
                            onClick={handleCopyCode}
                            className="flex-1 flex items-center justify-center gap-2 py-2 bg-white/20 rounded-lg text-xs font-medium hover:bg-white/30 transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            Copy Code
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <CardContent className="p-5">
                  {occasionDisplay && (
                    <div className={`flex items-center gap-2 mb-4 px-3 py-2 rounded-lg border ${occasionDisplay.color}`}>
                      <occasionDisplay.icon className="w-4 h-4" />
                      <span className="text-sm font-semibold">{occasionDisplay.label}</span>
                    </div>
                  )}

                  {shot.venue && (
                    <div className="flex items-start gap-3 mb-5 pb-4 border-b border-gray-100">
                      {shot.venue.logo ? (
                        <img
                          src={shot.venue.logo}
                          alt={shot.venue.name}
                          className="w-10 h-10 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 bg-[#e05841]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                          <MapPin className="w-5 h-5 text-[#e05841]" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 text-sm">{shot.venue.name}</p>
                        <p className="text-gray-500 text-xs leading-relaxed">
                          {shot.venue.address}
                          {shot.venue.city && `, ${shot.venue.city}`}
                          {shot.venue.country && `, ${shot.venue.country}`}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="mb-5">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Order Summary</p>
                    {hasItems ? (
                      <div className="space-y-3">
                        {shot.items!.map((item) => (
                          <div key={item.id} className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-[#e05841]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                              {getCategoryIcon(item.itemCategory)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 truncate">{item.itemName}</p>
                              <p className="text-xs text-gray-400">
                                {item.quantity} x ${parseFloat(item.unitPrice).toFixed(2)}
                              </p>
                            </div>
                            <p className="text-sm font-semibold text-gray-900 flex-shrink-0">
                              ${parseFloat(item.totalPrice).toFixed(2)}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-[#e05841]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Wine className="w-5 h-5 text-[#e05841]" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">Gift Order</p>
                          <p className="text-xs text-gray-400">Tequila High Club</p>
                        </div>
                        <p className="text-sm font-semibold text-gray-900">
                          ${parseFloat(shot.amount).toFixed(2)}
                        </p>
                      </div>
                    )}

                    <div className="mt-4 pt-3 border-t border-dashed border-gray-200 flex items-center justify-between">
                      <p className="text-sm font-semibold text-gray-600">Total</p>
                      <p className="text-xl font-bold text-[#e05841]">
                        ${parseFloat(shot.amount).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {shot.message && (
                    <div className="bg-gray-50 rounded-xl p-4 mb-5 border-l-4 border-[#e05841]">
                      <p className="text-xs text-gray-400 mb-1 font-medium">Personal Message</p>
                      <p className="text-gray-700 text-sm italic leading-relaxed">"{shot.message}"</p>
                    </div>
                  )}

                  <div className="border-2 border-dashed border-gray-200 rounded-xl p-5 mb-5">
                    <div className="flex justify-center mb-4">
                      <div className="bg-white p-2 rounded-lg shadow-sm">
                        <QRCode
                          value={`${window.location.origin}/shot-voucher/${shot.redemptionCode}`}
                          size={180}
                          style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                          fgColor="#1a1a1a"
                        />
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-gray-400 mb-1">Redemption Code</p>
                      <button
                        onClick={handleCopyCode}
                        className="font-mono text-base font-bold text-gray-900 tracking-wider hover:text-[#e05841] transition-colors flex items-center gap-2 mx-auto"
                      >
                        {shot.redemptionCode}
                        <Copy className="w-3.5 h-3.5 text-gray-400" />
                      </button>
                    </div>
                  </div>

                  <div className="text-center mb-5">
                    <div className="flex items-center justify-center gap-2 mb-1">
                      <Clock className="w-4 h-4 text-gray-400" />
                      <p className="text-xs text-gray-400">Valid until</p>
                    </div>
                    <p className="text-sm font-medium text-gray-600">
                      {new Date(shot.expiresAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </p>
                    {daysLeft > 0 && daysLeft <= 14 && (
                      <Badge className="mt-1 bg-amber-100 text-amber-700 border-amber-200 text-xs">
                        {daysLeft} {daysLeft === 1 ? 'day' : 'days'} remaining
                      </Badge>
                    )}
                    <p className="text-xs text-amber-600 mt-2">
                      ⏰ This voucher expires 24 hours after purchase. Redeem it before it expires!
                    </p>
                  </div>

                  <div className="border-t border-gray-100 pt-4 mb-4">
                    <p className="text-center text-xs text-gray-400 mb-4">
                      Bartender: tap below to confirm redemption
                    </p>
                  </div>

                  <Button
                    onClick={handleConfirm}
                    disabled={isRedeeming || confirmMutation.isPending}
                    className="w-full h-14 text-lg font-bold bg-[#e05841] hover:bg-[#c94a36] rounded-xl shadow-lg"
                  >
                    {confirmMutation.isPending ? (
                      <span className="flex items-center gap-2">
                        <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                        Confirming...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Check className="w-5 h-5" />
                        CONFIRM REDEMPTION
                      </span>
                    )}
                  </Button>
                </CardContent>
              </Card>

              <p className="text-center text-white/50 text-xs mt-5">
                Show this screen to the bartender at the venue
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
