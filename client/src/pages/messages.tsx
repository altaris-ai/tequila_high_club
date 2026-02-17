import { useState, useRef, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ArrowLeft, Send, Search, MessageSquarePlus, Crown, Sparkles, Image, Smile, Mic, Camera, Heart, ThumbsUp, Plus, Phone, Video, X, Play, Pause, Loader2 } from "lucide-react";
import { Link, useRoute, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { useWebSocket } from "@/hooks/use-websocket";
import { useUpload } from "@/hooks/use-upload";
import { useAppUser } from "@/hooks/use-app-user";
import type { Conversation, Message, User, MessageReaction } from "@shared/schema";

interface GifResult {
  id: string;
  url: string;
  preview: string;
  title?: string;
}

interface ConversationWithDetails extends Conversation {
  participants: Array<{ id: number; conversationId: number; userId: number; user: User }>;
  lastMessage?: Message;
  unreadCount: number;
}

const QUICK_REACTIONS = ['❤️', '🔥', '👍', '😂', '😮', '😢'];

export default function Messages() {
  const { user: appUser, userId } = useAppUser();
  const [, setLocation] = useLocation();
  const [messageInput, setMessageInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showMediaOptions, setShowMediaOptions] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [voiceRecordingTime, setVoiceRecordingTime] = useState(0);
  const [selectedMessage, setSelectedMessage] = useState<number | null>(null);
  const [mediaPreview, setMediaPreview] = useState<{ url: string; type: 'image' | 'video' | 'gif' | 'voice'; file?: File } | null>(null);
  const [gifSearchQuery, setGifSearchQuery] = useState("");
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const voiceTimerRef = useRef<NodeJS.Timeout>();

  const { uploadFile, isUploading: uploadHookLoading } = useUpload({
    onSuccess: (response) => {
      console.log("Upload successful:", response.objectPath);
    },
    onError: (error) => {
      console.error("Upload failed:", error);
    },
  });

  const { data: trendingGifs = [], isLoading: gifsLoading } = useQuery<GifResult[]>({
    queryKey: ["/api/gifs/trending"],
    queryFn: async () => {
      const res = await fetch("/api/gifs/trending?limit=12");
      const data = await res.json();
      return data.gifs || [];
    },
    enabled: showGifPicker && !gifSearchQuery,
    staleTime: 5 * 60 * 1000,
  });

  const { data: searchedGifs = [], isLoading: searchGifsLoading } = useQuery<GifResult[]>({
    queryKey: ["/api/gifs/search", gifSearchQuery],
    queryFn: async () => {
      const res = await fetch(`/api/gifs/search?q=${encodeURIComponent(gifSearchQuery)}&limit=20`);
      const data = await res.json();
      return data.gifs || [];
    },
    enabled: showGifPicker && gifSearchQuery.length > 1,
  });

  const displayedGifs = gifSearchQuery ? searchedGifs : trendingGifs;

  const [remoteTypingUsers, setRemoteTypingUsers] = useState<Set<number>>(new Set());
  const [messageReactions, setMessageReactions] = useState<Map<number, string[]>>(new Map());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [, params] = useRoute("/messages/:conversationId");
  
  const conversationId = params?.conversationId ? parseInt(params.conversationId) : null;

  const handleWebSocketMessage = useCallback((data: any) => {
    switch (data.type) {
      case 'new_message':
        queryClient.invalidateQueries({ queryKey: ["/api/messages/conversations", conversationId] });
        queryClient.invalidateQueries({ queryKey: ["/api/messages/conversations"] });
        break;
      case 'typing':
        setRemoteTypingUsers(prev => {
          const next = new Set(prev);
          if (data.isTyping) {
            next.add(data.userId);
          } else {
            next.delete(data.userId);
          }
          return next;
        });
        break;
      case 'reaction':
        setMessageReactions(prev => {
          const next = new Map(prev);
          const existing = next.get(data.messageId) || [];
          next.set(data.messageId, [...existing, data.emoji]);
          return next;
        });
        break;
      case 'read_receipt':
        queryClient.invalidateQueries({ queryKey: ["/api/messages/conversations", conversationId] });
        break;
    }
  }, [conversationId]);

  const { isConnected, sendTyping, sendReaction, markAsRead } = useWebSocket({
    userId: userId ?? 0,
    onMessage: handleWebSocketMessage,
  });

  const { data: conversations = [], isLoading: conversationsLoading, isError: conversationsError, refetch: refetchConversations } = useQuery<ConversationWithDetails[]>({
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
    mutationFn: async (data: { conversationId: number; content: string; imageUrl?: string }) => {
      await apiRequest("POST", "/api/messages/send", data);
    },
    onSuccess: () => {
      hapticSuccess();
      queryClient.invalidateQueries({ queryKey: ["/api/messages/conversations", conversationId] });
      queryClient.invalidateQueries({ queryKey: ["/api/messages/conversations"] });
      setMessageInput("");
    },
  });

  const reactToMessageMutation = useMutation({
    mutationFn: async (data: { messageId: number; emoji: string }) => {
      await apiRequest("POST", `/api/messages/${data.messageId}/react`, { emoji: data.emoji });
    },
    onSuccess: () => {
      hapticSuccess();
      queryClient.invalidateQueries({ queryKey: ["/api/messages/conversations", conversationId] });
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);


  const handleSendMessage = () => {
    if (!messageInput.trim() || !conversationId) return;
    sendMessageMutation.mutate({
      conversationId,
      content: messageInput.trim(),
    });
  };

  const handleQuickReact = (emoji: string, messageId: number) => {
    hapticFeedback('medium');
    setSelectedMessage(null);
    sendReaction(messageId, emoji);
    reactToMessageMutation.mutate({ messageId, emoji });
    setMessageReactions(prev => {
      const next = new Map(prev);
      const existing = next.get(messageId) || [];
      next.set(messageId, [...existing, emoji]);
      return next;
    });
  };

  const handleInputChange = (value: string) => {
    setMessageInput(value);
    if (conversationId) {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (value.length > 0) {
        sendTyping(conversationId, true);
        typingTimeoutRef.current = setTimeout(() => {
          sendTyping(conversationId, false);
        }, 2000);
      } else {
        sendTyping(conversationId, false);
      }
    }
  };

  const handleMediaSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const isVideo = file.type.startsWith('video/');
    const url = URL.createObjectURL(file);
    setMediaPreview({ url, type: isVideo ? 'video' : 'image', file });
    setShowMediaOptions(false);
    hapticFeedback('light');
  };

  const handleGifSelect = (gif: GifResult) => {
    setMediaPreview({ url: gif.url, type: 'gif' });
    setShowGifPicker(false);
    setShowMediaOptions(false);
    hapticFeedback('medium');
  };

  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      audioChunksRef.current = [];
      
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };
      
      mediaRecorder.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        const file = new File([blob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });
        setMediaPreview({ url, type: 'voice', file });
        stream.getTracks().forEach(track => track.stop());
      };
      
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start(1000);
      setIsRecordingVoice(true);
      setVoiceRecordingTime(0);
      
      voiceTimerRef.current = setInterval(() => {
        setVoiceRecordingTime(prev => prev + 1);
      }, 1000);
      
      hapticFeedback('medium');
    } catch (error) {
      console.error('Failed to start recording:', error);
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecordingVoice) {
      mediaRecorderRef.current.stop();
      setIsRecordingVoice(false);
      if (voiceTimerRef.current) {
        clearInterval(voiceTimerRef.current);
      }
      hapticSuccess();
    }
  };

  const cancelVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecordingVoice) {
      mediaRecorderRef.current.stop();
      setIsRecordingVoice(false);
      setVoiceRecordingTime(0);
      audioChunksRef.current = [];
      if (voiceTimerRef.current) {
        clearInterval(voiceTimerRef.current);
      }
      setMediaPreview(null);
    }
  };

  const sendMediaMessage = async () => {
    if (!conversationId || !mediaPreview) return;
    
    setIsUploadingMedia(true);
    try {
      let mediaUrl = mediaPreview.url;
      
      if (mediaPreview.file && (mediaPreview.type === 'image' || mediaPreview.type === 'video' || mediaPreview.type === 'voice')) {
        const uploadResult = await uploadFile(mediaPreview.file);
        if (uploadResult?.objectPath) {
          mediaUrl = `/api/object-storage/public/${uploadResult.objectPath}`;
        }
      }
      
      const contentPrefix = mediaPreview.type === 'gif' ? '🎬 ' : 
                            mediaPreview.type === 'video' ? '🎥 ' : 
                            mediaPreview.type === 'voice' ? '🎤 ' : '📷 ';
      
      sendMessageMutation.mutate({
        conversationId,
        content: contentPrefix,
        imageUrl: mediaUrl,
      });
      setMediaPreview(null);
      hapticSuccess();
    } catch (error) {
      console.error('Failed to upload media:', error);
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const sendQuickReaction = (emoji: string) => {
    if (!conversationId) return;
    hapticFeedback('medium');
    sendMessageMutation.mutate({
      conversationId,
      content: emoji,
    });
  };

  const getOtherParticipant = (conversation: ConversationWithDetails) => {
    return conversation.participants.find(p => p.userId !== userId)?.user;
  };

  const filteredConversations = conversations.filter(conv => {
    if (!searchQuery) return true;
    const otherUser = getOtherParticipant(conv);
    return otherUser?.username.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const getTierBadge = (tier: string) => {
    switch (tier) {
      case 'pro':
        return <Badge className="ml-2 bg-gradient-to-r from-purple-500 to-pink-500 text-[10px] px-1.5 py-0"><Crown className="w-2.5 h-2.5 mr-0.5" />Pro</Badge>;
      case 'premium':
        return <Badge className="ml-2 bg-gradient-to-r from-blue-500 to-purple-500 text-[10px] px-1.5 py-0"><Sparkles className="w-2.5 h-2.5 mr-0.5" />Premium</Badge>;
      default:
        return null;
    }
  };

  if (conversationsLoading) return <div className="min-h-screen bg-white dark:bg-black flex items-center justify-center"><ContentSkeleton variant="list" count={5} /></div>;
  if (conversationsError) return <div className="min-h-screen bg-white dark:bg-black flex items-center justify-center"><ErrorState onRetry={() => refetchConversations()} /></div>;

  if (!conversationId) {
    return (
      <div className="min-h-screen bg-white dark:bg-black flex flex-col">
        <div className="sticky top-0 bg-white dark:bg-black border-b border-gray-100 dark:border-gray-800 z-10">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              <Link href="/club">
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </Link>
              <h1 className="text-xl font-bold">Messages</h1>
            </div>
            <Link href="/messages/new">
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MessageSquarePlus className="h-5 w-5" />
              </Button>
            </Link>
          </div>
          <div className="px-4 pb-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-gray-100 dark:bg-gray-800 border-0 rounded-full h-9"
              />
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {conversationsLoading ? (
            <div className="px-4 py-2 space-y-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 p-2">
                  <div className="w-14 h-14 rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                    <div className="h-3 w-40 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="w-20 h-20 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-4">
                <Send className="w-8 h-8 text-gray-400 -rotate-45" />
              </div>
              <h3 className="font-semibold text-lg mb-1">Your Messages</h3>
              <p className="text-gray-500 text-sm text-center px-8 mb-4">Send private messages to a friend or group</p>
              <Link href="/messages/new">
                <Button className="bg-[#e05841] hover:bg-[#d04731] rounded-lg">Send Message</Button>
              </Link>
            </div>
          ) : (
            <div>
              {filteredConversations.map((conversation) => {
                const otherUser = getOtherParticipant(conversation);
                if (!otherUser) return null;

                return (
                  <motion.div 
                    key={conversation.id}
                    whileTap={{ backgroundColor: 'rgba(0,0,0,0.05)' }}
                  >
                    <Link href={`/messages/${conversation.id}`}>
                      <div className="flex items-center gap-3 px-4 py-3">
                        <div className="relative">
                          <Avatar className="h-14 w-14 ring-2 ring-offset-2 ring-[#e05841]/0 hover:ring-[#e05841]/30 transition-all">
                            <AvatarImage src={otherUser.avatar || undefined} />
                            <AvatarFallback className="bg-gradient-to-br from-gray-200 to-gray-300 text-gray-600">
                              {otherUser.username[0].toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          {otherUser.subscriptionTier === 'pro' && (
                            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                              <Crown className="w-3 h-3 text-white" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1">
                              <h3 className="font-semibold text-[15px]">{otherUser.username}</h3>
                              {getTierBadge(otherUser.subscriptionTier)}
                            </div>
                            {conversation.lastMessage && (
                              <span className="text-xs text-gray-400">
                                {new Date(conversation.lastMessage.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between mt-0.5">
                            {conversation.lastMessage && (
                              <p className={`text-sm truncate max-w-[200px] ${conversation.unreadCount > 0 ? 'font-semibold text-gray-900 dark:text-white' : 'text-gray-500'}`}>
                                {conversation.lastMessage.content}
                              </p>
                            )}
                            {conversation.unreadCount > 0 && (
                              <span className="w-2 h-2 rounded-full bg-[#e05841] flex-shrink-0" />
                            )}
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  const currentConversation = conversations.find(c => c.id === conversationId);
  const otherUser = currentConversation ? getOtherParticipant(currentConversation) : null;

  return (
    <div className="min-h-screen bg-white dark:bg-black flex flex-col">
      <div className="sticky top-0 bg-white dark:bg-black border-b border-gray-100 dark:border-gray-800 z-10">
        <div className="flex items-center justify-between px-2 py-2">
          <div className="flex items-center">
            <Link href="/messages">
              <Button variant="ghost" size="icon" className="h-9 w-9">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            {otherUser && (
              <motion.div 
                className="flex items-center gap-2 ml-1 cursor-pointer"
                whileTap={{ scale: 0.98 }}
                onClick={() => setLocation(`/user/${otherUser.username}`)}
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage src={otherUser.avatar || undefined} />
                  <AvatarFallback>{otherUser.username[0].toUpperCase()}</AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center gap-1">
                    <h1 className="text-base font-semibold">{otherUser.username}</h1>
                    {otherUser.subscriptionTier === 'pro' && <Crown className="w-3 h-3 text-purple-500" />}
                  </div>
                  <p className="text-[11px] text-green-500">Active now</p>
                </div>
              </motion.div>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-9 w-9">
              <Phone className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-9 w-9">
              <Video className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1 px-4 py-3">
        {messagesLoading ? (
          <div className="flex justify-center py-8">
            <div className="w-8 h-8 border-2 border-gray-200 border-t-[#e05841] rounded-full animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            {otherUser && (
              <>
                <Avatar className="h-20 w-20 mb-4">
                  <AvatarImage src={otherUser.avatar || undefined} />
                  <AvatarFallback className="text-2xl">{otherUser.username[0].toUpperCase()}</AvatarFallback>
                </Avatar>
                <h3 className="font-semibold text-lg">{otherUser.username}</h3>
                <p className="text-sm text-gray-500 mt-1">Start a conversation</p>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-1">
            {remoteTypingUsers.size > 0 && otherUser && (
              <div className="flex items-center gap-2 mb-2">
                <Avatar className="h-7 w-7">
                  <AvatarImage src={otherUser.avatar || undefined} />
                  <AvatarFallback className="text-xs">{otherUser.username[0]}</AvatarFallback>
                </Avatar>
                <div className="bg-gray-100 dark:bg-gray-800 rounded-2xl px-4 py-2">
                  <div className="flex gap-1">
                    <motion.span 
                      className="w-2 h-2 bg-gray-400 rounded-full"
                      animate={{ opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 1, repeat: Infinity, delay: 0 }}
                    />
                    <motion.span 
                      className="w-2 h-2 bg-gray-400 rounded-full"
                      animate={{ opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 1, repeat: Infinity, delay: 0.2 }}
                    />
                    <motion.span 
                      className="w-2 h-2 bg-gray-400 rounded-full"
                      animate={{ opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 1, repeat: Infinity, delay: 0.4 }}
                    />
                  </div>
                </div>
              </div>
            )}
            {messages.map((message, index) => {
              const isOwnMessage = message.senderId === userId;
              const showAvatar = !isOwnMessage && (index === 0 || messages[index - 1].senderId !== message.senderId);
              const isEmoji = message.content.length <= 8 && !/[a-zA-Z0-9]/.test(message.content);
              
              return (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${isOwnMessage ? "justify-end" : "justify-start"} items-end gap-2`}
                >
                  {!isOwnMessage && (
                    <div className="w-7 flex-shrink-0">
                      {showAvatar && otherUser && (
                        <Avatar className="h-7 w-7">
                          <AvatarImage src={otherUser.avatar || undefined} />
                          <AvatarFallback className="text-xs">{otherUser.username[0]}</AvatarFallback>
                        </Avatar>
                      )}
                    </div>
                  )}
                  
                  <motion.div
                    className="relative group"
                    onDoubleClick={() => {
                      hapticFeedback('medium');
                      reactToMessageMutation.mutate({ messageId: message.id, emoji: '❤️' });
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      hapticFeedback('light');
                      setSelectedMessage(selectedMessage === message.id ? null : message.id);
                    }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {isEmoji ? (
                      <div className="text-4xl py-1">{message.content}</div>
                    ) : (
                      <div
                        className={`max-w-[260px] rounded-2xl px-4 py-2.5 ${
                          isOwnMessage
                            ? "bg-[#e05841] text-white"
                            : "bg-gray-100 dark:bg-gray-800"
                        }`}
                      >
                        <p className="text-[15px] leading-relaxed">{message.content}</p>
                      </div>
                    )}
                    
                    <AnimatePresence>
                      {selectedMessage === message.id && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.8, y: 10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          className="absolute -top-12 left-0 right-0 flex justify-center"
                        >
                          <div className="bg-white dark:bg-gray-800 rounded-full shadow-lg px-2 py-1 flex gap-1">
                            {QUICK_REACTIONS.map((emoji) => (
                              <button
                                key={emoji}
                                onClick={() => handleQuickReact(emoji, message.id)}
                                className="w-8 h-8 flex items-center justify-center text-xl hover:scale-125 transition-transform"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                </motion.div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </ScrollArea>

      <div className="sticky bottom-0 bg-white dark:bg-black border-t border-gray-100 dark:border-gray-800 px-3 py-2 safe-area-pb">
        {mediaPreview && (
          <div className="mb-2 relative">
            <div className="relative rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 max-h-48">
              {mediaPreview.type === 'video' ? (
                <video src={mediaPreview.url} className="w-full max-h-48 object-cover" controls />
              ) : (
                <img loading="lazy" src={mediaPreview.url} alt="Preview" className="w-full max-h-48 object-cover" />
              )}
              <button
                onClick={() => setMediaPreview(null)}
                className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/50 flex items-center justify-center"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>
            <Button 
              onClick={sendMediaMessage}
              className="mt-2 w-full bg-[#e05841] hover:bg-[#d04731]"
            >
              <Send className="w-4 h-4 mr-2" /> Send {mediaPreview.type === 'gif' ? 'GIF' : mediaPreview.type === 'video' ? 'Video' : 'Photo'}
            </Button>
          </div>
        )}
        
        {isRecordingVoice ? (
          <div className="flex items-center gap-3 py-2">
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
              className="w-4 h-4 rounded-full bg-red-500"
            />
            <span className="flex-1 text-sm font-medium">Recording: {voiceRecordingTime}s</span>
            <Button variant="ghost" size="icon" onClick={cancelVoiceRecording}>
              <X className="w-5 h-5 text-gray-500" />
            </Button>
            <Button 
              size="icon" 
              onClick={stopVoiceRecording}
              className="bg-[#e05841] hover:bg-[#d04731]"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        ) : (
        <div className="flex items-center gap-2">
          <Sheet open={showMediaOptions} onOpenChange={setShowMediaOptions}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full bg-[#e05841] text-white hover:bg-[#d04731]">
                <Plus className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-2xl">
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*,video/*"
                onChange={handleMediaSelect}
              />
              {!showGifPicker ? (
                <div className="grid grid-cols-4 gap-4 py-4">
                  <button className="flex flex-col items-center gap-2" onClick={() => { fileInputRef.current?.click(); }}>
                    <div className="w-14 h-14 rounded-full bg-purple-500 flex items-center justify-center">
                      <Image className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-xs">Photo</span>
                  </button>
                  <button className="flex flex-col items-center gap-2" onClick={() => { fileInputRef.current?.click(); }}>
                    <div className="w-14 h-14 rounded-full bg-pink-500 flex items-center justify-center">
                      <Camera className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-xs">Camera</span>
                  </button>
                  <button className="flex flex-col items-center gap-2" onClick={() => { setShowGifPicker(true); hapticFeedback('light'); }}>
                    <div className="w-14 h-14 rounded-full bg-orange-500 flex items-center justify-center">
                      <span className="text-xl">GIF</span>
                    </div>
                    <span className="text-xs">GIF</span>
                  </button>
                  <button className="flex flex-col items-center gap-2" onClick={() => { setShowMediaOptions(false); startVoiceRecording(); }}>
                    <div className="w-14 h-14 rounded-full bg-green-500 flex items-center justify-center">
                      <Mic className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-xs">Voice</span>
                  </button>
                </div>
              ) : (
                <div className="py-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Button variant="ghost" size="icon" onClick={() => setShowGifPicker(false)}>
                      <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <Input
                      placeholder="Search GIFs..."
                      value={gifSearchQuery}
                      onChange={(e) => setGifSearchQuery(e.target.value)}
                      className="flex-1"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2 max-h-[300px] overflow-y-auto">
                    {(gifsLoading || searchGifsLoading) ? (
                      <div className="col-span-3 flex justify-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-[#e05841]" />
                      </div>
                    ) : displayedGifs.length === 0 ? (
                      <div className="col-span-3 text-center py-8 text-gray-500">
                        {gifSearchQuery ? 'No GIFs found' : 'Loading GIFs...'}
                      </div>
                    ) : displayedGifs.map((gif) => (
                      <motion.button
                        key={gif.id}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleGifSelect(gif)}
                        className="aspect-square rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800"
                      >
                        <img 
                          src={gif.preview || gif.url} 
                          alt={gif.title || "GIF"} 
                          className="w-full h-full object-cover" 
                          loading="lazy"
                        />
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}
            </SheetContent>
          </Sheet>
          
          <div className="flex-1 relative">
            <Input
              placeholder="Message..."
              value={messageInput}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
              className="rounded-full border-gray-200 dark:border-gray-700 pr-10 h-10"
            />
            <button 
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className="absolute right-3 top-1/2 -translate-y-1/2"
            >
              <Smile className="h-5 w-5 text-gray-400" />
            </button>
          </div>
          
          {messageInput.trim() ? (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
            >
              <Button 
                onClick={handleSendMessage} 
                disabled={sendMessageMutation.isPending}
                size="icon"
                className="h-10 w-10 rounded-full bg-[#e05841] hover:bg-[#d04731]"
              >
                <Send className="h-4 w-4" />
              </Button>
            </motion.div>
          ) : (
            <div className="flex items-center gap-1">
              <Button 
                variant="ghost" 
                size="icon"
                className="h-10 w-10"
                onClick={() => sendQuickReaction('❤️')}
              >
                <Heart className="h-6 w-6 text-[#e05841]" />
              </Button>
              <Button 
                variant="ghost" 
                size="icon"
                className="h-10 w-10"
                onClick={() => sendQuickReaction('👍')}
              >
                <ThumbsUp className="h-6 w-6 text-gray-500" />
              </Button>
            </div>
          )}
        </div>
        )}
      </div>
    </div>
  );
}
