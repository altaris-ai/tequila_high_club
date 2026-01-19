import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Send, Search, MessageSquarePlus, Crown, Sparkles } from "lucide-react";
import { Link, useRoute } from "wouter";
import type { Conversation, Message, User } from "@shared/schema";

interface ConversationWithDetails extends Conversation {
  participants: Array<{ id: number; conversationId: number; userId: number; user: User }>;
  lastMessage?: Message;
  unreadCount: number;
}

export default function Messages() {
  const [selectedConversation, setSelectedConversation] = useState<number | null>(null);
  const [messageInput, setMessageInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [, params] = useRoute("/messages/:conversationId");
  
  const conversationId = params?.conversationId ? parseInt(params.conversationId) : selectedConversation;

  const { data: conversations = [], isLoading: conversationsLoading } = useQuery<ConversationWithDetails[]>({
    queryKey: ["/api/messages/conversations"],
  });

  const { data: messages = [], isLoading: messagesLoading } = useQuery<(Message & { sender: User })[]>({
    queryKey: ["/api/messages/conversations", conversationId],
    queryFn: async () => {
      const res = await fetch(`/api/messages/conversations/${conversationId}`);
      if (!res.ok) throw new Error("Failed to fetch messages");
      return res.json();
    },
    enabled: !!conversationId,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (data: { conversationId: number; content: string }) => {
      await apiRequest("POST", "/api/messages/send", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages/conversations", conversationId] });
      queryClient.invalidateQueries({ queryKey: ["/api/messages/conversations"] });
      setMessageInput("");
    },
  });

  const handleSendMessage = () => {
    if (!messageInput.trim() || !conversationId) return;
    sendMessageMutation.mutate({
      conversationId,
      content: messageInput.trim(),
    });
  };

  const getOtherParticipant = (conversation: ConversationWithDetails) => {
    return conversation.participants.find(p => p.userId !== 1)?.user;
  };

  const filteredConversations = conversations.filter(conv => {
    if (!searchQuery) return true;
    const otherUser = getOtherParticipant(conv);
    return otherUser?.username.toLowerCase().includes(searchQuery.toLowerCase());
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
        return null;
    }
  };

  if (!conversationId) {
    // Conversation list view
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="sticky top-0 bg-white border-b z-10">
          <div className="flex items-center p-4">
            <Link href="/community">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <h1 className="text-xl font-semibold ml-2">Messages</h1>
            <Link href="/messages/new" className="ml-auto">
              <Button variant="ghost" size="icon">
                <MessageSquarePlus className="h-5 w-5" />
              </Button>
            </Link>
          </div>
          <div className="px-4 pb-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </div>

        <div className="p-4">
          {conversationsLoading ? (
            <div className="text-center py-8 text-gray-500">Loading conversations...</div>
          ) : filteredConversations.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 mb-4">No conversations yet</p>
              <Link href="/messages/new">
                <Button>Start a Conversation</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredConversations.map((conversation) => {
                const otherUser = getOtherParticipant(conversation);
                if (!otherUser) return null;

                return (
                  <Link key={conversation.id} href={`/messages/${conversation.id}`}>
                    <Card className="cursor-pointer hover:bg-gray-50 transition-colors">
                      <CardContent className="p-4">
                        <div className="flex items-start space-x-3">
                          <Avatar className="h-12 w-12">
                            <AvatarImage src={otherUser.avatar || undefined} />
                            <AvatarFallback>{otherUser.username[0].toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center">
                              <h3 className="font-semibold truncate">{otherUser.username}</h3>
                              {getTierBadge(otherUser.subscriptionTier)}
                              {conversation.unreadCount > 0 && (
                                <Badge className="ml-auto bg-red-500 text-white">
                                  {conversation.unreadCount}
                                </Badge>
                              )}
                            </div>
                            {conversation.lastMessage && (
                              <p className="text-sm text-gray-600 truncate mt-1">
                                {conversation.lastMessage.content}
                              </p>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Conversation detail view
  const currentConversation = conversations.find(c => c.id === conversationId);
  const otherUser = currentConversation ? getOtherParticipant(currentConversation) : null;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="sticky top-0 bg-white border-b z-10">
        <div className="flex items-center p-4">
          <Link href="/messages">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          {otherUser && (
            <div className="flex items-center ml-2">
              <Avatar className="h-8 w-8 mr-2">
                <AvatarImage src={otherUser.avatar || undefined} />
                <AvatarFallback>{otherUser.username[0].toUpperCase()}</AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center">
                  <h1 className="text-lg font-semibold">{otherUser.username}</h1>
                  {getTierBadge(otherUser.subscriptionTier)}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ScrollArea className="flex-1 p-4">
        {messagesLoading ? (
          <div className="text-center py-8 text-gray-500">Loading messages...</div>
        ) : messages.length === 0 ? (
          <div className="text-center py-8 text-gray-500">Start a conversation</div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => {
              const isOwnMessage = message.senderId === 1;
              return (
                <div
                  key={message.id}
                  className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[70%] rounded-lg p-3 ${
                      isOwnMessage
                        ? "bg-red-500 text-white"
                        : "bg-white border"
                    }`}
                  >
                    <p className="text-sm">{message.content}</p>
                    <p className={`text-xs mt-1 ${isOwnMessage ? "text-red-100" : "text-gray-500"}`}>
                      {new Date(message.createdAt).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>

      <div className="sticky bottom-0 bg-white border-t p-4">
        <div className="flex space-x-2">
          <Input
            placeholder="Type a message..."
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
            className="flex-1"
          />
          <Button 
            onClick={handleSendMessage} 
            disabled={!messageInput.trim() || sendMessageMutation.isPending}
            className="bg-red-500 hover:bg-red-600"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}