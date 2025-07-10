import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Search, Crown, Sparkles, Lock } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import type { User } from "@shared/schema";

export default function NewMessage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Get current user (hardcoded as 1 for now)
  const { data: currentUser } = useQuery<User>({
    queryKey: ["/api/user/1"],
    queryFn: () => apiRequest("/api/user/1"),
  });

  // Get all users
  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ["/api/users"],
    queryFn: () => apiRequest("/api/users"),
  });

  const createConversationMutation = useMutation({
    mutationFn: (recipientId: number) =>
      apiRequest("/api/messages/conversations", {
        method: "POST",
        body: JSON.stringify({ recipientId }),
      }),
    onSuccess: (conversation) => {
      setLocation(`/messages/${conversation.id}`);
    },
    onError: (error: any) => {
      toast({
        title: "Cannot message this user",
        description: error.error || "Upgrade your subscription to message higher tier members.",
        variant: "destructive",
      });
    },
  });

  const getTierBadge = (tier: string) => {
    switch (tier) {
      case 'pro':
        return <Badge className="ml-2 bg-gradient-to-r from-purple-500 to-pink-500"><Crown className="w-3 h-3 mr-1" />Pro</Badge>;
      case 'premium':
        return <Badge className="ml-2 bg-gradient-to-r from-blue-500 to-purple-500"><Sparkles className="w-3 h-3 mr-1" />Premium</Badge>;
      case 'basic':
        return <Badge className="ml-2 bg-green-500">Basic</Badge>;
      default:
        return <Badge className="ml-2 bg-gray-500">Free</Badge>;
    }
  };

  const canMessageUser = (user: User) => {
    if (!currentUser) return false;
    const currentTier = currentUser.subscriptionTier || 'free';
    const userTier = user.subscriptionTier || 'free';

    // Same logic as backend
    if (currentTier === 'pro') return true;
    if (currentTier === 'premium') return userTier !== 'pro';
    if (currentTier === 'basic') return userTier === 'free' || userTier === 'basic';
    return userTier === 'free';
  };

  const filteredUsers = users
    .filter(user => user.id !== 1) // Exclude current user
    .filter(user => {
      if (!searchQuery) return true;
      return user.username.toLowerCase().includes(searchQuery.toLowerCase());
    });

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="sticky top-0 bg-white border-b z-10">
        <div className="flex items-center p-4">
          <Link href="/messages">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-xl font-semibold ml-2">New Message</h1>
        </div>
        <div className="px-4 pb-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              autoFocus
            />
          </div>
        </div>
      </div>

      <div className="p-4">
        {isLoading ? (
          <div className="text-center py-8 text-gray-500">Loading users...</div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-8 text-gray-500">No users found</div>
        ) : (
          <div className="space-y-2">
            {filteredUsers.map((user) => {
              const canMessage = canMessageUser(user);
              
              return (
                <Card 
                  key={user.id} 
                  className={`${canMessage ? 'cursor-pointer hover:bg-gray-50' : 'opacity-60'} transition-colors`}
                  onClick={() => canMessage && createConversationMutation.mutate(user.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={user.avatar || undefined} />
                        <AvatarFallback>{user.username[0].toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center">
                          <h3 className="font-semibold">{user.username}</h3>
                          {getTierBadge(user.subscriptionTier)}
                          {!canMessage && (
                            <div className="ml-auto flex items-center text-gray-500">
                              <Lock className="w-4 h-4 mr-1" />
                              <span className="text-sm">Upgrade to message</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}