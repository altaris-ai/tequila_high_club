import { useState } from "react";
import { Link } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import {
  ArrowLeft, Package, Loader2, Clock, CheckCircle2, Truck,
  MapPin, ExternalLink, ChevronRight, ShoppingBag
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import type { LiveShoppingOrder, LiveShoppingOrderItem } from "@shared/schema";

interface OrderWithItems extends LiveShoppingOrder {
  items: LiveShoppingOrderItem[];
  sellerName?: string;
}

function statusBadge(status: string) {
  switch (status) {
    case "pending":
      return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-800">Pending</Badge>;
    case "paid":
      return <Badge className="bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800">Paid</Badge>;
    case "shipped":
      return <Badge className="bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800">Shipped</Badge>;
    case "delivered":
      return <Badge className="bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800">Delivered</Badge>;
    case "cancelled":
      return <Badge className="bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800">Cancelled</Badge>;
    case "refunded":
      return <Badge className="bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600">Refunded</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

function statusIcon(status: string) {
  switch (status) {
    case "pending":
      return <Clock className="w-5 h-5 text-yellow-500" />;
    case "paid":
      return <CheckCircle2 className="w-5 h-5 text-blue-500" />;
    case "shipped":
      return <Truck className="w-5 h-5 text-purple-500" />;
    case "delivered":
      return <CheckCircle2 className="w-5 h-5 text-green-500" />;
    default:
      return <Package className="w-5 h-5 text-gray-400" />;
  }
}

function OrderDetailView({ order, onBack }: { order: OrderWithItems; onBack: () => void }) {
  return (
    <div className="p-4 space-y-4">
      <button onClick={onBack} className="flex items-center gap-1 text-sm text-[#e05841] font-medium">
        <ArrowLeft className="w-4 h-4" /> Back to Orders
      </button>

      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold text-gray-900 dark:text-white text-lg">Order #{order.id}</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {order.createdAt ? new Date(order.createdAt).toLocaleDateString(undefined, {
              month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit"
            }) : ""}
          </p>
        </div>
        {statusBadge(order.status)}
      </div>

      <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
        {statusIcon(order.status)}
        <div>
          <p className="text-sm font-medium text-gray-900 dark:text-white capitalize">{order.status}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {order.status === "pending" && "Awaiting payment confirmation"}
            {order.status === "paid" && `Paid on ${order.paidAt ? new Date(order.paidAt).toLocaleDateString() : ""}`}
            {order.status === "shipped" && `Shipped on ${order.shippedAt ? new Date(order.shippedAt).toLocaleDateString() : ""}`}
            {order.status === "delivered" && `Delivered on ${order.deliveredAt ? new Date(order.deliveredAt).toLocaleDateString() : ""}`}
          </p>
        </div>
      </div>

      {order.trackingNumber && (
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-2">
              <MapPin className="w-4 h-4 text-[#e05841]" />
              <p className="text-sm font-medium text-gray-900 dark:text-white">Tracking</p>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-1">#{order.trackingNumber}</p>
            {order.trackingUrl && (
              <a
                href={order.trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-[#e05841] flex items-center gap-1 hover:underline"
              >
                Track Package <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </CardContent>
        </Card>
      )}

      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardContent className="p-3">
          <p className="text-sm font-medium text-gray-900 dark:text-white mb-3">Items</p>
          <div className="space-y-3">
            {order.items?.map((item) => (
              <div key={item.id} className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900 dark:text-white truncate">{item.productName}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Qty: {item.quantity} × ${item.unitPrice.toFixed(2)}
                    {item.specialPrice && (
                      <span className="text-green-600 ml-1">(Flash deal: ${item.specialPrice.toFixed(2)})</span>
                    )}
                  </p>
                </div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">${item.totalPrice.toFixed(2)}</p>
              </div>
            ))}
          </div>
          <div className="border-t dark:border-gray-700 mt-3 pt-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-900 dark:text-white">Total</p>
            <p className="text-lg font-bold text-[#e05841]">${order.totalAmount.toFixed(2)}</p>
          </div>
        </CardContent>
      </Card>

      {order.sellerName && (
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-3">
            <p className="text-sm font-medium text-gray-900 dark:text-white mb-1">Seller</p>
            <p className="text-sm text-gray-600 dark:text-gray-300">{order.sellerName}</p>
          </CardContent>
        </Card>
      )}

      {order.shippingAddress && (
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-3">
            <p className="text-sm font-medium text-gray-900 dark:text-white mb-1">Shipping Address</p>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {order.shippingName && <>{order.shippingName}<br /></>}
              {order.shippingAddress}<br />
              {order.shippingCity && <>{order.shippingCity}, </>}
              {order.shippingState} {order.shippingZip}<br />
              {order.shippingCountry}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function MyOrders() {
  const [selectedOrder, setSelectedOrder] = useState<OrderWithItems | null>(null);

  const { data: orders = [], isLoading } = useQuery<OrderWithItems[]>({
    queryKey: ["/api/live-shopping/orders"],
  });

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50 dark:bg-gray-900 min-h-screen">
        <section className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
          <div className="flex items-center justify-between p-4">
            <Link href="/profile">
              <button className="p-2 -ml-2">
                <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              </button>
            </Link>
            <h1 className="font-bold text-gray-900 dark:text-white text-lg">My Orders</h1>
            <div className="w-9" />
          </div>
        </section>

        {selectedOrder ? (
          <OrderDetailView order={selectedOrder} onBack={() => setSelectedOrder(null)} />
        ) : isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#e05841]" />
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-4">
            <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-4">
              <ShoppingBag className="w-8 h-8 text-gray-400" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">No Orders Yet</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center mb-4">
              Your live shopping orders will appear here
            </p>
            <Link href="/discover">
              <Button className="bg-[#e05841] hover:bg-[#c94a36]">Browse Products</Button>
            </Link>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {orders.map((order) => (
              <Card
                key={order.id}
                className="dark:bg-gray-800 dark:border-gray-700 cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => setSelectedOrder(order)}
              >
                <CardContent className="p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {statusIcon(order.status)}
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">Order #{order.id}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {order.createdAt ? new Date(order.createdAt).toLocaleDateString(undefined, {
                            month: "short", day: "numeric", year: "numeric"
                          }) : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {statusBadge(order.status)}
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {order.items?.length ?? 0} item{(order.items?.length ?? 0) !== 1 ? "s" : ""}
                      {order.sellerName && <> · {order.sellerName}</>}
                    </p>
                    <p className="text-sm font-bold text-[#e05841]">${order.totalAmount.toFixed(2)}</p>
                  </div>
                  {order.trackingNumber && order.status === "shipped" && (
                    <div className="mt-2 flex items-center gap-1 text-xs text-purple-600 dark:text-purple-400">
                      <Truck className="w-3 h-3" />
                      <span>Tracking: #{order.trackingNumber}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </MobileLayout>
  );
}