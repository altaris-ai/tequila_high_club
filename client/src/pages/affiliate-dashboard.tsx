import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "wouter";
import { 
  Users, DollarSign, TrendingUp, Link2, Copy, Check, 
  ExternalLink, ArrowRight, Clock, CheckCircle, XCircle,
  ChevronRight, Award, Wallet, BarChart3, Gift, Plus,
  Settings, Share2, Download
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface AffiliateDashboardData {
  affiliate: {
    id: number;
    affiliateCode: string;
    status: string;
    totalReferrals: number;
    activeReferrals: number;
    totalEarnings: number;
    pendingEarnings: number;
    paidEarnings: number;
    conversionRate: number;
    website?: string;
    paypalEmail?: string;
  };
  tier?: {
    name: string;
    commissionRate: number;
    recurringCommissionRate: number;
    secondTierRate: number;
    minimumPayout: number;
  };
  stats: {
    totalReferrals: number;
    activeReferrals: number;
    totalEarnings: number;
    pendingEarnings: number;
    paidEarnings: number;
    conversionRate: number;
    monthlyClicks: number;
    monthlyConversions: number;
  };
  recentReferrals: Array<{
    id: number;
    status: string;
    lifetimeValue: number;
    createdAt: string;
    username: string;
  }>;
  recentCommissions: Array<{
    id: number;
    type: string;
    orderAmount: number;
    commissionAmount: number;
    status: string;
    createdAt: string;
  }>;
  payouts: Array<{
    id: number;
    amount: number;
    status: string;
    method: string;
    createdAt: string;
  }>;
  links: Array<{
    id: number;
    name: string;
    slug: string;
    clicks: number;
    conversions: number;
    revenue: number;
  }>;
  referralLink: string;
}

interface AffiliateTier {
  id: number;
  name: string;
  commissionRate: number;
  recurringCommissionRate: number;
  secondTierRate: number;
  cookieDays: number;
  minimumPayout: number;
  benefits?: any;
}

export default function AffiliateDashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState(false);
  const [newLinkName, setNewLinkName] = useState("");
  const [newLinkDestination, setNewLinkDestination] = useState("/");
  const [showCreateLink, setShowCreateLink] = useState(false);
  
  // Fetch affiliate dashboard
  const { data, isLoading, error } = useQuery<AffiliateDashboardData>({
    queryKey: ["/api/affiliate/dashboard"],
  });
  
  // Fetch tiers for non-affiliates
  const { data: tiers } = useQuery<AffiliateTier[]>({
    queryKey: ["/api/affiliate/tiers"],
  });
  
  // Apply mutation
  const applyMutation = useMutation({
    mutationFn: async (formData: any) => {
      const res = await apiRequest("POST", "/api/affiliate/apply", formData);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Application submitted!", description: "We'll review your application soon." });
      queryClient.invalidateQueries({ queryKey: ["/api/affiliate/dashboard"] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
  
  // Create link mutation
  const createLinkMutation = useMutation({
    mutationFn: async (data: { name: string; destinationUrl: string }) => {
      const res = await apiRequest("POST", "/api/affiliate/links", data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Link created!" });
      queryClient.invalidateQueries({ queryKey: ["/api/affiliate/dashboard"] });
      setShowCreateLink(false);
      setNewLinkName("");
      setNewLinkDestination("/");
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
  
  // Request payout mutation
  const payoutMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/affiliate/payouts/request", {});
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Payout requested!", description: "We'll process your payout soon." });
      queryClient.invalidateQueries({ queryKey: ["/api/affiliate/dashboard"] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
  
  const copyToClipboard = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Copied to clipboard!" });
  };
  
  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(cents / 100);
  };
  
  // Not an affiliate yet - show application
  if (error || (!isLoading && !data?.affiliate)) {
    return (
      <div className="min-h-screen bg-gray-50 pb-20">
        <div className="bg-gradient-to-br from-[#e05841] to-[#c94a35] text-white p-6">
          <div className="max-w-2xl mx-auto text-center py-8">
            <Gift className="w-16 h-16 mx-auto mb-4 opacity-90" />
            <h1 className="text-3xl font-bold mb-2">Affiliate Program</h1>
            <p className="text-white/80 text-lg">
              Earn money by sharing Tequila High Club with your audience
            </p>
          </div>
        </div>
        
        <div className="max-w-4xl mx-auto px-4 -mt-6">
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Why Join Our Affiliate Program?</CardTitle>
            </CardHeader>
            <CardContent className="grid md:grid-cols-3 gap-6">
              <div className="text-center p-4">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <DollarSign className="w-6 h-6 text-green-600" />
                </div>
                <h3 className="font-semibold mb-2">Generous Commissions</h3>
                <p className="text-sm text-gray-600">Earn up to 30% on every subscription and purchase</p>
              </div>
              <div className="text-center p-4">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <TrendingUp className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="font-semibold mb-2">Recurring Revenue</h3>
                <p className="text-sm text-gray-600">Earn on renewals for the lifetime of each customer</p>
              </div>
              <div className="text-center p-4">
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Users className="w-6 h-6 text-purple-600" />
                </div>
                <h3 className="font-semibold mb-2">Two-Tier System</h3>
                <p className="text-sm text-gray-600">Earn from affiliates you refer too</p>
              </div>
            </CardContent>
          </Card>
          
          {/* Tier breakdown */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Commission Tiers</CardTitle>
              <CardDescription>Level up as you grow your referrals</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {(tiers || [
                  { name: "Starter", commissionRate: 0.15, recurringCommissionRate: 0.10, secondTierRate: 0.05, cookieDays: 30, minimumPayout: 5000 },
                  { name: "Bronze", commissionRate: 0.18, recurringCommissionRate: 0.12, secondTierRate: 0.05, cookieDays: 45, minimumPayout: 2500 },
                  { name: "Silver", commissionRate: 0.20, recurringCommissionRate: 0.15, secondTierRate: 0.07, cookieDays: 60, minimumPayout: 2500 },
                  { name: "Gold", commissionRate: 0.25, recurringCommissionRate: 0.18, secondTierRate: 0.08, cookieDays: 90, minimumPayout: 1000 },
                  { name: "Platinum", commissionRate: 0.30, recurringCommissionRate: 0.20, secondTierRate: 0.10, cookieDays: 120, minimumPayout: 1000 },
                ]).map((tier, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        tier.name === 'Starter' ? 'bg-gray-200' :
                        tier.name === 'Bronze' ? 'bg-amber-200' :
                        tier.name === 'Silver' ? 'bg-gray-300' :
                        tier.name === 'Gold' ? 'bg-yellow-300' :
                        'bg-purple-200'
                      }`}>
                        <Award className={`w-5 h-5 ${
                          tier.name === 'Starter' ? 'text-gray-600' :
                          tier.name === 'Bronze' ? 'text-amber-700' :
                          tier.name === 'Silver' ? 'text-gray-600' :
                          tier.name === 'Gold' ? 'text-yellow-700' :
                          'text-purple-700'
                        }`} />
                      </div>
                      <div>
                        <p className="font-semibold">{tier.name}</p>
                        <p className="text-sm text-gray-500">{tier.cookieDays}-day cookie</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-[#e05841]">{(tier.commissionRate * 100).toFixed(0)}%</p>
                      <p className="text-xs text-gray-500">+ {(tier.recurringCommissionRate * 100).toFixed(0)}% recurring</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          
          {/* Application form */}
          <Card>
            <CardHeader>
              <CardTitle>Apply Now</CardTitle>
              <CardDescription>Fill out your details to join the program</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.target as HTMLFormElement);
                applyMutation.mutate({
                  website: formData.get('website'),
                  paypalEmail: formData.get('paypalEmail'),
                  promotionMethods: [formData.get('promotionMethod')],
                  socialMedia: {
                    instagram: formData.get('instagram'),
                    youtube: formData.get('youtube'),
                  },
                });
              }} className="space-y-4">
                <div>
                  <Label htmlFor="paypalEmail">PayPal Email (for payouts)</Label>
                  <Input id="paypalEmail" name="paypalEmail" type="email" required placeholder="your@email.com" />
                </div>
                <div>
                  <Label htmlFor="website">Website or Blog (optional)</Label>
                  <Input id="website" name="website" placeholder="https://yoursite.com" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="instagram">Instagram Handle</Label>
                    <Input id="instagram" name="instagram" placeholder="@username" />
                  </div>
                  <div>
                    <Label htmlFor="youtube">YouTube Channel</Label>
                    <Input id="youtube" name="youtube" placeholder="Channel name" />
                  </div>
                </div>
                <div>
                  <Label htmlFor="promotionMethod">How will you promote?</Label>
                  <Input id="promotionMethod" name="promotionMethod" placeholder="Blog, social media, email list, etc." />
                </div>
                <Button type="submit" className="w-full bg-[#e05841] hover:bg-[#c94a35]" disabled={applyMutation.isPending}>
                  {applyMutation.isPending ? "Submitting..." : "Apply to Become an Affiliate"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-[#e05841] border-t-transparent rounded-full"></div>
      </div>
    );
  }
  
  const affiliate = data!.affiliate;
  const tier = data!.tier;
  const stats = data!.stats;
  
  // Pending status
  if (affiliate.status === "pending") {
    return (
      <div className="min-h-screen bg-gray-50 pb-20">
        <div className="bg-gradient-to-br from-[#e05841] to-[#c94a35] text-white p-6">
          <div className="max-w-2xl mx-auto text-center py-8">
            <Clock className="w-16 h-16 mx-auto mb-4 opacity-90" />
            <h1 className="text-3xl font-bold mb-2">Application Pending</h1>
            <p className="text-white/80 text-lg">
              We're reviewing your affiliate application
            </p>
          </div>
        </div>
        <div className="max-w-2xl mx-auto px-4 -mt-6">
          <Card>
            <CardContent className="p-8 text-center">
              <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-10 h-10 text-yellow-600" />
              </div>
              <h2 className="text-xl font-bold mb-2">Under Review</h2>
              <p className="text-gray-600 mb-4">
                Your application is being reviewed by our team. We typically respond within 24-48 hours.
              </p>
              <p className="text-sm text-gray-500">
                Your affiliate code: <span className="font-mono font-bold">{affiliate.affiliateCode}</span>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }
  
  // Suspended/Banned status
  if (affiliate.status === "suspended" || affiliate.status === "banned") {
    return (
      <div className="min-h-screen bg-gray-50 pb-20">
        <div className="bg-gradient-to-br from-red-600 to-red-700 text-white p-6">
          <div className="max-w-2xl mx-auto text-center py-8">
            <XCircle className="w-16 h-16 mx-auto mb-4 opacity-90" />
            <h1 className="text-3xl font-bold mb-2">Account {affiliate.status}</h1>
          </div>
        </div>
        <div className="max-w-2xl mx-auto px-4 -mt-6">
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-gray-600">
                Your affiliate account has been {affiliate.status}. Please contact support for more information.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }
  
  // Active affiliate dashboard
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#e05841] to-[#c94a35] text-white p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold">Affiliate Dashboard</h1>
              <div className="flex items-center gap-2 mt-1">
                <Badge className="bg-white/20 text-white capitalize">{tier?.name || 'Starter'}</Badge>
                <span className="text-white/70 text-sm">
                  {(tier?.commissionRate || 0.15) * 100}% commission
                </span>
              </div>
            </div>
            <Link href="/affiliate/settings">
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/20">
                <Settings className="w-5 h-5" />
              </Button>
            </Link>
          </div>
          
          {/* Quick stats */}
          <div className="grid grid-cols-3 gap-4 mt-6">
            <div className="bg-white/10 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold">{formatCurrency(stats.totalEarnings)}</p>
              <p className="text-white/70 text-sm">Total Earnings</p>
            </div>
            <div className="bg-white/10 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold">{stats.totalReferrals}</p>
              <p className="text-white/70 text-sm">Total Referrals</p>
            </div>
            <div className="bg-white/10 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold">{stats.conversionRate.toFixed(1)}%</p>
              <p className="text-white/70 text-sm">Conversion Rate</p>
            </div>
          </div>
        </div>
      </div>
      
      <div className="max-w-4xl mx-auto px-4 -mt-4">
        {/* Referral Link Card */}
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Link2 className="w-5 h-5" />
              Your Referral Link
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Input 
                value={data!.referralLink} 
                readOnly 
                className="font-mono text-sm"
              />
              <Button 
                onClick={() => copyToClipboard(data!.referralLink)}
                variant="outline"
                className="shrink-0"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
              <Button 
                onClick={() => {
                  if (navigator.share) {
                    navigator.share({ url: data!.referralLink, title: 'Join Tequila High Club' });
                  }
                }}
                variant="outline"
                className="shrink-0"
              >
                <Share2 className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Share this link to earn {((tier?.commissionRate || 0.15) * 100).toFixed(0)}% on every subscription
            </p>
          </CardContent>
        </Card>
        
        {/* Pending Earnings Card */}
        {stats.pendingEarnings > 0 && (
          <Card className="mb-6 border-green-200 bg-green-50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-green-900">Available for Payout</p>
                    <p className="text-2xl font-bold text-green-700">{formatCurrency(stats.pendingEarnings)}</p>
                  </div>
                </div>
                <Button 
                  onClick={() => payoutMutation.mutate()}
                  disabled={payoutMutation.isPending || stats.pendingEarnings < (tier?.minimumPayout || 5000)}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {payoutMutation.isPending ? "Processing..." : "Request Payout"}
                </Button>
              </div>
              {stats.pendingEarnings < (tier?.minimumPayout || 5000) && (
                <p className="text-xs text-green-700 mt-2">
                  Minimum payout: {formatCurrency(tier?.minimumPayout || 5000)}
                </p>
              )}
            </CardContent>
          </Card>
        )}
        
        {/* Tabs */}
        <Tabs defaultValue="overview" className="mb-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="links">Links</TabsTrigger>
            <TabsTrigger value="referrals">Referrals</TabsTrigger>
            <TabsTrigger value="payouts">Payouts</TabsTrigger>
          </TabsList>
          
          <TabsContent value="overview" className="mt-4 space-y-4">
            {/* This Month Stats */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">This Month</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">Clicks</p>
                    <p className="text-2xl font-bold">{stats.monthlyClicks}</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">Conversions</p>
                    <p className="text-2xl font-bold">{stats.monthlyConversions}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Recent Commissions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Commissions</CardTitle>
              </CardHeader>
              <CardContent>
                {data!.recentCommissions.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No commissions yet</p>
                ) : (
                  <div className="space-y-3">
                    {data!.recentCommissions.map((commission) => (
                      <div key={commission.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium capitalize">{commission.type.replace('_', ' ')}</p>
                          <p className="text-sm text-gray-500">
                            {new Date(commission.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-green-600">+{formatCurrency(commission.commissionAmount)}</p>
                          <Badge variant={commission.status === 'paid' ? 'default' : 'secondary'} className="text-xs">
                            {commission.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="links" className="mt-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">Tracking Links</CardTitle>
                <Dialog open={showCreateLink} onOpenChange={setShowCreateLink}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="bg-[#e05841] hover:bg-[#c94a35]">
                      <Plus className="w-4 h-4 mr-1" /> New Link
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create Tracking Link</DialogTitle>
                      <DialogDescription>
                        Create a custom link to track different campaigns
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 mt-4">
                      <div>
                        <Label>Link Name</Label>
                        <Input 
                          value={newLinkName}
                          onChange={(e) => setNewLinkName(e.target.value)}
                          placeholder="e.g., Instagram Bio, YouTube Description"
                        />
                      </div>
                      <div>
                        <Label>Destination Page</Label>
                        <Input 
                          value={newLinkDestination}
                          onChange={(e) => setNewLinkDestination(e.target.value)}
                          placeholder="/"
                        />
                      </div>
                      <Button 
                        onClick={() => createLinkMutation.mutate({ name: newLinkName, destinationUrl: newLinkDestination })}
                        disabled={!newLinkName || createLinkMutation.isPending}
                        className="w-full bg-[#e05841] hover:bg-[#c94a35]"
                      >
                        Create Link
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {data!.links.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No custom links yet</p>
                ) : (
                  <div className="space-y-3">
                    {data!.links.map((link) => (
                      <div key={link.id} className="p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <p className="font-medium">{link.name}</p>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => copyToClipboard(`${window.location.origin}/api/affiliate/link/${link.slug}`)}
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-sm">
                          <div>
                            <p className="text-gray-500">Clicks</p>
                            <p className="font-semibold">{link.clicks}</p>
                          </div>
                          <div>
                            <p className="text-gray-500">Conversions</p>
                            <p className="font-semibold">{link.conversions}</p>
                          </div>
                          <div>
                            <p className="text-gray-500">Revenue</p>
                            <p className="font-semibold">{formatCurrency(link.revenue)}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="referrals" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Referrals</CardTitle>
              </CardHeader>
              <CardContent>
                {data!.recentReferrals.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No referrals yet</p>
                ) : (
                  <div className="space-y-3">
                    {data!.recentReferrals.map((referral) => (
                      <div key={referral.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                            <Users className="w-5 h-5 text-gray-500" />
                          </div>
                          <div>
                            <p className="font-medium">{referral.username}</p>
                            <p className="text-sm text-gray-500">
                              {new Date(referral.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge variant={referral.status === 'converted' ? 'default' : 'secondary'}>
                            {referral.status}
                          </Badge>
                          <p className="text-sm text-gray-500 mt-1">
                            LTV: {formatCurrency(referral.lifetimeValue)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="payouts" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Payout History</CardTitle>
              </CardHeader>
              <CardContent>
                {data!.payouts.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No payouts yet</p>
                ) : (
                  <div className="space-y-3">
                    {data!.payouts.map((payout) => (
                      <div key={payout.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium">{formatCurrency(payout.amount)}</p>
                          <p className="text-sm text-gray-500">
                            via {payout.method} - {new Date(payout.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge variant={
                          payout.status === 'completed' ? 'default' :
                          payout.status === 'pending' ? 'secondary' :
                          payout.status === 'processing' ? 'outline' :
                          'destructive'
                        }>
                          {payout.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
