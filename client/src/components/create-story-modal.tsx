import { useState, useRef, useEffect, useCallback } from "react";
import { 
  X, Camera, ChevronDown, Check, ChevronLeft, 
  Type, Smile, Music2, Palette, 
  Undo2, Download, Send, 
  BarChart3, MessageCircle, Timer, MapPin, AtSign, Hash,
  Sparkles, Search, Play, Pause, Volume2, VolumeX,
  Brush, Eraser, Circle, Square,
  AlignLeft, AlignCenter, AlignRight,
  Bold, Italic, Underline
} from "lucide-react";
import { motion, AnimatePresence, useDragControls, PanInfo } from "framer-motion";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { createPortal } from "react-dom";

interface CreateStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Step = 'gallery' | 'edit';
type EditMode = 'none' | 'text' | 'draw' | 'stickers' | 'music' | 'effects';
type StickerType = 'poll' | 'question' | 'countdown' | 'quiz' | 'slider' | 'location' | 'mention' | 'hashtag' | 'gif' | 'time' | 'weather';

interface DraggableElement {
  id: string;
  type: 'text' | 'sticker' | 'poll' | 'question' | 'countdown' | 'slider' | 'mention' | 'location' | 'gif';
  x: number;
  y: number;
  scale: number;
  rotation: number;
  content: any;
}

interface TextStyle {
  font: string;
  color: string;
  backgroundColor: string;
  alignment: 'left' | 'center' | 'right';
  isBold: boolean;
  isItalic: boolean;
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

const fonts = [
  { id: 'classic', name: 'Classic', family: 'system-ui' },
  { id: 'modern', name: 'Modern', family: "'SF Pro Display', -apple-system" },
  { id: 'neon', name: 'Neon', family: "'Courier New', monospace" },
  { id: 'typewriter', name: 'Typewriter', family: "'American Typewriter', serif" },
  { id: 'strong', name: 'Strong', family: "'Impact', sans-serif" },
];

const textColors = [
  '#FFFFFF', '#000000', '#FF3B30', '#FF9500', '#FFCC00', 
  '#34C759', '#007AFF', '#5856D6', '#AF52DE', '#FF2D55'
];

const musicTracks = [
  { id: 1, name: "Cielito Lindo", artist: "Traditional", duration: "0:30", cover: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=80" },
  { id: 2, name: "La Bamba", artist: "Ritchie Valens", duration: "0:15", cover: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=80" },
  { id: 3, name: "Despacito", artist: "Luis Fonsi", duration: "0:30", cover: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=80" },
  { id: 4, name: "Bailando", artist: "Enrique Iglesias", duration: "0:15", cover: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=80" },
];

const emojiStickers = ['🔥', '❤️', '😍', '🎉', '💯', '✨', '🙌', '😎', '🥃', '🌵', '🇲🇽', '💪', '👏', '🎊', '⭐', '💫'];

const photoFilters = [
  { id: 'none', name: 'Normal', css: '' },
  { id: 'clarendon', name: 'Clarendon', css: 'saturate(1.3) contrast(1.1)' },
  { id: 'gingham', name: 'Gingham', css: 'sepia(0.04) contrast(1.1) brightness(1.1)' },
  { id: 'moon', name: 'Moon', css: 'grayscale(1) contrast(1.1) brightness(1.1)' },
  { id: 'lark', name: 'Lark', css: 'contrast(0.9) saturate(1.2) brightness(1.1)' },
  { id: 'reyes', name: 'Reyes', css: 'sepia(0.22) contrast(0.85) brightness(1.1) saturate(0.75)' },
  { id: 'juno', name: 'Juno', css: 'sepia(0.08) contrast(1.15) brightness(1.1) saturate(1.4)' },
  { id: 'slumber', name: 'Slumber', css: 'saturate(0.66) brightness(1.05) sepia(0.1)' },
  { id: 'crema', name: 'Crema', css: 'sepia(0.15) contrast(0.9) brightness(1.1)' },
  { id: 'ludwig', name: 'Ludwig', css: 'saturate(1.5) sepia(0.08)' },
  { id: 'aden', name: 'Aden', css: 'sepia(0.2) brightness(1.1) saturate(0.85)' },
  { id: 'perpetua', name: 'Perpetua', css: 'contrast(1.1) brightness(1.15) saturate(1.1)' },
];

export default function CreateStoryModal({ isOpen, onClose }: CreateStoryModalProps) {
  const [step, setStep] = useState<Step>('gallery');
  const [editMode, setEditMode] = useState<EditMode>('none');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  
  const [elements, setElements] = useState<DraggableElement[]>([]);
  const [activeElementId, setActiveElementId] = useState<string | null>(null);
  
  const [currentText, setCurrentText] = useState('');
  const [textStyle, setTextStyle] = useState<TextStyle>({
    font: 'classic',
    color: '#FFFFFF',
    backgroundColor: 'transparent',
    alignment: 'center',
    isBold: false,
    isItalic: false,
  });
  
  const [drawColor, setDrawColor] = useState('#FFFFFF');
  const [brushSize, setBrushSize] = useState(4);
  const [isEraser, setIsEraser] = useState(false);
  const [drawPaths, setDrawPaths] = useState<string[]>([]);
  
  const [selectedMusic, setSelectedMusic] = useState<typeof musicTracks[0] | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  
  const [showStickerSheet, setShowStickerSheet] = useState(false);
  const [stickerType, setStickerType] = useState<StickerType | null>(null);
  
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [questionPrompt, setQuestionPrompt] = useState('Ask me anything');
  const [countdownTitle, setCountdownTitle] = useState('');
  const [countdownDate, setCountdownDate] = useState('');
  const [sliderEmoji, setSliderEmoji] = useState('❤️');
  const [locationText, setLocationText] = useState('');
  const [mentionText, setMentionText] = useState('');
  
  const [isCloseFriends, setIsCloseFriends] = useState(false);
  const [activeFilter, setActiveFilter] = useState('none');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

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
      toast({ title: "Story shared!" });
      handleClose();
    },
    onError: () => {
      toast({ title: "Failed to share", variant: "destructive" });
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
    if (mediaPreview?.startsWith('blob:')) URL.revokeObjectURL(mediaPreview);
    setMediaFile(null);
    setMediaPreview(null);
    setStep('gallery');
    setEditMode('none');
    setElements([]);
    setSelectedMusic(null);
    setDrawPaths([]);
    setActiveFilter('none');
    setCurrentText('');
    setIsCloseFriends(false);
    onClose();
  };

  const handleBack = () => {
    if (step === 'edit') {
      if (mediaPreview?.startsWith('blob:')) URL.revokeObjectURL(mediaPreview);
      setMediaFile(null);
      setMediaPreview(null);
      setStep('gallery');
      setEditMode('none');
      setElements([]);
    }
  };

  const addElement = (element: Omit<DraggableElement, 'id' | 'x' | 'y' | 'scale' | 'rotation'>) => {
    const newElement: DraggableElement = {
      ...element,
      id: `el-${Date.now()}`,
      x: 50,
      y: 40,
      scale: 1,
      rotation: 0,
    };
    setElements(prev => [...prev, newElement]);
    setActiveElementId(newElement.id);
    hapticFeedback('medium');
  };

  const updateElement = (id: string, updates: Partial<DraggableElement>) => {
    setElements(prev => prev.map(el => el.id === id ? { ...el, ...updates } : el));
  };

  const removeElement = (id: string) => {
    setElements(prev => prev.filter(el => el.id !== id));
    if (activeElementId === id) setActiveElementId(null);
  };

  const addTextElement = () => {
    if (!currentText.trim()) return;
    addElement({
      type: 'text',
      content: { text: currentText, style: { ...textStyle } },
    });
    setCurrentText('');
    setEditMode('none');
  };

  const addStickerElement = (emoji: string) => {
    addElement({
      type: 'sticker',
      content: { emoji },
    });
    setShowStickerSheet(false);
  };

  const addPollElement = () => {
    if (!pollQuestion || !pollOptions[0] || !pollOptions[1]) return;
    addElement({
      type: 'poll',
      content: { question: pollQuestion, options: [...pollOptions] },
    });
    setPollQuestion('');
    setPollOptions(['', '']);
    setStickerType(null);
    setShowStickerSheet(false);
  };

  const addQuestionElement = () => {
    addElement({
      type: 'question',
      content: { prompt: questionPrompt },
    });
    setQuestionPrompt('Ask me anything');
    setStickerType(null);
    setShowStickerSheet(false);
  };

  const addCountdownElement = () => {
    if (!countdownTitle || !countdownDate) return;
    addElement({
      type: 'countdown',
      content: { title: countdownTitle, endDate: countdownDate },
    });
    setCountdownTitle('');
    setCountdownDate('');
    setStickerType(null);
    setShowStickerSheet(false);
  };

  const addSliderElement = () => {
    addElement({
      type: 'slider',
      content: { emoji: sliderEmoji, value: 50 },
    });
    setStickerType(null);
    setShowStickerSheet(false);
  };

  const addLocationElement = () => {
    if (!locationText) return;
    addElement({
      type: 'location',
      content: { name: locationText },
    });
    setLocationText('');
    setStickerType(null);
    setShowStickerSheet(false);
  };

  const addMentionElement = () => {
    if (!mentionText) return;
    addElement({
      type: 'mention',
      content: { username: mentionText },
    });
    setMentionText('');
    setStickerType(null);
    setShowStickerSheet(false);
  };

  useEffect(() => {
    return () => {
      if (mediaPreview?.startsWith('blob:')) URL.revokeObjectURL(mediaPreview);
    };
  }, [mediaPreview]);

  if (!isOpen) return null;

  const DraggableSticker = ({ element }: { element: DraggableElement }) => {
    const [position, setPosition] = useState({ x: element.x, y: element.y });
    const isActive = activeElementId === element.id;

    const handleDrag = (e: any, info: PanInfo) => {
      const rawX = position.x + (info.delta.x / 2.5);
      const rawY = position.y + (info.delta.y / 2.5);
      const clampedX = Math.max(10, Math.min(90, rawX));
      const clampedY = Math.max(10, Math.min(90, rawY));
      setPosition({ x: clampedX, y: clampedY });
      updateElement(element.id, { x: clampedX, y: clampedY });
    };

    const renderContent = () => {
      switch (element.type) {
        case 'text':
          const style = element.content.style as TextStyle;
          const fontFamily = fonts.find(f => f.id === style.font)?.family || 'system-ui';
          return (
            <div 
              className={`px-4 py-2 rounded-lg ${style.backgroundColor !== 'transparent' ? '' : ''}`}
              style={{ 
                backgroundColor: style.backgroundColor !== 'transparent' ? style.backgroundColor : 'rgba(0,0,0,0.5)',
                textAlign: style.alignment,
              }}
            >
              <span 
                style={{ 
                  color: style.color, 
                  fontFamily,
                  fontWeight: style.isBold ? 'bold' : 'normal',
                  fontStyle: style.isItalic ? 'italic' : 'normal',
                }}
                className="text-xl whitespace-pre-wrap"
              >
                {element.content.text}
              </span>
            </div>
          );
        
        case 'sticker':
          return <span className="text-6xl drop-shadow-lg">{element.content.emoji}</span>;
        
        case 'poll':
          return (
            <div className="bg-white rounded-2xl p-4 w-64 shadow-2xl">
              <p className="text-black font-bold text-center mb-3">{element.content.question}</p>
              <div className="space-y-2">
                {element.content.options.map((opt: string, i: number) => (
                  <div 
                    key={i} 
                    className={`py-2.5 px-4 rounded-xl text-center font-semibold ${
                      i === 0 ? 'bg-gradient-to-r from-rose-500 to-orange-500 text-white' : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {opt}
                  </div>
                ))}
              </div>
            </div>
          );
        
        case 'question':
          return (
            <div className="bg-gradient-to-br from-fuchsia-500 via-purple-500 to-indigo-500 rounded-2xl p-4 w-64 shadow-2xl">
              <p className="text-white font-bold text-center text-lg mb-3">{element.content.prompt}</p>
              <div className="bg-white/20 backdrop-blur rounded-xl py-3 px-4 text-center text-white/80">
                Type your answer...
              </div>
            </div>
          );
        
        case 'countdown':
          return (
            <div className="bg-gradient-to-br from-cyan-400 to-blue-600 rounded-2xl p-4 w-52 shadow-2xl text-center">
              <Timer className="w-8 h-8 text-white mx-auto mb-2" />
              <p className="text-white font-bold text-lg">{element.content.title}</p>
              <div className="mt-3 flex justify-center gap-1.5">
                {['00', '12', '30', '45'].map((n, i) => (
                  <div key={i} className="bg-white/20 rounded-lg px-2 py-1">
                    <span className="text-white font-bold">{n}</span>
                    <span className="text-white/60 text-xs ml-0.5">{['D', 'H', 'M', 'S'][i]}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        
        case 'slider':
          return (
            <div className="bg-gradient-to-r from-orange-400 to-pink-500 rounded-2xl p-4 w-64 shadow-2xl">
              <div className="relative h-2 bg-white/30 rounded-full">
                <div className="absolute left-1/2 -translate-x-1/2 -top-4 text-2xl">{element.content.emoji}</div>
                <div className="absolute left-0 top-0 h-full w-1/2 bg-white rounded-full" />
              </div>
            </div>
          );
        
        case 'location':
          return (
            <div className="bg-white/95 backdrop-blur rounded-full px-4 py-2 shadow-lg flex items-center gap-2">
              <MapPin className="w-4 h-4 text-rose-500" />
              <span className="text-gray-900 font-medium text-sm">{element.content.name}</span>
            </div>
          );
        
        case 'mention':
          return (
            <div className="bg-black/40 backdrop-blur rounded-full px-4 py-2 shadow-lg">
              <span className="text-white font-semibold">@{element.content.username}</span>
            </div>
          );
        
        default:
          return null;
      }
    };

    return (
      <motion.div
        drag
        dragMomentum={false}
        onDrag={handleDrag}
        onTap={() => setActiveElementId(element.id)}
        className="absolute cursor-move touch-none"
        style={{ 
          left: `${position.x}%`, 
          top: `${position.y}%`, 
          transform: 'translate(-50%, -50%)',
          zIndex: isActive ? 50 : 10,
        }}
        whileTap={{ scale: 1.05 }}
      >
        {renderContent()}
        {isActive && (
          <button
            onClick={(e) => { e.stopPropagation(); removeElement(element.id); }}
            className="absolute -top-2 -right-2 w-6 h-6 bg-black/80 rounded-full flex items-center justify-center shadow-lg"
          >
            <X className="w-3 h-3 text-white" />
          </button>
        )}
      </motion.div>
    );
  };

  const BottomSheet = ({ children, title, onClose: sheetClose, height = 'auto' }: { 
    children: React.ReactNode; 
    title: string; 
    onClose: () => void;
    height?: string;
  }) => (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 28, stiffness: 350 }}
      className="absolute bottom-0 left-0 right-0 z-50"
      style={{ maxHeight: height === 'auto' ? '75vh' : height }}
    >
      <div className="bg-[#1c1c1e]/95 backdrop-blur-xl rounded-t-[20px] flex flex-col" style={{ maxHeight: 'inherit' }}>
        <div className="flex justify-center pt-2 pb-1">
          <div className="w-9 h-1 bg-white/30 rounded-full" />
        </div>
        <div className="flex items-center justify-between px-4 py-2">
          <div className="w-8" />
          <h3 className="text-white font-semibold text-[17px]">{title}</h3>
          <button 
            onClick={sheetClose} 
            className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center"
          >
            <X className="w-4 h-4 text-white/80" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-8">
          {children}
        </div>
      </div>
    </motion.div>
  );

  const modalContent = (
    <div className="fixed inset-0 z-[9999] bg-black flex flex-col" style={{ height: '100dvh' }}>
      <input ref={fileInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleFileSelect} />

      {step === 'gallery' ? (
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between px-4 h-14 shrink-0">
            <button onClick={handleClose} aria-label="Close" className="w-10 h-10 flex items-center justify-center">
              <X className="w-7 h-7 text-white" />
            </button>
            <span className="text-white font-semibold text-[17px]">New Story</span>
            <div className="w-10" />
          </div>

          <div className="flex items-center justify-between px-4 py-2 shrink-0">
            <button className="flex items-center gap-1.5 text-white">
              <span className="font-semibold text-[15px]">Recents</span>
              <ChevronDown className="w-4 h-4" />
            </button>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 bg-white/10 px-3.5 py-2 rounded-full"
            >
              <Camera className="w-4 h-4 text-white" />
              <span className="text-white text-[13px] font-medium">Camera</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
            <div className="grid grid-cols-3 gap-[2px] p-[2px]">
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="aspect-[9/16] bg-zinc-900 flex flex-col items-center justify-center gap-2"
              >
                <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center">
                  <Camera className="w-7 h-7 text-white/70" />
                </div>
                <span className="text-white/60 text-xs">Camera</span>
              </button>
              
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSelectImage(imgUrl)}
                  className="aspect-[9/16] relative overflow-hidden group"
                >
                  <img 
                    src={imgUrl} 
                    alt="Gallery image" 
                    className="w-full h-full object-cover transition-transform group-active:scale-95"
                    loading="lazy"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col h-full relative">
          <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-3 pt-3">
            <button 
              onClick={handleBack}
              aria-label="Go back"
              className="w-10 h-10 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center"
            >
              <ChevronLeft className="w-6 h-6 text-white" />
            </button>
            
            <div className="flex items-center gap-2">
              {[
                { mode: 'text' as EditMode, icon: Type, label: 'Aa' },
                { mode: 'stickers' as EditMode, icon: Smile, label: null },
                { mode: 'draw' as EditMode, icon: Brush, label: null },
                { mode: 'music' as EditMode, icon: Music2, label: null },
                { mode: 'effects' as EditMode, icon: Sparkles, label: null },
              ].map(({ mode, icon: Icon, label }) => (
                <button
                  key={mode}
                  onClick={() => {
                    if (mode === 'stickers') {
                      setShowStickerSheet(true);
                      setEditMode('none');
                    } else {
                      setEditMode(editMode === mode ? 'none' : mode);
                    }
                  }}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    editMode === mode ? 'bg-white' : 'bg-black/30 backdrop-blur-sm'
                  }`}
                >
                  {label ? (
                    <span className={`font-semibold text-sm ${editMode === mode ? 'text-black' : 'text-white'}`}>{label}</span>
                  ) : (
                    <Icon className={`w-5 h-5 ${editMode === mode ? 'text-black' : 'text-white'}`} />
                  )}
                </button>
              ))}
            </div>
            
            <button className="w-10 h-10 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center">
              <Download className="w-5 h-5 text-white" />
            </button>
          </div>

          <div 
            className="flex-1 relative overflow-hidden"
            onClick={() => { if (editMode !== 'none') setEditMode('none'); setActiveElementId(null); }}
          >
            {mediaPreview && (
              <div className="absolute inset-0">
                {mediaType === 'video' ? (
                  <video 
                    src={mediaPreview} 
                    className="w-full h-full object-cover" 
                    autoPlay 
                    loop 
                    muted={isMuted}
                    playsInline 
                  />
                ) : (
                  <img 
                    src={mediaPreview} 
                    alt="" 
                    className="w-full h-full object-cover transition-all duration-300" 
                    style={{ filter: photoFilters.find(f => f.id === activeFilter)?.css || '' }}
                  />
                )}

                {elements.map(el => (
                  <DraggableSticker key={el.id} element={el} />
                ))}

                {selectedMusic && (
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="absolute bottom-28 left-4 right-4"
                  >
                    <div className="bg-black/40 backdrop-blur-md rounded-2xl p-3 flex items-center gap-3">
                      <img src={selectedMusic.cover} alt="" className="w-12 h-12 rounded-xl object-cover" />
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-semibold text-sm truncate">{selectedMusic.name}</p>
                        <p className="text-white/60 text-xs truncate">{selectedMusic.artist}</p>
                        <div className="mt-1 h-0.5 bg-white/20 rounded-full overflow-hidden">
                          <motion.div 
                            className="h-full bg-white rounded-full"
                            initial={{ width: '0%' }}
                            animate={{ width: '100%' }}
                            transition={{ duration: 30, ease: 'linear', repeat: Infinity }}
                          />
                        </div>
                      </div>
                      <button 
                        onClick={() => setSelectedMusic(null)}
                        className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
                      >
                        <X className="w-4 h-4 text-white" />
                      </button>
                    </div>
                  </motion.div>
                )}
              </div>
            )}
          </div>

          <div className="absolute bottom-0 left-0 right-0 z-20">
            <div className="bg-gradient-to-t from-black/80 via-black/40 to-transparent pt-16 pb-6 px-4">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setIsCloseFriends(!isCloseFriends)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-full transition-all ${
                    isCloseFriends 
                      ? 'bg-[#1ED760]' 
                      : 'bg-white/15 backdrop-blur-sm'
                  }`}
                >
                  <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                  </svg>
                  <span className="text-white font-medium text-[15px]">Close Friends</span>
                </button>

                <button
                  onClick={() => createStoryMutation.mutate()}
                  disabled={!mediaFile || createStoryMutation.isPending}
                  className="bg-white text-black px-6 py-2.5 rounded-full font-semibold text-[15px] flex items-center gap-2 disabled:opacity-50"
                >
                  {createStoryMutation.isPending ? (
                    <div className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Share</span>
                      <Send className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <AnimatePresence>
            {editMode === 'text' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-30 bg-black/60 flex flex-col"
                onClick={(e) => { if (e.target === e.currentTarget) { addTextElement(); setEditMode('none'); } }}
              >
                <div className="flex-1 flex items-center justify-center p-8">
                  <textarea
                    value={currentText}
                    onChange={(e) => setCurrentText(e.target.value)}
                    placeholder="Type something..."
                    autoFocus
                    className="bg-transparent text-white text-2xl text-center placeholder:text-white/50 outline-none resize-none w-full"
                    style={{
                      fontFamily: fonts.find(f => f.id === textStyle.font)?.family,
                      color: textStyle.color,
                      fontWeight: textStyle.isBold ? 'bold' : 'normal',
                      fontStyle: textStyle.isItalic ? 'italic' : 'normal',
                    }}
                    rows={3}
                  />
                </div>
                
                <div className="bg-zinc-900/95 backdrop-blur-xl border-t border-white/10 p-4 space-y-4">
                  <div className="flex justify-center gap-3">
                    {fonts.map(font => (
                      <button
                        key={font.id}
                        onClick={() => setTextStyle(s => ({ ...s, font: font.id }))}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                          textStyle.font === font.id 
                            ? 'bg-white text-black' 
                            : 'bg-white/10 text-white'
                        }`}
                        style={{ fontFamily: font.family }}
                      >
                        {font.name}
                      </button>
                    ))}
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex gap-2">
                      {[
                        { icon: AlignLeft, value: 'left' as const },
                        { icon: AlignCenter, value: 'center' as const },
                        { icon: AlignRight, value: 'right' as const },
                      ].map(({ icon: Icon, value }) => (
                        <button
                          key={value}
                          onClick={() => setTextStyle(s => ({ ...s, alignment: value }))}
                          className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            textStyle.alignment === value ? 'bg-white/20' : ''
                          }`}
                        >
                          <Icon className="w-5 h-5 text-white" />
                        </button>
                      ))}
                      <button
                        onClick={() => setTextStyle(s => ({ ...s, isBold: !s.isBold }))}
                        className={`w-10 h-10 rounded-full flex items-center justify-center ${textStyle.isBold ? 'bg-white/20' : ''}`}
                      >
                        <Bold className="w-5 h-5 text-white" />
                      </button>
                    </div>
                    
                    <div className="flex gap-1.5">
                      {textColors.slice(0, 7).map(color => (
                        <button
                          key={color}
                          onClick={() => setTextStyle(s => ({ ...s, color }))}
                          className={`w-7 h-7 rounded-full border-2 transition-transform ${
                            textStyle.color === color ? 'border-white scale-110' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                  
                  <button
                    onClick={() => { addTextElement(); setEditMode('none'); }}
                    disabled={!currentText.trim()}
                    className="w-full bg-blue-500 text-white py-3 rounded-xl font-semibold disabled:opacity-50"
                  >
                    Done
                  </button>
                </div>
              </motion.div>
            )}

            {editMode === 'draw' && (
              <motion.div
                initial={{ y: 100 }}
                animate={{ y: 0 }}
                exit={{ y: 100 }}
                className="absolute bottom-20 left-0 right-0 z-30"
              >
                <div className="bg-zinc-900/95 backdrop-blur-xl mx-4 rounded-2xl p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex gap-2">
                      <button
                        onClick={() => setIsEraser(false)}
                        className={`w-10 h-10 rounded-full flex items-center justify-center ${!isEraser ? 'bg-white/20' : ''}`}
                      >
                        <Brush className="w-5 h-5 text-white" />
                      </button>
                      <button
                        onClick={() => setIsEraser(true)}
                        className={`w-10 h-10 rounded-full flex items-center justify-center ${isEraser ? 'bg-white/20' : ''}`}
                      >
                        <Eraser className="w-5 h-5 text-white" />
                      </button>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      {[2, 4, 8, 12].map(size => (
                        <button
                          key={size}
                          onClick={() => setBrushSize(size)}
                          className={`rounded-full bg-white transition-all ${brushSize === size ? 'ring-2 ring-blue-500' : ''}`}
                          style={{ width: size + 8, height: size + 8 }}
                        />
                      ))}
                    </div>
                    
                    <button
                      onClick={() => setDrawPaths([])}
                      className="w-10 h-10 rounded-full flex items-center justify-center bg-white/10"
                    >
                      <Undo2 className="w-5 h-5 text-white" />
                    </button>
                  </div>
                  
                  <div className="flex justify-center gap-2">
                    {textColors.map(color => (
                      <button
                        key={color}
                        onClick={() => setDrawColor(color)}
                        className={`w-8 h-8 rounded-full border-2 transition-transform ${
                          drawColor === color ? 'border-white scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {editMode === 'music' && (
              <BottomSheet title="Add Music" onClose={() => setEditMode('none')}>
                <div className="space-y-3 pt-2">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                    <input
                      type="text"
                      placeholder="Search songs..."
                      className="w-full bg-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-white/40 outline-none"
                    />
                  </div>
                  
                  <div className="space-y-1">
                    {musicTracks.map(track => (
                      <button
                        key={track.id}
                        onClick={() => { setSelectedMusic(track); setEditMode('none'); hapticFeedback('medium'); }}
                        className={`w-full flex items-center gap-4 p-3 rounded-2xl transition-all ${
                          selectedMusic?.id === track.id ? 'bg-blue-500/20' : 'hover:bg-white/5'
                        }`}
                      >
                        <div className="relative">
                          <img src={track.cover} alt="" className="w-14 h-14 rounded-xl object-cover" />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-xl">
                            <Play className="w-6 h-6 text-white" />
                          </div>
                        </div>
                        <div className="flex-1 text-left min-w-0">
                          <p className="text-white font-semibold truncate">{track.name}</p>
                          <p className="text-white/60 text-sm truncate">{track.artist}</p>
                        </div>
                        <span className="text-white/40 text-sm">{track.duration}</span>
                        {selectedMusic?.id === track.id && (
                          <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                            <Check className="w-4 h-4 text-white" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </BottomSheet>
            )}

            {editMode === 'effects' && (
              <motion.div
                initial={{ y: 100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 100, opacity: 0 }}
                className="absolute bottom-24 left-0 right-0 z-30"
              >
                <div className="px-2">
                  <div className="flex gap-3 overflow-x-auto pb-2 px-2" style={{ WebkitOverflowScrolling: 'touch' }}>
                    {photoFilters.map(filter => (
                      <button
                        key={filter.id}
                        onClick={() => { setActiveFilter(filter.id); hapticFeedback('light'); }}
                        className="flex flex-col items-center gap-2 shrink-0"
                      >
                        <div className={`relative w-20 h-28 rounded-xl overflow-hidden border-2 transition-all ${
                          activeFilter === filter.id ? 'border-white scale-105' : 'border-transparent'
                        }`}>
                          <img 
                            src={mediaPreview || ''} 
                            alt="" 
                            className="w-full h-full object-cover"
                            style={{ filter: filter.css }}
                          />
                          {activeFilter === filter.id && (
                            <div className="absolute inset-0 bg-white/10 flex items-center justify-center">
                              <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center">
                                <Check className="w-4 h-4 text-black" />
                              </div>
                            </div>
                          )}
                        </div>
                        <span className={`text-xs font-medium ${
                          activeFilter === filter.id ? 'text-white' : 'text-white/60'
                        }`}>
                          {filter.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {showStickerSheet && !stickerType && (
              <BottomSheet title="Stickers" onClose={() => setShowStickerSheet(false)}>
                <div className="space-y-6 pt-2">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                    <input
                      type="text"
                      placeholder="Search stickers..."
                      className="w-full bg-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-white/40 outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-4 gap-4">
                    {[
                      { type: 'poll' as StickerType, icon: BarChart3, label: 'Poll', gradient: 'from-orange-500 to-rose-500' },
                      { type: 'question' as StickerType, icon: MessageCircle, label: 'Question', gradient: 'from-fuchsia-500 to-purple-600' },
                      { type: 'countdown' as StickerType, icon: Timer, label: 'Countdown', gradient: 'from-cyan-400 to-blue-600' },
                      { type: 'slider' as StickerType, icon: Sparkles, label: 'Slider', gradient: 'from-yellow-400 to-orange-500' },
                      { type: 'location' as StickerType, icon: MapPin, label: 'Location', gradient: 'from-emerald-400 to-teal-600' },
                      { type: 'mention' as StickerType, icon: AtSign, label: 'Mention', gradient: 'from-violet-500 to-indigo-600' },
                      { type: 'hashtag' as StickerType, icon: Hash, label: 'Hashtag', gradient: 'from-pink-500 to-rose-600' },
                      { type: 'gif' as StickerType, icon: Smile, label: 'GIF', gradient: 'from-lime-400 to-green-600' },
                    ].map(({ type, icon: Icon, label, gradient }) => (
                      <button
                        key={type}
                        onClick={() => setStickerType(type)}
                        className="flex flex-col items-center gap-2"
                      >
                        <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg`}>
                          <Icon className="w-8 h-8 text-white" />
                        </div>
                        <span className="text-white/80 text-xs font-medium">{label}</span>
                      </button>
                    ))}
                  </div>

                  <div>
                    <p className="text-white/60 text-sm font-medium mb-3">Popular</p>
                    <div className="grid grid-cols-4 gap-4">
                      {emojiStickers.map(emoji => (
                        <button
                          key={emoji}
                          onClick={() => addStickerElement(emoji)}
                          className="h-16 text-4xl flex items-center justify-center bg-white/5 rounded-2xl hover:bg-white/10 transition-colors active:scale-95"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </BottomSheet>
            )}

            {stickerType === 'poll' && (
              <BottomSheet title="Create Poll" onClose={() => { setStickerType(null); setShowStickerSheet(false); }}>
                <div className="space-y-5 pt-2">
                  <div>
                    <label className="text-white/60 text-sm mb-2 block">Your question</label>
                    <input
                      type="text"
                      value={pollQuestion}
                      onChange={(e) => setPollQuestion(e.target.value)}
                      placeholder="Ask a question..."
                      className="w-full bg-white/10 rounded-xl px-4 py-4 text-white placeholder:text-white/40 outline-none text-lg"
                      autoFocus
                    />
                  </div>
                  
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={pollOptions[0]}
                      onChange={(e) => setPollOptions([e.target.value, pollOptions[1]])}
                      placeholder="Option 1"
                      className="w-full bg-gradient-to-r from-rose-500/20 to-orange-500/20 border border-rose-500/30 rounded-xl px-4 py-3 text-white placeholder:text-white/40 outline-none"
                    />
                    <input
                      type="text"
                      value={pollOptions[1]}
                      onChange={(e) => setPollOptions([pollOptions[0], e.target.value])}
                      placeholder="Option 2"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/40 outline-none"
                    />
                  </div>
                  
                  <button
                    onClick={addPollElement}
                    disabled={!pollQuestion || !pollOptions[0] || !pollOptions[1]}
                    className="w-full bg-gradient-to-r from-rose-500 to-orange-500 text-white py-4 rounded-xl font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <BarChart3 className="w-5 h-5" />
                    Add Poll
                  </button>
                </div>
              </BottomSheet>
            )}

            {stickerType === 'question' && (
              <BottomSheet title="Ask a Question" onClose={() => { setStickerType(null); setShowStickerSheet(false); }}>
                <div className="space-y-5 pt-2">
                  <div className="bg-gradient-to-br from-fuchsia-500 via-purple-500 to-indigo-500 rounded-2xl p-5">
                    <input
                      type="text"
                      value={questionPrompt}
                      onChange={(e) => setQuestionPrompt(e.target.value)}
                      className="w-full bg-white/20 backdrop-blur rounded-xl px-4 py-4 text-white placeholder:text-white/60 outline-none text-center font-medium"
                      autoFocus
                    />
                    <div className="mt-4 bg-white/10 rounded-xl py-3 text-center text-white/60 text-sm">
                      Responses will appear here
                    </div>
                  </div>
                  
                  <button
                    onClick={addQuestionElement}
                    className="w-full bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-5 h-5" />
                    Add Question
                  </button>
                </div>
              </BottomSheet>
            )}

            {stickerType === 'countdown' && (
              <BottomSheet title="Countdown" onClose={() => { setStickerType(null); setShowStickerSheet(false); }}>
                <div className="space-y-5 pt-2">
                  <div>
                    <label className="text-white/60 text-sm mb-2 block">Event name</label>
                    <input
                      type="text"
                      value={countdownTitle}
                      onChange={(e) => setCountdownTitle(e.target.value)}
                      placeholder="What's the countdown for?"
                      className="w-full bg-white/10 rounded-xl px-4 py-4 text-white placeholder:text-white/40 outline-none"
                      autoFocus
                    />
                  </div>
                  
                  <div>
                    <label className="text-white/60 text-sm mb-2 block">End date & time</label>
                    <input
                      type="datetime-local"
                      value={countdownDate}
                      onChange={(e) => setCountdownDate(e.target.value)}
                      className="w-full bg-white/10 rounded-xl px-4 py-4 text-white outline-none"
                      min={new Date().toISOString().slice(0, 16)}
                    />
                  </div>
                  
                  <button
                    onClick={addCountdownElement}
                    disabled={!countdownTitle || !countdownDate}
                    className="w-full bg-gradient-to-r from-cyan-400 to-blue-600 text-white py-4 rounded-xl font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Timer className="w-5 h-5" />
                    Add Countdown
                  </button>
                </div>
              </BottomSheet>
            )}

            {stickerType === 'slider' && (
              <BottomSheet title="Emoji Slider" onClose={() => { setStickerType(null); setShowStickerSheet(false); }}>
                <div className="space-y-5 pt-2">
                  <div className="bg-gradient-to-r from-orange-400 to-pink-500 rounded-2xl p-6">
                    <div className="text-center text-2xl mb-4">{sliderEmoji}</div>
                    <div className="relative h-3 bg-white/30 rounded-full">
                      <div className="absolute left-1/2 -translate-x-1/2 -top-3 text-2xl">{sliderEmoji}</div>
                      <div className="absolute left-0 top-0 h-full w-1/2 bg-white rounded-full" />
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-white/60 text-sm mb-3 block">Choose emoji</label>
                    <div className="grid grid-cols-8 gap-2">
                      {['❤️', '🔥', '😍', '👏', '😢', '😮', '😂', '🙌', '💯', '✨', '⭐', '💪', '🎉', '🥳', '😎', '🤩'].map(emoji => (
                        <button
                          key={emoji}
                          onClick={() => setSliderEmoji(emoji)}
                          className={`text-2xl h-12 flex items-center justify-center rounded-xl transition-all ${
                            sliderEmoji === emoji ? 'bg-white/20 scale-110' : 'bg-white/5'
                          }`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <button
                    onClick={addSliderElement}
                    className="w-full bg-gradient-to-r from-orange-400 to-pink-500 text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-5 h-5" />
                    Add Slider
                  </button>
                </div>
              </BottomSheet>
            )}

            {stickerType === 'location' && (
              <BottomSheet title="Add Location" onClose={() => { setStickerType(null); setShowStickerSheet(false); }}>
                <div className="space-y-4 pt-2">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                    <input
                      type="text"
                      value={locationText}
                      onChange={(e) => setLocationText(e.target.value)}
                      placeholder="Search locations..."
                      className="w-full bg-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-white/40 outline-none"
                      autoFocus
                    />
                  </div>
                  
                  <div className="space-y-1">
                    {[
                      { name: 'Tequila, Jalisco', emoji: '🥃' },
                      { name: 'Mexico City, Mexico', emoji: '🇲🇽' },
                      { name: 'Los Angeles, CA', emoji: '🌴' },
                      { name: 'Miami Beach, FL', emoji: '🏖️' },
                      { name: 'New York City', emoji: '🗽' },
                    ].map(loc => (
                      <button
                        key={loc.name}
                        onClick={() => { setLocationText(loc.name); addLocationElement(); }}
                        className="w-full flex items-center gap-4 p-4 bg-white/5 hover:bg-white/10 rounded-xl transition-colors"
                      >
                        <span className="text-2xl">{loc.emoji}</span>
                        <span className="text-white font-medium">{loc.name}</span>
                      </button>
                    ))}
                  </div>
                  
                  {locationText && (
                    <button
                      onClick={addLocationElement}
                      className="w-full bg-gradient-to-r from-emerald-400 to-teal-600 text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2"
                    >
                      <MapPin className="w-5 h-5" />
                      Add "{locationText}"
                    </button>
                  )}
                </div>
              </BottomSheet>
            )}

            {stickerType === 'mention' && (
              <BottomSheet title="Mention Someone" onClose={() => { setStickerType(null); setShowStickerSheet(false); }}>
                <div className="space-y-4 pt-2">
                  <div className="relative">
                    <AtSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                    <input
                      type="text"
                      value={mentionText}
                      onChange={(e) => setMentionText(e.target.value)}
                      placeholder="Search people..."
                      className="w-full bg-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-white/40 outline-none"
                      autoFocus
                    />
                  </div>
                  
                  <div className="space-y-1">
                    {[
                      { username: 'tequila_lover', name: 'Maria Garcia', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=40' },
                      { username: 'agave_master', name: 'Carlos Rodriguez', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40' },
                      { username: 'mezcal_queen', name: 'Sofia Martinez', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=40' },
                    ].map(user => (
                      <button
                        key={user.username}
                        onClick={() => { setMentionText(user.username); addMentionElement(); }}
                        className="w-full flex items-center gap-4 p-4 bg-white/5 hover:bg-white/10 rounded-xl transition-colors"
                      >
                        <img src={user.avatar} alt="" className="w-12 h-12 rounded-full object-cover" />
                        <div className="text-left">
                          <p className="text-white font-semibold">{user.name}</p>
                          <p className="text-white/60 text-sm">@{user.username}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                  
                  {mentionText && (
                    <button
                      onClick={addMentionElement}
                      className="w-full bg-gradient-to-r from-violet-500 to-indigo-600 text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2"
                    >
                      <AtSign className="w-5 h-5" />
                      Add @{mentionText}
                    </button>
                  )}
                </div>
              </BottomSheet>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );

  return createPortal(modalContent, document.body);
}
