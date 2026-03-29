import { useState, useRef } from "react";
import { Link, useLocation } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import {
  ArrowLeft, Store, Package, Video, BarChart3, Plus, Trash2, Edit2,
  Loader2, Clock, CheckCircle2, XCircle, AlertCircle, DollarSign,
  Eye, Calendar, ShoppingBag, X, Copy, Radio, Square, Users,
  Truck, ExternalLink, CreditCard, TrendingUp, Percent, ShoppingCart,
  Upload, ImageIcon
} from "lucide-react";
import { useUpload } from "@/hooks/use-upload";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import type { LiveShoppingSeller, LiveShoppingProduct, LiveShoppingOrder, LiveShoppingOrderItem } from "@shared/schema";

interface SellerOrder extends LiveShoppingOrder {
  items: LiveShoppingOrderItem[];
  buyerName?: string;
}

interface SellerStats {
  totalProducts: number;
  scheduledStreams: number;
  totalViews: number;
}

interface AnalyticsData {
  period: string;
  summary: {
    totalStreams: number;
    totalViewers: number;
    avgViewersPerStream: number;
    peakViewers: number;
    totalOrders: number;
    totalRevenue: number;
    totalPlatformFees: number;
    netSellerRevenue: number;
    conversionRate: number;
  };
  revenueByStream: {
    streamId: number;
    title: string;
    status: string;
    viewers: number;
    orders: number;
    revenue: number;
    startedAt: string | null;
    endedAt: string | null;
    createdAt: string | null;
  }[];
  topProducts: {
    productId: number;
    productName: string;
    unitsSold: number;
    revenue: number;
  }[];
  viewerTrend: {
    date: string;
    viewers: number;
    orders: number;
    revenue: number;
  }[];
}

interface StreamWithProducts {
  id: number;
  title: string;
  description: string | null;
  thumbnailUrl: string | null;
  status: string;
  scheduledAt: string | null;
  startedAt: string | null;
  endedAt: string | null;
  viewerCount: number;
  peakViewers: number;
  streamKey: string;
  products: { id: number; productId: number; productName: string; specialPrice: number | null; isFlashDeal: boolean }[];
}

function StatusBanner({ status }: { status: string }) {
  if (status === "approved") {
    return (
      <div className="mx-4 mt-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-3 flex items-center gap-3">
        <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
        <div>
          <p className="text-sm font-medium text-green-800 dark:text-green-200">Seller Account Approved</p>
          <p className="text-xs text-green-600 dark:text-green-400">You can manage products and schedule live streams.</p>
        </div>
      </div>
    );
  }
  if (status === "pending") {
    return (
      <div className="mx-4 mt-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-3 flex items-center gap-3">
        <Clock className="w-5 h-5 text-yellow-600 flex-shrink-0" />
        <div>
          <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">Application Pending</p>
          <p className="text-xs text-yellow-600 dark:text-yellow-400">Your seller application is being reviewed by our team.</p>
        </div>
      </div>
    );
  }
  if (status === "rejected") {
    return (
      <div className="mx-4 mt-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-3 flex items-center gap-3">
        <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
        <div>
          <p className="text-sm font-medium text-red-800 dark:text-red-200">Application Rejected</p>
          <p className="text-xs text-red-600 dark:text-red-400">Your application was not approved. Please contact support for more details.</p>
        </div>
      </div>
    );
  }
  if (status === "suspended") {
    return (
      <div className="mx-4 mt-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-3 flex items-center gap-3">
        <AlertCircle className="w-5 h-5 text-gray-500 flex-shrink-0" />
        <div>
          <p className="text-sm font-medium text-gray-800 dark:text-gray-200">Account Suspended</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">Your seller account has been suspended. Contact support.</p>
        </div>
      </div>
    );
  }
  return null;
}

function RegistrationForm({ onSuccess }: { onSuccess: () => void }) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    businessName: "",
    businessType: "retailer",
    description: "",
    websiteUrl: "",
  });

  const registerMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/live-shopping/sellers/register", form),
    onSuccess: () => {
      toast({ title: "Application Submitted", description: "Your seller application is being reviewed." });
      onSuccess();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  return (
    <div className="p-4">
      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardContent className="p-5">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-full bg-[#e05841]/10 flex items-center justify-center">
              <Store className="w-5 h-5 text-[#e05841]" />
            </div>
            <div>
              <h2 className="font-bold text-gray-900 dark:text-white">Become a Seller</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">Register to sell products on live streams</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Business Name</label>
              <Input
                placeholder="Your business name"
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                className="dark:bg-gray-700 dark:border-gray-600"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Business Type</label>
              <Select value={form.businessType} onValueChange={(v) => setForm({ ...form, businessType: v })}>
                <SelectTrigger className="dark:bg-gray-700 dark:border-gray-600">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="retailer">Retailer</SelectItem>
                  <SelectItem value="bottleshop">Bottle Shop</SelectItem>
                  <SelectItem value="distributor">Distributor</SelectItem>
                  <SelectItem value="affiliate">Affiliate</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Description</label>
              <Textarea
                placeholder="Tell us about your business..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="dark:bg-gray-700 dark:border-gray-600"
                rows={3}
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Website URL</label>
              <Input
                placeholder="https://yourbusiness.com"
                value={form.websiteUrl}
                onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
                className="dark:bg-gray-700 dark:border-gray-600"
              />
            </div>

            <Button
              onClick={() => registerMutation.mutate()}
              disabled={!form.businessName.trim() || registerMutation.isPending}
              className="w-full bg-[#e05841] hover:bg-[#c94a36]"
            >
              {registerMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Submit Application
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ProductModal({
  product,
  sellerId,
  onClose,
}: {
  product: LiveShoppingProduct | null;
  sellerId: number;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isEdit = !!product;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(product?.imageUrl || null);

  const { uploadFile, isUploading, progress } = useUpload({
    onError: (err) => {
      toast({ title: "Upload Failed", description: err.message, variant: "destructive" });
    },
  });

  const [form, setForm] = useState({
    name: product?.name || "",
    description: product?.description || "",
    imageUrl: product?.imageUrl || "",
    price: product?.price?.toString() || "",
    compareAtPrice: product?.compareAtPrice?.toString() || "",
    stock: product?.stock?.toString() || "0",
    category: product?.category || "tequila",
  });

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target?.result as string);
    reader.readAsDataURL(file);

    const result = await uploadFile(file);
    if (result?.objectPath) {
      const imageUrl = `/objects/${result.objectPath}`;
      setForm((prev) => ({ ...prev, imageUrl: imageUrl }));
    }
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        sellerId,
        name: form.name,
        description: form.description || undefined,
        imageUrl: form.imageUrl || undefined,
        price: parseFloat(form.price),
        compareAtPrice: form.compareAtPrice ? parseFloat(form.compareAtPrice) : undefined,
        stock: parseInt(form.stock) || 0,
        category: form.category,
      };
      if (isEdit) {
        return apiRequest("PATCH", `/api/live-shopping/products/${product!.id}`, payload);
      }
      return apiRequest("POST", "/api/live-shopping/products", payload);
    },
    onSuccess: () => {
      toast({ title: isEdit ? "Product Updated" : "Product Added" });
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/sellers", sellerId, "products"] });
      onClose();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center">
      <div className="bg-white dark:bg-gray-800 w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b dark:border-gray-700">
          <h3 className="font-bold text-gray-900 dark:text-white">{isEdit ? "Edit Product" : "Add Product"}</h3>
          <button onClick={onClose} className="p-1">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Product Name</label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="dark:bg-gray-700 dark:border-gray-600" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Description</label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="dark:bg-gray-700 dark:border-gray-600" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">Product Image</label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleImageSelect}
              className="hidden"
            />
            {imagePreview ? (
              <div className="relative">
                <img src={imagePreview} alt="Product preview" className="w-full h-40 object-cover rounded-lg border border-gray-200 dark:border-gray-600" />
                <div className="absolute top-2 right-2 flex gap-1">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="p-1.5 bg-white/90 dark:bg-gray-800/90 rounded-full shadow"
                    disabled={isUploading}
                  >
                    <Edit2 className="w-3.5 h-3.5 text-gray-600 dark:text-gray-300" />
                  </button>
                  <button
                    onClick={() => { setImagePreview(null); setForm((prev) => ({ ...prev, imageUrl: "" })); }}
                    className="p-1.5 bg-white/90 dark:bg-gray-800/90 rounded-full shadow"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-500" />
                  </button>
                </div>
                {isUploading && (
                  <div className="absolute inset-0 bg-black/40 rounded-lg flex items-center justify-center">
                    <div className="flex items-center gap-2 text-white text-sm">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Uploading... {progress}%
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="w-full h-32 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg flex flex-col items-center justify-center gap-2 hover:border-[#e05841] hover:bg-[#e05841]/5 transition-colors"
              >
                <Upload className="w-6 h-6 text-gray-400" />
                <span className="text-sm text-gray-500 dark:text-gray-400">Tap to upload image</span>
                <span className="text-xs text-gray-400">JPEG, PNG, WebP up to 10MB</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Price ($)</label>
              <Input type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="dark:bg-gray-700 dark:border-gray-600" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Compare At</label>
              <Input type="number" step="0.01" value={form.compareAtPrice} onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })} placeholder="Optional" className="dark:bg-gray-700 dark:border-gray-600" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Stock</label>
              <Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="dark:bg-gray-700 dark:border-gray-600" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Category</label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger className="dark:bg-gray-700 dark:border-gray-600">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tequila">Tequila</SelectItem>
                  <SelectItem value="mezcal">Mezcal</SelectItem>
                  <SelectItem value="accessories">Accessories</SelectItem>
                  <SelectItem value="bundle">Bundle</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button
            onClick={() => saveMutation.mutate()}
            disabled={!form.name.trim() || !form.price || saveMutation.isPending}
            className="w-full bg-[#e05841] hover:bg-[#c94a36]"
          >
            {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            {isEdit ? "Save Changes" : "Add Product"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function StreamModal({
  sellerId,
  products,
  onClose,
}: {
  sellerId: number;
  products: LiveShoppingProduct[];
  onClose: () => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();

  const [mode, setMode] = useState<"live" | "schedule">("live");
  const [form, setForm] = useState({
    title: "",
    description: "",
    scheduledAt: "",
    category: "tequila_tasting",
    selectedProductIds: [] as number[],
  });

  const createStreamMutation = useMutation({
    mutationFn: async () => {
      const payload: any = {
        title: form.title,
        description: form.description || undefined,
        category: form.category,
      };
      if (mode === "schedule" && form.scheduledAt) {
        payload.scheduledAt = new Date(form.scheduledAt).toISOString();
      }
      const res = await apiRequest("POST", "/api/live-shopping/streams", payload);
      const stream = await res.json();
      for (const productId of form.selectedProductIds) {
        await apiRequest("POST", `/api/live-shopping/streams/${stream.id}/products`, {
          productId,
          displayOrder: form.selectedProductIds.indexOf(productId),
        });
      }
      if (mode === "live") {
        await apiRequest("POST", `/api/live-streams/${stream.id}/start`);
      }
      return stream;
    },
    onSuccess: (stream: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/sellers/me/streams"] });
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/sellers/me/stats"] });
      onClose();
      if (mode === "live" && stream?.id) {
        navigate(`/broadcast/${stream.id}`);
      } else {
        toast({
          title: "Stream Scheduled",
          description: "Your live stream has been scheduled.",
        });
      }
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const toggleProduct = (id: number) => {
    setForm((prev) => ({
      ...prev,
      selectedProductIds: prev.selectedProductIds.includes(id)
        ? prev.selectedProductIds.filter((p) => p !== id)
        : [...prev.selectedProductIds, id],
    }));
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center">
      <div className="bg-white dark:bg-gray-800 w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b dark:border-gray-700">
          <h3 className="font-bold text-gray-900 dark:text-white">
            {mode === "live" ? "Go Live Now" : "Schedule Live Stream"}
          </h3>
          <button onClick={onClose} className="p-1">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        <div className="p-4 space-y-4">
          <div className="flex rounded-lg overflow-hidden border border-gray-200 dark:border-gray-600">
            <button
              onClick={() => setMode("live")}
              className={`flex-1 py-2.5 text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${
                mode === "live"
                  ? "bg-[#e05841] text-white"
                  : "bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300"
              }`}
            >
              <Radio className="w-4 h-4" />
              Go Live Now
            </button>
            <button
              onClick={() => setMode("schedule")}
              className={`flex-1 py-2.5 text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${
                mode === "schedule"
                  ? "bg-[#e05841] text-white"
                  : "bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300"
              }`}
            >
              <Calendar className="w-4 h-4" />
              Schedule
            </button>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Stream Title</label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="dark:bg-gray-700 dark:border-gray-600" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Description</label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="dark:bg-gray-700 dark:border-gray-600" />
          </div>
          {mode === "schedule" && (
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Scheduled Date & Time</label>
              <Input type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} className="dark:bg-gray-700 dark:border-gray-600" />
            </div>
          )}
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Category</label>
            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
              <SelectTrigger className="dark:bg-gray-700 dark:border-gray-600">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tequila_tasting">Tequila Tasting</SelectItem>
                <SelectItem value="masterclass">Masterclass</SelectItem>
                <SelectItem value="q_and_a">Q&A</SelectItem>
                <SelectItem value="behind_scenes">Behind the Scenes</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {products.length > 0 && (
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">Attach Products</label>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {products.filter((p) => p.isActive).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => toggleProduct(p.id)}
                    className={`w-full flex items-center gap-3 p-2 rounded-lg border text-left transition-colors ${
                      form.selectedProductIds.includes(p.id)
                        ? "border-[#e05841] bg-[#e05841]/5"
                        : "border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700"
                    }`}
                  >
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.name} className="w-8 h-8 rounded object-cover" />
                    ) : (
                      <div className="w-8 h-8 rounded bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                        <Package className="w-4 h-4 text-gray-400" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{p.name}</p>
                      <p className="text-xs text-gray-500">${p.price.toFixed(2)}</p>
                    </div>
                    {form.selectedProductIds.includes(p.id) && (
                      <CheckCircle2 className="w-4 h-4 text-[#e05841] flex-shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          <Button
            onClick={() => createStreamMutation.mutate()}
            disabled={!form.title.trim() || createStreamMutation.isPending || (mode === "schedule" && !form.scheduledAt)}
            className="w-full bg-[#e05841] hover:bg-[#c94a36]"
          >
            {createStreamMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            {mode === "live" ? "Go Live Now" : "Schedule Stream"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function StreamCard({
  stream,
  onGoLive,
  onEndStream,
  isGoingLive,
  isEnding,
}: {
  stream: StreamWithProducts;
  onGoLive: () => void;
  onEndStream: () => void;
  isGoingLive: boolean;
  isEnding: boolean;
}) {
  const { toast } = useToast();
  const [showStreamKey, setShowStreamKey] = useState(false);

  const copyStreamKey = () => {
    navigator.clipboard.writeText(stream.streamKey);
    toast({ title: "Copied", description: "Stream key copied to clipboard" });
  };

  const statusBadge = () => {
    if (stream.status === "live") {
      return (
        <Badge className="bg-red-500 text-white border-red-500 animate-pulse gap-1">
          <Radio className="w-3 h-3" />
          LIVE
        </Badge>
      );
    }
    if (stream.status === "scheduled") {
      return (
        <Badge className="bg-gray-100 text-gray-600 border-gray-200 dark:bg-gray-600 dark:text-gray-300 dark:border-gray-500">
          Scheduled
        </Badge>
      );
    }
    return (
      <Badge className="bg-gray-100 text-gray-500 border-gray-200 dark:bg-gray-600 dark:text-gray-400 dark:border-gray-500">
        Ended
      </Badge>
    );
  };

  return (
    <Card className="dark:bg-gray-700 dark:border-gray-600">
      <CardContent className="p-3">
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1 min-w-0">
            <p className="font-medium text-gray-900 dark:text-white text-sm truncate">{stream.title}</p>
            {stream.scheduledAt && (
              <div className="flex items-center gap-1 mt-1">
                <Calendar className="w-3 h-3 text-gray-400" />
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {new Date(stream.scheduledAt).toLocaleDateString(undefined, {
                    month: "short", day: "numeric", hour: "numeric", minute: "2-digit"
                  })}
                </span>
              </div>
            )}
          </div>
          {statusBadge()}
        </div>

        {stream.products && stream.products.length > 0 && (
          <div className="flex items-center gap-1 mt-2">
            <ShoppingBag className="w-3 h-3 text-gray-400" />
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {stream.products.length} product{stream.products.length !== 1 ? "s" : ""} attached
            </span>
          </div>
        )}

        <div className="flex items-center gap-3 mt-1">
          <div className="flex items-center gap-1">
            <Eye className="w-3 h-3 text-gray-400" />
            <span className="text-xs text-gray-500 dark:text-gray-400">{stream.viewerCount} views</span>
          </div>
          {stream.status === "live" && (
            <div className="flex items-center gap-1">
              <Users className="w-3 h-3 text-red-500" />
              <span className="text-xs font-medium text-red-600 dark:text-red-400">{stream.viewerCount} watching</span>
            </div>
          )}
          {stream.status === "ended" && stream.peakViewers > 0 && (
            <div className="flex items-center gap-1">
              <Users className="w-3 h-3 text-gray-400" />
              <span className="text-xs text-gray-500 dark:text-gray-400">Peak: {stream.peakViewers}</span>
            </div>
          )}
        </div>

        {(stream.status === "scheduled" || stream.status === "live") && (
          <div className="mt-3 pt-3 border-t dark:border-gray-600">
            <div className="mb-2">
              <button
                onClick={() => setShowStreamKey(!showStreamKey)}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
              >
                <Copy className="w-3 h-3" />
                {showStreamKey ? "Hide Stream Key" : "Show Stream Key"}
              </button>
              {showStreamKey && (
                <div className="mt-1 flex items-center gap-2">
                  <code className="text-[10px] bg-gray-100 dark:bg-gray-600 px-2 py-1 rounded font-mono text-gray-700 dark:text-gray-300 flex-1 truncate">
                    {stream.streamKey}
                  </code>
                  <button
                    onClick={copyStreamKey}
                    className="p-1 hover:bg-gray-100 dark:hover:bg-gray-600 rounded"
                    title="Copy stream key"
                  >
                    <Copy className="w-3.5 h-3.5 text-gray-500" />
                  </button>
                </div>
              )}
            </div>

            {stream.status === "scheduled" && (
              <Button
                onClick={onGoLive}
                disabled={isGoingLive}
                className="w-full bg-red-600 hover:bg-red-700 text-white h-9 text-sm font-semibold gap-2"
              >
                {isGoingLive ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Radio className="w-4 h-4" />
                )}
                Go Live
              </Button>
            )}
            {stream.status === "live" && (
              <div className="space-y-2">
                <Link href={`/broadcast/${stream.id}`}>
                  <Button className="w-full bg-red-600 hover:bg-red-700 text-white h-9 text-sm font-semibold gap-2">
                    <Video className="w-4 h-4" />
                    Open Broadcast
                  </Button>
                </Link>
                <Button
                  onClick={onEndStream}
                  disabled={isEnding}
                  variant="outline"
                  className="w-full border-red-300 text-red-600 hover:bg-red-50 dark:border-red-700 dark:text-red-400 dark:hover:bg-red-900/20 h-9 text-sm font-semibold gap-2"
                >
                  {isEnding ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                  End Stream
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function SellerOrderCard({
  order,
  onShip,
  onDeliver,
  isShipping,
  isDelivering,
}: {
  order: SellerOrder;
  onShip: (id: number, trackingNumber: string, trackingUrl: string) => void;
  onDeliver: (id: number) => void;
  isShipping: boolean;
  isDelivering: boolean;
}) {
  const [showShipForm, setShowShipForm] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");

  const orderStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400">Pending</Badge>;
      case "paid":
        return <Badge className="bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400">Paid</Badge>;
      case "shipped":
        return <Badge className="bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400">Shipped</Badge>;
      case "delivered":
        return <Badge className="bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400">Delivered</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <Card className="dark:bg-gray-700 dark:border-gray-600">
      <CardContent className="p-3">
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="text-sm font-medium text-gray-900 dark:text-white">Order #{order.id}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {order.createdAt ? new Date(order.createdAt).toLocaleDateString(undefined, {
                month: "short", day: "numeric", hour: "numeric", minute: "2-digit"
              }) : ""}
            </p>
          </div>
          {orderStatusBadge(order.status)}
        </div>

        {order.buyerName && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Buyer: {order.buyerName}</p>
        )}

        <div className="space-y-1 mb-2">
          {order.items?.map((item) => (
            <div key={item.id} className="flex items-center justify-between text-xs">
              <span className="text-gray-700 dark:text-gray-300 truncate flex-1">{item.productName} × {item.quantity}</span>
              <span className="text-gray-900 dark:text-white font-medium ml-2">${item.totalPrice.toFixed(2)}</span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t dark:border-gray-600 pt-2">
          <div className="text-xs text-gray-500 dark:text-gray-400">
            Your payout: <span className="font-medium text-green-600">${order.sellerPayout.toFixed(2)}</span>
          </div>
          <p className="text-sm font-bold text-gray-900 dark:text-white">${order.totalAmount.toFixed(2)}</p>
        </div>

        {order.status === "paid" && (
          <div className="mt-3 pt-2 border-t dark:border-gray-600">
            {!showShipForm ? (
              <Button
                size="sm"
                className="w-full bg-purple-600 hover:bg-purple-700 text-white h-8 text-xs gap-1"
                onClick={() => setShowShipForm(true)}
              >
                <Truck className="w-3 h-3" /> Mark as Shipped
              </Button>
            ) : (
              <div className="space-y-2">
                <Input
                  placeholder="Tracking number"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  className="h-8 text-xs dark:bg-gray-600 dark:border-gray-500"
                />
                <Input
                  placeholder="Tracking URL (optional)"
                  value={trackingUrl}
                  onChange={(e) => setTrackingUrl(e.target.value)}
                  className="h-8 text-xs dark:bg-gray-600 dark:border-gray-500"
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 h-8 text-xs"
                    onClick={() => setShowShipForm(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1 bg-purple-600 hover:bg-purple-700 text-white h-8 text-xs"
                    disabled={!trackingNumber.trim() || isShipping}
                    onClick={() => onShip(order.id, trackingNumber, trackingUrl)}
                  >
                    {isShipping ? <Loader2 className="w-3 h-3 animate-spin" /> : "Confirm Ship"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {order.status === "shipped" && (
          <div className="mt-3 pt-2 border-t dark:border-gray-600">
            {order.trackingNumber && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                Tracking: #{order.trackingNumber}
              </p>
            )}
            <Button
              size="sm"
              className="w-full bg-green-600 hover:bg-green-700 text-white h-8 text-xs gap-1"
              disabled={isDelivering}
              onClick={() => onDeliver(order.id)}
            >
              {isDelivering ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
              Mark as Delivered
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function SellerDashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const { user: authUser, isLoading: authLoading } = useAuth();

  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<LiveShoppingProduct | null>(null);
  const [showStreamModal, setShowStreamModal] = useState(false);
  const [analyticsPeriod, setAnalyticsPeriod] = useState("30d");

  const { data: seller, isLoading: sellerLoading, error: sellerError } = useQuery<LiveShoppingSeller>({
    queryKey: ["/api/live-shopping/sellers/me"],
    enabled: !!authUser,
    retry: false,
  });

  const { data: stats, isLoading: statsLoading } = useQuery<SellerStats>({
    queryKey: ["/api/live-shopping/sellers/me/stats"],
    enabled: !!seller && seller.status === "approved",
  });

  const { data: products = [], isLoading: productsLoading } = useQuery<LiveShoppingProduct[]>({
    queryKey: ["/api/live-shopping/sellers", seller?.id, "products"],
    enabled: !!seller && seller.status === "approved",
  });

  const { data: streams = [], isLoading: streamsLoading } = useQuery<StreamWithProducts[]>({
    queryKey: ["/api/live-shopping/sellers/me/streams"],
    enabled: !!seller && seller.status === "approved",
  });

  const { data: sellerOrders = [], isLoading: sellerOrdersLoading } = useQuery<SellerOrder[]>({
    queryKey: ["/api/live-shopping/sellers/me/orders"],
    enabled: !!seller && seller.status === "approved",
  });

  const { data: analytics, isLoading: analyticsLoading } = useQuery<AnalyticsData>({
    queryKey: ["/api/live-shopping/sellers/me/analytics", analyticsPeriod],
    queryFn: async () => {
      const res = await fetch(`/api/live-shopping/sellers/me/analytics?period=${analyticsPeriod}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch analytics");
      return res.json();
    },
    enabled: !!seller && seller.status === "approved",
  });

  const connectOnboardingMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/live-shopping/sellers/connect-onboarding");
      return res.json();
    },
    onSuccess: (data: { url: string }) => {
      if (data.url) window.location.href = data.url;
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const stripeDashboardMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/live-shopping/sellers/connect-dashboard");
      return res.json();
    },
    onSuccess: (data: { url: string }) => {
      if (data.url) window.open(data.url, "_blank");
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const shipOrderMutation = useMutation({
    mutationFn: ({ id, trackingNumber, trackingUrl }: { id: number; trackingNumber: string; trackingUrl: string }) =>
      apiRequest("PATCH", `/api/live-shopping/sellers/me/orders/${id}/ship`, { trackingNumber, trackingUrl: trackingUrl || undefined }),
    onSuccess: () => {
      toast({ title: "Order Shipped", description: "Order marked as shipped." });
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/sellers/me/orders"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deliverOrderMutation = useMutation({
    mutationFn: (id: number) =>
      apiRequest("PATCH", `/api/live-shopping/sellers/me/orders/${id}/deliver`),
    onSuccess: () => {
      toast({ title: "Order Delivered", description: "Order marked as delivered." });
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/sellers/me/orders"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/live-shopping/products/${id}`),
    onSuccess: () => {
      toast({ title: "Product Deleted" });
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/sellers", seller?.id, "products"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete product", variant: "destructive" });
    },
  });

  const goLiveMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("POST", `/api/live-streams/${id}/start`);
      return id;
    },
    onSuccess: (id: number) => {
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/sellers/me/streams"] });
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/sellers/me/stats"] });
      navigate(`/broadcast/${id}`);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message || "Failed to start stream", variant: "destructive" });
    },
  });

  const endStreamMutation = useMutation({
    mutationFn: (id: number) => apiRequest("POST", `/api/live-streams/${id}/end`),
    onSuccess: () => {
      toast({ title: "Stream Ended", description: "Your live stream has been stopped." });
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/sellers/me/streams"] });
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/sellers/me/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/live-streams"] });
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/streams"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message || "Failed to end stream", variant: "destructive" });
    },
  });

  if (authLoading) {
    return (
      <MobileLayout>
        <main className="pb-20 bg-gray-50 dark:bg-gray-900 min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#e05841]" />
        </main>
      </MobileLayout>
    );
  }

  if (!authUser) {
    return (
      <MobileLayout>
        <main className="pb-20 bg-gray-50 dark:bg-gray-900 min-h-screen">
          <section className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
            <div className="flex items-center justify-between p-4">
              <h1 className="font-bold text-gray-900 dark:text-white text-lg">Seller Dashboard</h1>
            </div>
          </section>
          <div className="p-4">
            <Card className="max-w-md w-full mx-auto">
              <CardContent className="pt-8 pb-8 text-center">
                <Store className="w-12 h-12 text-[#e05841] mx-auto mb-4" />
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Become a Seller</h2>
                <p className="text-gray-500 text-sm mb-4">Start selling tequila through live streams. Set up your seller profile, add products, and go live to connect with buyers.</p>
                <div className="space-y-3 text-left mb-6">
                  <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <Video className="w-5 h-5 text-[#e05841] flex-shrink-0" />
                    <span className="text-sm text-gray-700 dark:text-gray-300">Go live and sell to your audience</span>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <ShoppingBag className="w-5 h-5 text-[#e05841] flex-shrink-0" />
                    <span className="text-sm text-gray-700 dark:text-gray-300">List products with flash deals</span>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <TrendingUp className="w-5 h-5 text-[#e05841] flex-shrink-0" />
                    <span className="text-sm text-gray-700 dark:text-gray-300">Track sales and analytics</span>
                  </div>
                </div>
                <Button className="bg-[#e05841] hover:bg-[#c94a36] w-full min-h-[44px]" onClick={() => window.location.href = '/api/login'}>
                  Get Started
                </Button>
              </CardContent>
            </Card>
          </div>
        </main>
      </MobileLayout>
    );
  }

  const isNotSeller = !sellerLoading && (sellerError || !seller);
  const isApproved = seller?.status === "approved";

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
            <h1 className="font-bold text-gray-900 dark:text-white text-lg">Seller Dashboard</h1>
            <div className="w-9" />
          </div>
        </section>

        {sellerLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#e05841]" />
          </div>
        ) : isNotSeller ? (
          <RegistrationForm onSuccess={() => queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/sellers/me"] })} />
        ) : (
          <>
            <StatusBanner status={seller!.status} />

            {isApproved && (
              <>
                <section className="p-4">
                  <div className="grid grid-cols-3 gap-3">
                    <Card className="dark:bg-gray-800 dark:border-gray-700">
                      <CardContent className="p-3 text-center">
                        <div className="w-8 h-8 rounded-full bg-[#e05841]/10 flex items-center justify-center mx-auto mb-1">
                          <Package className="w-4 h-4 text-[#e05841]" />
                        </div>
                        <p className="text-xl font-bold text-gray-900 dark:text-white">
                          {statsLoading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : (stats?.totalProducts ?? 0)}
                        </p>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400">Products</p>
                      </CardContent>
                    </Card>
                    <Card className="dark:bg-gray-800 dark:border-gray-700">
                      <CardContent className="p-3 text-center">
                        <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mx-auto mb-1">
                          <Video className="w-4 h-4 text-blue-600" />
                        </div>
                        <p className="text-xl font-bold text-gray-900 dark:text-white">
                          {statsLoading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : (stats?.scheduledStreams ?? 0)}
                        </p>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400">Streams</p>
                      </CardContent>
                    </Card>
                    <Card className="dark:bg-gray-800 dark:border-gray-700">
                      <CardContent className="p-3 text-center">
                        <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-1">
                          <Eye className="w-4 h-4 text-green-600" />
                        </div>
                        <p className="text-xl font-bold text-gray-900 dark:text-white">
                          {statsLoading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : (stats?.totalViews ?? 0)}
                        </p>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400">Views</p>
                      </CardContent>
                    </Card>
                  </div>
                </section>

                {!seller!.stripeConnectOnboarded && (
                  <div className="mx-4 mt-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-xl p-3">
                    <div className="flex items-center gap-3">
                      <CreditCard className="w-5 h-5 text-orange-600 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-orange-800 dark:text-orange-200">Set Up Payments</p>
                        <p className="text-xs text-orange-600 dark:text-orange-400">Connect your Stripe account to receive payouts from sales.</p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      className="mt-2 w-full bg-orange-600 hover:bg-orange-700 text-white h-8 text-xs"
                      onClick={() => connectOnboardingMutation.mutate()}
                      disabled={connectOnboardingMutation.isPending}
                    >
                      {connectOnboardingMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
                      Connect Stripe Account
                    </Button>
                  </div>
                )}

                {seller!.stripeConnectOnboarded && (
                  <div className="mx-4 mt-4 flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 h-8 text-xs gap-1"
                      onClick={() => stripeDashboardMutation.mutate()}
                      disabled={stripeDashboardMutation.isPending}
                    >
                      {stripeDashboardMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <ExternalLink className="w-3 h-3" />}
                      Stripe Dashboard
                    </Button>
                  </div>
                )}

                <section className="bg-white dark:bg-gray-800">
                  <Tabs defaultValue="products">
                    <TabsList className="w-full grid grid-cols-4 rounded-none border-b dark:border-gray-700">
                      <TabsTrigger value="products">Products</TabsTrigger>
                      <TabsTrigger value="orders">Orders</TabsTrigger>
                      <TabsTrigger value="streams">Streams</TabsTrigger>
                      <TabsTrigger value="analytics">Analytics</TabsTrigger>
                    </TabsList>

                    <TabsContent value="products" className="p-4">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-gray-900 dark:text-white">My Products</h3>
                        <Button
                          size="sm"
                          onClick={() => { setEditingProduct(null); setShowProductModal(true); }}
                          className="bg-[#e05841] hover:bg-[#c94a36] h-8 px-3 text-xs"
                        >
                          <Plus className="w-3 h-3 mr-1" /> Add
                        </Button>
                      </div>

                      {productsLoading ? (
                        <div className="flex justify-center py-8">
                          <Loader2 className="w-6 h-6 animate-spin text-[#e05841]" />
                        </div>
                      ) : products.length === 0 ? (
                        <div className="text-center py-8">
                          <div className="w-14 h-14 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center mx-auto mb-3">
                            <Package className="w-7 h-7 text-gray-400" />
                          </div>
                          <p className="text-gray-500 dark:text-gray-400 font-medium text-sm">No products yet</p>
                          <p className="text-gray-400 dark:text-gray-500 text-xs mt-1">Add products to feature in your live streams</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {products.map((product) => (
                            <Card key={product.id} className="dark:bg-gray-700 dark:border-gray-600">
                              <CardContent className="p-3">
                                <div className="flex items-center gap-3">
                                  {product.imageUrl ? (
                                    <img src={product.imageUrl} alt={product.name} className="w-12 h-12 rounded-lg object-cover" />
                                  ) : (
                                    <div className="w-12 h-12 rounded-lg bg-gray-100 dark:bg-gray-600 flex items-center justify-center">
                                      <Package className="w-5 h-5 text-gray-400" />
                                    </div>
                                  )}
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <p className="font-medium text-gray-900 dark:text-white text-sm truncate">{product.name}</p>
                                      {!product.isActive && <Badge variant="outline" className="text-[10px]">Inactive</Badge>}
                                    </div>
                                    <div className="flex items-center gap-2 mt-0.5">
                                      <span className="text-sm font-semibold text-[#e05841]">${product.price.toFixed(2)}</span>
                                      {product.compareAtPrice && (
                                        <span className="text-xs text-gray-400 line-through">${product.compareAtPrice.toFixed(2)}</span>
                                      )}
                                    </div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Stock: {product.stock ?? 0} · {product.category}</p>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <button
                                      onClick={() => { setEditingProduct(product); setShowProductModal(true); }}
                                      className="p-2 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg"
                                    >
                                      <Edit2 className="w-4 h-4 text-gray-500" />
                                    </button>
                                    <button
                                      onClick={() => deleteProductMutation.mutate(product.id)}
                                      className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                                    >
                                      <Trash2 className="w-4 h-4 text-red-500" />
                                    </button>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="orders" className="p-4">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Incoming Orders</h3>

                      {sellerOrdersLoading ? (
                        <div className="flex justify-center py-8">
                          <Loader2 className="w-6 h-6 animate-spin text-[#e05841]" />
                        </div>
                      ) : sellerOrders.length === 0 ? (
                        <div className="text-center py-8">
                          <div className="w-14 h-14 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center mx-auto mb-3">
                            <ShoppingBag className="w-7 h-7 text-gray-400" />
                          </div>
                          <p className="text-gray-500 dark:text-gray-400 font-medium text-sm">No orders yet</p>
                          <p className="text-gray-400 dark:text-gray-500 text-xs mt-1">Orders from your live streams will appear here</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {sellerOrders.map((order) => (
                            <SellerOrderCard
                              key={order.id}
                              order={order}
                              onShip={(id, trackingNumber, trackingUrl) =>
                                shipOrderMutation.mutate({ id, trackingNumber, trackingUrl })
                              }
                              onDeliver={(id) => deliverOrderMutation.mutate(id)}
                              isShipping={shipOrderMutation.isPending}
                              isDelivering={deliverOrderMutation.isPending}
                            />
                          ))}
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="streams" className="p-4">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-gray-900 dark:text-white">Streams</h3>
                        <Button
                          size="sm"
                          onClick={() => setShowStreamModal(true)}
                          className="bg-[#e05841] hover:bg-[#c94a36] h-8 px-3 text-xs"
                        >
                          <Plus className="w-3 h-3 mr-1" /> Schedule
                        </Button>
                      </div>

                      {streamsLoading ? (
                        <div className="flex justify-center py-8">
                          <Loader2 className="w-6 h-6 animate-spin text-[#e05841]" />
                        </div>
                      ) : streams.length === 0 ? (
                        <div className="text-center py-8">
                          <div className="w-14 h-14 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center mx-auto mb-3">
                            <Video className="w-7 h-7 text-gray-400" />
                          </div>
                          <p className="text-gray-500 dark:text-gray-400 font-medium text-sm">No scheduled streams</p>
                          <p className="text-gray-400 dark:text-gray-500 text-xs mt-1">Schedule a live stream to sell your products</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {streams.map((stream) => (
                            <StreamCard
                              key={stream.id}
                              stream={stream}
                              onGoLive={() => goLiveMutation.mutate(stream.id)}
                              onEndStream={() => endStreamMutation.mutate(stream.id)}
                              isGoingLive={goLiveMutation.isPending && goLiveMutation.variables === stream.id}
                              isEnding={endStreamMutation.isPending && endStreamMutation.variables === stream.id}
                            />
                          ))}
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="analytics" className="p-4">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-gray-900 dark:text-white">Analytics</h3>
                        <Select value={analyticsPeriod} onValueChange={setAnalyticsPeriod}>
                          <SelectTrigger className="w-[120px] h-8 text-xs dark:bg-gray-700 dark:border-gray-600">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="7d">7 Days</SelectItem>
                            <SelectItem value="30d">30 Days</SelectItem>
                            <SelectItem value="90d">90 Days</SelectItem>
                            <SelectItem value="all">All Time</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {analyticsLoading ? (
                        <div className="flex justify-center py-8">
                          <Loader2 className="w-6 h-6 animate-spin text-[#e05841]" />
                        </div>
                      ) : !analytics ? (
                        <div className="text-center py-8">
                          <BarChart3 className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                          <p className="text-gray-500 dark:text-gray-400 text-sm">No analytics data available</p>
                        </div>
                      ) : (
                        <div className="space-y-5">
                          <div className="grid grid-cols-2 gap-3">
                            <Card className="dark:bg-gray-700 dark:border-gray-600">
                              <CardContent className="p-3">
                                <div className="flex items-center gap-2 mb-1">
                                  <div className="w-7 h-7 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                                    <DollarSign className="w-3.5 h-3.5 text-green-600" />
                                  </div>
                                  <span className="text-[10px] text-gray-500 dark:text-gray-400">Total Revenue</span>
                                </div>
                                <p className="text-lg font-bold text-gray-900 dark:text-white">${analytics.summary.totalRevenue.toFixed(2)}</p>
                                <p className="text-[10px] text-gray-400">Net: ${analytics.summary.netSellerRevenue.toFixed(2)}</p>
                              </CardContent>
                            </Card>
                            <Card className="dark:bg-gray-700 dark:border-gray-600">
                              <CardContent className="p-3">
                                <div className="flex items-center gap-2 mb-1">
                                  <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                                    <ShoppingCart className="w-3.5 h-3.5 text-blue-600" />
                                  </div>
                                  <span className="text-[10px] text-gray-500 dark:text-gray-400">Total Orders</span>
                                </div>
                                <p className="text-lg font-bold text-gray-900 dark:text-white">{analytics.summary.totalOrders}</p>
                                <p className="text-[10px] text-gray-400">{analytics.summary.totalStreams} streams</p>
                              </CardContent>
                            </Card>
                            <Card className="dark:bg-gray-700 dark:border-gray-600">
                              <CardContent className="p-3">
                                <div className="flex items-center gap-2 mb-1">
                                  <div className="w-7 h-7 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                                    <Percent className="w-3.5 h-3.5 text-purple-600" />
                                  </div>
                                  <span className="text-[10px] text-gray-500 dark:text-gray-400">Conversion</span>
                                </div>
                                <p className="text-lg font-bold text-gray-900 dark:text-white">{analytics.summary.conversionRate}%</p>
                                <p className="text-[10px] text-gray-400">Orders / viewers</p>
                              </CardContent>
                            </Card>
                            <Card className="dark:bg-gray-700 dark:border-gray-600">
                              <CardContent className="p-3">
                                <div className="flex items-center gap-2 mb-1">
                                  <div className="w-7 h-7 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                                    <TrendingUp className="w-3.5 h-3.5 text-orange-600" />
                                  </div>
                                  <span className="text-[10px] text-gray-500 dark:text-gray-400">Avg Order</span>
                                </div>
                                <p className="text-lg font-bold text-gray-900 dark:text-white">
                                  ${analytics.summary.totalOrders > 0 ? (analytics.summary.totalRevenue / analytics.summary.totalOrders).toFixed(2) : "0.00"}
                                </p>
                                <p className="text-[10px] text-gray-400">Peak: {analytics.summary.peakViewers} viewers</p>
                              </CardContent>
                            </Card>
                          </div>

                          <Card className="dark:bg-gray-700 dark:border-gray-600">
                            <CardContent className="p-3">
                              <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Revenue Trend</h4>
                              {analytics.viewerTrend.length > 0 ? (
                                <ResponsiveContainer width="100%" height={200}>
                                  <BarChart data={analytics.viewerTrend}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                                    <XAxis
                                      dataKey="date"
                                      tick={{ fontSize: 10 }}
                                      tickFormatter={(v) => {
                                        const d = new Date(v + "T00:00:00");
                                        return `${d.getMonth() + 1}/${d.getDate()}`;
                                      }}
                                      interval={analyticsPeriod === "7d" ? 0 : analyticsPeriod === "90d" ? 13 : 4}
                                    />
                                    <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `$${v}`} width={50} />
                                    <Tooltip
                                      formatter={(value: number, name: string) => {
                                        if (name === "revenue") return [`$${value.toFixed(2)}`, "Revenue"];
                                        if (name === "orders") return [value, "Orders"];
                                        return [value, name];
                                      }}
                                      labelFormatter={(label) => {
                                        const d = new Date(label + "T00:00:00");
                                        return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
                                      }}
                                      contentStyle={{ fontSize: 12, borderRadius: 8, background: "#1f2937", border: "1px solid #374151", color: "#fff" }}
                                    />
                                    <Bar dataKey="revenue" fill="#e05841" radius={[4, 4, 0, 0]} />
                                  </BarChart>
                                </ResponsiveContainer>
                              ) : (
                                <p className="text-center text-sm text-gray-400 py-8">No data for this period</p>
                              )}
                            </CardContent>
                          </Card>

                          {analytics.topProducts.length > 0 && (
                            <Card className="dark:bg-gray-700 dark:border-gray-600">
                              <CardContent className="p-3">
                                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Top Products</h4>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-xs">
                                    <thead>
                                      <tr className="border-b dark:border-gray-600">
                                        <th className="text-left py-2 text-gray-500 dark:text-gray-400 font-medium">Product</th>
                                        <th className="text-right py-2 text-gray-500 dark:text-gray-400 font-medium">Sold</th>
                                        <th className="text-right py-2 text-gray-500 dark:text-gray-400 font-medium">Revenue</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {analytics.topProducts.map((p) => (
                                        <tr key={p.productId} className="border-b dark:border-gray-600 last:border-0">
                                          <td className="py-2 text-gray-900 dark:text-white truncate max-w-[150px]">{p.productName}</td>
                                          <td className="py-2 text-right text-gray-700 dark:text-gray-300">{p.unitsSold}</td>
                                          <td className="py-2 text-right text-green-600 font-medium">${p.revenue.toFixed(2)}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </CardContent>
                            </Card>
                          )}

                          {analytics.revenueByStream.length > 0 && (
                            <Card className="dark:bg-gray-700 dark:border-gray-600">
                              <CardContent className="p-3">
                                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Stream Performance</h4>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-xs">
                                    <thead>
                                      <tr className="border-b dark:border-gray-600">
                                        <th className="text-left py-2 text-gray-500 dark:text-gray-400 font-medium">Stream</th>
                                        <th className="text-right py-2 text-gray-500 dark:text-gray-400 font-medium">Viewers</th>
                                        <th className="text-right py-2 text-gray-500 dark:text-gray-400 font-medium">Orders</th>
                                        <th className="text-right py-2 text-gray-500 dark:text-gray-400 font-medium">Revenue</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {analytics.revenueByStream.map((s) => (
                                        <tr key={s.streamId} className="border-b dark:border-gray-600 last:border-0">
                                          <td className="py-2 text-gray-900 dark:text-white truncate max-w-[120px]">
                                            <div className="flex items-center gap-1">
                                              {s.status === "live" && <Radio className="w-3 h-3 text-red-500 flex-shrink-0" />}
                                              <span className="truncate">{s.title}</span>
                                            </div>
                                          </td>
                                          <td className="py-2 text-right text-gray-700 dark:text-gray-300">{s.viewers}</td>
                                          <td className="py-2 text-right text-gray-700 dark:text-gray-300">{s.orders}</td>
                                          <td className="py-2 text-right text-green-600 font-medium">${s.revenue.toFixed(2)}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </CardContent>
                            </Card>
                          )}
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>
                </section>
              </>
            )}

            {!isApproved && seller && (
              <div className="p-4">
                <Card className="dark:bg-gray-800 dark:border-gray-700">
                  <CardContent className="p-5 text-center">
                    <Store className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                      {seller.businessName}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 capitalize mb-1">{seller.businessType}</p>
                    {seller.description && (
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">{seller.description}</p>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </>
        )}

        {showProductModal && seller && (
          <ProductModal
            product={editingProduct}
            sellerId={seller.id}
            onClose={() => { setShowProductModal(false); setEditingProduct(null); }}
          />
        )}

        {showStreamModal && seller && (
          <StreamModal
            sellerId={seller.id}
            products={products}
            onClose={() => setShowStreamModal(false)}
          />
        )}
      </main>
    </MobileLayout>
  );
}
