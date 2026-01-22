import { useState } from "react";
import { Link } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import { ArrowLeft, Gift, DollarSign, Users, Clock, TrendingUp, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ShotGift {
  id: number;
  senderName: string;
  recipientName: string;
  tequilaName: string;
  amount: number;
  redemptionCode: string;
  status: string;
  createdAt: string;
  expiresAt: string;
}

interface Venue {
  id: number;
  name: string;
  city: string;
  country: string;
  logo?: string;
  isActive: boolean;
  isFeatured: boolean;
}

interface VenueAnalytics {
  todayRevenue: number;
  todayRedeemed: number;
  avgWaitTime: number;
}

export default function VenueDashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [venueId] = useState(1); // Would come from auth
  const [redemptionCode, setRedemptionCode] = useState("");
  
  const { data: venue } = useQuery<Venue>({
    queryKey: [`/api/venues/${venueId}`],
  });
  
  const { data: pendingShots = [] } = useQuery<ShotGift[]>({
    queryKey: [`/api/venues/${venueId}/pending-shots`],
  });
  
  const { data: analytics } = useQuery<VenueAnalytics>({
    queryKey: [`/api/venues/${venueId}/analytics`],
  });

  const redeemMutation = useMutation({
    mutationFn: (code: string) => apiRequest("POST", `/api/shot-gifts/redeem`, { code }),
    onSuccess: () => {
      toast({
        title: "Shot Redeemed!",
        description: "The shot has been successfully served",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/venues/${venueId}/pending-shots`] });
      setRedemptionCode("");
    },
    onError: () => {
      toast({
        title: "Invalid Code",
        description: "Please check the redemption code and try again",
        variant: "destructive",
      });
    }
  });

  const handleRedeem = () => {
    if (redemptionCode) {
      redeemMutation.mutate(redemptionCode);
    }
  };

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50">
        {/* Header */}
        <section className="bg-white border-b border-gray-100">
          <div className="flex items-center justify-between p-4">
            <Link href="/profile">
              <button className="p-2 -ml-2">
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
            </Link>
            <h1 className="font-bold text-gray-900">Venue Dashboard</h1>
            <div className="w-9"></div>
          </div>
        </section>

        {/* Venue Info */}
        <section className="bg-white p-4 border-b">
          <div className="flex items-center gap-3">
            {venue?.logo ? (
              <img src={venue.logo} alt={venue.name} className="w-16 h-16 rounded-lg object-cover" />
            ) : (
              <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
                <Gift className="w-8 h-8 text-gray-400" />
              </div>
            )}
            <div className="flex-1">
              <h2 className="text-xl font-bold text-gray-900">{venue?.name || "Demo Venue"}</h2>
              <p className="text-gray-600">{venue?.city}, {venue?.country}</p>
            </div>
            {venue?.isFeatured && (
              <Badge className="bg-brand-red text-white">Featured Partner</Badge>
            )}
          </div>
        </section>

        {/* Quick Redeem */}
        <section className="bg-brand-red text-white p-4">
          <h3 className="font-semibold mb-3">Quick Redeem</h3>
          <div className="flex gap-2">
            <Input
              placeholder="Enter redemption code"
              value={redemptionCode}
              onChange={(e) => setRedemptionCode(e.target.value.toUpperCase())}
              className="bg-white/20 border-white/30 text-white placeholder:text-white/70"
            />
            <Button 
              onClick={handleRedeem}
              disabled={!redemptionCode || redeemMutation.isPending}
              className="bg-white text-brand-red hover:bg-gray-100"
            >
              Redeem
            </Button>
          </div>
        </section>

        {/* Analytics Overview */}
        <section className="p-4">
          <h3 className="font-semibold text-gray-900 mb-3">Today's Overview</h3>
          <div className="grid grid-cols-2 gap-3">
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-600">Pending Shots</p>
                    <p className="text-xl font-bold">{pendingShots.length}</p>
                  </div>
                  <Gift className="w-5 h-5 text-brand-red" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-600">Revenue Today</p>
                    <p className="text-xl font-bold">${analytics?.todayRevenue || "0"}</p>
                  </div>
                  <DollarSign className="w-5 h-5 text-green-600" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-600">Redeemed Today</p>
                    <p className="text-xl font-bold">{analytics?.todayRedeemed || 0}</p>
                  </div>
                  <Users className="w-5 h-5 text-blue-600" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-600">Avg Wait Time</p>
                    <p className="text-xl font-bold">{analytics?.avgWaitTime || "0"}m</p>
                  </div>
                  <Clock className="w-5 h-5 text-purple-600" />
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Tabs */}
        <section className="bg-white">
          <Tabs defaultValue="pending">
            <TabsList className="w-full grid grid-cols-2">
              <TabsTrigger value="pending">Pending Shots</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
            </TabsList>
            
            <TabsContent value="pending" className="p-4">
              <div className="space-y-3">
                {pendingShots.map((shot) => {
                  const hoursLeft = Math.ceil((new Date(shot.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60));
                  
                  return (
                    <Card key={shot.id} className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-semibold text-gray-900">{shot.tequilaName}</h4>
                          <p className="text-sm text-gray-600">
                            From: {shot.senderName} → To: {shot.recipientName}
                          </p>
                        </div>
                        <span className="font-bold text-lg">${shot.amount}</span>
                      </div>
                      
                      <div className="bg-gray-50 rounded-lg p-3 mb-3">
                        <p className="text-center font-mono text-lg font-bold">{shot.redemptionCode}</p>
                      </div>
                      
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">
                          Expires in {hoursLeft}h
                        </span>
                        <Button 
                          size="sm"
                          className="bg-brand-red hover:bg-red-700"
                          onClick={() => {
                            setRedemptionCode(shot.redemptionCode);
                            redeemMutation.mutate(shot.redemptionCode);
                          }}
                        >
                          Redeem Now
                        </Button>
                      </div>
                    </Card>
                  );
                })}
                
                {pendingShots.length === 0 && (
                  <div className="text-center py-8">
                    <Gift className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No pending shots</p>
                  </div>
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="history" className="p-4">
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">Redemption history coming soon</p>
              </div>
            </TabsContent>
          </Tabs>
        </section>
      </main>
    </MobileLayout>
  );
}