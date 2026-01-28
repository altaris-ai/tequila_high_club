import { useState, useRef, useEffect } from "react";
import { X, Camera, Image, Video, Music2, MapPin, Type, Sparkles, Loader2, BarChart2, HelpCircle, Clock, Users, Star, ChevronLeft, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { createPortal } from "react-dom";

interface CreateStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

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

const galleryImages = [
  "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=400&h=700&fit=crop",
  "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400&h=700&fit=crop",
  "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=400&h=700&fit=crop",
  "https://images.unsplash.com/photo-1560024802-8fdf77caec43?w=400&h=700&fit=crop",
  "https://images.unsplash.com/photo-1516594798947-e65505dbb29d?w=400&h=700&fit=crop",
  "https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400&h=700&fit=crop",
  "https://images.unsplash.com/photo-1609951651556-5334e2706168?w=400&h=700&fit=crop",
  "https://images.unsplash.com/photo-1587620962725-abab7fe55159?w=400&h=700&fit=crop",
  "https://images.unsplash.com/photo-1516594915307-8fa0b64f0ec2?w=400&h=700&fit=crop",
  "https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=400&h=700&fit=crop",
  "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&h=700&fit=crop",
  "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=400&h=700&fit=crop",
];

export default function CreateStoryModal({ isOpen, onClose }: CreateStoryModalProps) {
  const [step, setStep] = useState<'gallery' | 'edit'>('gallery');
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

      if (!response.ok) {
        const errorData = await response.text();
        console.error('Story creation failed:', errorData);
        throw new Error('Failed to create story');
      }
      return response.json();
    },
    onSuccess: () => {
      hapticSuccess();
      queryClient.invalidateQueries({ queryKey: ['/api/stories'] });
      toast({ title: "Story shared!", description: "Your story is now live for 24 hours." });
      handleClose();
    },
    onError: (error) => {
      console.error('Story error:', error);
      toast({ title: "Failed to share story", variant: "destructive" });
    },
  });

  const handleSelectImage = async (imgUrl: string) => {
    try {
      const response = await fetch(imgUrl);
      const blob = await response.blob();
      const file = new File([blob], `story-${Date.now()}.jpg`, { type: 'image/jpeg' });
      setMediaFile(file);
      setMediaType('image');
      setMediaPreview(imgUrl);
      setStep('edit');
      hapticFeedback('light');
    } catch (error) {
      console.error('Failed to load image:', error);
      toast({ title: "Failed to load image", variant: "destructive" });
    }
  };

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
            resolve(video.duration <= 60);
          };
          video.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error("Could not load video"));
          };
        });

        if (!isValidDuration) {
          toast({ 
            title: "Video too long", 
            description: "Story videos can be up to 60 seconds.",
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
    setStep('edit');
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
    setShowStickerPicker(false);
    setPollSticker(null);
    setQuestionSticker(null);
    setCountdownSticker(null);
    setIsCloseFriends(false);
    setStep('gallery');
    onClose();
  };

  const handleBack = () => {
    if (mediaPreview && mediaPreview.startsWith('blob:')) {
      URL.revokeObjectURL(mediaPreview);
    }
    setMediaFile(null);
    setMediaPreview(null);
    setStep('gallery');
  };

  useEffect(() => {
    return () => {
      if (mediaPreview && mediaPreview.startsWith('blob:')) {
        URL.revokeObjectURL(mediaPreview);
      }
    };
  }, [mediaPreview]);

  if (!isOpen) return null;

  const modalContent = (
    <div 
      className="fixed inset-0 z-[9999] bg-black flex flex-col"
      style={{ height: '100dvh' }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={handleFileSelect}
      />

      {step === 'gallery' ? (
        <>
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0">
            <button onClick={handleClose} className="text-white p-2 -ml-2">
              <X className="w-6 h-6" />
            </button>
            <h2 className="text-white font-semibold text-lg">New Story</h2>
            <div className="w-10" />
          </div>

          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0">
            <button className="flex items-center gap-2 text-white">
              <span className="font-medium">Recents</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 text-white bg-white/10 px-3 py-1.5 rounded-lg"
            >
              <Camera className="w-4 h-4" />
              <span className="text-sm font-medium">Camera</span>
            </button>
          </div>

          <div 
            className="flex-1 overflow-y-auto"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            <div className="grid grid-cols-3 gap-0.5 p-0.5">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="aspect-[9/16] bg-[#1a1a1a] flex items-center justify-center border border-white/10"
              >
                <div className="flex flex-col items-center gap-2">
                  <Camera className="w-8 h-8 text-white/60" />
                  <span className="text-white/60 text-xs">Camera</span>
                </div>
              </button>
              
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSelectImage(imgUrl)}
                  className="aspect-[9/16] overflow-hidden relative"
                >
                  <img 
                    src={imgUrl} 
                    alt="" 
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="px-4 py-3 border-t border-white/10 flex items-center justify-center gap-8 shrink-0">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 text-white/70"
            >
              <Image className="w-5 h-5" />
              <span className="text-sm">Photo</span>
            </button>
            <button
              onClick={() => {
                if (fileInputRef.current) {
                  fileInputRef.current.accept = 'video/*';
                  fileInputRef.current.click();
                  fileInputRef.current.accept = 'image/*,video/*';
                }
              }}
              className="flex items-center gap-2 text-white/70"
            >
              <Video className="w-5 h-5" />
              <span className="text-sm">Video</span>
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between px-4 py-3 shrink-0">
            <button onClick={handleBack} className="text-white p-2 -ml-2">
              <ChevronLeft className="w-6 h-6" />
            </button>
            <div className="flex-1" />
            <div className="flex items-center gap-3">
              <button 
                className="text-white text-sm font-medium"
                onClick={() => setShowTextOverlay(!showTextOverlay)}
              >
                Text <span className="opacity-60">Aa</span>
              </button>
              <button 
                className="text-white text-sm font-medium"
                onClick={() => setShowStickerPicker(!showStickerPicker)}
              >
                Stickers
              </button>
              <button 
                className="text-white text-sm font-medium"
                onClick={() => setShowMusicPicker(!showMusicPicker)}
              >
                Audio
              </button>
            </div>
          </div>

          <div className="flex-1 relative overflow-hidden">
            {mediaPreview && (
              <>
                {mediaType === 'video' ? (
                  <video
                    src={mediaPreview}
                    className="w-full h-full object-contain"
                    autoPlay
                    muted
                    loop
                    playsInline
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
                  <div className="absolute bottom-4 left-4 flex items-center gap-2 bg-black/60 px-3 py-2 rounded-full">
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
                    className="absolute top-1/3 left-1/2 -translate-x-1/2 bg-white rounded-2xl p-4 w-[260px] shadow-xl"
                  >
                    <p className="font-semibold text-center mb-3 text-black">{pollSticker.question}</p>
                    <div className="space-y-2">
                      <div className="bg-gradient-to-r from-[#e05841] to-[#f06841] text-white rounded-full py-2 px-4 text-center font-medium">
                        {pollSticker.option1}
                      </div>
                      <div className="bg-gray-100 rounded-full py-2 px-4 text-center font-medium text-black">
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
                    className="absolute top-1/3 left-1/2 -translate-x-1/2 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl p-4 w-[260px] shadow-xl"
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
                    className="absolute top-1/3 left-1/2 -translate-x-1/2 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl p-4 w-[180px] shadow-xl text-center"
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
              </>
            )}
          </div>

          {showTextOverlay && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute bottom-32 left-4 right-4"
            >
              <input
                type="text"
                value={textOverlay}
                onChange={(e) => setTextOverlay(e.target.value)}
                placeholder="Add text..."
                className="w-full bg-black/70 border border-white/30 rounded-xl px-4 py-3 text-white placeholder:text-white/50"
                autoFocus
              />
            </motion.div>
          )}

          {showMusicPicker && (
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute bottom-0 left-0 right-0 bg-[#1a1a1a] rounded-t-2xl p-4 max-h-[50%] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-white font-semibold">Add Music</h3>
                <button onClick={() => setShowMusicPicker(false)} className="text-white/60">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-2">
                {musicTracks.map((track) => (
                  <button
                    key={track.id}
                    onClick={() => {
                      setSelectedMusic(`${track.name} - ${track.artist}`);
                      setShowMusicPicker(false);
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-lg ${
                      selectedMusic?.includes(track.name) ? 'bg-[#e05841]' : 'bg-white/10'
                    }`}
                  >
                    <div className="text-left">
                      <p className="text-white font-medium">{track.name}</p>
                      <p className="text-white/60 text-sm">{track.artist}</p>
                    </div>
                    <span className="text-white/60 text-sm">{track.duration}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {showStickerPicker && (
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute bottom-0 left-0 right-0 bg-[#1a1a1a] rounded-t-2xl p-4"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-white font-semibold">Add Sticker</h3>
                <button onClick={() => setShowStickerPicker(false)} className="text-white/60">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-3">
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
                    const promptText = window.prompt('Ask me anything:') || 'Ask me anything';
                    setQuestionSticker({ prompt: promptText });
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
                    const loc = prompt('Enter location:');
                    if (loc) setLocation(loc);
                    setShowStickerPicker(false);
                  }}
                  className="flex flex-col items-center gap-2 p-3 bg-white/10 rounded-xl"
                >
                  <MapPin className="w-6 h-6 text-white" />
                  <span className="text-white text-xs">Location</span>
                </button>
              </div>
            </motion.div>
          )}

          <div className="px-4 py-4 border-t border-white/10 shrink-0">
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Add a caption..."
                className="flex-1 bg-transparent text-white placeholder:text-white/50 outline-none"
              />
            </div>
            <div className="flex items-center justify-between mt-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsCloseFriends(!isCloseFriends)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                    isCloseFriends ? 'bg-green-500' : 'bg-white/10'
                  }`}
                >
                  <Star className={`w-4 h-4 ${isCloseFriends ? 'fill-white' : ''} text-white`} />
                  <span className="text-white text-sm">Close Friends</span>
                </button>
              </div>
              <button
                onClick={() => createStoryMutation.mutate()}
                disabled={!mediaFile || createStoryMutation.isPending}
                className="bg-[#e05841] text-white px-6 py-2.5 rounded-full font-medium flex items-center gap-2 disabled:opacity-50"
              >
                {createStoryMutation.isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <span>Share</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );

  return createPortal(modalContent, document.body);
}
