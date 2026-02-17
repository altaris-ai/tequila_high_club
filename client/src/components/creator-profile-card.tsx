import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Crown, Heart, Check, DollarSign, Lock, Star, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAppUser } from "@/hooks/use-app-user";

type CreatorProfile = {
  id: number;
  userId: number;
  displayName: string;
  bio?: string;
  isVerified: boolean;
  followerCount: number;
  tipEnabled: boolean;
  minimumTip: number;
  subscriptionEnabled: boolean;
  subscriptionPrice?: number;
};

type PaidContent = {
  id: number;
  title: string;
  description?: string;
  previewUrl?: string;
  contentType: string;
  price: number;
  subscriberPrice?: number;
  purchaseCount: number;
};

export default function CreatorProfileCard({ 
  creatorUserId, 
  username,
  avatar 
}: { 
  creatorUserId: number;
  username: string;
  avatar?: string;
}) {
  const [showTipModal, setShowTipModal] = useState(false);
  const [tipAmount, setTipAmount] = useState("");
  const [tipMessage, setTipMessage] = useState("");
  const { toast } = useToast();
  const { userId: currentUserId } = useAppUser();

  const { data: profile } = useQuery<CreatorProfile | null>({
    queryKey: ["/api/creators", creatorUserId],
    queryFn: async () => {
      const res = await fetch(`/api/creators/${creatorUserId}`);
      if (!res.ok) throw new Error("Failed to fetch creator");
      return res.json();
    },
  });

  const { data: paidContent = [] } = useQuery<PaidContent[]>({
    queryKey: ["/api/creators", profile?.id, "/content"],
    queryFn: async () => {
      if (!profile?.id) return [];
      const res = await fetch(`/api/creators/${profile.id}/content`);
      if (!res.ok) throw new Error("Failed to fetch content");
      return res.json();
    },
    enabled: !!profile?.id,
  });

  const { data: isSubscribed = false } = useQuery<boolean>({
    queryKey: ["/api/creators", profile?.id, "/is-subscribed", currentUserId],
    queryFn: async () => {
      if (!profile?.id) return false;
      const res = await fetch(`/api/creators/${profile.id}/is-subscribed?subscriberId=${currentUserId}`);
      const data = await res.json();
      return data.isSubscribed;
    },
    enabled: !!profile?.id,
  });

  const subscribeMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/creators/${profile!.id}/subscribe`, { subscriberId: currentUserId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/creators", profile?.id, "/is-subscribed"] });
      toast({ title: "Subscribed!", description: `You're now subscribed to ${profile?.displayName}` });
    },
  });

  const tipMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/creators/${profile!.id}/tip`, {
        tipperId: currentUserId,
        amount: parseFloat(tipAmount),
        message: tipMessage,
      });
    },
    onSuccess: () => {
      setShowTipModal(false);
      setTipAmount("");
      setTipMessage("");
      toast({ title: "Tip sent!", description: `You sent $${tipAmount} to ${profile?.displayName}` });
    },
  });

  if (!profile) {
    return null;
  }

  return (
    <>
      <div className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950 dark:to-orange-950 rounded-xl p-4 mb-4">
        <div className="flex items-start space-x-3">
          <div className="relative">
            <img
              src={avatar || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100"}
              alt={profile.displayName}
              className="w-16 h-16 rounded-full object-cover ring-2 ring-amber-400"
            />
            {profile.isVerified && (
              <div className="absolute -bottom-1 -right-1 bg-amber-500 rounded-full p-0.5">
                <Check className="w-3 h-3 text-white" />
              </div>
            )}
          </div>
          <div className="flex-1">
            <div className="flex items-center space-x-2">
              <h3 className="font-bold text-lg">{profile.displayName}</h3>
              {profile.isVerified && (
                <Badge className="bg-amber-500">
                  <Crown className="w-3 h-3 mr-1" />
                  Creator
                </Badge>
              )}
            </div>
            <p className="text-sm text-gray-500">@{username}</p>
            {profile.bio && (
              <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{profile.bio}</p>
            )}
            <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
              <div className="flex items-center space-x-1">
                <Users className="w-4 h-4" />
                <span>{profile.followerCount.toLocaleString()} followers</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex space-x-2 mt-4">
          {profile.subscriptionEnabled && profile.subscriptionPrice && (
            <Button
              className="flex-1"
              onClick={() => subscribeMutation.mutate()}
              disabled={isSubscribed || subscribeMutation.isPending}
            >
              {isSubscribed ? (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  Subscribed
                </>
              ) : (
                <>
                  <Star className="w-4 h-4 mr-2" />
                  Subscribe ${profile.subscriptionPrice}/mo
                </>
              )}
            </Button>
          )}
          {profile.tipEnabled && (
            <Button variant="outline" onClick={() => setShowTipModal(true)}>
              <Heart className="w-4 h-4 mr-2 text-red-500" />
              Tip
            </Button>
          )}
        </div>
      </div>

      {paidContent.length > 0 && (
        <div className="mb-4">
          <h4 className="font-semibold mb-3 px-1">Exclusive Content</h4>
          <div className="space-y-2">
            {paidContent.map((content) => (
              <div
                key={content.id}
                className="bg-white dark:bg-gray-800 rounded-xl p-3 border border-gray-100 dark:border-gray-700 flex items-center space-x-3"
              >
                <div className="relative w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100">
                  {content.previewUrl ? (
                    <img loading="lazy" src={content.previewUrl} alt={content.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Lock className="w-6 h-6 text-gray-400" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h5 className="font-medium text-sm truncate">{content.title}</h5>
                  <p className="text-xs text-gray-500 truncate">{content.description}</p>
                  <div className="flex items-center space-x-2 mt-1">
                    <Badge variant="outline" className="text-xs">
                      {content.contentType}
                    </Badge>
                    <span className="text-xs text-gray-400">{content.purchaseCount} purchases</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-amber-600">${content.price}</p>
                  {isSubscribed && content.subscriberPrice && (
                    <p className="text-xs text-green-600">${content.subscriberPrice} for you</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Dialog open={showTipModal} onOpenChange={setShowTipModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send a tip to {profile.displayName}</DialogTitle>
            <DialogDescription>Show your appreciation with a tip</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex space-x-2">
              {[1, 5, 10, 25].map((amount) => (
                <Button
                  key={amount}
                  variant={tipAmount === String(amount) ? "default" : "outline"}
                  onClick={() => setTipAmount(String(amount))}
                  className="flex-1"
                >
                  ${amount}
                </Button>
              ))}
            </div>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                type="number"
                min={profile.minimumTip}
                value={tipAmount}
                onChange={(e) => setTipAmount(e.target.value)}
                placeholder="Custom amount"
                className="pl-8"
              />
            </div>
            <Input
              value={tipMessage}
              onChange={(e) => setTipMessage(e.target.value)}
              placeholder="Add a message (optional)"
            />
            <Button
              className="w-full"
              onClick={() => tipMutation.mutate()}
              disabled={!tipAmount || parseFloat(tipAmount) < profile.minimumTip || tipMutation.isPending}
            >
              <Heart className="w-4 h-4 mr-2" />
              Send ${tipAmount || "0"} Tip
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}