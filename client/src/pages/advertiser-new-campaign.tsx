import { useState } from "react";
import { Link, useLocation } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import { ArrowLeft, Calendar, DollarSign, Target, Image, FileText, Video, Hash } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

type CampaignType = "featured_post" | "top10_placement" | "review_promotion" | "sponsored_content";

interface CampaignTypeOption {
  value: CampaignType;
  label: string;
  description: string;
  icon: any;
  minBudget: number;
}

const campaignTypes: CampaignTypeOption[] = [
  {
    value: "featured_post",
    label: "Featured Post",
    description: "Sponsored posts in community feed",
    icon: FileText,
    minBudget: 50
  },
  {
    value: "top10_placement",
    label: "Top 10 Placement",
    description: "Boost your tequila in rankings",
    icon: Hash,
    minBudget: 100
  },
  {
    value: "review_promotion",
    label: "Review Promotion",
    description: "Highlight expert reviews",
    icon: Target,
    minBudget: 75
  },
  {
    value: "sponsored_content",
    label: "Content Creation",
    description: "Blog posts, videos, social media",
    icon: Video,
    minBudget: 200
  }
];

export default function NewCampaign() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [selectedType, setSelectedType] = useState<CampaignType | null>(null);
  const [advertiserId] = useState(1); // Would come from auth
  
  const createCampaignMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/campaigns", data),
    onSuccess: (campaign) => {
      toast({
        title: "Campaign Created",
        description: "Your campaign has been created successfully",
      });
      setLocation(`/advertiser/campaigns/${campaign.id}`);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create campaign",
        variant: "destructive",
      });
    }
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const campaignData = {
      advertiserId,
      name: formData.get("name"),
      type: selectedType,
      budget: parseFloat(formData.get("budget") as string),
      dailyBudget: formData.get("dailyBudget") ? parseFloat(formData.get("dailyBudget") as string) : null,
      startDate: new Date(formData.get("startDate") as string),
      endDate: new Date(formData.get("endDate") as string),
      status: "draft",
      targeting: {
        regions: formData.get("regions") ? (formData.get("regions") as string).split(",").map(r => r.trim()) : [],
        subscriptionTiers: formData.get("tiers") ? (formData.get("tiers") as string).split(",").map(t => t.trim()) : []
      }
    };
    
    createCampaignMutation.mutate(campaignData);
  };

  const selectedTypeInfo = campaignTypes.find(t => t.value === selectedType);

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
            <h1 className="font-bold text-gray-900">Create Campaign</h1>
            <div className="w-9"></div>
          </div>
        </section>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Campaign Type Selection */}
          <section className="bg-white p-4">
            <h2 className="text-sm font-semibold text-gray-600 mb-3">Campaign Type</h2>
            <div className="grid grid-cols-2 gap-3">
              {campaignTypes.map((type) => {
                const Icon = type.icon;
                return (
                  <Card 
                    key={type.value}
                    className={`cursor-pointer transition-all ${
                      selectedType === type.value ? 'ring-2 ring-brand-red' : ''
                    }`}
                    onClick={() => setSelectedType(type.value)}
                  >
                    <CardContent className="p-4">
                      <Icon className="w-6 h-6 text-brand-red mb-2" />
                      <h3 className="font-semibold text-sm">{type.label}</h3>
                      <p className="text-xs text-gray-600 mt-1">{type.description}</p>
                      <p className="text-xs text-gray-500 mt-2">Min: ${type.minBudget}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>

          {selectedType && (
            <>
              {/* Campaign Details */}
              <section className="bg-white p-4 space-y-4">
                <h2 className="text-sm font-semibold text-gray-600">Campaign Details</h2>
                
                <div>
                  <Label htmlFor="name">Campaign Name</Label>
                  <Input 
                    id="name" 
                    name="name" 
                    placeholder="Summer Tequila Promotion" 
                    required 
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="startDate">Start Date</Label>
                    <Input 
                      id="startDate" 
                      name="startDate" 
                      type="date" 
                      required
                      min={new Date().toISOString().split('T')[0]}
                    />
                  </div>
                  <div>
                    <Label htmlFor="endDate">End Date</Label>
                    <Input 
                      id="endDate" 
                      name="endDate" 
                      type="date" 
                      required
                      min={new Date().toISOString().split('T')[0]}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="budget">Total Budget ($)</Label>
                  <Input 
                    id="budget" 
                    name="budget" 
                    type="number" 
                    step="0.01" 
                    placeholder={selectedTypeInfo?.minBudget.toString()}
                    min={selectedTypeInfo?.minBudget}
                    required 
                  />
                </div>

                <div>
                  <Label htmlFor="dailyBudget">Daily Budget Limit (Optional)</Label>
                  <Input 
                    id="dailyBudget" 
                    name="dailyBudget" 
                    type="number" 
                    step="0.01" 
                    placeholder="Leave empty for no daily limit" 
                  />
                </div>
              </section>

              {/* Targeting */}
              <section className="bg-white p-4 space-y-4">
                <h2 className="text-sm font-semibold text-gray-600">Targeting (Optional)</h2>
                
                <div>
                  <Label htmlFor="regions">Regions (comma separated)</Label>
                  <Input 
                    id="regions" 
                    name="regions" 
                    placeholder="Jalisco, Guanajuato, Michoacán" 
                  />
                </div>

                <div>
                  <Label htmlFor="tiers">Subscription Tiers (comma separated)</Label>
                  <Input 
                    id="tiers" 
                    name="tiers" 
                    placeholder="free, premium, pro" 
                  />
                </div>
              </section>

              {/* Submit Button */}
              <section className="p-4">
                <Button 
                  type="submit" 
                  className="w-full bg-brand-red hover:bg-red-700"
                  disabled={createCampaignMutation.isPending}
                >
                  {createCampaignMutation.isPending ? "Creating..." : "Create Campaign"}
                </Button>
              </section>
            </>
          )}
        </form>
      </main>
    </MobileLayout>
  );
}