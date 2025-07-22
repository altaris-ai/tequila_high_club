import { useState } from "react";
import { Link, useRoute } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import { ArrowLeft, Eye, MousePointer, TrendingUp, Calendar, Edit, Pause, Play, Trash } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

export default function CampaignDetail() {
  const [, params] = useRoute("/advertiser/campaigns/:id");
  const campaignId = params?.id ? parseInt(params.id) : 0;
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: campaign, isLoading } = useQuery({
    queryKey: [`/api/campaigns/${campaignId}`],
    enabled: campaignId > 0
  });
  
  const { data: analytics = [] } = useQuery({
    queryKey: [`/api/campaigns/${campaignId}/analytics`],
    enabled: campaignId > 0
  });
  
  const { data: content = [] } = useQuery({
    queryKey: [`/api/campaigns/${campaignId}/content`],
    enabled: campaignId > 0
  });
  
  const updateStatusMutation = useMutation({
    mutationFn: (newStatus: string) => apiRequest("PATCH", `/api/campaigns/${campaignId}`, { status: newStatus }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/campaigns/${campaignId}`] });
      toast({
        title: "Status Updated",
        description: "Campaign status has been updated",
      });
    }
  });
  
  const recordMetricMutation = useMutation({
    mutationFn: (metrics: any) => apiRequest("POST", `/api/campaigns/${campaignId}/metrics`, metrics),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/campaigns/${campaignId}`] });
    }
  });

  if (isLoading || !campaign) {
    return (
      <MobileLayout>
        <div className="flex items-center justify-center h-screen">
          <div className="animate-spin w-8 h-8 border-4 border-brand-red border-t-transparent rounded-full" />
        </div>
      </MobileLayout>
    );
  }

  const budgetUsed = campaign.budget > 0 ? (campaign.spent / campaign.budget) * 100 : 0;
  const daysLeft = Math.ceil((new Date(campaign.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  const ctr = campaign.impressions > 0 ? (campaign.clicks / campaign.impressions * 100).toFixed(2) : "0.00";
  const cpc = campaign.clicks > 0 ? (campaign.spent / campaign.clicks).toFixed(2) : "0.00";

  // Mock chart data
  const chartData = analytics.length > 0 ? analytics : Array.from({ length: 7 }, (_, i) => ({
    date: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000).toLocaleDateString(),
    impressions: Math.floor(Math.random() * 1000) + 100,
    clicks: Math.floor(Math.random() * 50) + 5
  }));

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50">
        {/* Header */}
        <section className="bg-white border-b border-gray-100">
          <div className="flex items-center justify-between p-4">
            <Link href="/advertiser-dashboard">
              <button className="p-2 -ml-2">
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
            </Link>
            <h1 className="font-bold text-gray-900 flex-1 mx-4 truncate">{campaign.name}</h1>
            <Link href={`/advertiser/campaigns/${campaignId}/edit`}>
              <Button size="icon" variant="ghost">
                <Edit className="w-5 h-5 text-gray-600" />
              </Button>
            </Link>
          </div>
        </section>

        {/* Campaign Status & Actions */}
        <section className="bg-white p-4 mb-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Badge 
                variant={campaign.status === 'active' ? 'default' : 'secondary'}
                className={campaign.status === 'active' ? 'bg-green-500' : ''}
              >
                {campaign.status}
              </Badge>
              <span className="text-sm text-gray-600">{campaign.type.replace(/_/g, ' ')}</span>
            </div>
            
            <div className="flex gap-2">
              {campaign.status === 'active' ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateStatusMutation.mutate('paused')}
                >
                  <Pause className="w-4 h-4 mr-1" />
                  Pause
                </Button>
              ) : campaign.status === 'paused' ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateStatusMutation.mutate('active')}
                >
                  <Play className="w-4 h-4 mr-1" />
                  Resume
                </Button>
              ) : null}
            </div>
          </div>
          
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">Budget Used</span>
                <span className="font-medium">${campaign.spent?.toFixed(2) || '0.00'} / ${campaign.budget.toFixed(2)}</span>
              </div>
              <Progress value={budgetUsed} className="h-2" />
            </div>
            
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-1 text-gray-600">
                <Calendar className="w-3 h-3" />
                <span>{daysLeft > 0 ? `${daysLeft} days left` : 'Ended'}</span>
              </div>
              <div className="text-gray-600">
                {new Date(campaign.startDate).toLocaleDateString()} - {new Date(campaign.endDate).toLocaleDateString()}
              </div>
            </div>
          </div>
        </section>

        {/* Performance Metrics */}
        <section className="bg-white p-4 mb-4">
          <h2 className="text-sm font-semibold text-gray-600 mb-3">Performance</h2>
          <div className="grid grid-cols-2 gap-3">
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-600">Impressions</p>
                    <p className="text-lg font-bold">{campaign.impressions?.toLocaleString() || 0}</p>
                  </div>
                  <Eye className="w-5 h-5 text-brand-red" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-600">Clicks</p>
                    <p className="text-lg font-bold">{campaign.clicks?.toLocaleString() || 0}</p>
                  </div>
                  <MousePointer className="w-5 h-5 text-brand-red" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-600">CTR</p>
                    <p className="text-lg font-bold">{ctr}%</p>
                  </div>
                  <TrendingUp className="w-5 h-5 text-brand-red" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-600">CPC</p>
                    <p className="text-lg font-bold">${cpc}</p>
                  </div>
                  <TrendingUp className="w-5 h-5 text-brand-red" />
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Tabs for Analytics and Content */}
        <section className="bg-white">
          <Tabs defaultValue="analytics">
            <TabsList className="w-full grid grid-cols-2">
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
              <TabsTrigger value="content">Content</TabsTrigger>
            </TabsList>
            
            <TabsContent value="analytics" className="p-4">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="impressions" stroke="#e2664b" name="Impressions" />
                    <Line type="monotone" dataKey="clicks" stroke="#4CAF50" name="Clicks" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </TabsContent>
            
            <TabsContent value="content" className="p-4">
              {campaign.type === 'sponsored_content' && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-semibold">Content Pieces</h3>
                    <Link href={`/advertiser/campaigns/${campaignId}/new-content`}>
                      <Button size="sm" className="bg-brand-red hover:bg-red-700">
                        Add Content
                      </Button>
                    </Link>
                  </div>
                  
                  {content.map((item: any) => (
                    <Card key={item.id} className="p-3">
                      <h4 className="font-semibold text-sm">{item.title}</h4>
                      <p className="text-xs text-gray-600 mt-1">{item.platform} • {item.status}</p>
                      {item.metrics && (
                        <div className="flex gap-3 mt-2 text-xs text-gray-500">
                          <span>{item.metrics.views || 0} views</span>
                          <span>{item.metrics.likes || 0} likes</span>
                          <span>{item.metrics.shares || 0} shares</span>
                        </div>
                      )}
                    </Card>
                  ))}
                  
                  {content.length === 0 && (
                    <p className="text-center text-gray-500 py-4">No content created yet</p>
                  )}
                </div>
              )}
              
              {campaign.type !== 'sponsored_content' && (
                <div className="text-center py-8">
                  <p className="text-gray-500">Content tracking not available for this campaign type</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </section>

        {/* Simulate Activity Button (for demo) */}
        <div className="p-4">
          <Button 
            className="w-full"
            variant="outline"
            onClick={() => {
              recordMetricMutation.mutate({
                impressions: Math.floor(Math.random() * 100) + 10,
                clicks: Math.floor(Math.random() * 10) + 1,
                spent: Math.random() * 5 + 0.5
              });
              toast({
                title: "Activity Simulated",
                description: "Metrics have been updated",
              });
            }}
          >
            Simulate Activity (Demo)
          </Button>
        </div>
      </main>
    </MobileLayout>
  );
}