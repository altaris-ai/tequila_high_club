import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingCart, X, Plus, Minus, Trash2, ShoppingBag, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { hapticFeedback } from "@/lib/haptics";

type CartItem = {
  id: number;
  cartId: number;
  productId: number;
  streamId?: number | null;
  quantity: number;
  addedAt: string;
  productName: string;
  productDescription?: string;
  productImageUrl?: string;
  productPrice: number;
  productCompareAtPrice?: number;
  productStock?: number;
  productCategory?: string;
  sellerId: number;
};

type CartData = {
  cart: { id: number; userId: number };
  items: CartItem[];
};

function formatPrice(price: number) {
  return `$${price.toFixed(2)}`;
}

export function useCart() {
  const { data, isLoading } = useQuery<CartData>({
    queryKey: ["/api/live-shopping/cart"],
    retry: false,
  });

  const itemCount = data?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;

  return { cart: data, itemCount, isLoading };
}

export function CartBadge({ onClick }: { onClick: () => void }) {
  const { itemCount } = useCart();

  if (itemCount === 0) return null;

  return (
    <motion.button
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      onClick={() => {
        hapticFeedback("light");
        onClick();
      }}
      className="relative w-10 h-10 rounded-full bg-[#e05841] flex items-center justify-center shadow-lg"
    >
      <ShoppingCart className="w-5 h-5 text-white" />
      <span className="absolute -top-1 -right-1 w-5 h-5 bg-white text-[#e05841] text-[10px] font-bold rounded-full flex items-center justify-center shadow">
        {itemCount}
      </span>
    </motion.button>
  );
}

export function LiveShoppingCartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const { cart, isLoading } = useCart();
  const items = cart?.items || [];

  const subtotal = items.reduce((sum, item) => sum + item.productPrice * item.quantity, 0);

  const updateQuantity = useMutation({
    mutationFn: async ({ itemId, quantity }: { itemId: number; quantity: number }) => {
      await apiRequest("PATCH", `/api/live-shopping/cart/items/${itemId}`, { quantity });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/cart"] });
    },
  });

  const removeItem = useMutation({
    mutationFn: async (itemId: number) => {
      await apiRequest("DELETE", `/api/live-shopping/cart/items/${itemId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/cart"] });
      hapticFeedback("light");
    },
  });

  const clearCart = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/live-shopping/cart");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/cart"] });
      hapticFeedback("medium");
      toast({ title: "Cart cleared" });
    },
  });

  const checkout = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/live-shopping/checkout");
      return res.json();
    },
    onSuccess: (data: { url: string }) => {
      if (data.url) {
        window.location.href = data.url;
      }
    },
    onError: (error: Error) => {
      toast({ title: "Checkout failed", description: error.message, variant: "destructive" });
    },
  });

  const handleIncrement = (item: CartItem) => {
    hapticFeedback("light");
    updateQuantity.mutate({ itemId: item.id, quantity: item.quantity + 1 });
  };

  const handleDecrement = (item: CartItem) => {
    hapticFeedback("light");
    if (item.quantity <= 1) {
      removeItem.mutate(item.id);
    } else {
      updateQuantity.mutate({ itemId: item.id, quantity: item.quantity - 1 });
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[60] bg-black/50"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed bottom-0 left-0 right-0 z-[61] bg-white dark:bg-gray-950 rounded-t-2xl max-h-[85vh] flex flex-col"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-[#e05841]" />
                <h2 className="font-bold text-lg dark:text-white">Your Cart</h2>
                {items.length > 0 && (
                  <Badge variant="secondary" className="text-xs">{items.length} items</Badge>
                )}
              </div>
              <div className="flex items-center gap-2">
                {items.length > 0 && (
                  <button
                    onClick={() => clearCart.mutate()}
                    disabled={clearCart.isPending}
                    className="text-xs text-gray-400 hover:text-red-500 transition-colors"
                  >
                    Clear all
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="w-8 h-8 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center justify-center"
                >
                  <X className="w-4 h-4 dark:text-white" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3">
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-[#e05841]" />
                </div>
              ) : items.length === 0 ? (
                <div className="text-center py-12">
                  <ShoppingBag className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                  <p className="text-sm text-gray-500 dark:text-gray-400">Your cart is empty</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Add products from the stream to get started</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-3 bg-gray-50 dark:bg-gray-900 rounded-xl p-3">
                      <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-800 flex-shrink-0">
                        {item.productImageUrl ? (
                          <img src={item.productImageUrl} alt={item.productName} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <ShoppingBag className="w-6 h-6 text-gray-400" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium dark:text-white truncate">{item.productName}</p>
                        <p className="text-sm font-bold text-[#e05841] mt-0.5">{formatPrice(item.productPrice)}</p>
                        <div className="flex items-center justify-between mt-2">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleDecrement(item)}
                              disabled={updateQuantity.isPending || removeItem.isPending}
                              className="w-7 h-7 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50"
                            >
                              <Minus className="w-3 h-3 dark:text-white" />
                            </button>
                            <span className="text-sm font-medium w-6 text-center dark:text-white">{item.quantity}</span>
                            <button
                              onClick={() => handleIncrement(item)}
                              disabled={updateQuantity.isPending}
                              className="w-7 h-7 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50"
                            >
                              <Plus className="w-3 h-3 dark:text-white" />
                            </button>
                          </div>
                          <button
                            onClick={() => {
                              hapticFeedback("light");
                              removeItem.mutate(item.id);
                            }}
                            disabled={removeItem.isPending}
                            className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {items.length > 0 && (
              <div className="px-4 py-4 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-950">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-gray-500 dark:text-gray-400">Subtotal</span>
                  <span className="text-lg font-bold dark:text-white">{formatPrice(subtotal)}</span>
                </div>
                <Button
                  onClick={() => {
                    hapticFeedback("medium");
                    checkout.mutate();
                  }}
                  disabled={checkout.isPending}
                  className="w-full bg-[#e05841] hover:bg-[#c94a36] text-white h-12 text-base font-semibold"
                >
                  {checkout.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    `Checkout • ${formatPrice(subtotal)}`
                  )}
                </Button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
