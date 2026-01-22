import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  Wine, Check, X, Clock, Gift, MapPin, User, Sparkles, AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import QRCode from "react-qr-code";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";

interface ShotGift {
  id: number;
  senderId: number;
  recipientId: number;
  venueId: number;
  tequilaId?: number;
  message?: string;
  amount: string;
  status: string;
  redemptionCode: string;
  expiresAt: string;
  redeemedAt?: string;
  createdAt: string;
}

export default function ShotVoucher() {
  const { code } = useParams<{ code: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [redeemed, setRedeemed] = useState(false);

  const { data: shot, isLoading, error } = useQuery<ShotGift>({
    queryKey: ["/api/shots/redeem", code],
    enabled: !!code,
  });

  const confirmMutation = useMutation({
    mutationFn: async () => {
      if (!shot) return;
      return await apiRequest(`/api/shots/confirm/${shot.id}`, {
        method: "POST",
      });
    },
    onSuccess: () => {
      setRedeemed(true);
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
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

  const getShotTier = (amount: string) => {
    const price = parseFloat(amount);
    if (price >= 25) return { name: "Top Shelf Anejo", emoji: "" };
    if (price >= 12) return { name: "Premium Reposado", emoji: "" };
    return { name: "House Blanco", emoji: "" };
  };

  const isExpired = shot ? new Date(shot.expiresAt) < new Date() : false;
  const isAlreadyRedeemed = shot?.status === "redeemed";

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#e05841] to-[#c94a36] flex items-center justify-center">
        <div className="animate-spin">
          <Wine className="w-12 h-12 text-white" />
        </div>
      </div>
    );
  }

  if (error || !shot) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-gray-900 mb-2">Shot Not Found</h1>
            <p className="text-gray-500">This voucher doesn't exist or has been removed.</p>
            <Button className="mt-6" onClick={() => setLocation("/")}>
              Go Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const tier = getShotTier(shot.amount);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#e05841] to-[#c94a36] p-4">
      <div className="max-w-md mx-auto pt-8">
        <div className="text-center mb-6">
          <Wine className="w-12 h-12 text-white mx-auto mb-2" />
          <h1 className="text-2xl font-bold text-white">Tequila High Club</h1>
        </div>

        <AnimatePresence mode="wait">
          {redeemed || isAlreadyRedeemed ? (
            <motion.div
              key="redeemed"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-center"
            >
              <Card className="bg-green-500 border-0 text-white overflow-hidden">
                <CardContent className="pt-12 pb-12">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                  >
                    <div className="w-24 h-24 bg-white rounded-full mx-auto flex items-center justify-center mb-6">
                      <Check className="w-14 h-14 text-green-500" />
                    </div>
                  </motion.div>
                  <h2 className="text-3xl font-bold mb-2">REDEEMED</h2>
                  <p className="text-white/80">Enjoy your shot!</p>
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
              <Card className="bg-gray-800 border-0 text-white">
                <CardContent className="pt-12 pb-12 text-center">
                  <Clock className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h2 className="text-2xl font-bold mb-2">Expired</h2>
                  <p className="text-gray-400">This voucher has expired</p>
                  <p className="text-sm text-gray-500 mt-2">
                    Expired: {new Date(shot.expiresAt).toLocaleDateString()}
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
              <Card className="bg-white border-0 overflow-hidden shadow-2xl">
                <div className="bg-gradient-to-r from-[#e05841] to-[#c94a36] p-4 text-white text-center">
                  <Gift className="w-8 h-8 mx-auto mb-2" />
                  <h2 className="text-lg font-semibold">You received a shot!</h2>
                </div>

                <CardContent className="p-6">
                  <div className="text-center mb-6">
                    <div className="text-4xl mb-2">{tier.emoji}</div>
                    <h3 className="text-xl font-bold text-gray-900">{tier.name}</h3>
                    <Badge className="mt-2 bg-[#e05841]">
                      ${parseFloat(shot.amount).toFixed(2)} Value
                    </Badge>
                  </div>

                  {shot.message && (
                    <div className="bg-gray-50 rounded-lg p-4 mb-6">
                      <p className="text-gray-600 italic text-center">"{shot.message}"</p>
                    </div>
                  )}

                  <div className="bg-white border-2 border-gray-100 rounded-xl p-4 mb-6">
                    <div className="flex justify-center mb-4">
                      <QRCode
                        value={shot.redemptionCode}
                        size={160}
                        style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                      />
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-gray-400 mb-1">Redemption Code</p>
                      <p className="font-mono text-lg font-bold text-gray-900">{shot.redemptionCode}</p>
                    </div>
                  </div>

                  <div className="text-center mb-6">
                    <p className="text-xs text-gray-400 mb-1">Valid until</p>
                    <p className="text-sm font-medium text-gray-600">
                      {new Date(shot.expiresAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>

                  <div className="border-t border-gray-100 pt-4 mb-6">
                    <p className="text-center text-sm text-gray-500 mb-4">
                      Bartender: tap to confirm redemption
                    </p>
                  </div>

                  <Button
                    onClick={handleConfirm}
                    disabled={isRedeeming || confirmMutation.isPending}
                    className="w-full h-16 text-xl font-bold bg-[#e05841] hover:bg-[#c94a36] rounded-xl shadow-lg"
                  >
                    {confirmMutation.isPending ? (
                      <span className="flex items-center gap-2">
                        <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                        Confirming...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Wine className="w-6 h-6" />
                        CONFIRM REDEMPTION
                      </span>
                    )}
                  </Button>
                </CardContent>
              </Card>

              <p className="text-center text-white/60 text-sm mt-6">
                Show this screen to the bartender at the venue
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
