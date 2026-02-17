import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { 
  Users, DollarSign, TrendingUp, Check, X, Clock, 
  Eye, MoreVertical, Search, Filter, Download,
  ChevronLeft, ChevronRight, Award
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface AffiliateData {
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
    createdAt: string;
  };
  user: {
    id: number;
    username: string;
    email?: string;
    avatar?: string;
  };
  tier?: {
    name: string;
    commissionRate: number;
  };
}

interface PayoutData {
  id: number;
  affiliateId: number;
  amount: number;
  method: string;
  status: string;
  createdAt: string;
}

interface AnalyticsData {
  affiliatesByStatus: Array<{ status: string; count: number }>;
  totals: {
    totalEarnings: number;
    pendingEarnings: number;
    paidEarnings: number;
    totalReferrals: number;
  };
  pendingPayouts: {
    count: number;
    amount: number;
  };
  topPerformers: Array<{
    affiliateCode: string;
    username: string;
    totalReferrals: number;
    totalEarnings: number;
  }>;
}

export function AffiliateManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAffiliate, setSelectedAffiliate] = useState<AffiliateData | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  
  // Fetch affiliates
  const { data: affiliatesData, isLoading } = useQuery<{
    affiliates: AffiliateData[];
    pagination: { page: number; limit: number; total: number; pages: number };
  }>({
    queryKey: ["/api/affiliate/admin/affiliates", page, statusFilter],
  });
  
  // Fetch analytics
  const { data: analytics } = useQuery<AnalyticsData>({
    queryKey: ["/api/affiliate/admin/analytics"],
  });
  
  // Fetch pending payouts
  const { data: payoutsData } = useQuery<{ payouts: PayoutData[] }>({
    queryKey: ["/api/affiliate/admin/payouts", "pending"],
  });
  
  // Update status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, notes }: { id: number; status: string; notes?: string }) => {
      const res = await apiRequest("PATCH", `/api/affiliate/admin/affiliates/${id}/status`, { status, notes });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Status updated" });
      queryClient.invalidateQueries({ queryKey: ["/api/affiliate/admin/affiliates"] });
      queryClient.invalidateQueries({ queryKey: ["/api/affiliate/admin/analytics"] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
  
  // Process payout mutation
  const processPayoutMutation = useMutation({
    mutationFn: async ({ id, status, transactionId }: { id: number; status: string; transactionId?: string }) => {
      const res = await apiRequest("PATCH", `/api/affiliate/admin/payouts/${id}/process`, { status, transactionId });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Payout processed" });
      queryClient.invalidateQueries({ queryKey: ["/api/affiliate/admin/payouts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/affiliate/admin/analytics"] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
  
  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format((cents || 0) / 100);
  };
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'suspended': return 'bg-orange-100 text-orange-800';
      case 'banned': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };
  
  const affiliates = affiliatesData?.affiliates || [];
  const pagination = affiliatesData?.pagination;
  
  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Affiliates</p>
                <p className="text-2xl font-bold">
                  {analytics?.affiliatesByStatus?.reduce((sum, s) => sum + s.count, 0) || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Paid Out</p>
                <p className="text-2xl font-bold">
                  {formatCurrency(analytics?.totals?.paidEarnings || 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                <Clock className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Pending Payouts</p>
                <p className="text-2xl font-bold">
                  {formatCurrency(analytics?.pendingPayouts?.amount || 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Referrals</p>
                <p className="text-2xl font-bold">
                  {analytics?.totals?.totalReferrals || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      <Tabs defaultValue="affiliates">
        <TabsList>
          <TabsTrigger value="affiliates">Affiliates</TabsTrigger>
          <TabsTrigger value="payouts">
            Payouts
            {(analytics?.pendingPayouts?.count || 0) > 0 && (
              <Badge className="ml-2 bg-yellow-500">{analytics?.pendingPayouts?.count}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="top-performers">Top Performers</TabsTrigger>
        </TabsList>
        
        <TabsContent value="affiliates" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Affiliate Accounts</CardTitle>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder="Search affiliates..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 w-64"
                    />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="suspended">Suspended</SelectItem>
                      <SelectItem value="banned">Banned</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin w-8 h-8 border-4 border-[#e05841] border-t-transparent rounded-full"></div>
                </div>
              ) : affiliates.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No affiliates found
                </div>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Affiliate</TableHead>
                        <TableHead>Code</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Tier</TableHead>
                        <TableHead>Referrals</TableHead>
                        <TableHead>Earnings</TableHead>
                        <TableHead>Pending</TableHead>
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {affiliates.map((item) => (
                        <TableRow key={item.affiliate.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                                {item.user.avatar ? (
                                  <img loading="lazy" src={item.user.avatar} alt="" className="w-8 h-8 rounded-full" />
                                ) : (
                                  <Users className="w-4 h-4 text-gray-500" />
                                )}
                              </div>
                              <div>
                                <p className="font-medium">{item.user.username}</p>
                                <p className="text-xs text-gray-500">{item.user.email}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                              {item.affiliate.affiliateCode}
                            </code>
                          </TableCell>
                          <TableCell>
                            <Badge className={getStatusColor(item.affiliate.status)}>
                              {item.affiliate.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Award className="w-4 h-4 text-gray-400" />
                              <span className="capitalize">{item.tier?.name || 'Starter'}</span>
                            </div>
                          </TableCell>
                          <TableCell>{item.affiliate.totalReferrals}</TableCell>
                          <TableCell>{formatCurrency(item.affiliate.totalEarnings)}</TableCell>
                          <TableCell>
                            {item.affiliate.pendingEarnings > 0 && (
                              <span className="text-yellow-600 font-medium">
                                {formatCurrency(item.affiliate.pendingEarnings)}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreVertical className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => {
                                  setSelectedAffiliate(item);
                                  setShowDetails(true);
                                }}>
                                  <Eye className="w-4 h-4 mr-2" /> View Details
                                </DropdownMenuItem>
                                {item.affiliate.status === 'pending' && (
                                  <>
                                    <DropdownMenuItem onClick={() => 
                                      updateStatusMutation.mutate({ id: item.affiliate.id, status: 'active' })
                                    }>
                                      <Check className="w-4 h-4 mr-2 text-green-600" /> Approve
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => 
                                      updateStatusMutation.mutate({ id: item.affiliate.id, status: 'banned', notes: 'Application rejected' })
                                    }>
                                      <X className="w-4 h-4 mr-2 text-red-600" /> Reject
                                    </DropdownMenuItem>
                                  </>
                                )}
                                {item.affiliate.status === 'active' && (
                                  <DropdownMenuItem onClick={() => 
                                    updateStatusMutation.mutate({ id: item.affiliate.id, status: 'suspended' })
                                  }>
                                    <Clock className="w-4 h-4 mr-2 text-orange-600" /> Suspend
                                  </DropdownMenuItem>
                                )}
                                {item.affiliate.status === 'suspended' && (
                                  <DropdownMenuItem onClick={() => 
                                    updateStatusMutation.mutate({ id: item.affiliate.id, status: 'active' })
                                  }>
                                    <Check className="w-4 h-4 mr-2 text-green-600" /> Reactivate
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  
                  {pagination && pagination.pages > 1 && (
                    <div className="flex items-center justify-between mt-4">
                      <p className="text-sm text-gray-500">
                        Showing {(page - 1) * pagination.limit + 1} to {Math.min(page * pagination.limit, pagination.total)} of {pagination.total}
                      </p>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          disabled={page === 1}
                          onClick={() => setPage(p => p - 1)}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </Button>
                        <span className="text-sm">Page {page} of {pagination.pages}</span>
                        <Button
                          variant="outline"
                          size="icon"
                          disabled={page === pagination.pages}
                          onClick={() => setPage(p => p + 1)}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="payouts" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Pending Payouts</CardTitle>
              <CardDescription>Review and process affiliate payout requests</CardDescription>
            </CardHeader>
            <CardContent>
              {!payoutsData?.payouts?.length ? (
                <div className="text-center py-8 text-gray-500">
                  No pending payouts
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Affiliate</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Requested</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payoutsData.payouts.map((payout) => (
                      <TableRow key={payout.id}>
                        <TableCell>#{payout.affiliateId}</TableCell>
                        <TableCell className="font-bold">{formatCurrency(payout.amount)}</TableCell>
                        <TableCell className="capitalize">{payout.method}</TableCell>
                        <TableCell>{new Date(payout.createdAt).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(payout.status)}>{payout.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-green-600"
                              onClick={() => {
                                const transactionId = prompt('Enter transaction ID:');
                                if (transactionId) {
                                  processPayoutMutation.mutate({ 
                                    id: payout.id, 
                                    status: 'completed',
                                    transactionId 
                                  });
                                }
                              }}
                            >
                              <Check className="w-4 h-4 mr-1" /> Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600"
                              onClick={() => processPayoutMutation.mutate({ 
                                id: payout.id, 
                                status: 'failed' 
                              })}
                            >
                              <X className="w-4 h-4 mr-1" /> Reject
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="top-performers" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Top Performing Affiliates</CardTitle>
              <CardDescription>Affiliates ranked by total earnings</CardDescription>
            </CardHeader>
            <CardContent>
              {!analytics?.topPerformers?.length ? (
                <div className="text-center py-8 text-gray-500">
                  No data yet
                </div>
              ) : (
                <div className="space-y-3">
                  {analytics.topPerformers.map((performer, i) => (
                    <div key={performer.affiliateCode} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                          i === 0 ? 'bg-yellow-400 text-yellow-900' :
                          i === 1 ? 'bg-gray-300 text-gray-700' :
                          i === 2 ? 'bg-amber-600 text-white' :
                          'bg-gray-200 text-gray-600'
                        }`}>
                          {i + 1}
                        </div>
                        <div>
                          <p className="font-semibold">{performer.username}</p>
                          <p className="text-sm text-gray-500">{performer.affiliateCode}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-lg">{formatCurrency(performer.totalEarnings)}</p>
                        <p className="text-sm text-gray-500">{performer.totalReferrals} referrals</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
      {/* Affiliate Details Dialog */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Affiliate Details</DialogTitle>
          </DialogHeader>
          {selectedAffiliate && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Username</p>
                  <p className="font-medium">{selectedAffiliate.user.username}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Email</p>
                  <p className="font-medium">{selectedAffiliate.user.email || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Affiliate Code</p>
                  <code className="font-mono bg-gray-100 px-2 py-1 rounded">{selectedAffiliate.affiliate.affiliateCode}</code>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Status</p>
                  <Badge className={getStatusColor(selectedAffiliate.affiliate.status)}>
                    {selectedAffiliate.affiliate.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-500">PayPal Email</p>
                  <p className="font-medium">{selectedAffiliate.affiliate.paypalEmail || 'Not set'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Website</p>
                  <p className="font-medium">{selectedAffiliate.affiliate.website || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Referrals</p>
                  <p className="font-bold text-xl">{selectedAffiliate.affiliate.totalReferrals}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Active Referrals</p>
                  <p className="font-bold text-xl">{selectedAffiliate.affiliate.activeReferrals}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Earnings</p>
                  <p className="font-bold text-xl text-green-600">{formatCurrency(selectedAffiliate.affiliate.totalEarnings)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Pending Earnings</p>
                  <p className="font-bold text-xl text-yellow-600">{formatCurrency(selectedAffiliate.affiliate.pendingEarnings)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Conversion Rate</p>
                  <p className="font-bold text-xl">{selectedAffiliate.affiliate.conversionRate.toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Joined</p>
                  <p className="font-medium">{new Date(selectedAffiliate.affiliate.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
