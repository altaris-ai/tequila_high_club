import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Image, Palette, Type, Loader2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { hapticSuccess } from "@/lib/haptics";
import { useToast } from "@/hooks/use-toast";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useAppUser } from "@/hooks/use-app-user";

interface ShareToStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  postId: number;
  postImage?: string;
  postContent?: string;
  postUsername?: string;
}

const backgroundColors = [
  "linear-gradient(135deg, #e05841 0%, #c9483b 100%)",
  "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
  "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)",
  "linear-gradient(135deg, #fc4a1a 0%, #f7b733 100%)",
  "linear-gradient(135deg, #232526 0%, #414345 100%)",
  "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)",
];

export function ShareToStoryModal({
  isOpen,
  onClose,
  postId,
  postImage,
  postContent,
  postUsername,
}: ShareToStoryModalProps) {
  const [selectedBackground, setSelectedBackground] = useState(0);
  const [caption, setCaption] = useState("");
  const [showCaption, setShowCaption] = useState(true);
  const { toast } = useToast();
  const { userId } = useAppUser();

  const createStoryMutation = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("Not logged in");
      if (postId <= 0) throw new Error("Invalid post ID");
      const res = await apiRequest("POST", "/api/stories", {
        userId,
        mediaUrl: postImage || "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400&h=600&fit=crop",
        mediaType: "image",
        caption: caption || `Reposted from @${postUsername || 'user'}`,
        duration: 5,
        background: backgroundColors[selectedBackground],
        sharedPostId: postId,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stories"] });
      hapticSuccess();
      toast({
        title: "Shared to your story!",
        description: "Your friends can now see this post in your story.",
      });
      onClose();
    },
    onError: () => {
      toast({
        title: "Failed to share",
        description: "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleShare = () => {
    createStoryMutation.mutate();
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="bottom" className="h-[90vh] rounded-t-3xl p-0 bg-gray-900">
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
            <button onClick={onClose} className="text-gray-400">
              Cancel
            </button>
            <h2 className="text-lg font-semibold text-white">Share to Story</h2>
            <button
              onClick={handleShare}
              disabled={createStoryMutation.isPending}
              className="text-[#e05841] font-semibold disabled:opacity-50"
            >
              {createStoryMutation.isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                "Share"
              )}
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center p-4">
            <motion.div
              className="relative w-full max-w-xs aspect-[9/16] rounded-2xl overflow-hidden shadow-2xl"
              style={{ background: backgroundColors[selectedBackground] }}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
            >
              <div className="absolute inset-0 flex items-center justify-center p-6">
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 w-full">
                  {postImage && (
                    <img
                      src={postImage}
                      alt="Shared post"
                      className="w-full h-40 object-cover rounded-lg mb-3"
                    />
                  )}
                  {showCaption && postContent && (
                    <p className="text-white text-sm line-clamp-3 mb-2">
                      "{postContent}"
                    </p>
                  )}
                  <p className="text-white/70 text-xs">
                    @{postUsername}
                  </p>
                </div>
              </div>
              
              {caption && (
                <div className="absolute bottom-16 left-4 right-4">
                  <p className="text-white text-center text-sm bg-black/30 backdrop-blur-sm rounded-lg py-2 px-3">
                    {caption}
                  </p>
                </div>
              )}
            </motion.div>
          </div>

          <div className="px-4 pb-6 space-y-4">
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Add a caption..."
              className="w-full bg-gray-800 rounded-full px-4 py-3 text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#e05841]/50"
            />
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowCaption(!showCaption)}
                  className={`p-2 rounded-full ${showCaption ? 'bg-[#e05841]' : 'bg-gray-700'}`}
                >
                  <Type className="w-5 h-5 text-white" />
                </button>
              </div>
              
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-gray-400" />
                <div className="flex gap-2">
                  {backgroundColors.map((bg, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedBackground(index)}
                      className={`w-8 h-8 rounded-full border-2 transition-all ${
                        selectedBackground === index
                          ? "border-white scale-110"
                          : "border-transparent"
                      }`}
                      style={{ background: bg }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
