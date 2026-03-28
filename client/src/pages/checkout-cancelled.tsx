import { useLocation } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import { XCircle, ArrowLeft, RefreshCw, ShoppingBag } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function CheckoutCancelled() {
  const [, setLocation] = useLocation();
  const params = new URLSearchParams(window.location.search);
  const type = params.get("type");
  const isLiveShopping = type === "live_shopping";

  return (
    <MobileLayout>
      <main className="pb-20 bg-gradient-to-b from-red-50 to-white dark:from-gray-900 dark:to-gray-950 min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full shadow-xl border-0">
          <CardContent className="pt-10 pb-10 text-center">
            <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <XCircle className="w-10 h-10 text-[#e05841]" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Payment Cancelled
            </h1>
            <p className="text-gray-500 text-sm mb-2">
              Your payment was not completed. No charges have been made.
            </p>
            <p className="text-gray-400 text-xs mb-8">
              {isLiveShopping
                ? "Your order has been cancelled. Your cart items are still saved."
                : "The gift order has been cancelled and will be automatically cleaned up."}
            </p>

            <div className="space-y-3">
              {isLiveShopping ? (
                <>
                  <Button
                    onClick={() => setLocation("/club")}
                    className="w-full bg-[#e05841] hover:bg-[#c94a36] py-5 text-base"
                  >
                    <ShoppingBag className="w-5 h-5 mr-2" />
                    Back to Shopping
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setLocation("/")}
                    className="w-full py-5 text-base"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Go Home
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    onClick={() => setLocation("/send-shot")}
                    className="w-full bg-[#e05841] hover:bg-[#c94a36] py-5 text-base"
                  >
                    <RefreshCw className="w-5 h-5 mr-2" />
                    Try Again
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setLocation("/")}
                    className="w-full py-5 text-base"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Go Home
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </MobileLayout>
  );
}
