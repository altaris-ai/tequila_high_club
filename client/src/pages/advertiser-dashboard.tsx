import { useState } from "react";
import { Link } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import { ArrowLeft, Plus, DollarSign, Eye, MousePointer, TrendingUp, Calendar, MoreVertical } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";

export default function AdvertiserDashboard() {
  const [advertiserId] = useState(1); // Would come from auth
  
  const { data: campaigns = [], isLoading, isError, refetch } = useQuery({
    queryKey: [`/api/advertisers/${advertiserId}/campaigns`],
  });

  if (isLoading) return <MobileLayout><ContentSkeleton variant="card" count={4} /></MobileLayout>;
  if (isError) return <MobileLayout><ErrorState onRetry={() => refetch()} /></MobileLayout>;

  const totalSpent = campaigns.reduce((sum, campaign) => sum + (campaign.spent || 0), 0);
  const totalImpressions = campaigns.reduce((sum, campaign) => sum + (campaign.impressions || 0), 0);
  const totalClicks = campaigns.reduce((sum, campaign) => sum + (campaign.clicks || 0), 0);
  const avgCTR = totalImpressions > 0 ? (totalClicks / totalImpressions * 100).toFixed(2) : "0.00";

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
            <h1 className="font-bold text-gray-900">Advertiser Dashboard</h1>
            <Link href="/advertiser/new-campaign">
              <Button size="icon" variant="ghost" className="text-brand-red">
                <Plus className="w-5 h-5" />
              </Button>
            </Link>
          </div>
        </section>

        {/* Overview Stats */}
        <section className="bg-white p-4 mb-4">
          <h2 className="text-sm font-semibold text-gray-600 mb-3">Overview</h2>
          <div className="grid grid-cols-2 gap-3">
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-600">Total Spent</p>
                    <p className="text-lg font-bold">${totalSpent.toFixed(2)}</p>
                  </div>
                  <DollarSign className="w-5 h-5 text-brand-red" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-600">Impressions</p>
                    <p className="text-lg font-bold">{totalImpressions.toLocaleString()}</p>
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
                    <p className="text-lg font-bold">{totalClicks.toLocaleString()}</p>
                  </div>
                  <MousePointer className="w-5 h-5 text-brand-red" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-600">Avg CTR</p>
                    <p className="text-lg font-bold">{avgCTR}%</p>
                  </div>
                  <TrendingUp className="w-5 h-5 text-brand-red" />
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Active Campaigns */}
        <section className="bg-white p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-600">Active Campaigns</h2>
            <Badge variant="secondary">{campaigns.length} Total</Badge>
          </div>
          
          <div className="space-y-3">
            {campaigns.map((campaign) => {
              const budgetUsed = campaign.budget > 0 ? (campaign.spent / campaign.budget) * 100 : 0;
              const daysLeft = campaign.endDate ? Math.ceil((new Date(campaign.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 0;
              
              return (
                <Link key={campaign.id} href={`/advertiser/campaigns/${campaign.id}`}>
                  <Card className="p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900">{campaign.name}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge 
                            variant={campaign.status === 'active' ? 'default' : 'secondary'}
                            className={campaign.status === 'active' ? 'bg-green-500' : ''}
                          >
                            {campaign.status}
                          </Badge>
                          <span className="text-xs text-gray-500">{campaign.type.replace(/_/g, ' ')}</span>
                        </div>
                      </div>
                      <button className="p-1">
                        <MoreVertical className="w-4 h-4 text-gray-400" />
                      </button>
                    </div>
                    
                    <div className="space-y-2">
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
                        <div className="flex items-center gap-3 text-gray-600">
                          <span>{campaign.impressions?.toLocaleString() || 0} views</span>
                          <span>{campaign.clicks?.toLocaleString() || 0} clicks</span>
                        </div>
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
            
            {campaigns.length === 0 && (
              <div className="text-center py-8">
                <p className="text-gray-500 mb-4">No campaigns yet</p>
                <Link href="/advertiser/new-campaign">
                  <Button className="bg-brand-red hover:bg-red-700">
                    Create Your First Campaign
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </section>
      </main>
    </MobileLayout>
  );
}