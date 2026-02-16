import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Plus, X, Eye, Send, ChevronLeft, ChevronRight, Volume2, VolumeX, Pause, Play, Heart, MessageCircle, Users, BarChart3, Bookmark, Lock, Star } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { motion, AnimatePresence } from "framer-motion";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { useAppUser } from "@/hooks/use-app-user";
import CreateStoryModal from "./create-story-modal";

type Story = {
  id: number;
  userId: number;
  mediaUrl: string;
  mediaType: string;
  caption?: string;
  location?: string;
  viewCount: number;
  expiresAt: string;
  createdAt: string;
  user: {
    id: number;
    username: string;
    avatar?: string;
  };
  isViewed?: boolean;
};

type StoryGroup = {
  userId: number;
  username: string;
  avatar?: string;
  stories: Story[];
  hasUnviewed: boolean;
};

const STORY_DURATION = 5000; // 5 seconds for images
const QUICK_REACTIONS = ['❤️', '🔥', '😂', '😮', '😢', '👏'];

const DEFAULT_PROFILE = {
  displayName: 'Tequila Enthusiast',
  username: 'agavelover',
  avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=tequila&backgroundColor=amber',
};

const PROFILE_STORAGE_KEY = 'thc_user_profile';

// Get current user's profile from localStorage
const getUserProfile = () => {
  const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      return DEFAULT_PROFILE;
    }
  }
  return DEFAULT_PROFILE;
};

export default function StoriesBar() {
  const { user: appUser, userId: currentUserId } = useAppUser();
  const userProfile = getUserProfile();
  const [viewingStory, setViewingStory] = useState<Story | null>(null);
  const [storyGroupIndex, setStoryGroupIndex] = useState(0);
  const [storyIndex, setStoryIndex] = useState(0);
  const [replyText, setReplyText] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [showReplyInput, setShowReplyInput] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showHighlights, setShowHighlights] = useState(false);
  const progressIntervalRef = useRef<NodeJS.Timeout>();
  const isPausedRef = useRef(false);
  const progressStartRef = useRef(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  const { data: storyAnalytics } = useQuery({
    queryKey: ["/api/stories", viewingStory?.id, "analytics"],
    queryFn: async () => {
      if (!viewingStory) return null;
      const res = await fetch(`/api/stories/${viewingStory.id}/analytics`);
      return res.json();
    },
    enabled: !!viewingStory && viewingStory.userId === currentUserId,
  });

  const { data: userHighlights = [] } = useQuery({
    queryKey: ["/api/users", currentUserId, "highlights"],
    queryFn: async () => {
      const res = await fetch(`/api/users/${currentUserId}/highlights`);
      return res.json();
    },
  });

  const createHighlightMutation = useMutation({
    mutationFn: async (title: string) => {
      return apiRequest("POST", `/api/users/${currentUserId}/highlights`, { title, coverImageUrl: viewingStory?.mediaUrl });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", currentUserId, "highlights"] });
      hapticSuccess();
    },
  });

  const addToHighlightMutation = useMutation({
    mutationFn: async (highlightId: number) => {
      return apiRequest("POST", `/api/highlights/${highlightId}/stories`, { storyId: viewingStory?.id });
    },
    onSuccess: () => {
      hapticSuccess();
      setShowHighlights(false);
    },
  });

  const { data: stories = [], isLoading } = useQuery<Story[]>({
    queryKey: ["/api/stories", currentUserId],
    queryFn: async () => {
      const res = await fetch(`/api/stories?userId=${currentUserId}`);
      if (!res.ok) throw new Error("Failed to fetch stories");
      return res.json();
    },
  });

  const viewMutation = useMutation({
    mutationFn: async (storyId: number) => {
      await apiRequest("POST", `/api/stories/${storyId}/view`, { userId: currentUserId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stories"] });
    },
  });

  const reactMutation = useMutation({
    mutationFn: async ({ storyId, emoji }: { storyId: number; emoji: string }) => {
      await apiRequest("POST", `/api/stories/${storyId}/react`, { userId: currentUserId, emoji });
    },
  });

  const storyGroups: StoryGroup[] = stories.reduce((groups: StoryGroup[], story) => {
    const existingGroup = groups.find((g) => g.userId === story.user.id);
    if (existingGroup) {
      existingGroup.stories.push(story);
      if (!story.isViewed) existingGroup.hasUnviewed = true;
    } else {
      groups.push({
        userId: story.user.id,
        username: story.user.username,
        avatar: story.user.avatar,
        stories: [story],
        hasUnviewed: !story.isViewed,
      });
    }
    return groups;
  }, []);

  const openStory = (groupIdx: number) => {
    setStoryGroupIndex(groupIdx);
    setStoryIndex(0);
    setProgress(0);
    setIsPaused(false);
    const story = storyGroups[groupIdx].stories[0];
    setViewingStory(story);
    viewMutation.mutate(story.id);
  };

  const nextStory = () => {
    setProgress(0);
    setIsPaused(false);
    const currentGroup = storyGroups[storyGroupIndex];
    if (storyIndex < currentGroup.stories.length - 1) {
      const newIndex = storyIndex + 1;
      setStoryIndex(newIndex);
      const story = currentGroup.stories[newIndex];
      setViewingStory(story);
      viewMutation.mutate(story.id);
    } else if (storyGroupIndex < storyGroups.length - 1) {
      const newGroupIdx = storyGroupIndex + 1;
      setStoryGroupIndex(newGroupIdx);
      setStoryIndex(0);
      const story = storyGroups[newGroupIdx].stories[0];
      setViewingStory(story);
      viewMutation.mutate(story.id);
    } else {
      setViewingStory(null);
    }
  };

  const prevStory = () => {
    setProgress(0);
    setIsPaused(false);
    if (storyIndex > 0) {
      const newIndex = storyIndex - 1;
      setStoryIndex(newIndex);
      const story = storyGroups[storyGroupIndex].stories[newIndex];
      setViewingStory(story);
    } else if (storyGroupIndex > 0) {
      const newGroupIdx = storyGroupIndex - 1;
      const newGroup = storyGroups[newGroupIdx];
      const newStoryIdx = newGroup.stories.length - 1;
      setStoryGroupIndex(newGroupIdx);
      setStoryIndex(newStoryIdx);
      setViewingStory(newGroup.stories[newStoryIdx]);
    }
  };

  const sendReaction = (emoji: string) => {
    if (viewingStory) {
      hapticFeedback('medium');
      reactMutation.mutate({ storyId: viewingStory.id, emoji });
    }
  };

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  const startProgressTimer = useCallback(() => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }
    setProgress(0);
    progressStartRef.current = Date.now();
    
    progressIntervalRef.current = setInterval(() => {
      if (isPausedRef.current) {
        progressStartRef.current += 50;
        return;
      }
      
      const elapsed = Date.now() - progressStartRef.current;
      const newProgress = Math.min((elapsed / STORY_DURATION) * 100, 100);
      setProgress(newProgress);
      
      if (newProgress >= 100) {
        clearInterval(progressIntervalRef.current);
        nextStory();
      }
    }, 50);
  }, []);

  useEffect(() => {
    if (viewingStory && viewingStory.mediaType !== 'video') {
      startProgressTimer();
    }
    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, [viewingStory, storyIndex, startProgressTimer]);

  const handlePauseToggle = () => {
    setIsPaused(!isPaused);
    if (videoRef.current) {
      if (isPaused) {
        videoRef.current.play();
      } else {
        videoRef.current.pause();
      }
    }
  };

  const handleSendReply = () => {
    if (replyText.trim() && viewingStory) {
      hapticSuccess();
      apiRequest("POST", `/api/stories/${viewingStory.id}/reply`, {
        userId: currentUserId,
        content: replyText.trim(),
      });
      setReplyText("");
      setShowReplyInput(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex space-x-3 px-4 py-3 overflow-x-auto scrollbar-hide">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex flex-col items-center space-y-1">
            <div className="w-16 h-16 rounded-full bg-gray-200 animate-pulse" />
            <div className="w-12 h-2 bg-gray-200 rounded animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className="flex space-x-4 px-4 py-4 overflow-x-auto scrollbar-hide bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
        <div className="flex flex-col items-center space-y-1.5 flex-shrink-0">
          <div className="relative">
            <motion.button 
              onClick={() => {
                hapticFeedback('medium');
                setIsCreateOpen(true);
              }}
              className="w-[68px] h-[68px] rounded-full bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 border-2 border-dashed border-gray-200 dark:border-gray-600 flex items-center justify-center overflow-hidden transition-all hover:border-[#e05841] hover:scale-105 active:scale-95"
              whileTap={{ scale: 0.95 }}
            >
              <img 
                src={appUser?.avatar || userProfile.avatar} 
                alt={appUser?.displayName || userProfile.displayName}
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-0 right-0 w-5 h-5 bg-[#e05841] rounded-full flex items-center justify-center border-2 border-white dark:border-gray-900">
                <Plus className="w-3 h-3 text-white" />
              </div>
            </motion.button>
          </div>
          <Link href="/profile" className="text-[11px] font-medium text-gray-500 dark:text-gray-400 hover:text-[#e05841]">Your Story</Link>
        </div>

        {storyGroups.map((group, idx) => {
          // Close amigos get RED ring, others get gradient/gray
          const isCloseAmigo = group.userId === 2 || group.userId === 3; // Demo: first few users are close amigos
          
          const getRingClass = () => {
            if (!group.hasUnviewed) {
              return "bg-gray-200 dark:bg-gray-700"; // Watched - gray ring
            }
            if (isCloseAmigo) {
              return "bg-[#e05841]"; // Close amigos - solid RED ring
            }
            return "bg-gradient-to-br from-[#e05841] via-[#ff6b4a] to-[#f2994a]"; // Unwatched - gradient ring
          };

          return (
            <button
              key={group.userId}
              onClick={() => openStory(idx)}
              className="flex flex-col items-center space-y-1.5 flex-shrink-0 group"
            >
              <div
                className={`w-[68px] h-[68px] rounded-full p-[3px] transition-transform group-hover:scale-105 group-active:scale-95 ${getRingClass()}`}
              >
                <img
                  src={group.avatar || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100"}
                  alt={group.username}
                  className="w-full h-full rounded-full object-cover border-[3px] border-white dark:border-gray-900"
                />
              </div>
              <div className="flex items-center gap-1">
                {isCloseAmigo && group.hasUnviewed && (
                  <Star className="w-2.5 h-2.5 text-[#e05841] fill-current" />
                )}
                <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300 truncate max-w-[60px] text-center">
                  {group.username}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <Dialog open={!!viewingStory} onOpenChange={() => setViewingStory(null)}>
        <DialogContent className="max-w-md w-full h-[90vh] p-0 bg-black overflow-hidden">
          {viewingStory && (
            <div className="relative w-full h-full flex flex-col">
              <div className="absolute top-0 left-0 right-0 z-20 p-4">
                <div className="flex space-x-1 mb-3">
                  {storyGroups[storyGroupIndex]?.stories.map((_, idx) => (
                    <div
                      key={idx}
                      className="h-[3px] flex-1 rounded-full bg-white/30 overflow-hidden"
                    >
                      <motion.div
                        className="h-full bg-white rounded-full"
                        initial={{ width: idx < storyIndex ? '100%' : '0%' }}
                        animate={{ 
                          width: idx < storyIndex ? '100%' : idx === storyIndex ? `${progress}%` : '0%' 
                        }}
                        transition={{ duration: 0.05, ease: 'linear' }}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <img
                      src={viewingStory.user.avatar || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100"}
                      alt={viewingStory.user.username}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                    <span className="text-white font-semibold text-sm">
                      {viewingStory.user.username}
                    </span>
                    <span className="text-white/60 text-xs">
                      {Math.floor((Date.now() - new Date(viewingStory.createdAt).getTime()) / 60000)}m
                    </span>
                  </div>
                  <button onClick={() => setViewingStory(null)} className="text-white">
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>

              <div
                className="absolute inset-0 flex items-center justify-center"
                onPointerDown={() => {
                  setIsPaused(true);
                  if (videoRef.current) videoRef.current.pause();
                }}
                onPointerUp={(e) => {
                  setIsPaused(false);
                  if (videoRef.current) videoRef.current.play();
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = e.clientX - rect.left;
                  if (x < rect.width / 3) prevStory();
                  else nextStory();
                }}
                onPointerCancel={() => {
                  setIsPaused(false);
                  if (videoRef.current) videoRef.current.play();
                }}
              >
                {viewingStory.mediaType === "video" ? (
                  <video
                    src={viewingStory.mediaUrl}
                    className="w-full h-full object-contain"
                    autoPlay
                    muted
                    playsInline
                    onEnded={nextStory}
                  />
                ) : (
                  <img
                    src={viewingStory.mediaUrl}
                    alt="Story"
                    className="w-full h-full object-contain"
                  />
                )}
              </div>

              {viewingStory.caption && (
                <div className="absolute bottom-24 left-0 right-0 px-4 z-20">
                  <p className="text-white text-sm bg-black/40 rounded-lg px-3 py-2">
                    {viewingStory.caption}
                  </p>
                </div>
              )}

              <div className="absolute bottom-0 left-0 right-0 z-20 p-4 bg-gradient-to-t from-black/60 to-transparent">
                <div className="flex items-center justify-between mb-3">
                  <button 
                    onClick={() => { setShowAnalytics(true); setIsPaused(true); }}
                    className="flex items-center space-x-2 hover:opacity-80"
                  >
                    <Eye className="w-4 h-4 text-white/60" />
                    <span className="text-white/60 text-xs">{viewingStory.viewCount} views</span>
                  </button>
                  {viewingStory.userId === currentUserId && (
                    <div className="flex items-center space-x-3">
                      <button 
                        onClick={() => { setShowHighlights(true); setIsPaused(true); }}
                        className="flex items-center space-x-1 text-white/60 hover:text-white"
                      >
                        <Bookmark className="w-4 h-4" />
                        <span className="text-xs">Highlight</span>
                      </button>
                      <button 
                        onClick={() => { setShowAnalytics(true); setIsPaused(true); }}
                        className="flex items-center space-x-1 text-white/60 hover:text-white"
                      >
                        <BarChart3 className="w-4 h-4" />
                        <span className="text-xs">Insights</span>
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <div className="flex space-x-2">
                    {["❤️", "😂", "😮", "😢", "👏", "🔥"].map((emoji) => (
                      <button
                        key={emoji}
                        onClick={() => sendReaction(emoji)}
                        className="text-2xl hover:scale-125 transition-transform"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                  <div className="flex-1 flex items-center space-x-2">
                    <Input
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendReply()}
                      placeholder="Reply to story..."
                      className="bg-white/20 border-white/30 text-white placeholder:text-white/50 text-sm"
                    />
                    <Button size="sm" variant="ghost" className="text-white" onClick={handleSendReply}>
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>

              <button
                onClick={prevStory}
                className="absolute left-2 top-1/2 -translate-y-1/2 z-20 text-white/60 hover:text-white"
              >
                <ChevronLeft className="w-8 h-8" />
              </button>
              <button
                onClick={nextStory}
                className="absolute right-2 top-1/2 -translate-y-1/2 z-20 text-white/60 hover:text-white"
              >
                <ChevronRight className="w-8 h-8" />
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <CreateStoryModal 
        isOpen={isCreateOpen} 
        onClose={() => setIsCreateOpen(false)} 
      />

      <Sheet open={showAnalytics} onOpenChange={(open) => { setShowAnalytics(open); if (!open) setIsPaused(false); }}>
        <SheetContent side="bottom" className="rounded-t-3xl h-[70vh]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Story Insights</h3>
            <button onClick={() => { setShowAnalytics(false); setIsPaused(false); }}>
              <X className="w-5 h-5" />
            </button>
          </div>
          
          {storyAnalytics ? (
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 text-center">
                  <Eye className="w-6 h-6 mx-auto mb-2 text-[#e05841]" />
                  <p className="text-2xl font-bold">{storyAnalytics.viewCount}</p>
                  <p className="text-xs text-gray-500">Views</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 text-center">
                  <Heart className="w-6 h-6 mx-auto mb-2 text-[#e05841]" />
                  <p className="text-2xl font-bold">{storyAnalytics.reactionCount}</p>
                  <p className="text-xs text-gray-500">Reactions</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 text-center">
                  <MessageCircle className="w-6 h-6 mx-auto mb-2 text-[#e05841]" />
                  <p className="text-2xl font-bold">{storyAnalytics.replyCount}</p>
                  <p className="text-xs text-gray-500">Replies</p>
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4" /> Viewers
                </h4>
                <ScrollArea className="h-[200px]">
                  <div className="space-y-2">
                    {storyAnalytics.views?.map((view: any, idx: number) => (
                      <div key={idx} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
                        <img 
                          src={view.user?.avatar || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100"} 
                          className="w-10 h-10 rounded-full object-cover"
                          alt=""
                        />
                        <div className="flex-1">
                          <p className="font-medium text-sm">{view.user?.username || 'Anonymous'}</p>
                          <p className="text-xs text-gray-500">
                            {new Date(view.viewedAt).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    ))}
                    {(!storyAnalytics.views || storyAnalytics.views.length === 0) && (
                      <p className="text-gray-500 text-center py-4">No views yet</p>
                    )}
                  </div>
                </ScrollArea>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">Loading insights...</p>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <Sheet open={showHighlights} onOpenChange={(open) => { setShowHighlights(open); if (!open) setIsPaused(false); }}>
        <SheetContent side="bottom" className="rounded-t-3xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Add to Highlight</h3>
            <button onClick={() => { setShowHighlights(false); setIsPaused(false); }}>
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="space-y-3">
            <button
              onClick={() => {
                const title = prompt('Highlight name:');
                if (title) createHighlightMutation.mutate(title);
              }}
              className="w-full flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-[#e05841] transition-colors"
            >
              <div className="w-14 h-14 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                <Plus className="w-6 h-6 text-gray-400" />
              </div>
              <span className="font-medium">New Highlight</span>
            </button>
            
            {userHighlights.map((highlight: any) => (
              <button
                key={highlight.id}
                onClick={() => addToHighlightMutation.mutate(highlight.id)}
                className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <img 
                  src={highlight.coverImageUrl || "https://images.unsplash.com/photo-1546171753-97d7676e4602?w=100"} 
                  className="w-14 h-14 rounded-full object-cover border-2 border-gray-200"
                  alt=""
                />
                <div className="text-left">
                  <p className="font-medium">{highlight.title}</p>
                  <p className="text-xs text-gray-500">{highlight.stories?.length || 0} stories</p>
                </div>
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}