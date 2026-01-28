import { useState, useRef, useEffect } from "react";
import { X, Camera, Image, Video, Music2, MapPin, Type, Sparkles, Send, Loader2, BarChart2, HelpCircle, Clock, Users, Star, Hash } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface CreateStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type StickerType = 'poll' | 'question' | 'countdown' | 'mention' | null;

interface PollSticker {
  question: string;
  option1: string;
  option2: string;
}

interface QuestionSticker {
  prompt: string;
}

interface CountdownSticker {
  title: string;
  endTime: string;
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
  const [showStickerPicker, setShowStickerPicker] = useState(false);
  const [activeSticker, setActiveSticker] = useState<StickerType>(null);
  const [pollSticker, setPollSticker] = useState<PollSticker | null>(null);
  const [questionSticker, setQuestionSticker] = useState<QuestionSticker | null>(null);
  const [countdownSticker, setCountdownSticker] = useState<CountdownSticker | null>(null);
  const [isCloseFriends, setIsCloseFriends] = useState(false);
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
    if (mediaPreview && mediaPreview.startsWith('blob:')) {
      URL.revokeObjectURL(mediaPreview);
    }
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

  useEffect(() => {
    return () => {
      if (mediaPreview && mediaPreview.startsWith('blob:')) {
        URL.revokeObjectURL(mediaPreview);
      }
    };
  }, [mediaPreview]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
      document.body.style.top = `-${window.scrollY}px`;
    } else {
      const scrollY = document.body.style.top;
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
      document.body.style.top = '';
      window.scrollTo(0, parseInt(scrollY || '0') * -1);
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
      document.body.style.top = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black z-50 flex flex-col overscroll-contain"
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

              {pollSticker && (
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute top-1/3 left-1/2 -translate-x-1/2 bg-white rounded-2xl p-4 w-[280px] shadow-xl"
                >
                  <p className="font-semibold text-center mb-3">{pollSticker.question}</p>
                  <div className="space-y-2">
                    <div className="bg-gradient-to-r from-[#e05841] to-[#f06841] text-white rounded-full py-2 px-4 text-center font-medium">
                      {pollSticker.option1}
                    </div>
                    <div className="bg-gray-100 rounded-full py-2 px-4 text-center font-medium">
                      {pollSticker.option2}
                    </div>
                  </div>
                  <button 
                    onClick={() => setPollSticker(null)}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-black rounded-full flex items-center justify-center"
                  >
                    <X className="w-3 h-3 text-white" />
                  </button>
                </motion.div>
              )}

              {questionSticker && (
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute top-1/3 left-1/2 -translate-x-1/2 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl p-4 w-[280px] shadow-xl"
                >
                  <p className="text-white font-medium text-center mb-2">{questionSticker.prompt}</p>
                  <div className="bg-white/20 rounded-xl py-3 px-4 text-white/60 text-center text-sm">
                    Tap to answer...
                  </div>
                  <button 
                    onClick={() => setQuestionSticker(null)}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-black rounded-full flex items-center justify-center"
                  >
                    <X className="w-3 h-3 text-white" />
                  </button>
                </motion.div>
              )}

              {countdownSticker && (
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute top-1/3 left-1/2 -translate-x-1/2 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl p-4 w-[200px] shadow-xl text-center"
                >
                  <Clock className="w-8 h-8 text-white mx-auto mb-2" />
                  <p className="text-white font-bold">{countdownSticker.title}</p>
                  <p className="text-white/80 text-sm mt-1">
                    {new Date(countdownSticker.endTime).toLocaleDateString()}
                  </p>
                  <button 
                    onClick={() => setCountdownSticker(null)}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-black rounded-full flex items-center justify-center"
                  >
                    <X className="w-3 h-3 text-white" />
                  </button>
                </motion.div>
              )}

              {isCloseFriends && (
                <div className="absolute top-4 right-4 flex items-center gap-1 bg-green-500 px-3 py-1.5 rounded-full">
                  <Star className="w-3 h-3 text-white fill-white" />
                  <span className="text-white text-xs font-medium">Close Friends</span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="text-white font-medium">Recents</span>
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
                <button className="flex items-center gap-2 text-white bg-white/10 px-3 py-1.5 rounded-lg">
                  <div className="w-4 h-4 border-2 border-white rounded" />
                  <span className="text-sm font-medium">Select</span>
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-1 overscroll-contain">
                <div className="grid grid-cols-3 gap-1">
                  <motion.button
                    onClick={() => {
                      const input = document.createElement('input');
                      input.type = 'file';
                      input.accept = 'image/*,video/*';
                      input.capture = 'environment';
                      input.onchange = (e) => {
                        const file = (e.target as HTMLInputElement).files?.[0];
                        if (file) {
                          const isVideo = file.type.startsWith('video/');
                          setMediaType(isVideo ? 'video' : 'image');
                          setMediaFile(file);
                          setMediaPreview(URL.createObjectURL(file));
                          hapticFeedback('light');
                        }
                      };
                      input.click();
                    }}
                    className="aspect-[9/16] bg-[#1a1a1a] flex items-center justify-center border border-white/10 rounded-sm"
                    whileTap={{ scale: 0.95 }}
                  >
                    <Camera className="w-10 h-10 text-white/70" />
                  </motion.button>
                  
                  {[
                    "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=180&h=320&fit=crop",
                    "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=180&h=320&fit=crop",
                    "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=180&h=320&fit=crop",
                    "https://images.unsplash.com/photo-1560024802-8fdf77caec43?w=180&h=320&fit=crop",
                    "https://images.unsplash.com/photo-1516594798947-e65505dbb29d?w=180&h=320&fit=crop",
                    "https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=180&h=320&fit=crop",
                    "https://images.unsplash.com/photo-1609951651556-5334e2706168?w=180&h=320&fit=crop",
                    "https://images.unsplash.com/photo-1587620962725-abab7fe55159?w=180&h=320&fit=crop",
                  ].map((imgUrl, idx) => (
                    <motion.button
                      key={idx}
                      onClick={() => {
                        fetch(imgUrl)
                          .then(res => res.blob())
                          .then(blob => {
                            const file = new File([blob], `gallery-${idx}.jpg`, { type: 'image/jpeg' });
                            setMediaFile(file);
                            setMediaType('image');
                            setMediaPreview(imgUrl);
                            hapticFeedback('light');
                          });
                      }}
                      className="aspect-[9/16] overflow-hidden rounded-sm"
                      whileTap={{ scale: 0.95 }}
                    >
                      <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                    </motion.button>
                  ))}
                </div>
              </div>
              
              <div className="px-4 py-3 border-t border-white/10 flex items-center justify-center gap-8">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 text-white/70 hover:text-white transition-colors"
                >
                  <Image className="w-5 h-5" />
                  <span className="text-sm">Photo</span>
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 text-white/70 hover:text-white transition-colors"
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
                onClick={() => setShowStickerPicker(!showStickerPicker)}
                className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg ${showStickerPicker ? 'bg-[#e05841]' : 'bg-white/10'}`}
                whileTap={{ scale: 0.95 }}
              >
                <Sparkles className="w-5 h-5 text-white" />
                <span className="text-white text-xs">Stickers</span>
              </motion.button>

              <motion.button
                onClick={() => setIsCloseFriends(!isCloseFriends)}
                className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg ${isCloseFriends ? 'bg-green-500' : 'bg-white/10'}`}
                whileTap={{ scale: 0.95 }}
              >
                <Star className={`w-5 h-5 ${isCloseFriends ? 'text-white fill-white' : 'text-white'}`} />
                <span className="text-white text-xs">Close</span>
              </motion.button>
            </div>

            {showStickerPicker && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-4 gap-3"
              >
                <button
                  onClick={() => {
                    const question = prompt('Poll question:');
                    const option1 = prompt('Option 1:');
                    const option2 = prompt('Option 2:');
                    if (question && option1 && option2) {
                      setPollSticker({ question, option1, option2 });
                      setShowStickerPicker(false);
                    }
                  }}
                  className="flex flex-col items-center gap-2 p-3 bg-white/10 rounded-xl"
                >
                  <BarChart2 className="w-6 h-6 text-white" />
                  <span className="text-white text-xs">Poll</span>
                </button>
                <button
                  onClick={() => {
                    const prompt = window.prompt('Ask me anything:') || 'Ask me anything';
                    setQuestionSticker({ prompt });
                    setShowStickerPicker(false);
                  }}
                  className="flex flex-col items-center gap-2 p-3 bg-white/10 rounded-xl"
                >
                  <HelpCircle className="w-6 h-6 text-white" />
                  <span className="text-white text-xs">Question</span>
                </button>
                <button
                  onClick={() => {
                    const title = prompt('Countdown title:');
                    const date = prompt('End date (YYYY-MM-DD):');
                    if (title && date) {
                      setCountdownSticker({ title, endTime: date });
                      setShowStickerPicker(false);
                    }
                  }}
                  className="flex flex-col items-center gap-2 p-3 bg-white/10 rounded-xl"
                >
                  <Clock className="w-6 h-6 text-white" />
                  <span className="text-white text-xs">Countdown</span>
                </button>
                <button
                  onClick={() => {
                    toast({ title: "Mention feature", description: "Tag friends in your story" });
                  }}
                  className="flex flex-col items-center gap-2 p-3 bg-white/10 rounded-xl"
                >
                  <Users className="w-6 h-6 text-white" />
                  <span className="text-white text-xs">Mention</span>
                </button>
              </motion.div>
            )}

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
