import { useState, useRef, useEffect } from "react";
import { X, Camera, Image, Video, Music2, MapPin, Type, Loader2, ChevronLeft, ArrowRight, Smile, BarChart2, MessageCircleQuestion, Clock, Hash, AtSign, Thermometer, Gift, Check, ChevronDown, Play, Pause, Search } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { createPortal } from "react-dom";

interface CreateStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface PollData {
  question: string;
  options: string[];
}

interface QuestionData {
  prompt: string;
}

interface CountdownData {
  title: string;
  endDate: Date;
}

interface MusicTrack {
  id: number;
  name: string;
  artist: string;
  duration: string;
  cover: string;
}

type ActiveSheet = 'none' | 'text' | 'stickers' | 'music' | 'poll' | 'question' | 'countdown' | 'location' | 'mention' | 'gif';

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

const musicTracks: MusicTrack[] = [
  { id: 1, name: "Cielito Lindo", artist: "Traditional Mexican", duration: "3:24", cover: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=80&h=80&fit=crop" },
  { id: 2, name: "La Bamba", artist: "Ritchie Valens", duration: "2:14", cover: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=80&h=80&fit=crop" },
  { id: 3, name: "Despacito", artist: "Luis Fonsi", duration: "3:48", cover: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=80&h=80&fit=crop" },
  { id: 4, name: "Bailando", artist: "Enrique Iglesias", duration: "4:03", cover: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=80&h=80&fit=crop" },
  { id: 5, name: "Vivir Mi Vida", artist: "Marc Anthony", duration: "4:12", cover: "https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=80&h=80&fit=crop" },
  { id: 6, name: "Suavemente", artist: "Elvis Crespo", duration: "3:56", cover: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=80&h=80&fit=crop" },
];

const stickerCategories = [
  { id: 'interactive', name: 'Interactive', icon: BarChart2 },
  { id: 'trending', name: 'Trending', icon: Hash },
  { id: 'mood', name: 'Mood', icon: Smile },
  { id: 'food', name: 'Food & Drink', icon: Gift },
];

export default function CreateStoryModal({ isOpen, onClose }: CreateStoryModalProps) {
  const [step, setStep] = useState<'gallery' | 'edit'>('gallery');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>('none');
  
  const [textOverlay, setTextOverlay] = useState("");
  const [textStyle, setTextStyle] = useState<'classic' | 'modern' | 'neon' | 'typewriter'>('classic');
  const [textColor, setTextColor] = useState("#ffffff");
  
  const [selectedMusic, setSelectedMusic] = useState<MusicTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  
  const [location, setLocation] = useState("");
  const [locationSearch, setLocationSearch] = useState("");
  
  const [pollData, setPollData] = useState<PollData | null>(null);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOption1, setPollOption1] = useState("");
  const [pollOption2, setPollOption2] = useState("");
  
  const [questionData, setQuestionData] = useState<QuestionData | null>(null);
  const [questionPrompt, setQuestionPrompt] = useState("Ask me anything");
  
  const [countdownData, setCountdownData] = useState<CountdownData | null>(null);
  const [countdownTitle, setCountdownTitle] = useState("");
  const [countdownDate, setCountdownDate] = useState("");
  
  const [mentionSearch, setMentionSearch] = useState("");
  const [mentions, setMentions] = useState<string[]>([]);
  
  const [isCloseFriends, setIsCloseFriends] = useState(false);
  const [caption, setCaption] = useState("");
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const textColors = ['#ffffff', '#000000', '#e05841', '#f59e0b', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899'];
  
  const suggestedLocations = [
    { name: "Mexico City, Mexico", icon: "🇲🇽" },
    { name: "Jalisco, Mexico", icon: "🌵" },
    { name: "Tequila, Jalisco", icon: "🥃" },
    { name: "Los Angeles, CA", icon: "🌴" },
    { name: "Miami, FL", icon: "🌊" },
  ];

  const suggestedMentions = [
    { username: "tequila_lover", name: "Maria Garcia", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=40&h=40&fit=crop" },
    { username: "agave_master", name: "Carlos Rodriguez", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40&h=40&fit=crop" },
    { username: "mezcal_queen", name: "Sofia Martinez", avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=40&h=40&fit=crop" },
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
          musicTrack: selectedMusic?.name || undefined,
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
    } catch {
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
          toast({ title: "Video too long", description: "Max 60 seconds", variant: "destructive" });
          return;
        }
      } catch {
        toast({ title: "Invalid video", variant: "destructive" });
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
    if (mediaPreview?.startsWith('blob:')) URL.revokeObjectURL(mediaPreview);
    setMediaFile(null);
    setMediaPreview(null);
    setTextOverlay("");
    setSelectedMusic(null);
    setLocation("");
    setPollData(null);
    setQuestionData(null);
    setCountdownData(null);
    setMentions([]);
    setIsCloseFriends(false);
    setCaption("");
    setStep('gallery');
    setActiveSheet('none');
    onClose();
  };

  const handleBack = () => {
    if (mediaPreview?.startsWith('blob:')) URL.revokeObjectURL(mediaPreview);
    setMediaFile(null);
    setMediaPreview(null);
    setStep('gallery');
  };

  const closeSheet = () => setActiveSheet('none');

  const addPoll = () => {
    if (pollQuestion && pollOption1 && pollOption2) {
      setPollData({ question: pollQuestion, options: [pollOption1, pollOption2] });
      setPollQuestion("");
      setPollOption1("");
      setPollOption2("");
      closeSheet();
      hapticFeedback('medium');
    }
  };

  const addQuestion = () => {
    if (questionPrompt) {
      setQuestionData({ prompt: questionPrompt });
      setQuestionPrompt("Ask me anything");
      closeSheet();
      hapticFeedback('medium');
    }
  };

  const addCountdown = () => {
    if (countdownTitle && countdownDate) {
      setCountdownData({ title: countdownTitle, endDate: new Date(countdownDate) });
      setCountdownTitle("");
      setCountdownDate("");
      closeSheet();
      hapticFeedback('medium');
    }
  };

  useEffect(() => {
    return () => {
      if (mediaPreview?.startsWith('blob:')) URL.revokeObjectURL(mediaPreview);
    };
  }, [mediaPreview]);

  if (!isOpen) return null;

  const BottomSheet = ({ children, title, onClose: sheetClose }: { children: React.ReactNode; title: string; onClose: () => void }) => (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      className="absolute bottom-0 left-0 right-0 bg-[#1c1c1e] rounded-t-3xl z-50 max-h-[85%] flex flex-col"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
        <div className="w-8" />
        <h3 className="text-white font-semibold text-lg">{title}</h3>
        <button onClick={sheetClose} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
          <X className="w-4 h-4 text-white" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">{children}</div>
    </motion.div>
  );

  const modalContent = (
    <div className="fixed inset-0 z-[9999] bg-black flex flex-col" style={{ height: '100dvh' }}>
      <input ref={fileInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleFileSelect} />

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
              <ChevronDown className="w-4 h-4" />
            </button>
            <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 text-white bg-white/10 px-3 py-1.5 rounded-lg">
              <Camera className="w-4 h-4" />
              <span className="text-sm font-medium">Camera</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
            <div className="grid grid-cols-3 gap-0.5 p-0.5">
              <button onClick={() => fileInputRef.current?.click()} className="aspect-[9/16] bg-[#1a1a1a] flex items-center justify-center border border-white/10">
                <div className="flex flex-col items-center gap-2">
                  <Camera className="w-8 h-8 text-white/60" />
                  <span className="text-white/60 text-xs">Camera</span>
                </div>
              </button>
              {galleryImages.map((imgUrl, idx) => (
                <button key={idx} onClick={() => handleSelectImage(imgUrl)} className="aspect-[9/16] overflow-hidden relative">
                  <img src={imgUrl} alt="" className="w-full h-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          </div>

          <div className="px-4 py-3 border-t border-white/10 flex items-center justify-center gap-8 shrink-0">
            <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 text-white/70">
              <Image className="w-5 h-5" />
              <span className="text-sm">Photo</span>
            </button>
            <button onClick={() => { if (fileInputRef.current) { fileInputRef.current.accept = 'video/*'; fileInputRef.current.click(); fileInputRef.current.accept = 'image/*,video/*'; } }} className="flex items-center gap-2 text-white/70">
              <Video className="w-5 h-5" />
              <span className="text-sm">Video</span>
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between px-4 py-3 shrink-0 relative z-10">
            <button onClick={handleBack} className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
              <ChevronLeft className="w-6 h-6 text-white" />
            </button>
            <div className="flex items-center gap-1">
              {[
                { icon: Type, label: 'Text', sheet: 'text' as ActiveSheet },
                { icon: Smile, label: 'Stickers', sheet: 'stickers' as ActiveSheet },
                { icon: Music2, label: 'Music', sheet: 'music' as ActiveSheet },
              ].map(({ icon: Icon, label, sheet }) => (
                <button
                  key={sheet}
                  onClick={() => setActiveSheet(sheet)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-full transition-all ${
                    activeSheet === sheet ? 'bg-white text-black' : 'bg-black/40 backdrop-blur-sm text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-sm font-medium">{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 relative overflow-hidden">
            {mediaPreview && (
              <div className="absolute inset-0">
                {mediaType === 'video' ? (
                  <video src={mediaPreview} className="w-full h-full object-cover" autoPlay muted loop playsInline />
                ) : (
                  <img src={mediaPreview} alt="Story preview" className="w-full h-full object-cover" />
                )}
                
                <div className="absolute inset-0 pointer-events-none">
                  {textOverlay && (
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                    >
                      <div className={`px-6 py-3 rounded-lg ${
                        textStyle === 'classic' ? 'bg-black/60' :
                        textStyle === 'modern' ? 'bg-gradient-to-r from-purple-500 to-pink-500' :
                        textStyle === 'neon' ? 'bg-transparent' :
                        'bg-white'
                      }`}>
                        <p className={`text-xl font-bold text-center ${
                          textStyle === 'neon' ? 'text-[#00ff00] drop-shadow-[0_0_10px_#00ff00]' :
                          textStyle === 'typewriter' ? 'text-black font-mono' :
                          'text-white'
                        }`} style={textStyle === 'classic' ? { color: textColor } : {}}>
                          {textOverlay}
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {selectedMusic && (
                    <motion.div
                      initial={{ x: -50, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      className="absolute bottom-24 left-4 flex items-center gap-3 bg-black/60 backdrop-blur-sm px-3 py-2 rounded-full"
                    >
                      <img src={selectedMusic.cover} alt="" className="w-8 h-8 rounded-full object-cover" />
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium truncate">{selectedMusic.name}</p>
                        <p className="text-white/60 text-xs truncate">{selectedMusic.artist}</p>
                      </div>
                      <button onClick={() => setIsPlaying(!isPlaying)} className="w-6 h-6 rounded-full bg-white flex items-center justify-center">
                        {isPlaying ? <Pause className="w-3 h-3 text-black" /> : <Play className="w-3 h-3 text-black ml-0.5" />}
                      </button>
                    </motion.div>
                  )}

                  {location && (
                    <motion.div
                      initial={{ y: -20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      className="absolute top-4 left-4 flex items-center gap-2 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full"
                    >
                      <MapPin className="w-4 h-4 text-[#e05841]" />
                      <span className="text-black text-sm font-medium">{location}</span>
                      <button onClick={() => setLocation("")} className="ml-1">
                        <X className="w-3 h-3 text-black/60" />
                      </button>
                    </motion.div>
                  )}

                  {mentions.length > 0 && (
                    <motion.div
                      initial={{ y: -20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      className="absolute top-4 right-4 flex items-center gap-2 bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-full"
                    >
                      <AtSign className="w-4 h-4 text-white" />
                      <span className="text-white text-sm font-medium">{mentions.join(', ')}</span>
                    </motion.div>
                  )}

                  {pollData && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute top-1/3 left-1/2 -translate-x-1/2 bg-white rounded-2xl p-5 w-[280px] shadow-2xl pointer-events-auto"
                    >
                      <p className="font-bold text-center mb-4 text-lg text-black">{pollData.question}</p>
                      <div className="space-y-3">
                        {pollData.options.map((opt, i) => (
                          <div key={i} className={`py-3 px-4 rounded-xl text-center font-semibold ${
                            i === 0 ? 'bg-gradient-to-r from-[#e05841] to-[#f97316] text-white' : 'bg-gray-100 text-black'
                          }`}>
                            {opt}
                          </div>
                        ))}
                      </div>
                      <button onClick={() => setPollData(null)} className="absolute -top-2 -right-2 w-7 h-7 bg-black rounded-full flex items-center justify-center shadow-lg">
                        <X className="w-4 h-4 text-white" />
                      </button>
                    </motion.div>
                  )}

                  {questionData && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute top-1/3 left-1/2 -translate-x-1/2 bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 rounded-2xl p-5 w-[280px] shadow-2xl pointer-events-auto"
                    >
                      <p className="text-white font-bold text-center mb-3 text-lg">{questionData.prompt}</p>
                      <div className="bg-white/20 backdrop-blur-sm rounded-xl py-4 px-4 text-white/80 text-center">
                        Type your answer...
                      </div>
                      <button onClick={() => setQuestionData(null)} className="absolute -top-2 -right-2 w-7 h-7 bg-black rounded-full flex items-center justify-center shadow-lg">
                        <X className="w-4 h-4 text-white" />
                      </button>
                    </motion.div>
                  )}

                  {countdownData && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute top-1/3 left-1/2 -translate-x-1/2 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-2xl p-5 w-[220px] shadow-2xl text-center pointer-events-auto"
                    >
                      <Clock className="w-10 h-10 text-white mx-auto mb-3" />
                      <p className="text-white font-bold text-xl">{countdownData.title}</p>
                      <p className="text-white/80 text-sm mt-2">
                        {countdownData.endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                      <div className="mt-4 flex justify-center gap-2">
                        {['D', 'H', 'M', 'S'].map((unit, i) => (
                          <div key={unit} className="bg-white/20 rounded-lg px-2 py-1">
                            <span className="text-white font-bold text-lg">{['00', '12', '30', '45'][i]}</span>
                            <span className="text-white/60 text-xs ml-1">{unit}</span>
                          </div>
                        ))}
                      </div>
                      <button onClick={() => setCountdownData(null)} className="absolute -top-2 -right-2 w-7 h-7 bg-black rounded-full flex items-center justify-center shadow-lg">
                        <X className="w-4 h-4 text-white" />
                      </button>
                    </motion.div>
                  )}

                  {isCloseFriends && (
                    <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-[#00a400] px-3 py-1.5 rounded-full shadow-lg">
                      <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                      </svg>
                      <span className="text-white text-xs font-semibold">Close Friends</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="shrink-0 bg-gradient-to-t from-black via-black/80 to-transparent pt-8 pb-4 px-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex-1 bg-white/10 rounded-full px-4 py-2.5 flex items-center gap-2">
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Add a caption..."
                  className="flex-1 bg-transparent text-white placeholder:text-white/50 outline-none text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                onClick={() => setIsCloseFriends(!isCloseFriends)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-full transition-all ${
                  isCloseFriends ? 'bg-[#00a400]' : 'bg-white/10'
                }`}
              >
                <svg className={`w-5 h-5 ${isCloseFriends ? 'text-white' : 'text-white/70'}`} viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                </svg>
                <span className={`text-sm font-medium ${isCloseFriends ? 'text-white' : 'text-white/70'}`}>Close Friends</span>
              </button>

              <button
                onClick={() => createStoryMutation.mutate()}
                disabled={!mediaFile || createStoryMutation.isPending}
                className="bg-gradient-to-r from-[#e05841] to-[#f97316] text-white px-6 py-2.5 rounded-full font-semibold flex items-center gap-2 disabled:opacity-50 shadow-lg"
              >
                {createStoryMutation.isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <span>Share to Story</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {activeSheet === 'text' && (
              <BottomSheet title="Add Text" onClose={closeSheet}>
                <div className="p-5 space-y-6">
                  <input
                    type="text"
                    value={textOverlay}
                    onChange={(e) => setTextOverlay(e.target.value)}
                    placeholder="Type your text..."
                    className="w-full bg-white/10 rounded-xl px-4 py-4 text-white placeholder:text-white/40 text-lg outline-none focus:ring-2 focus:ring-[#e05841]"
                    autoFocus
                  />
                  
                  <div>
                    <p className="text-white/60 text-sm mb-3">Style</p>
                    <div className="flex gap-2">
                      {(['classic', 'modern', 'neon', 'typewriter'] as const).map((style) => (
                        <button
                          key={style}
                          onClick={() => setTextStyle(style)}
                          className={`flex-1 py-3 rounded-xl font-medium capitalize transition-all ${
                            textStyle === style ? 'bg-[#e05841] text-white' : 'bg-white/10 text-white/70'
                          }`}
                        >
                          {style}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-white/60 text-sm mb-3">Color</p>
                    <div className="flex gap-3">
                      {textColors.map((color) => (
                        <button
                          key={color}
                          onClick={() => setTextColor(color)}
                          className={`w-10 h-10 rounded-full border-2 transition-all ${
                            textColor === color ? 'border-white scale-110' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={closeSheet}
                    className="w-full bg-[#e05841] text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2"
                  >
                    <Check className="w-5 h-5" />
                    Done
                  </button>
                </div>
              </BottomSheet>
            )}

            {activeSheet === 'stickers' && (
              <BottomSheet title="Stickers" onClose={closeSheet}>
                <div className="p-5">
                  <div className="relative mb-6">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                    <input
                      type="text"
                      placeholder="Search stickers..."
                      className="w-full bg-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-white/40 outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-4 gap-4 mb-6">
                    {[
                      { icon: BarChart2, label: 'Poll', color: 'from-orange-500 to-red-500', sheet: 'poll' as ActiveSheet },
                      { icon: MessageCircleQuestion, label: 'Question', color: 'from-purple-500 to-pink-500', sheet: 'question' as ActiveSheet },
                      { icon: Clock, label: 'Countdown', color: 'from-blue-500 to-cyan-500', sheet: 'countdown' as ActiveSheet },
                      { icon: MapPin, label: 'Location', color: 'from-green-500 to-emerald-500', sheet: 'location' as ActiveSheet },
                      { icon: AtSign, label: 'Mention', color: 'from-violet-500 to-purple-500', sheet: 'mention' as ActiveSheet },
                      { icon: Hash, label: 'Hashtag', color: 'from-yellow-500 to-orange-500', sheet: 'none' as ActiveSheet },
                      { icon: Thermometer, label: 'Quiz', color: 'from-pink-500 to-rose-500', sheet: 'none' as ActiveSheet },
                      { icon: Gift, label: 'GIF', color: 'from-teal-500 to-cyan-500', sheet: 'gif' as ActiveSheet },
                    ].map(({ icon: Icon, label, color, sheet }) => (
                      <button
                        key={label}
                        onClick={() => sheet !== 'none' && setActiveSheet(sheet)}
                        className="flex flex-col items-center gap-2"
                      >
                        <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center shadow-lg`}>
                          <Icon className="w-7 h-7 text-white" />
                        </div>
                        <span className="text-white/80 text-xs">{label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="border-t border-white/10 pt-4">
                    <div className="flex gap-3 mb-4 overflow-x-auto pb-2">
                      {stickerCategories.map((cat) => (
                        <button key={cat.id} className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-full whitespace-nowrap">
                          <cat.icon className="w-4 h-4 text-white/70" />
                          <span className="text-white/70 text-sm">{cat.name}</span>
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-4 gap-3">
                      {['😍', '🔥', '🎉', '🥃', '🌵', '🇲🇽', '💯', '✨', '🙌', '😎', '🍹', '🎊'].map((emoji) => (
                        <button key={emoji} className="text-4xl h-16 flex items-center justify-center bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </BottomSheet>
            )}

            {activeSheet === 'music' && (
              <BottomSheet title="Add Music" onClose={closeSheet}>
                <div className="p-5">
                  <div className="relative mb-6">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                    <input
                      type="text"
                      placeholder="Search music..."
                      className="w-full bg-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-white/40 outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    {musicTracks.map((track) => (
                      <button
                        key={track.id}
                        onClick={() => { setSelectedMusic(track); closeSheet(); hapticFeedback('medium'); }}
                        className={`w-full flex items-center gap-4 p-3 rounded-2xl transition-all ${
                          selectedMusic?.id === track.id ? 'bg-[#e05841]' : 'bg-white/5 hover:bg-white/10'
                        }`}
                      >
                        <img src={track.cover} alt="" className="w-14 h-14 rounded-xl object-cover" />
                        <div className="flex-1 text-left min-w-0">
                          <p className="text-white font-semibold truncate">{track.name}</p>
                          <p className="text-white/60 text-sm truncate">{track.artist}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-white/40 text-sm">{track.duration}</span>
                          {selectedMusic?.id === track.id && <Check className="w-5 h-5 text-white" />}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </BottomSheet>
            )}

            {activeSheet === 'poll' && (
              <BottomSheet title="Create Poll" onClose={closeSheet}>
                <div className="p-5 space-y-5">
                  <div>
                    <p className="text-white/60 text-sm mb-2">Your question</p>
                    <input
                      type="text"
                      value={pollQuestion}
                      onChange={(e) => setPollQuestion(e.target.value)}
                      placeholder="Ask a question..."
                      className="w-full bg-white/10 rounded-xl px-4 py-4 text-white placeholder:text-white/40 outline-none text-lg"
                      autoFocus
                    />
                  </div>

                  <div>
                    <p className="text-white/60 text-sm mb-2">Options</p>
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={pollOption1}
                        onChange={(e) => setPollOption1(e.target.value)}
                        placeholder="Option 1"
                        className="w-full bg-gradient-to-r from-[#e05841]/20 to-[#f97316]/20 border border-[#e05841]/30 rounded-xl px-4 py-3 text-white placeholder:text-white/40 outline-none"
                      />
                      <input
                        type="text"
                        value={pollOption2}
                        onChange={(e) => setPollOption2(e.target.value)}
                        placeholder="Option 2"
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/40 outline-none"
                      />
                    </div>
                  </div>

                  <button
                    onClick={addPoll}
                    disabled={!pollQuestion || !pollOption1 || !pollOption2}
                    className="w-full bg-gradient-to-r from-[#e05841] to-[#f97316] text-white py-4 rounded-xl font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <BarChart2 className="w-5 h-5" />
                    Add Poll
                  </button>
                </div>
              </BottomSheet>
            )}

            {activeSheet === 'question' && (
              <BottomSheet title="Ask a Question" onClose={closeSheet}>
                <div className="p-5 space-y-5">
                  <div className="bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 rounded-2xl p-5">
                    <input
                      type="text"
                      value={questionPrompt}
                      onChange={(e) => setQuestionPrompt(e.target.value)}
                      placeholder="Ask me anything..."
                      className="w-full bg-white/20 backdrop-blur-sm rounded-xl px-4 py-4 text-white placeholder:text-white/60 outline-none text-center text-lg font-medium"
                      autoFocus
                    />
                    <div className="mt-4 bg-white/10 rounded-xl py-3 text-white/60 text-center text-sm">
                      Responses will appear here
                    </div>
                  </div>

                  <button
                    onClick={addQuestion}
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2"
                  >
                    <MessageCircleQuestion className="w-5 h-5" />
                    Add Question
                  </button>
                </div>
              </BottomSheet>
            )}

            {activeSheet === 'countdown' && (
              <BottomSheet title="Countdown" onClose={closeSheet}>
                <div className="p-5 space-y-5">
                  <div>
                    <p className="text-white/60 text-sm mb-2">Event name</p>
                    <input
                      type="text"
                      value={countdownTitle}
                      onChange={(e) => setCountdownTitle(e.target.value)}
                      placeholder="What are you counting down to?"
                      className="w-full bg-white/10 rounded-xl px-4 py-4 text-white placeholder:text-white/40 outline-none"
                      autoFocus
                    />
                  </div>

                  <div>
                    <p className="text-white/60 text-sm mb-2">End date</p>
                    <input
                      type="date"
                      value={countdownDate}
                      onChange={(e) => setCountdownDate(e.target.value)}
                      className="w-full bg-white/10 rounded-xl px-4 py-4 text-white outline-none"
                      min={new Date().toISOString().split('T')[0]}
                    />
                  </div>

                  <button
                    onClick={addCountdown}
                    disabled={!countdownTitle || !countdownDate}
                    className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 text-white py-4 rounded-xl font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Clock className="w-5 h-5" />
                    Add Countdown
                  </button>
                </div>
              </BottomSheet>
            )}

            {activeSheet === 'location' && (
              <BottomSheet title="Add Location" onClose={closeSheet}>
                <div className="p-5">
                  <div className="relative mb-6">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                    <input
                      type="text"
                      value={locationSearch}
                      onChange={(e) => setLocationSearch(e.target.value)}
                      placeholder="Search locations..."
                      className="w-full bg-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-white/40 outline-none"
                      autoFocus
                    />
                  </div>

                  <div className="space-y-2">
                    {suggestedLocations.map((loc) => (
                      <button
                        key={loc.name}
                        onClick={() => { setLocation(loc.name); closeSheet(); hapticFeedback('light'); }}
                        className="w-full flex items-center gap-4 p-4 bg-white/5 hover:bg-white/10 rounded-xl transition-colors"
                      >
                        <span className="text-2xl">{loc.icon}</span>
                        <span className="text-white font-medium">{loc.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </BottomSheet>
            )}

            {activeSheet === 'mention' && (
              <BottomSheet title="Mention Someone" onClose={closeSheet}>
                <div className="p-5">
                  <div className="relative mb-6">
                    <AtSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                    <input
                      type="text"
                      value={mentionSearch}
                      onChange={(e) => setMentionSearch(e.target.value)}
                      placeholder="Search people..."
                      className="w-full bg-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-white/40 outline-none"
                      autoFocus
                    />
                  </div>

                  <div className="space-y-2">
                    {suggestedMentions.map((user) => (
                      <button
                        key={user.username}
                        onClick={() => { setMentions([...mentions, `@${user.username}`]); closeSheet(); hapticFeedback('light'); }}
                        className="w-full flex items-center gap-4 p-4 bg-white/5 hover:bg-white/10 rounded-xl transition-colors"
                      >
                        <img src={user.avatar} alt="" className="w-12 h-12 rounded-full object-cover" />
                        <div className="text-left">
                          <p className="text-white font-medium">{user.name}</p>
                          <p className="text-white/60 text-sm">@{user.username}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </BottomSheet>
            )}

            {activeSheet === 'gif' && (
              <BottomSheet title="Add GIF" onClose={closeSheet}>
                <div className="p-5">
                  <div className="relative mb-6">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                    <input
                      type="text"
                      placeholder="Search GIFs..."
                      className="w-full bg-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-white/40 outline-none"
                      autoFocus
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {[
                      'https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif',
                      'https://media.giphy.com/media/3o7TKsQ8UQ4k6B1RV6/giphy.gif',
                      'https://media.giphy.com/media/l0HlBO7eyXzSZkJri/giphy.gif',
                      'https://media.giphy.com/media/3oz8xIsloV7zOmt81G/giphy.gif',
                    ].map((gif, i) => (
                      <button key={i} onClick={closeSheet} className="aspect-video rounded-xl overflow-hidden bg-white/10">
                        <img src={gif} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </BottomSheet>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );

  return createPortal(modalContent, document.body);
}
