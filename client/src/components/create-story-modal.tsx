import { useState, useRef } from "react";
import { X, Camera, Image, Video, Music2, MapPin, Type, Sparkles, Send, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";

interface CreateStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CreateStoryModal({ isOpen, onClose }: CreateStoryModalProps) {
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [caption, setCaption] = useState("");
  const [showTextOverlay, setShowTextOverlay] = useState(false);
  const [textOverlay, setTextOverlay] = useState("");
  const [selectedMusic, setSelectedMusic] = useState<string | null>(null);
  const [location, setLocation] = useState("");
  const [showMusicPicker, setShowMusicPicker] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const musicTracks = [
    { id: 1, name: "Cielito Lindo", artist: "Traditional", duration: "3:24" },
    { id: 2, name: "La Bamba", artist: "Ritchie Valens", duration: "2:14" },
    { id: 3, name: "Smooth", artist: "Santana", duration: "4:58" },
    { id: 4, name: "Despacito", artist: "Luis Fonsi", duration: "3:48" },
    { id: 5, name: "Bailando", artist: "Enrique Iglesias", duration: "4:03" },
  ];

  const createStoryMutation = useMutation({
    mutationFn: async () => {
      if (!mediaFile) throw new Error("No media selected");

      const base64Data = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(mediaFile);
      });

      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      const response = await fetch('/api/stories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 1,
          mediaUrl: base64Data,
          mediaType,
          caption: caption || textOverlay || undefined,
          location: location || undefined,
          musicTrack: selectedMusic || undefined,
          duration: mediaType === 'image' ? 5 : 15,
          expiresAt: expiresAt.toISOString(),
        }),
      });

      if (!response.ok) throw new Error('Failed to create story');
      return response.json();
    },
    onSuccess: () => {
      hapticSuccess();
      queryClient.invalidateQueries({ queryKey: ['/api/stories'] });
      toast({ title: "Story shared!", description: "Your story is now live for 24 hours." });
      handleClose();
    },
    onError: () => {
      toast({ title: "Failed to share story", variant: "destructive" });
    },
  });

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isVideo = file.type.startsWith('video/');
    
    if (isVideo) {
      const video = document.createElement('video');
      video.preload = 'metadata';
      const objectUrl = URL.createObjectURL(file);
      video.src = objectUrl;
      
      try {
        const isValidDuration = await new Promise<boolean>((resolve, reject) => {
          video.onloadedmetadata = () => {
            URL.revokeObjectURL(objectUrl);
            if (video.duration > 60) {
              resolve(false);
            } else {
              resolve(true);
            }
          };
          video.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error("Could not load video"));
          };
        });

        if (!isValidDuration) {
          toast({ 
            title: "Video too long", 
            description: "Story videos can be up to 60 seconds. Please trim your video.",
            variant: "destructive" 
          });
          return;
        }
      } catch {
        toast({ 
          title: "Invalid video", 
          description: "Could not process this video file.",
          variant: "destructive" 
        });
        return;
      }
    }
    
    setMediaType(isVideo ? 'video' : 'image');
    setMediaFile(file);
    setMediaPreview(URL.createObjectURL(file));
    hapticFeedback('light');
  };

  const handleClose = () => {
    setMediaFile(null);
    setMediaPreview(null);
    setCaption("");
    setTextOverlay("");
    setSelectedMusic(null);
    setLocation("");
    setShowTextOverlay(false);
    setShowMusicPicker(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black z-50 flex flex-col"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <button onClick={handleClose} className="text-white p-2">
            <X className="w-6 h-6" />
          </button>
          <h2 className="text-white font-semibold text-lg">New Story</h2>
          <button
            onClick={() => createStoryMutation.mutate()}
            disabled={!mediaFile || createStoryMutation.isPending}
            className="bg-[#e05841] text-white px-4 py-1.5 rounded-full font-medium text-sm disabled:opacity-50"
          >
            {createStoryMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              "Share"
            )}
          </button>
        </div>

        <div className="flex-1 flex items-center justify-center relative overflow-hidden">
          {mediaPreview ? (
            <div className="relative w-full h-full">
              {mediaType === 'video' ? (
                <video
                  src={mediaPreview}
                  className="w-full h-full object-contain"
                  controls
                  autoPlay
                  muted
                  loop
                />
              ) : (
                <img
                  src={mediaPreview}
                  alt="Story preview"
                  className="w-full h-full object-contain"
                />
              )}

              {textOverlay && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="bg-black/60 px-6 py-3 rounded-lg">
                    <p className="text-white text-xl font-bold text-center">{textOverlay}</p>
                  </div>
                </div>
              )}

              {selectedMusic && (
                <div className="absolute bottom-20 left-4 flex items-center gap-2 bg-black/60 px-3 py-2 rounded-full">
                  <Music2 className="w-4 h-4 text-white" />
                  <span className="text-white text-sm">{selectedMusic}</span>
                </div>
              )}

              {location && (
                <div className="absolute top-4 left-4 flex items-center gap-1 bg-black/60 px-3 py-1.5 rounded-full">
                  <MapPin className="w-3 h-3 text-white" />
                  <span className="text-white text-xs">{location}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center">
              <motion.button
                onClick={() => fileInputRef.current?.click()}
                className="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center mb-4 mx-auto"
                whileTap={{ scale: 0.95 }}
              >
                <Camera className="w-10 h-10 text-white" />
              </motion.button>
              <p className="text-white/60 text-sm">Tap to add photo or video</p>
              <div className="flex gap-4 mt-6 justify-center">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 text-white/80 hover:text-white"
                >
                  <Image className="w-5 h-5" />
                  <span className="text-sm">Photo</span>
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 text-white/80 hover:text-white"
                >
                  <Video className="w-5 h-5" />
                  <span className="text-sm">Video</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {mediaPreview && (
          <div className="border-t border-white/10 p-4 space-y-4 bg-black/80">
            <div className="flex gap-3 overflow-x-auto pb-2">
              <motion.button
                onClick={() => setShowTextOverlay(!showTextOverlay)}
                className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg ${showTextOverlay ? 'bg-[#e05841]' : 'bg-white/10'}`}
                whileTap={{ scale: 0.95 }}
              >
                <Type className="w-5 h-5 text-white" />
                <span className="text-white text-xs">Text</span>
              </motion.button>

              <motion.button
                onClick={() => setShowMusicPicker(!showMusicPicker)}
                className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg ${selectedMusic ? 'bg-[#e05841]' : 'bg-white/10'}`}
                whileTap={{ scale: 0.95 }}
              >
                <Music2 className="w-5 h-5 text-white" />
                <span className="text-white text-xs">Music</span>
              </motion.button>

              <motion.button
                onClick={() => {
                  const loc = prompt("Enter location:");
                  if (loc) setLocation(loc);
                }}
                className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg ${location ? 'bg-[#e05841]' : 'bg-white/10'}`}
                whileTap={{ scale: 0.95 }}
              >
                <MapPin className="w-5 h-5 text-white" />
                <span className="text-white text-xs">Location</span>
              </motion.button>

              <motion.button
                className="flex flex-col items-center gap-1 px-4 py-2 rounded-lg bg-white/10"
                whileTap={{ scale: 0.95 }}
              >
                <Sparkles className="w-5 h-5 text-white" />
                <span className="text-white text-xs">Effects</span>
              </motion.button>
            </div>

            {showTextOverlay && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <input
                  type="text"
                  value={textOverlay}
                  onChange={(e) => setTextOverlay(e.target.value)}
                  placeholder="Add text overlay..."
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder:text-white/40"
                  maxLength={100}
                />
              </motion.div>
            )}

            {showMusicPicker && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-2 max-h-40 overflow-y-auto"
              >
                <p className="text-white/60 text-xs uppercase tracking-wide">Popular Tracks</p>
                {musicTracks.map((track) => (
                  <button
                    key={track.id}
                    onClick={() => {
                      setSelectedMusic(`${track.name} - ${track.artist}`);
                      setShowMusicPicker(false);
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-lg ${
                      selectedMusic === `${track.name} - ${track.artist}` ? 'bg-[#e05841]' : 'bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Music2 className="w-4 h-4 text-white" />
                      <div className="text-left">
                        <p className="text-white text-sm font-medium">{track.name}</p>
                        <p className="text-white/60 text-xs">{track.artist}</p>
                      </div>
                    </div>
                    <span className="text-white/40 text-xs">{track.duration}</span>
                  </button>
                ))}
              </motion.div>
            )}

            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Add a caption..."
              className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder:text-white/40"
              maxLength={200}
            />
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleFileSelect}
          className="hidden"
        />
      </motion.div>
    </AnimatePresence>
  );
}
