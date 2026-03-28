import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import { CheckCircle2, Gift, Loader2, ArrowRight, Copy, ShoppingBag, AlertCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

function ShotGiftSuccess({ code }: { code: string }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [pollCount, setPollCount] = useState(0);

  const { data: giftStatus, isLoading, isError } = useQuery<{
    status: string;
    redemptionCode: string;
    updatedAt: string;
  }>({
    queryKey: ["/api/shots/by-code", code, "status"],
    queryFn: async () => {
      const res = await fetch(`/api/shots/by-code/${code}/status`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    enabled: !!code,
    refetchInterval: (query) => {
      if (query.state.data?.status === "paid") return false;
      if (pollCount > 30) return false;
      return 2000;
    },
    retry: 2,
  });

  useEffect(() => {
    if (giftStatus) {
      setPollCount((c) => c + 1);
    }
  }, [giftStatus]);

  const isPaid = giftStatus?.status === "paid";
  const isPending = giftStatus?.status === "pending_payment";

  const handleCopyCode = () => {
    if (code) {
      navigator.clipboard.writeText(code).then(() => {
        toast({ title: "Code copied!", description: code });
      });
    }
  };

  if (isPaid) {
    return (
      <>
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="w-10 h-10 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Payment Confirmed!</h1>
        <p className="text-gray-500 text-sm mb-6">Your gift has been sent successfully. The recipient has been notified.</p>
        <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 mb-6">
          <p className="text-xs text-gray-400 mb-1 uppercase tracking-wide">Redemption Code</p>
          <div className="flex items-center justify-center gap-2">
            <span className="text-lg font-mono font-bold text-[#e05841]">{code}</span>
            <button onClick={handleCopyCode} className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded">
              <Copy className="w-4 h-4 text-gray-400" />
            </button>
          </div>
        </div>
        <p className="text-xs text-amber-600 mt-2 mb-4">
          ⏰ This voucher expires 24 hours after purchase. Redeem it before it expires!
        </p>
        <div className="space-y-3">
          <Button onClick={() => setLocation(`/shot-voucher/${code}`)} className="w-full bg-[#e05841] hover:bg-[#c94a36] py-5 text-base">
            <Gift className="w-5 h-5 mr-2" /> View Gift Voucher
          </Button>
          <Button variant="outline" onClick={() => setLocation("/my-shots")} className="w-full py-5 text-base">
            Go to My Shots <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </>
    );
  }

  if (isPending || isLoading) {
    return (
      <>
        <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <Loader2 className="w-10 h-10 text-amber-500 animate-spin" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Confirming Payment...</h1>
        <p className="text-gray-500 text-sm mb-6">We're verifying your payment with Stripe. This usually takes just a few seconds.</p>
        <div className="flex justify-center">
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <div key={i} className="w-2 h-2 bg-[#e05841] rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        </div>
        {pollCount > 15 && (
          <p className="text-xs text-gray-400 mt-4">Taking longer than expected. Your payment is safe — the confirmation will arrive shortly.</p>
        )}
      </>
    );
  }

  if (isError) {
    return (
      <>
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <AlertCircle className="w-10 h-10 text-gray-400" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Unable to Verify</h1>
        <p className="text-gray-500 text-sm mb-6">We couldn't verify this payment right now. Your payment is safe — check your shots for the latest status.</p>
        <Button variant="outline" onClick={() => setLocation("/my-shots")} className="w-full py-5 text-base">
          Check My Shots <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </>
    );
  }

  return (
    <>
      <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
        <Loader2 className="w-10 h-10 text-gray-400 animate-spin" />
      </div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Checking Status...</h1>
      <p className="text-gray-500 text-sm mb-6">Unable to confirm payment status. Your order may still be processing.</p>
      <Button variant="outline" onClick={() => setLocation("/my-shots")} className="w-full py-5 text-base">
        Check My Shots <ArrowRight className="w-4 h-4 ml-2" />
      </Button>
    </>
  );
}

function LiveShoppingSuccess({ orderId }: { orderId: string }) {
  const [, setLocation] = useLocation();
  const [pollCount, setPollCount] = useState(0);

  const { data: order, isLoading, isError } = useQuery<{ id: number; status: string; totalAmount: number }>({
    queryKey: ["/api/live-shopping/orders", orderId],
    queryFn: async () => {
      const res = await fetch(`/api/live-shopping/orders/${orderId}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    enabled: !!orderId,
    refetchInterval: (query) => {
      if (query.state.data?.status === "paid") return false;
      if (pollCount > 30) return false;
      return 2000;
    },
    retry: 2,
  });

  useEffect(() => {
    if (order) setPollCount((c) => c + 1);
  }, [order]);

  const isPaid = order?.status === "paid";
  const isPending = order?.status === "pending";

  if (isPaid) {
    return (
      <>
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="w-10 h-10 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Order Confirmed!</h1>
        <p className="text-gray-500 text-sm mb-6">
          Your order #{order.id} has been placed successfully. The seller has been notified and will ship your items soon.
        </p>
        <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 mb-6">
          <p className="text-xs text-gray-400 mb-1 uppercase tracking-wide">Order Total</p>
          <span className="text-lg font-bold text-[#e05841]">${order.totalAmount?.toFixed(2)}</span>
        </div>
        <div className="space-y-3">
          <Button onClick={() => setLocation("/my-orders")} className="w-full bg-[#e05841] hover:bg-[#c94a36] py-5 text-base">
            <ShoppingBag className="w-5 h-5 mr-2" /> View My Orders
          </Button>
          <Button variant="outline" onClick={() => setLocation("/club")} className="w-full py-5 text-base">
            Continue Shopping <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </>
    );
  }

  if (isPending || isLoading) {
    return (
      <>
        <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <Loader2 className="w-10 h-10 text-amber-500 animate-spin" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Confirming Payment...</h1>
        <p className="text-gray-500 text-sm mb-6">We're verifying your payment. This usually takes just a few seconds.</p>
        <div className="flex justify-center">
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <div key={i} className="w-2 h-2 bg-[#e05841] rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        </div>
        {pollCount > 15 && (
          <p className="text-xs text-gray-400 mt-4">Taking longer than expected. Your payment is safe.</p>
        )}
      </>
    );
  }

  if (isError) {
    return (
      <>
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <AlertCircle className="w-10 h-10 text-gray-400" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Unable to Verify</h1>
        <p className="text-gray-500 text-sm mb-6">We couldn't verify this payment right now. Check your orders for the latest status.</p>
        <Button variant="outline" onClick={() => setLocation("/my-orders")} className="w-full py-5 text-base">
          View My Orders <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </>
    );
  }

  return null;
}

export default function CheckoutSuccess() {
  const [, setLocation] = useLocation();
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const type = params.get("type");
  const orderId = params.get("order_id");

  const isLiveShopping = type === "live_shopping" && orderId;
  const isShotGift = !!code;

  if (!isLiveShopping && !isShotGift) {
    return (
      <MobileLayout>
        <main className="pb-20 bg-gray-50 dark:bg-gray-900 min-h-screen flex items-center justify-center p-4">
          <Card className="max-w-md w-full">
            <CardContent className="pt-8 pb-8 text-center">
              <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Invalid Link</h2>
              <p className="text-gray-500 text-sm mb-6">This payment confirmation link appears to be invalid or expired.</p>
              <Button variant="outline" onClick={() => setLocation("/")} className="w-full py-5 text-base">
                Go Home <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </CardContent>
          </Card>
        </main>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout>
      <main className="pb-20 bg-gradient-to-b from-green-50 to-white dark:from-gray-900 dark:to-gray-950 min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full shadow-xl border-0">
          <CardContent className="pt-10 pb-10 text-center">
            {isLiveShopping ? (
              <LiveShoppingSuccess orderId={orderId!} />
            ) : (
              <ShotGiftSuccess code={code!} />
            )}
          </CardContent>
        </Card>
      </main>
    </MobileLayout>
  );
}
