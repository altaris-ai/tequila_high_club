import { useState, useRef, useEffect, useCallback, TouchEvent as ReactTouchEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  X, Camera, ChevronDown, Check, ChevronLeft, 
  Type, Smile, Music2, Palette, 
  Undo2, Redo2, Download, Send, 
  BarChart3, MessageCircle, Timer, MapPin, AtSign, Hash,
  Sparkles, Search, Play, Pause, Volume2, VolumeX,
  Brush, Eraser, Circle, Square,
  AlignLeft, AlignCenter, AlignRight,
  Bold, Italic, Underline, RotateCcw, ZoomIn,
  Image as ImageIcon, Grid3X3, Calendar, Save, Users, Clock,
  RefreshCcw, Wand2
} from "lucide-react";
import { motion, AnimatePresence, PanInfo } from "framer-motion";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAppUser } from "@/hooks/use-app-user";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { createPortal } from "react-dom";

interface CreateStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Step = 'camera' | 'gallery' | 'edit';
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

interface DrawPath {
  points: { x: number; y: number }[];
  color: string;
  size: number;
  isEraser: boolean;
}

interface HistoryState {
  elements: DraggableElement[];
  drawPaths: DrawPath[];
  activeFilter: string;
  selectedMusic: typeof musicTracks[0] | null;
}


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
  const [step, setStep] = useState<Step>('camera');
  const [editMode, setEditMode] = useState<EditMode>('none');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  
  const [showEffectsMenu, setShowEffectsMenu] = useState(false);
  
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
  const [drawPaths, setDrawPaths] = useState<DrawPath[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPath, setCurrentPath] = useState<DrawPath | null>(null);
  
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
  
  const [gifSearchQuery, setGifSearchQuery] = useState('');
  const [gifResults, setGifResults] = useState<any[]>([]);
  const [isLoadingGifs, setIsLoadingGifs] = useState(false);
  const [showMusicSearch, setShowMusicSearch] = useState(false);
  const [musicSearchQuery, setMusicSearchQuery] = useState('');
  const [musicResults, setMusicResults] = useState<any[]>([]);
  const [isPlayingPreview, setIsPlayingPreview] = useState<number | null>(null);
  const [boomerangMode, setBoomerangMode] = useState(false);
  const [layoutMode, setLayoutMode] = useState<'single' | '2x1' | '1x2' | '2x2' | '3'>('single');
  const [layoutImages, setLayoutImages] = useState<string[]>([]);
  const [showLayoutPicker, setShowLayoutPicker] = useState(false);
  const [showScheduler, setShowScheduler] = useState(false);
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [showDrafts, setShowDrafts] = useState(false);
  const [showCloseFriendsManager, setShowCloseFriendsManager] = useState(false);
  const [showArEffects, setShowArEffects] = useState(false);
  const [selectedArEffect, setSelectedArEffect] = useState<any>(null);
  
  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  
  const [deviceImages, setDeviceImages] = useState<string[]>([]);
  const [hasMediaAccess, setHasMediaAccess] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { userId } = useAppUser();
  
  
  const elementsRef = useRef(elements);
  const drawPathsRef = useRef(drawPaths);
  const activeFilterRef = useRef(activeFilter);
  const selectedMusicRef = useRef(selectedMusic);
  const historyRef = useRef(history);
  const historyIndexRef = useRef(historyIndex);

  useEffect(() => { elementsRef.current = elements; }, [elements]);
  useEffect(() => { drawPathsRef.current = drawPaths; }, [drawPaths]);
  useEffect(() => { activeFilterRef.current = activeFilter; }, [activeFilter]);
  useEffect(() => { selectedMusicRef.current = selectedMusic; }, [selectedMusic]);
  useEffect(() => { historyRef.current = history; }, [history]);
  useEffect(() => { historyIndexRef.current = historyIndex; }, [historyIndex]);

  const saveToHistory = useCallback(() => {
    const newState: HistoryState = {
      elements: [...elementsRef.current],
      drawPaths: [...drawPathsRef.current],
      activeFilter: activeFilterRef.current,
      selectedMusic: selectedMusicRef.current,
    };
    
    const newHistory = historyRef.current.slice(0, historyIndexRef.current + 1);
    newHistory.push(newState);
    
    if (newHistory.length > 50) newHistory.shift();
    
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, []);

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const prevState = history[historyIndex - 1];
      setElements(prevState.elements);
      setDrawPaths(prevState.drawPaths);
      setActiveFilter(prevState.activeFilter);
      setSelectedMusic(prevState.selectedMusic);
      setHistoryIndex(historyIndex - 1);
      hapticFeedback('light');
    }
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextState = history[historyIndex + 1];
      setElements(nextState.elements);
      setDrawPaths(nextState.drawPaths);
      setActiveFilter(nextState.activeFilter);
      setSelectedMusic(nextState.selectedMusic);
      setHistoryIndex(historyIndex + 1);
      hapticFeedback('light');
    }
  }, [history, historyIndex]);

  const requestMediaAccess = async () => {
    try {
      if ('mediaDevices' in navigator && 'getUserMedia' in navigator.mediaDevices) {
        await navigator.mediaDevices.getUserMedia({ video: true });
        setHasMediaAccess(true);
        hapticFeedback('success');
      }
    } catch (err) {
      console.log('Camera access denied');
    }
  };

  const openCamera = () => {
    hapticFeedback('light');
    if (cameraInputRef.current) {
      cameraInputRef.current.click();
    }
  };

  const openGallery = () => {
    hapticFeedback('light');
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const renderElementToCanvas = (ctx: CanvasRenderingContext2D, element: DraggableElement, canvasWidth: number, canvasHeight: number) => {
    const x = (element.x / 100) * canvasWidth;
    const y = (element.y / 100) * canvasHeight;
    
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((element.rotation * Math.PI) / 180);
    ctx.scale(element.scale, element.scale);
    
    switch (element.type) {
      case 'text':
        const style = element.content.style as TextStyle;
        const fontFamily = fonts.find(f => f.id === style.font)?.family || 'system-ui';
        ctx.font = `${style.isBold ? 'bold ' : ''}${style.isItalic ? 'italic ' : ''}48px ${fontFamily}`;
        ctx.fillStyle = style.backgroundColor !== 'transparent' ? style.backgroundColor : 'rgba(0,0,0,0.6)';
        const textWidth = ctx.measureText(element.content.text).width;
        ctx.fillRect(-textWidth/2 - 20, -30, textWidth + 40, 70);
        ctx.fillStyle = style.color;
        ctx.textAlign = style.alignment;
        ctx.textBaseline = 'middle';
        ctx.fillText(element.content.text, 0, 5);
        break;
      
      case 'sticker':
        ctx.font = '120px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(element.content.emoji, 0, 0);
        break;
      
      case 'location':
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        const locText = element.content.name;
        ctx.font = 'bold 32px system-ui';
        const locWidth = ctx.measureText(locText).width;
        ctx.beginPath();
        ctx.roundRect(-locWidth/2 - 40, -25, locWidth + 80, 50, 25);
        ctx.fill();
        ctx.fillStyle = '#111';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(locText, 10, 0);
        break;
      
      case 'mention':
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        const mentionText = `@${element.content.username}`;
        ctx.font = 'bold 32px system-ui';
        const mentionWidth = ctx.measureText(mentionText).width;
        ctx.beginPath();
        ctx.roundRect(-mentionWidth/2 - 20, -22, mentionWidth + 40, 44, 22);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(mentionText, 0, 0);
        break;
      
      case 'poll':
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.roundRect(-160, -100, 320, 200, 20);
        ctx.fill();
        ctx.fillStyle = '#111';
        ctx.font = 'bold 28px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(element.content.question, 0, -60);
        element.content.options.forEach((opt: string, i: number) => {
          ctx.fillStyle = i === 0 ? '#FF5F6D' : '#f0f0f0';
          ctx.beginPath();
          ctx.roundRect(-140, -20 + i * 55, 280, 45, 22);
          ctx.fill();
          ctx.fillStyle = i === 0 ? '#fff' : '#333';
          ctx.font = 'bold 24px system-ui';
          ctx.fillText(opt, 0, 5 + i * 55);
        });
        break;
      
      case 'question':
        const gradient1 = ctx.createLinearGradient(-160, -80, 160, 80);
        gradient1.addColorStop(0, '#833AB4');
        gradient1.addColorStop(0.5, '#C13584');
        gradient1.addColorStop(1, '#E1306C');
        ctx.fillStyle = gradient1;
        ctx.beginPath();
        ctx.roundRect(-160, -80, 320, 160, 20);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 28px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(element.content.prompt, 0, -30);
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.beginPath();
        ctx.roundRect(-140, 10, 280, 50, 12);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font = '22px system-ui';
        ctx.fillText(element.content.response || 'Type your answer...', 0, 35);
        break;
      
      case 'countdown':
        const gradient2 = ctx.createLinearGradient(-130, -80, 130, 80);
        gradient2.addColorStop(0, '#00B4DB');
        gradient2.addColorStop(1, '#0083B0');
        ctx.fillStyle = gradient2;
        ctx.beginPath();
        ctx.roundRect(-130, -80, 260, 160, 20);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.beginPath();
        ctx.arc(0, -40, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 26px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(element.content.title, 0, 10);
        ctx.font = 'bold 20px system-ui';
        ctx.fillText('00D 00H 00M', 0, 50);
        break;
      
      case 'slider':
        const gradient3 = ctx.createLinearGradient(-160, 0, 160, 0);
        gradient3.addColorStop(0, '#F7971E');
        gradient3.addColorStop(1, '#FFD200');
        ctx.fillStyle = gradient3;
        ctx.beginPath();
        ctx.roundRect(-160, -40, 320, 80, 20);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.roundRect(-140, -4, 280, 8, 4);
        ctx.fill();
        const sliderPos = (element.content.value / 100) * 280 - 140;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.roundRect(-140, -4, sliderPos + 140, 8, 4);
        ctx.fill();
        ctx.font = '48px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(element.content.emoji, sliderPos, -4);
        break;
      
      case 'gif':
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.roundRect(-60, -60, 120, 120, 12);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 24px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('GIF', 0, 0);
        break;
    }
    
    ctx.restore();
  };

  const createStoryMutation = useMutation({
    mutationFn: async () => {
      if (!mediaFile) throw new Error("No media selected");
      
      let base64Data: string;
      let duration: number;
      
      if (mediaType === 'video') {
        const reader = new FileReader();
        base64Data = await new Promise<string>((resolve) => {
          reader.onload = () => resolve(reader.result as string);
          reader.readAsDataURL(mediaFile);
        });
        
        const video = document.createElement('video');
        video.src = mediaPreview!;
        await new Promise<void>((resolve) => {
          video.onloadedmetadata = () => resolve();
        });
        duration = Math.min(60, Math.ceil(video.duration));
      } else {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error("Could not create canvas");
        
        canvas.width = 1080;
        canvas.height = 1920;
        
        const img = new Image();
        img.crossOrigin = 'anonymous';
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = reject;
          img.src = mediaPreview!;
        });
        
        const filter = photoFilters.find(f => f.id === activeFilter)?.css || '';
        if (filter) ctx.filter = filter;
        
        const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
        const imgX = (canvas.width - img.width * scale) / 2;
        const imgY = (canvas.height - img.height * scale) / 2;
        ctx.drawImage(img, imgX, imgY, img.width * scale, img.height * scale);
        
        ctx.filter = 'none';
        
        drawPaths.forEach(path => {
          if (path.points.length < 2) return;
          ctx.beginPath();
          ctx.strokeStyle = path.isEraser ? 'rgba(0,0,0,1)' : path.color;
          ctx.lineWidth = path.size * 3;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.globalCompositeOperation = path.isEraser ? 'destination-out' : 'source-over';
          
          ctx.moveTo(path.points[0].x * canvas.width / 100, path.points[0].y * canvas.height / 100);
          for (let i = 1; i < path.points.length; i++) {
            ctx.lineTo(path.points[i].x * canvas.width / 100, path.points[i].y * canvas.height / 100);
          }
          ctx.stroke();
        });
        
        ctx.globalCompositeOperation = 'source-over';
        
        elements.forEach(el => {
          renderElementToCanvas(ctx, el, canvas.width, canvas.height);
        });
        
        base64Data = canvas.toDataURL('image/jpeg', 0.92);
        duration = 5;
      }
      
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);
      
      if (!userId) throw new Error("Not logged in");
      const response = await fetch('/api/stories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          mediaUrl: base64Data,
          mediaType,
          duration,
          expiresAt: expiresAt.toISOString(),
          elements: elements,
          filter: activeFilter,
          music: selectedMusic,
          isCloseFriends,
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
      hapticFeedback('error');
      toast({ title: "Failed to share", description: "Please try again.", variant: "destructive" });
    },
  });

  const handleSelectImage = async (imgUrl: string) => {
    try {
      hapticFeedback('light');
      const response = await fetch(imgUrl);
      const blob = await response.blob();
      const file = new File([blob], `story-${Date.now()}.jpg`, { type: 'image/jpeg' });
      setMediaFile(file);
      setMediaType('image');
      setMediaPreview(imgUrl);
      setStep('edit');
      setTimeout(() => saveToHistory(), 0);
    } catch {
      toast({ title: "Failed to load image", variant: "destructive" });
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    hapticFeedback('medium');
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
          hapticFeedback('error');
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
    setTimeout(() => saveToHistory(), 0);
  };

  const startCamera = async (withAudio: boolean = false) => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1080 }, height: { ideal: 1920 } },
        audio: withAudio
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.muted = true; // Prevent audio feedback
        await videoRef.current.play();
        setIsCameraReady(true);
      }
    } catch (err) {
      streamRef.current = null;
      setIsCameraReady(false);
      // If audio request failed, try video-only fallback
      if (withAudio) {
        toast({ title: "Microphone access denied", description: "Video will be recorded without audio" });
        // Retry without audio
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode, width: { ideal: 1080 }, height: { ideal: 1920 } },
            audio: false
          });
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.muted = true;
            await videoRef.current.play();
            setIsCameraReady(true);
          }
        } catch {
          streamRef.current = null;
          setIsCameraReady(false);
        }
      }
    }
  };

  const stopCamera = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    // Only stop MediaRecorder if it's actually recording
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraReady(false);
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  const startRecording = async () => {
    if (!streamRef.current || isRecording) return;
    
    // Restart camera with audio for video recording
    if (!streamRef.current.getAudioTracks().length) {
      await startCamera(true);
      // Wait for stream to be ready
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    if (!streamRef.current) return;
    
    recordedChunksRef.current = [];
    
    try {
      // Find a supported mimeType
      let mimeType: string | undefined;
      const mimeTypes = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
      for (const type of mimeTypes) {
        if (MediaRecorder.isTypeSupported(type)) {
          mimeType = type;
          break;
        }
      }
      
      // Create MediaRecorder with or without explicit mimeType
      const mediaRecorder = mimeType 
        ? new MediaRecorder(streamRef.current, { mimeType })
        : new MediaRecorder(streamRef.current);
      mediaRecorderRef.current = mediaRecorder;
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        // Clear timer in onstop to handle all stop scenarios
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
        const actualMimeType = mediaRecorder.mimeType || 'video/webm';
        const extension = actualMimeType.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(recordedChunksRef.current, { type: actualMimeType });
        const file = new File([blob], `recording.${extension}`, { type: actualMimeType });
        setMediaFile(file);
        setMediaPreview(URL.createObjectURL(blob));
        setMediaType('video');
        setIsRecording(false);
        setRecordingSeconds(0);
        setStep('edit');
        setTimeout(() => saveToHistory(), 0);
        hapticSuccess();
        // Clean up stream after UI transition
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        }
        setIsCameraReady(false);
      };
      
      mediaRecorder.onerror = () => {
        // Clean up on error
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
        setIsRecording(false);
        setRecordingSeconds(0);
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        }
        setIsCameraReady(false);
        toast({ title: "Recording failed", description: "An error occurred during recording", variant: "destructive" });
      };
      
      mediaRecorder.start(100); // Collect data every 100ms
      setIsRecording(true);
      setRecordingSeconds(0);
      hapticFeedback('medium');
      
      // Start timer
      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds(prev => {
          if (prev >= 60) {
            stopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
      
    } catch (err) {
      toast({ title: "Recording failed", description: "Your browser may not support video recording", variant: "destructive" });
    }
  };

  const stopRecording = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    // Only stop if actually recording
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !isCameraReady) return;
    hapticFeedback('medium');
    
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1080;
    canvas.height = video.videoHeight || 1920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], 'capture.jpg', { type: 'image/jpeg' });
        setMediaFile(file);
        setMediaPreview(URL.createObjectURL(blob));
        setMediaType('image');
        stopCamera();
        setStep('edit');
        setTimeout(() => saveToHistory(), 0);
      }
    }, 'image/jpeg', 0.92);
  };

  const flipCamera = () => {
    hapticFeedback('light');
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  };

  useEffect(() => {
    if (step === 'camera' && isOpen) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [step, isOpen, facingMode]);

  const saveDraft = async () => {
    if (!mediaPreview) return;
    try {
      await fetch('/api/story-drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mediaUrl: mediaPreview,
          mediaType: mediaPreview.startsWith('data:video') ? 'video' : 'image',
          stickers: elements.map(el => ({ type: el.type, content: el.content, x: el.x, y: el.y, scale: el.scale, rotation: el.rotation })),
          music: selectedMusic ? { id: selectedMusic.id, name: selectedMusic.name, artist: selectedMusic.artist } : null,
          filter: activeFilter,
          drawPaths: drawPaths,
        }),
        credentials: 'include',
      });
      toast({ title: "Draft Saved", description: "Your story has been saved as a draft" });
      hapticSuccess();
    } catch (err) {
      toast({ title: "Error", description: "Failed to save draft", variant: "destructive" });
    }
  };

  const handleClose = () => {
    if (mediaPreview?.startsWith('blob:')) URL.revokeObjectURL(mediaPreview);
    stopCamera();
    setMediaFile(null);
    setMediaPreview(null);
    setStep('camera');
    setEditMode('none');
    setElements([]);
    setSelectedMusic(null);
    setDrawPaths([]);
    setActiveFilter('none');
    setCurrentText('');
    setIsCloseFriends(false);
    setHistory([]);
    setHistoryIndex(-1);
    onClose();
  };

  const handleBack = () => {
    hapticFeedback('light');
    if (step === 'edit') {
      if (mediaPreview?.startsWith('blob:')) URL.revokeObjectURL(mediaPreview);
      setMediaFile(null);
      setMediaPreview(null);
      setStep('camera');
      setEditMode('none');
      setElements([]);
      setDrawPaths([]);
      setHistory([]);
      setHistoryIndex(-1);
    } else if (step === 'gallery') {
      setStep('camera');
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
    setTimeout(() => saveToHistory(), 0);
  };

  const updateElement = (id: string, updates: Partial<DraggableElement>) => {
    setElements(prev => prev.map(el => el.id === id ? { ...el, ...updates } : el));
  };

  const removeElement = (id: string) => {
    setElements(prev => prev.filter(el => el.id !== id));
    if (activeElementId === id) setActiveElementId(null);
    hapticFeedback('light');
    setTimeout(() => saveToHistory(), 0);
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
      content: { question: pollQuestion, options: [...pollOptions], votes: [0, 0] },
    });
    setPollQuestion('');
    setPollOptions(['', '']);
    setStickerType(null);
    setShowStickerSheet(false);
  };

  const addQuestionElement = () => {
    addElement({
      type: 'question',
      content: { prompt: questionPrompt, response: '' },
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

  const searchGifs = async (query: string) => {
    if (!query.trim()) {
      setGifResults([]);
      return;
    }
    setIsLoadingGifs(true);
    try {
      const res = await fetch(`/api/gifs/search?q=${encodeURIComponent(query)}&limit=25`);
      const data = await res.json();
      setGifResults(data.gifs || []);
    } catch (error) {
      console.error('Error searching GIFs:', error);
      toast({ title: "Error", description: "Failed to search GIFs", variant: "destructive" });
    } finally {
      setIsLoadingGifs(false);
    }
  };

  const loadTrendingGifs = async () => {
    setIsLoadingGifs(true);
    try {
      const res = await fetch('/api/gifs/trending?limit=25');
      const data = await res.json();
      setGifResults(data.gifs || []);
    } catch (error) {
      console.error('Error loading trending GIFs:', error);
    } finally {
      setIsLoadingGifs(false);
    }
  };

  const addGifElement = (gif: any) => {
    addElement({
      type: 'gif',
      content: { url: gif.url, id: gif.id, title: gif.title },
    });
    setGifSearchQuery('');
    setGifResults([]);
    setStickerType(null);
    setShowStickerSheet(false);
  };

  const searchMusic = async (query: string) => {
    if (!query.trim()) {
      setMusicResults([]);
      return;
    }
    try {
      const res = await fetch(`/api/story-music/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      setMusicResults(data || []);
    } catch (error) {
      console.error('Error searching music:', error);
    }
  };

  const loadPopularMusic = async () => {
    try {
      const res = await fetch('/api/story-music/popular');
      const data = await res.json();
      setMusicResults(data || []);
    } catch (error) {
      console.error('Error loading popular music:', error);
    }
  };

  const handleCanvasTouchStart = (e: ReactTouchEvent<HTMLCanvasElement>) => {
    if (editMode !== 'draw') return;
    e.preventDefault();
    
    const canvas = canvasRef.current;
    const container = canvasContainerRef.current;
    if (!canvas || !container) return;
    
    const touch = e.touches[0];
    const rect = container.getBoundingClientRect();
    const x = ((touch.clientX - rect.left) / rect.width) * 100;
    const y = ((touch.clientY - rect.top) / rect.height) * 100;
    
    setIsDrawing(true);
    setCurrentPath({
      points: [{ x, y }],
      color: drawColor,
      size: brushSize,
      isEraser,
    });
    
    hapticFeedback('light');
  };

  const handleCanvasTouchMove = (e: ReactTouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || editMode !== 'draw' || !currentPath) return;
    e.preventDefault();
    
    const container = canvasContainerRef.current;
    if (!container) return;
    
    const touch = e.touches[0];
    const rect = container.getBoundingClientRect();
    const x = ((touch.clientX - rect.left) / rect.width) * 100;
    const y = ((touch.clientY - rect.top) / rect.height) * 100;
    
    setCurrentPath(prev => prev ? {
      ...prev,
      points: [...prev.points, { x, y }],
    } : null);
  };

  const handleCanvasTouchEnd = () => {
    if (!isDrawing || !currentPath) return;
    
    if (currentPath.points.length > 1) {
      setDrawPaths(prev => [...prev, currentPath]);
      setTimeout(() => saveToHistory(), 0);
    }
    
    setIsDrawing(false);
    setCurrentPath(null);
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (editMode !== 'draw') return;
    
    const container = canvasContainerRef.current;
    if (!container) return;
    
    const rect = container.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    
    setIsDrawing(true);
    setCurrentPath({
      points: [{ x, y }],
      color: drawColor,
      size: brushSize,
      isEraser,
    });
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || editMode !== 'draw' || !currentPath) return;
    
    const container = canvasContainerRef.current;
    if (!container) return;
    
    const rect = container.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    
    setCurrentPath(prev => prev ? {
      ...prev,
      points: [...prev.points, { x, y }],
    } : null);
  };

  const handleCanvasMouseUp = () => {
    if (!isDrawing || !currentPath) return;
    
    if (currentPath.points.length > 1) {
      setDrawPaths(prev => [...prev, currentPath]);
      setTimeout(() => saveToHistory(), 0);
    }
    
    setIsDrawing(false);
    setCurrentPath(null);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const allPaths = currentPath ? [...drawPaths, currentPath] : drawPaths;
    
    allPaths.forEach(path => {
      if (path.points.length < 2) return;
      
      ctx.beginPath();
      ctx.strokeStyle = path.isEraser ? 'rgba(0,0,0,0)' : path.color;
      ctx.lineWidth = path.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalCompositeOperation = path.isEraser ? 'destination-out' : 'source-over';
      
      ctx.moveTo(path.points[0].x * canvas.width / 100, path.points[0].y * canvas.height / 100);
      for (let i = 1; i < path.points.length; i++) {
        ctx.lineTo(path.points[i].x * canvas.width / 100, path.points[i].y * canvas.height / 100);
      }
      ctx.stroke();
    });
    
    ctx.globalCompositeOperation = 'source-over';
  }, [drawPaths, currentPath]);

  useEffect(() => {
    return () => {
      if (mediaPreview?.startsWith('blob:')) URL.revokeObjectURL(mediaPreview);
    };
  }, [mediaPreview]);

  if (!isOpen) return null;

  const DraggableSticker = ({ element }: { element: DraggableElement }) => {
    const [localPos, setLocalPos] = useState({ x: element.x, y: element.y });
    const [scale, setScale] = useState(element.scale);
    const [rotation, setRotation] = useState(element.rotation);
    const [initialDistance, setInitialDistance] = useState<number | null>(null);
    const [initialAngle, setInitialAngle] = useState<number | null>(null);
    const [initialScale, setInitialScale] = useState(1);
    const [initialRotation, setInitialRotation] = useState(0);
    const isActive = activeElementId === element.id;
    const elementRef = useRef<HTMLDivElement>(null);
    const containerRef = canvasContainerRef;

    useEffect(() => {
      setLocalPos({ x: element.x, y: element.y });
    }, [element.x, element.y]);

    const handleDrag = (e: any, info: PanInfo) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pctPerPx = 100 / rect.width;
      const newX = localPos.x + info.delta.x * pctPerPx;
      const newY = localPos.y + info.delta.y * (100 / rect.height);
      const clampedX = Math.max(5, Math.min(95, newX));
      const clampedY = Math.max(5, Math.min(95, newY));
      setLocalPos({ x: clampedX, y: clampedY });
    };

    const handleDragEnd = () => {
      updateElement(element.id, { x: localPos.x, y: localPos.y });
      setTimeout(() => saveToHistory(), 0);
    };

    const handleTouchStart = (e: React.TouchEvent) => {
      if (e.touches.length === 2) {
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        const distance = Math.hypot(touch2.clientX - touch1.clientX, touch2.clientY - touch1.clientY);
        const angle = Math.atan2(touch2.clientY - touch1.clientY, touch2.clientX - touch1.clientX) * (180 / Math.PI);
        setInitialDistance(distance);
        setInitialAngle(angle);
        setInitialScale(scale);
        setInitialRotation(rotation);
      }
    };

    const handleTouchMove = (e: React.TouchEvent) => {
      if (e.touches.length === 2 && initialDistance !== null && initialAngle !== null) {
        e.preventDefault();
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        const distance = Math.hypot(touch2.clientX - touch1.clientX, touch2.clientY - touch1.clientY);
        const angle = Math.atan2(touch2.clientY - touch1.clientY, touch2.clientX - touch1.clientX) * (180 / Math.PI);
        
        const newScale = Math.max(0.5, Math.min(3, initialScale * (distance / initialDistance)));
        const newRotation = initialRotation + (angle - initialAngle);
        
        setScale(newScale);
        setRotation(newRotation);
        updateElement(element.id, { scale: newScale, rotation: newRotation });
      }
    };

    const handleTouchEnd = () => {
      if (initialDistance !== null) {
        setInitialDistance(null);
        setInitialAngle(null);
        setTimeout(() => saveToHistory(), 0);
      }
    };

    const renderContent = () => {
      switch (element.type) {
        case 'text':
          const style = element.content.style as TextStyle;
          const fontFamily = fonts.find(f => f.id === style.font)?.family || 'system-ui';
          return (
            <div 
              className={`px-4 py-2 rounded-xl shadow-lg`}
              style={{ 
                backgroundColor: style.backgroundColor !== 'transparent' ? style.backgroundColor : 'rgba(0,0,0,0.6)',
                textAlign: style.alignment,
                backdropFilter: 'blur(8px)',
              }}
            >
              <span 
                style={{ 
                  color: style.color, 
                  fontFamily,
                  fontWeight: style.isBold ? 'bold' : 'normal',
                  fontStyle: style.isItalic ? 'italic' : 'normal',
                  textShadow: '0 1px 3px rgba(0,0,0,0.3)',
                }}
                className="text-xl whitespace-pre-wrap"
              >
                {element.content.text}
              </span>
            </div>
          );
        
        case 'sticker':
          return (
            <span 
              className="text-6xl drop-shadow-xl select-none"
              style={{ textShadow: '0 4px 12px rgba(0,0,0,0.4)' }}
            >
              {element.content.emoji}
            </span>
          );
        
        case 'poll':
          return (
            <div className="bg-white rounded-[20px] p-4 w-72 shadow-2xl overflow-hidden">
              <p className="text-gray-900 font-bold text-center text-lg mb-4">{element.content.question}</p>
              <div className="space-y-2.5">
                {element.content.options.map((opt: string, i: number) => (
                  <button 
                    key={i}
                    onClick={(e) => { e.stopPropagation(); hapticFeedback('medium'); }}
                    className={`w-full py-3.5 px-4 rounded-2xl text-center font-semibold text-[15px] transition-all active:scale-[0.98] ${
                      i === 0 
                        ? 'bg-gradient-to-r from-[#FF5F6D] to-[#FFC371] text-white shadow-lg shadow-orange-200' 
                        : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          );
        
        case 'question':
          return (
            <div className="bg-gradient-to-br from-[#833AB4] via-[#C13584] to-[#E1306C] rounded-[20px] p-4 w-72 shadow-2xl">
              <p className="text-white font-bold text-center text-lg mb-3">{element.content.prompt}</p>
              <input
                type="text"
                placeholder="Type your answer..."
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => {
                  e.stopPropagation();
                  updateElement(element.id, { 
                    content: { ...element.content, response: e.target.value } 
                  });
                }}
                value={element.content.response || ''}
                className="w-full bg-white/20 backdrop-blur-sm rounded-xl py-3 px-4 text-center text-white placeholder:text-white/60 outline-none border border-white/20 focus:border-white/40 transition-colors"
              />
            </div>
          );
        
        case 'countdown':
          const endDate = new Date(element.content.endDate);
          const now = new Date();
          const diff = endDate.getTime() - now.getTime();
          const days = Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
          const hours = Math.max(0, Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)));
          const mins = Math.max(0, Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)));
          const secs = Math.max(0, Math.floor((diff % (1000 * 60)) / 1000));
          
          return (
            <div className="bg-gradient-to-br from-[#00B4DB] to-[#0083B0] rounded-[20px] p-5 w-60 shadow-2xl text-center">
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-3">
                <Timer className="w-6 h-6 text-white" />
              </div>
              <p className="text-white font-bold text-lg mb-4">{element.content.title}</p>
              <div className="flex justify-center gap-2">
                {[
                  { value: String(days).padStart(2, '0'), label: 'D' },
                  { value: String(hours).padStart(2, '0'), label: 'H' },
                  { value: String(mins).padStart(2, '0'), label: 'M' },
                  { value: String(secs).padStart(2, '0'), label: 'S' },
                ].map((item, i) => (
                  <div key={i} className="bg-white/20 backdrop-blur rounded-lg px-2.5 py-2 min-w-[42px]">
                    <span className="text-white font-bold text-lg">{item.value}</span>
                    <span className="text-white/60 text-xs ml-0.5">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        
        case 'slider':
          return (
            <div className="bg-gradient-to-r from-[#F7971E] to-[#FFD200] rounded-[20px] p-5 w-72 shadow-2xl">
              <div className="relative h-3 bg-white/30 rounded-full">
                <motion.div 
                  className="absolute -top-6 text-3xl cursor-pointer"
                  style={{ left: `${element.content.value}%`, transform: 'translateX(-50%)' }}
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0}
                  onDrag={(e, info) => {
                    e.stopPropagation();
                    const container = (e.target as HTMLElement).parentElement;
                    if (!container) return;
                    const rect = container.getBoundingClientRect();
                    const newValue = Math.max(0, Math.min(100, ((info.point.x - rect.left) / rect.width) * 100));
                    updateElement(element.id, { content: { ...element.content, value: newValue } });
                  }}
                >
                  {element.content.emoji}
                </motion.div>
                <div 
                  className="absolute left-0 top-0 h-full bg-white rounded-full transition-all"
                  style={{ width: `${element.content.value}%` }}
                />
              </div>
            </div>
          );
        
        case 'location':
          return (
            <div className="bg-white/95 backdrop-blur-md rounded-full px-5 py-2.5 shadow-xl flex items-center gap-2.5 border border-white/50">
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-rose-500 to-pink-500 flex items-center justify-center">
                <MapPin className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="text-gray-900 font-semibold text-[15px]">{element.content.name}</span>
            </div>
          );
        
        case 'mention':
          return (
            <div className="bg-black/50 backdrop-blur-md rounded-full px-5 py-2.5 shadow-xl border border-white/10">
              <span className="text-white font-semibold text-[15px]">@{element.content.username}</span>
            </div>
          );
        
        case 'gif':
          return (
            <div className="rounded-2xl overflow-hidden shadow-2xl border-2 border-white/20">
              <img 
                src={element.content.url} 
                alt={element.content.title || 'GIF'} 
                className="w-48 h-auto object-cover"
                style={{ maxHeight: '200px' }}
              />
            </div>
          );
        
        default:
          return null;
      }
    };

    return (
      <motion.div
        ref={elementRef}
        onPan={handleDrag}
        onPanEnd={handleDragEnd}
        onTap={() => { setActiveElementId(element.id); hapticFeedback('light'); }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="absolute cursor-grab active:cursor-grabbing select-none touch-none"
        style={{ 
          left: `${localPos.x}%`,
          top: `${localPos.y}%`,
          transform: `translate(-50%, -50%) scale(${scale}) rotate(${rotation}deg)`,
          zIndex: isActive ? 50 : 10,
        }}
        whileHover={{ scale: scale * 1.02 }}
      >
        {renderContent()}
        {isActive && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); removeElement(element.id); }}
              className="absolute -top-3 -right-3 w-7 h-7 bg-black/80 rounded-full flex items-center justify-center shadow-lg border border-white/20"
              aria-label="Remove element"
            >
              <X className="w-4 h-4 text-white" />
            </button>
            <div className="absolute -bottom-3 -right-3 w-7 h-7 bg-white/20 backdrop-blur rounded-full flex items-center justify-center border border-white/30">
              <ZoomIn className="w-3.5 h-3.5 text-white" />
            </div>
            <div className="absolute -bottom-3 -left-3 w-7 h-7 bg-white/20 backdrop-blur rounded-full flex items-center justify-center border border-white/30">
              <RotateCcw className="w-3.5 h-3.5 text-white" />
            </div>
          </>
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
            aria-label="Close sheet"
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
      <input 
        ref={fileInputRef} 
        type="file" 
        accept="image/*,video/*" 
        className="hidden" 
        onChange={handleFileSelect}
        aria-label="Select from gallery"
      />
      <input 
        ref={cameraInputRef} 
        type="file" 
        accept="image/*,video/*" 
        capture="environment"
        className="hidden" 
        onChange={handleFileSelect}
        aria-label="Take photo or video"
      />

      {step === 'camera' ? (
        <div className="flex flex-col h-full bg-black">
          {/* Full-frame camera view */}
          <div className="flex-1 relative overflow-hidden">
            {/* Live camera feed */}
            <video 
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="absolute inset-0 w-full h-full object-cover"
              style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }}
            />
            
            {/* Camera not ready overlay */}
            {!isCameraReady && (
              <button 
                onClick={() => startCamera()}
                className="absolute inset-0 bg-zinc-900 flex items-center justify-center"
              >
                <div className="text-center">
                  <Camera className="w-12 h-12 text-white/30 mx-auto mb-3" />
                  <p className="text-white/50 text-sm">Tap to enable camera</p>
                </div>
              </button>
            )}

            {/* Top controls */}
            <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-4 pt-4 safe-area-inset-top">
              <button 
                onClick={handleClose}
                className="w-10 h-10 flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-7 h-7 text-white drop-shadow-lg" />
              </button>
              
              <div className="flex-1" />
              
              {/* Flash toggle */}
              <button 
                className="w-10 h-10 flex items-center justify-center"
                aria-label="Toggle flash"
              >
                <svg className="w-6 h-6 text-white drop-shadow-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                  <line x1="2" y1="2" x2="22" y2="22" />
                </svg>
              </button>
            </div>

            {/* Right side effect buttons */}
            <div className="absolute right-4 top-1/2 -translate-y-1/2 z-10 flex flex-col items-end gap-4">
              <button 
                onClick={() => { setStep('gallery'); hapticFeedback('light'); }}
                className="flex items-center gap-2 group"
                aria-label="Create text story"
              >
                <span className="text-white text-[15px] font-medium drop-shadow-lg opacity-90">Create</span>
                <div className="w-11 h-11 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-lg">Aa</span>
                </div>
              </button>
              
              <button 
                onClick={() => { setBoomerangMode(!boomerangMode); hapticFeedback('medium'); toast({ title: boomerangMode ? "Boomerang Off" : "Boomerang On", description: boomerangMode ? "Normal video mode" : "Creates looping back-and-forth videos" }); }}
                className="flex items-center gap-2"
                aria-label="Boomerang mode"
              >
                <span className="text-white text-[15px] font-medium drop-shadow-lg opacity-90">Boomerang</span>
                <div className={`w-11 h-11 backdrop-blur-sm rounded-full flex items-center justify-center ${boomerangMode ? 'bg-purple-500' : 'bg-black/30'}`}>
                  <RefreshCcw className="w-5 h-5 text-white" />
                </div>
              </button>
              
              <button 
                onClick={() => { setShowLayoutPicker(true); hapticFeedback('light'); }}
                className="flex items-center gap-2"
                aria-label="Layout mode"
              >
                <span className="text-white text-[15px] font-medium drop-shadow-lg opacity-90">Layout</span>
                <div className={`w-11 h-11 backdrop-blur-sm rounded-full flex items-center justify-center ${layoutMode !== 'single' ? 'bg-blue-500' : 'bg-black/30'}`}>
                  <Grid3X3 className="w-5 h-5 text-white" />
                </div>
              </button>
              
              <button 
                onClick={() => setShowEffectsMenu(!showEffectsMenu)}
                className="flex items-center gap-2"
                aria-label="More effects"
              >
                <ChevronDown className={`w-5 h-5 text-white drop-shadow-lg transition-transform ${showEffectsMenu ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {/* Bottom controls */}
            <div className="absolute bottom-0 left-0 right-0 z-10 safe-area-inset-bottom">
              {/* Capture button row */}
              <div className="flex items-center justify-center px-6 pb-10 relative">
                {/* Gallery thumbnail - left side */}
                <button 
                  onClick={() => { setStep('gallery'); hapticFeedback('light'); }}
                  className="absolute left-6 w-12 h-12 rounded-xl overflow-hidden border-2 border-white/30"
                  aria-label="Open gallery"
                >
                  <div className="w-full h-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                    <ImageIcon className="w-6 h-6 text-white" />
                  </div>
                </button>

                {/* Capture button: tap for photo, hold for video */}
                <div className="relative flex items-center justify-center">
                  {/* Progress ring with gradient - only visible when recording */}
                  <svg className="absolute w-[88px] h-[88px] -rotate-90 pointer-events-none" viewBox="0 0 88 88">
                    <defs>
                      <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#D946EF" />
                        <stop offset="50%" stopColor="#EC4899" />
                        <stop offset="100%" stopColor="#F43F5E" />
                      </linearGradient>
                    </defs>
                    {/* Background track - always visible when recording */}
                    {isRecording && (
                      <circle
                        cx="44"
                        cy="44"
                        r="40"
                        fill="none"
                        stroke="rgba(255,255,255,0.2)"
                        strokeWidth="4"
                      />
                    )}
                    {/* Progress arc */}
                    {isRecording && (
                      <circle
                        cx="44"
                        cy="44"
                        r="40"
                        fill="none"
                        stroke="url(#progressGradient)"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray={`${(recordingSeconds / 60) * 251} 251`}
                        style={{ transition: 'stroke-dasharray 1s linear' }}
                      />
                    )}
                  </svg>
                  
                  <button 
                    onTouchStart={(e) => {
                      e.preventDefault();
                      if (isRecording) return;
                      const startTime = Date.now();
                      const holdTimer = setTimeout(() => {
                        startRecording();
                      }, 200);
                      (e.currentTarget as any)._holdTimer = holdTimer;
                      (e.currentTarget as any)._startTime = startTime;
                    }}
                    onTouchEnd={(e) => {
                      e.preventDefault();
                      const holdTimer = (e.currentTarget as any)._holdTimer;
                      const startTime = (e.currentTarget as any)._startTime;
                      if (holdTimer) clearTimeout(holdTimer);
                      
                      if (isRecording) {
                        stopRecording();
                      } else if (Date.now() - startTime < 200) {
                        capturePhoto();
                      }
                    }}
                    onMouseDown={(e) => {
                      if (isRecording) return;
                      const startTime = Date.now();
                      const holdTimer = setTimeout(() => {
                        startRecording();
                      }, 200);
                      (e.currentTarget as any)._holdTimer = holdTimer;
                      (e.currentTarget as any)._startTime = startTime;
                    }}
                    onMouseUp={(e) => {
                      const holdTimer = (e.currentTarget as any)._holdTimer;
                      const startTime = (e.currentTarget as any)._startTime;
                      if (holdTimer) clearTimeout(holdTimer);
                      
                      if (isRecording) {
                        stopRecording();
                      } else if (Date.now() - startTime < 200) {
                        capturePhoto();
                      }
                    }}
                    onMouseLeave={() => {
                      if (isRecording) {
                        stopRecording();
                      }
                    }}
                    className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${
                      isRecording 
                        ? 'bg-zinc-700 scale-105' 
                        : 'border-[5px] border-white active:scale-95'
                    }`}
                    aria-label={isRecording ? 'Stop recording' : 'Tap for photo, hold for video'}
                  >
                    {isRecording ? (
                      <div className="w-7 h-7 bg-white rounded-[6px]" />
                    ) : (
                      <div className="w-[60px] h-[60px] bg-white rounded-full" />
                    )}
                  </button>
                </div>

                {/* Flip camera - right side */}
                <button 
                  onClick={flipCamera}
                  className="absolute right-6 w-12 h-12 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center"
                  aria-label="Flip camera"
                >
                  <RotateCcw className="w-6 h-6 text-white" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : step === 'gallery' ? (
        <div className="flex flex-col h-full bg-black">
          {/* Gallery header */}
          <div className="flex items-center justify-between px-4 h-14 shrink-0">
            <button onClick={handleBack} aria-label="Back" className="w-10 h-10 flex items-center justify-center">
              <ChevronLeft className="w-7 h-7 text-white" />
            </button>
            <span className="text-white font-semibold text-[17px]">Select Photo</span>
            <div className="w-10" />
          </div>

          {/* Native gallery picker - triggers device photo library */}
          <div className="flex-1 flex flex-col items-center justify-center px-6">
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*,video/*"
              capture={undefined}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = (event) => {
                    const dataUrl = event.target?.result as string;
                    handleSelectImage(dataUrl);
                  };
                  reader.readAsDataURL(file);
                }
              }}
              className="hidden"
            />
            
            <div className="text-center mb-8">
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                <ImageIcon className="w-12 h-12 text-white" />
              </div>
              <h2 className="text-white text-xl font-semibold mb-2">Choose from Gallery</h2>
              <p className="text-white/60 text-sm">Select a photo or video from your device</p>
            </div>
            
            <button
              onClick={() => {
                hapticFeedback('medium');
                galleryInputRef.current?.click();
              }}
              className="w-full max-w-xs bg-white text-black py-4 rounded-2xl font-semibold text-[17px] active:scale-95 transition-transform mb-4"
            >
              Open Photo Library
            </button>
            
            <button
              onClick={() => {
                hapticFeedback('light');
                setStep('camera');
              }}
              className="text-white/70 text-[15px] py-3"
            >
              Or take a new photo
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col h-full relative bg-black">
          {/* Top left X close button */}
          <div className="absolute top-4 left-4 z-30 safe-area-inset-top">
            <button 
              onClick={handleBack}
              aria-label="Close"
              className="w-11 h-11 rounded-full flex items-center justify-center active:opacity-70 transition-opacity"
            >
              <X className="w-7 h-7 text-white drop-shadow-lg" strokeWidth={2.5} />
            </button>
          </div>

          {/* Right side vertical toolbar */}
          <div className="absolute top-4 right-4 z-30 safe-area-inset-top">
            <AnimatePresence>
              <motion.div 
                className="flex flex-col items-end gap-3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
              >
                {/* Text tool */}
                <button
                  onClick={() => { hapticFeedback('light'); setEditMode(editMode === 'text' ? 'none' : 'text'); }}
                  className="flex items-center gap-2"
                >
                  {showEffectsMenu && <span className="text-white text-[15px] font-medium">Text</span>}
                  <div className={`w-11 h-11 rounded-full flex items-center justify-center ${editMode === 'text' ? 'bg-white' : 'bg-zinc-800/80'}`}>
                    <span className={`font-bold text-lg ${editMode === 'text' ? 'text-black' : 'text-white'}`}>Aa</span>
                  </div>
                </button>

                {/* Stickers */}
                <button
                  onClick={() => { hapticFeedback('light'); setShowStickerSheet(true); }}
                  className="flex items-center gap-2"
                >
                  {showEffectsMenu && <span className="text-white text-[15px] font-medium">Stickers</span>}
                  <div className="w-11 h-11 rounded-full flex items-center justify-center bg-zinc-800/80">
                    <Smile className="w-6 h-6 text-white" />
                  </div>
                </button>

                {/* Audio/Music */}
                <button
                  onClick={() => { hapticFeedback('light'); setShowMusicSearch(true); }}
                  className="flex items-center gap-2"
                >
                  {showEffectsMenu && <span className="text-white text-[15px] font-medium">Audio</span>}
                  <div className="w-11 h-11 rounded-full flex items-center justify-center bg-zinc-800/80">
                    <Music2 className="w-6 h-6 text-white" />
                  </div>
                </button>

                {/* Sound toggle (for videos) */}
                {mediaType === 'video' && (
                  <button
                    onClick={() => { hapticFeedback('light'); setIsMuted(!isMuted); }}
                    className="flex items-center gap-2"
                  >
                    {showEffectsMenu && <span className="text-white text-[15px] font-medium">Sound</span>}
                    <div className="w-11 h-11 rounded-full flex items-center justify-center bg-zinc-800/80">
                      {isMuted ? <VolumeX className="w-6 h-6 text-white" /> : <Volume2 className="w-6 h-6 text-white" />}
                    </div>
                  </button>
                )}

                {/* Expanded menu items */}
                {showEffectsMenu && (
                  <>
                    {/* Mention */}
                    <button
                      onClick={() => { hapticFeedback('light'); setStickerType('mention'); setShowStickerSheet(true); }}
                      className="flex items-center gap-2"
                    >
                      <span className="text-white text-[15px] font-medium">Mention</span>
                      <div className="w-11 h-11 rounded-full flex items-center justify-center bg-zinc-800/80">
                        <AtSign className="w-6 h-6 text-white" />
                      </div>
                    </button>

                    {/* Effects */}
                    <button
                      onClick={() => { hapticFeedback('light'); setShowArEffects(true); }}
                      className="flex items-center gap-2"
                    >
                      <span className="text-white text-[15px] font-medium">Effects</span>
                      <div className="w-11 h-11 rounded-full flex items-center justify-center bg-zinc-800/80">
                        <Sparkles className="w-6 h-6 text-white" />
                      </div>
                    </button>

                    {/* Draw */}
                    <button
                      onClick={() => { hapticFeedback('light'); setEditMode(editMode === 'draw' ? 'none' : 'draw'); }}
                      className="flex items-center gap-2"
                    >
                      <span className="text-white text-[15px] font-medium">Draw</span>
                      <div className={`w-11 h-11 rounded-full flex items-center justify-center ${editMode === 'draw' ? 'bg-white' : 'bg-zinc-800/80'}`}>
                        <Brush className={`w-6 h-6 ${editMode === 'draw' ? 'text-black' : 'text-white'}`} />
                      </div>
                    </button>

                    {/* Download */}
                    <button
                      onClick={() => { hapticFeedback('medium'); saveDraft(); }}
                      className="flex items-center gap-2"
                    >
                      <span className="text-white text-[15px] font-medium">Download</span>
                      <div className="w-11 h-11 rounded-full flex items-center justify-center bg-zinc-800/80">
                        <Download className="w-6 h-6 text-white" />
                      </div>
                    </button>
                  </>
                )}

                {/* More/Collapse chevron */}
                <button
                  onClick={() => { setShowEffectsMenu(!showEffectsMenu); hapticFeedback('light'); }}
                  className="flex items-center gap-2"
                >
                  <div className="w-11 h-11 rounded-full flex items-center justify-center bg-zinc-800/80">
                    <ChevronDown className={`w-6 h-6 text-white transition-transform ${showEffectsMenu ? 'rotate-180' : ''}`} />
                  </div>
                </button>
              </motion.div>
            </AnimatePresence>
          </div>

          <div 
            ref={canvasContainerRef}
            className="flex-1 relative overflow-hidden bg-black"
            onClick={() => { if (editMode !== 'none' && editMode !== 'draw') setEditMode('none'); setActiveElementId(null); }}
          >
            {mediaPreview && (
              <div className="absolute inset-0 bg-black">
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
                    alt="Story preview"
                    className="w-full h-full object-cover transition-all duration-300" 
                    style={{ filter: photoFilters.find(f => f.id === activeFilter)?.css || '' }}
                  />
                )}

                <canvas
                  ref={canvasRef}
                  width={1080}
                  height={1920}
                  className={`absolute inset-0 w-full h-full ${editMode === 'draw' ? 'z-40 cursor-crosshair' : 'pointer-events-none'}`}
                  onTouchStart={handleCanvasTouchStart}
                  onTouchMove={handleCanvasTouchMove}
                  onTouchEnd={handleCanvasTouchEnd}
                  onMouseDown={handleCanvasMouseDown}
                  onMouseMove={handleCanvasMouseMove}
                  onMouseUp={handleCanvasMouseUp}
                  onMouseLeave={handleCanvasMouseUp}
                />

                {elements.map(el => (
                  <DraggableSticker key={el.id} element={el} />
                ))}

                {selectedMusic && (
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="absolute bottom-28 left-4 right-4"
                  >
                    <div className="bg-black/40 backdrop-blur-md rounded-2xl p-3 flex items-center gap-3 border border-white/10">
                      <img loading="lazy" src={selectedMusic.cover} alt="" className="w-12 h-12 rounded-xl object-cover shadow-lg" />
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-semibold text-sm truncate">{selectedMusic.name}</p>
                        <p className="text-white/60 text-xs truncate">{selectedMusic.artist}</p>
                        <div className="mt-1.5 h-1 bg-white/20 rounded-full overflow-hidden">
                          <motion.div 
                            className="h-full bg-white rounded-full"
                            initial={{ width: '0%' }}
                            animate={{ width: '100%' }}
                            transition={{ duration: 30, ease: 'linear', repeat: Infinity }}
                          />
                        </div>
                      </div>
                      <button 
                        onClick={() => { setSelectedMusic(null); hapticFeedback('light'); setTimeout(() => saveToHistory(), 0); }}
                        className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
                        aria-label="Remove music"
                      >
                        <X className="w-4 h-4 text-white" />
                      </button>
                    </div>
                  </motion.div>
                )}
              </div>
            )}
          </div>

          {/* Bottom bar */}
          <div className="absolute bottom-0 left-0 right-0 z-20 safe-area-inset-bottom bg-zinc-900">
            {/* Caption input */}
            <div className="px-4 py-3 border-b border-white/10">
              <input
                type="text"
                placeholder="Add a caption..."
                className="w-full bg-transparent text-white placeholder:text-white/50 text-[15px] outline-none"
              />
            </div>
            
            {/* Share options */}
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2">
                {/* Your stories */}
                <button
                  onClick={() => { setIsCloseFriends(false); hapticFeedback('light'); }}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-full transition-all active:scale-95 ${
                    !isCloseFriends 
                      ? 'bg-white' 
                      : 'bg-zinc-800'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${!isCloseFriends ? 'border-blue-500 bg-blue-500' : 'border-white/30'}`}>
                    {!isCloseFriends && <Check className="w-4 h-4 text-white" />}
                  </div>
                  <span className={`font-medium text-[15px] ${!isCloseFriends ? 'text-black' : 'text-white'}`}>Your stories</span>
                </button>

                {/* Close Friends */}
                <button
                  onClick={() => { setIsCloseFriends(true); hapticFeedback('medium'); }}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-full transition-all active:scale-95 ${
                    isCloseFriends 
                      ? 'bg-[#1ED760]' 
                      : 'bg-zinc-800'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center ${isCloseFriends ? 'bg-white/20' : 'bg-[#1ED760]'}`}>
                    <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                    </svg>
                  </div>
                  <span className="text-white font-medium text-[15px]">Close Frie...</span>
                </button>
              </div>

              {/* Send button - Blue arrow */}
              <button
                onClick={() => { hapticFeedback('medium'); createStoryMutation.mutate(); }}
                disabled={!mediaFile || createStoryMutation.isPending}
                className="w-12 h-12 bg-[#0095F6] rounded-full flex items-center justify-center disabled:opacity-50 active:scale-95 transition-transform shadow-lg"
                aria-label="Share story"
              >
                {createStoryMutation.isPending ? (
                  <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                ) : (
                  <svg className="w-6 h-6 text-white ml-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                )}
              </button>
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
                    aria-label="Enter text for story"
                  />
                </div>
                
                <div className="bg-zinc-900/95 backdrop-blur-xl border-t border-white/10 p-4 space-y-4">
                  <div className="flex justify-center gap-3 overflow-x-auto pb-1">
                    {fonts.map(font => (
                      <button
                        key={font.id}
                        onClick={() => { setTextStyle(s => ({ ...s, font: font.id })); hapticFeedback('light'); }}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-all shrink-0 ${
                          textStyle.font === font.id 
                            ? 'bg-white text-black' 
                            : 'bg-white/10 text-white'
                        }`}
                        style={{ fontFamily: font.family }}
                        aria-label={`Font: ${font.name}`}
                      >
                        {font.name}
                      </button>
                    ))}
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex gap-2">
                      {[
                        { icon: AlignLeft, value: 'left' as const, label: 'Align left' },
                        { icon: AlignCenter, value: 'center' as const, label: 'Align center' },
                        { icon: AlignRight, value: 'right' as const, label: 'Align right' },
                      ].map(({ icon: Icon, value, label }) => (
                        <button
                          key={value}
                          onClick={() => { setTextStyle(s => ({ ...s, alignment: value })); hapticFeedback('light'); }}
                          className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            textStyle.alignment === value ? 'bg-white/20' : ''
                          }`}
                          aria-label={label}
                        >
                          <Icon className="w-5 h-5 text-white" />
                        </button>
                      ))}
                      <button
                        onClick={() => { setTextStyle(s => ({ ...s, isBold: !s.isBold })); hapticFeedback('light'); }}
                        className={`w-10 h-10 rounded-full flex items-center justify-center ${textStyle.isBold ? 'bg-white/20' : ''}`}
                        aria-label="Toggle bold"
                      >
                        <Bold className="w-5 h-5 text-white" />
                      </button>
                    </div>
                    
                    <div className="flex gap-1.5">
                      {textColors.slice(0, 7).map(color => (
                        <button
                          key={color}
                          onClick={() => { setTextStyle(s => ({ ...s, color })); hapticFeedback('light'); }}
                          className={`w-7 h-7 rounded-full border-2 transition-transform ${
                            textStyle.color === color ? 'border-white scale-110' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: color }}
                          aria-label={`Color: ${color}`}
                        />
                      ))}
                    </div>
                  </div>
                  
                  <button
                    onClick={() => { addTextElement(); setEditMode('none'); hapticFeedback('medium'); }}
                    disabled={!currentText.trim()}
                    className="w-full bg-blue-500 text-white py-3 rounded-xl font-semibold disabled:opacity-50 active:scale-[0.98] transition-transform"
                    aria-label="Add text to story"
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
                className="absolute bottom-24 left-0 right-0 z-30"
              >
                <div className="bg-zinc-900/95 backdrop-blur-xl mx-4 rounded-2xl p-4 space-y-4 shadow-2xl border border-white/10">
                  <div className="flex items-center justify-between">
                    <div className="flex gap-2">
                      <button
                        onClick={() => { setIsEraser(false); hapticFeedback('light'); }}
                        className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${!isEraser ? 'bg-white/20 ring-2 ring-white/40' : 'bg-white/5'}`}
                        aria-label="Brush tool"
                      >
                        <Brush className="w-6 h-6 text-white" />
                      </button>
                      <button
                        onClick={() => { setIsEraser(true); hapticFeedback('light'); }}
                        className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${isEraser ? 'bg-white/20 ring-2 ring-white/40' : 'bg-white/5'}`}
                        aria-label="Eraser tool"
                      >
                        <Eraser className="w-6 h-6 text-white" />
                      </button>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      {[2, 4, 8, 12].map(size => (
                        <button
                          key={size}
                          onClick={() => { setBrushSize(size); hapticFeedback('light'); }}
                          className={`rounded-full transition-all ${brushSize === size ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-zinc-900' : ''}`}
                          style={{ 
                            width: size + 10, 
                            height: size + 10, 
                            backgroundColor: isEraser ? '#666' : drawColor 
                          }}
                          aria-label={`Brush size ${size}`}
                        />
                      ))}
                    </div>
                    
                    <button
                      onClick={() => { setDrawPaths([]); hapticFeedback('medium'); setTimeout(() => saveToHistory(), 0); }}
                      className="w-12 h-12 rounded-xl flex items-center justify-center bg-white/10 active:bg-white/20"
                      aria-label="Clear drawing"
                    >
                      <RotateCcw className="w-5 h-5 text-white" />
                    </button>
                  </div>
                  
                  <div className="flex justify-center gap-2.5">
                    {textColors.map(color => (
                      <button
                        key={color}
                        onClick={() => { setDrawColor(color); setIsEraser(false); hapticFeedback('light'); }}
                        className={`w-9 h-9 rounded-full border-2 transition-all ${
                          drawColor === color && !isEraser ? 'border-white scale-110 shadow-lg' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: color }}
                        aria-label={`Draw color: ${color}`}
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
                      className="w-full bg-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-white/40 outline-none focus:ring-2 focus:ring-white/20 transition-all"
                      aria-label="Search songs"
                    />
                  </div>
                  
                  <div className="space-y-1">
                    {musicTracks.map(track => (
                      <button
                        key={track.id}
                        onClick={() => { setSelectedMusic(track); setEditMode('none'); hapticFeedback('medium'); setTimeout(() => saveToHistory(), 0); }}
                        className={`w-full flex items-center gap-4 p-3 rounded-2xl transition-all active:scale-[0.98] ${
                          selectedMusic?.id === track.id ? 'bg-blue-500/20 ring-1 ring-blue-500/40' : 'hover:bg-white/5'
                        }`}
                        aria-label={`Select ${track.name} by ${track.artist}`}
                      >
                        <div className="relative">
                          <img loading="lazy" src={track.cover} alt="" className="w-14 h-14 rounded-xl object-cover shadow-lg" />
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
                          <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center shadow-lg">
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
                        onClick={() => { setActiveFilter(filter.id); hapticFeedback('light'); setTimeout(() => saveToHistory(), 0); }}
                        className="flex flex-col items-center gap-2 shrink-0"
                        aria-label={`Filter: ${filter.name}`}
                      >
                        <div className={`relative w-20 h-28 rounded-xl overflow-hidden border-2 transition-all shadow-lg ${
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
                              <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center shadow-lg">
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
                      aria-label="Search stickers"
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
                        onClick={() => { setStickerType(type); hapticFeedback('light'); }}
                        className="flex flex-col items-center gap-2 active:scale-95 transition-transform"
                        aria-label={`Add ${label} sticker`}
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
                          aria-label={`Add ${emoji} sticker`}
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
                      className="w-full bg-white/10 rounded-xl px-4 py-4 text-white placeholder:text-white/40 outline-none text-lg focus:ring-2 focus:ring-white/20"
                      autoFocus
                      aria-label="Poll question"
                    />
                  </div>
                  
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={pollOptions[0]}
                      onChange={(e) => setPollOptions([e.target.value, pollOptions[1]])}
                      placeholder="Option 1"
                      className="w-full bg-gradient-to-r from-rose-500/20 to-orange-500/20 border border-rose-500/30 rounded-xl px-4 py-3 text-white placeholder:text-white/40 outline-none"
                      aria-label="Poll option 1"
                    />
                    <input
                      type="text"
                      value={pollOptions[1]}
                      onChange={(e) => setPollOptions([pollOptions[0], e.target.value])}
                      placeholder="Option 2"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/40 outline-none"
                      aria-label="Poll option 2"
                    />
                  </div>
                  
                  <button
                    onClick={() => { addPollElement(); hapticFeedback('medium'); }}
                    disabled={!pollQuestion || !pollOptions[0] || !pollOptions[1]}
                    className="w-full bg-gradient-to-r from-rose-500 to-orange-500 text-white py-4 rounded-xl font-semibold disabled:opacity-50 flex items-center justify-center gap-2 active:scale-[0.98] transition-transform shadow-lg"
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
                  <div className="bg-gradient-to-br from-fuchsia-500 via-purple-500 to-indigo-500 rounded-2xl p-5 shadow-xl">
                    <input
                      type="text"
                      value={questionPrompt}
                      onChange={(e) => setQuestionPrompt(e.target.value)}
                      className="w-full bg-white/20 backdrop-blur rounded-xl px-4 py-4 text-white placeholder:text-white/60 outline-none text-center font-medium"
                      autoFocus
                      aria-label="Question prompt"
                    />
                    <div className="mt-4 bg-white/10 rounded-xl py-3 text-center text-white/60 text-sm">
                      Responses will appear here
                    </div>
                  </div>
                  
                  <button
                    onClick={() => { addQuestionElement(); hapticFeedback('medium'); }}
                    className="w-full bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform shadow-lg"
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
                      aria-label="Countdown title"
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
                      aria-label="Countdown end date"
                    />
                  </div>
                  
                  <button
                    onClick={() => { addCountdownElement(); hapticFeedback('medium'); }}
                    disabled={!countdownTitle || !countdownDate}
                    className="w-full bg-gradient-to-r from-cyan-400 to-blue-600 text-white py-4 rounded-xl font-semibold disabled:opacity-50 flex items-center justify-center gap-2 active:scale-[0.98] transition-transform shadow-lg"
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
                  <div className="bg-gradient-to-r from-orange-400 to-pink-500 rounded-2xl p-6 shadow-xl">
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
                          onClick={() => { setSliderEmoji(emoji); hapticFeedback('light'); }}
                          className={`text-2xl h-12 flex items-center justify-center rounded-xl transition-all ${
                            sliderEmoji === emoji ? 'bg-white/20 scale-110 ring-2 ring-white/40' : 'bg-white/5'
                          }`}
                          aria-label={`Select ${emoji}`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <button
                    onClick={() => { addSliderElement(); hapticFeedback('medium'); }}
                    className="w-full bg-gradient-to-r from-orange-400 to-pink-500 text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform shadow-lg"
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
                      aria-label="Search location"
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
                        onClick={() => { setLocationText(loc.name); setTimeout(() => addLocationElement(), 0); hapticFeedback('medium'); }}
                        className="w-full flex items-center gap-4 p-4 bg-white/5 hover:bg-white/10 rounded-xl transition-colors active:scale-[0.98]"
                        aria-label={`Select ${loc.name}`}
                      >
                        <span className="text-2xl">{loc.emoji}</span>
                        <span className="text-white font-medium">{loc.name}</span>
                      </button>
                    ))}
                  </div>
                  
                  {locationText && (
                    <button
                      onClick={() => { addLocationElement(); hapticFeedback('medium'); }}
                      className="w-full bg-gradient-to-r from-emerald-400 to-teal-600 text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform shadow-lg"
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
                      aria-label="Search people to mention"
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
                        onClick={() => { setMentionText(user.username); setTimeout(() => addMentionElement(), 0); hapticFeedback('medium'); }}
                        className="w-full flex items-center gap-4 p-4 bg-white/5 hover:bg-white/10 rounded-xl transition-colors active:scale-[0.98]"
                        aria-label={`Mention ${user.name}`}
                      >
                        <img loading="lazy" src={user.avatar} alt="" className="w-12 h-12 rounded-full object-cover shadow-lg" />
                        <div className="text-left">
                          <p className="text-white font-semibold">{user.name}</p>
                          <p className="text-white/60 text-sm">@{user.username}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                  
                  {mentionText && (
                    <button
                      onClick={() => { addMentionElement(); hapticFeedback('medium'); }}
                      className="w-full bg-gradient-to-r from-violet-500 to-indigo-600 text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform shadow-lg"
                    >
                      <AtSign className="w-5 h-5" />
                      Add @{mentionText}
                    </button>
                  )}
                </div>
              </BottomSheet>
            )}

            {stickerType === 'gif' && (
              <BottomSheet title="Add GIF" onClose={() => { setStickerType(null); setShowStickerSheet(false); setGifResults([]); setGifSearchQuery(''); }} height="80vh">
                <div className="space-y-4 pt-2">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                    <input
                      type="text"
                      value={gifSearchQuery}
                      onChange={(e) => {
                        setGifSearchQuery(e.target.value);
                        searchGifs(e.target.value);
                      }}
                      placeholder="Search GIPHY..."
                      className="w-full bg-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-white/40 outline-none"
                      autoFocus
                      aria-label="Search GIFs"
                    />
                  </div>
                  
                  {!gifSearchQuery && gifResults.length === 0 && (
                    <button
                      onClick={loadTrendingGifs}
                      className="text-white/60 text-sm hover:text-white transition-colors flex items-center gap-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      Load Trending GIFs
                    </button>
                  )}
                  
                  {isLoadingGifs ? (
                    <div className="flex items-center justify-center py-12">
                      <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 max-h-[50vh] overflow-y-auto">
                      {gifResults.map(gif => (
                        <button
                          key={gif.id}
                          onClick={() => { addGifElement(gif); hapticFeedback('medium'); }}
                          className="relative aspect-video rounded-xl overflow-hidden bg-white/5 hover:ring-2 hover:ring-white/40 transition-all active:scale-95"
                          aria-label={gif.title || 'GIF'}
                        >
                          <img 
                            src={gif.previewUrl || gif.url} 
                            alt={gif.title} 
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                  
                  <div className="text-center pt-2">
                    <span className="text-white/40 text-xs">Powered by GIPHY</span>
                  </div>
                </div>
              </BottomSheet>
            )}

            {showLayoutPicker && (
              <BottomSheet title="Layout" onClose={() => setShowLayoutPicker(false)}>
                <div className="space-y-6 pt-2">
                  <p className="text-white/60 text-sm text-center">Choose a layout for your story collage</p>
                  
                  <div className="grid grid-cols-4 gap-3">
                    {[
                      { mode: 'single' as const, label: 'Single', cells: 1 },
                      { mode: '2x1' as const, label: '2 Side', cells: 2 },
                      { mode: '1x2' as const, label: '2 Stack', cells: 2 },
                      { mode: '2x2' as const, label: 'Grid', cells: 4 },
                    ].map(({ mode, label, cells }) => (
                      <button
                        key={mode}
                        onClick={() => { 
                          setLayoutMode(mode); 
                          setLayoutImages(Array(cells).fill('')); 
                          hapticFeedback('medium');
                          setShowLayoutPicker(false);
                          if (mode !== 'single') {
                            toast({ title: `${label} Layout`, description: `Tap each section to add photos` });
                          }
                        }}
                        className={`aspect-square rounded-xl border-2 p-2 transition-all ${
                          layoutMode === mode 
                            ? 'border-white bg-white/10' 
                            : 'border-white/20 hover:border-white/40'
                        }`}
                        aria-label={`${label} layout`}
                      >
                        <div className={`w-full h-full gap-1 ${
                          mode === 'single' ? 'flex' :
                          mode === '2x1' ? 'flex flex-row' :
                          mode === '1x2' ? 'flex flex-col' :
                          'grid grid-cols-2 grid-rows-2'
                        }`}>
                          {Array(cells).fill(0).map((_, i) => (
                            <div key={i} className="flex-1 bg-white/20 rounded" />
                          ))}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </BottomSheet>
            )}

            {showScheduler && (
              <BottomSheet title="Schedule Story" onClose={() => setShowScheduler(false)}>
                <div className="space-y-5 pt-2">
                  <p className="text-white/60 text-sm text-center">Choose when to publish your story</p>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="text-white/60 text-sm mb-2 block">Date</label>
                      <input
                        type="date"
                        value={scheduledDate}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        className="w-full bg-white/10 rounded-xl px-4 py-4 text-white outline-none"
                        min={new Date().toISOString().split('T')[0]}
                        aria-label="Schedule date"
                      />
                    </div>
                    
                    <div>
                      <label className="text-white/60 text-sm mb-2 block">Time</label>
                      <input
                        type="time"
                        value={scheduledTime}
                        onChange={(e) => setScheduledTime(e.target.value)}
                        className="w-full bg-white/10 rounded-xl px-4 py-4 text-white outline-none"
                        aria-label="Schedule time"
                      />
                    </div>
                  </div>
                  
                  <button
                    onClick={async () => {
                      if (scheduledDate && scheduledTime && mediaPreview) {
                        try {
                          const scheduledAt = new Date(`${scheduledDate}T${scheduledTime}`);
                          await fetch('/api/scheduled-stories', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              mediaUrl: mediaPreview,
                              mediaType: mediaPreview.startsWith('data:video') ? 'video' : 'image',
                              scheduledAt: scheduledAt.toISOString(),
                              status: 'scheduled',
                              stickers: elements.map(el => ({ type: el.type, content: el.content, x: el.x, y: el.y, scale: el.scale, rotation: el.rotation })),
                              music: selectedMusic ? { id: selectedMusic.id, name: selectedMusic.name, artist: selectedMusic.artist } : null,
                              filter: activeFilter,
                            }),
                          });
                          toast({ title: "Story Scheduled", description: `Will be posted on ${scheduledDate} at ${scheduledTime}` });
                          setShowScheduler(false);
                          hapticSuccess();
                          onClose?.();
                        } catch (err) {
                          toast({ title: "Error", description: "Failed to schedule story", variant: "destructive" });
                        }
                      }
                    }}
                    disabled={!scheduledDate || !scheduledTime || !mediaPreview}
                    className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98] transition-transform shadow-lg"
                  >
                    <Calendar className="w-5 h-5" />
                    Schedule Story
                  </button>
                </div>
              </BottomSheet>
            )}

            {showArEffects && (
              <BottomSheet title="AR Effects" onClose={() => setShowArEffects(false)} height="70vh">
                <div className="space-y-4 pt-2">
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {['All', 'Face', 'Background', 'Color', 'Overlay'].map(cat => (
                      <button
                        key={cat}
                        className="px-4 py-2 rounded-full bg-white/10 text-white text-sm font-medium shrink-0 hover:bg-white/20 transition-colors"
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { id: 1, name: 'Tequila Glow', preview: 'https://images.unsplash.com/photo-1569517282132-25d22f4573e6?w=100&h=100&fit=crop' },
                      { id: 2, name: 'Agave Crown', preview: 'https://images.unsplash.com/photo-1596524430615-b46475ddff6e?w=100&h=100&fit=crop' },
                      { id: 3, name: 'Fiesta Mode', preview: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=100&h=100&fit=crop' },
                      { id: 4, name: 'Golden Hour', preview: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop' },
                      { id: 5, name: 'Neon Agave', preview: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=100&h=100&fit=crop' },
                      { id: 6, name: 'Vintage Film', preview: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=100&h=100&fit=crop' },
                    ].map(effect => (
                      <button
                        key={effect.id}
                        onClick={() => { 
                          setSelectedArEffect(effect); 
                          hapticFeedback('medium');
                          toast({ title: effect.name, description: "Effect applied!" });
                          setShowArEffects(false);
                        }}
                        className={`relative aspect-square rounded-2xl overflow-hidden ${
                          selectedArEffect?.id === effect.id ? 'ring-2 ring-white' : ''
                        }`}
                        aria-label={`Apply ${effect.name} effect`}
                      >
                        <img loading="lazy" src={effect.preview} alt={effect.name} className="w-full h-full object-cover" />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2">
                          <p className="text-white text-xs font-medium text-center truncate">{effect.name}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </BottomSheet>
            )}

            {editMode === 'music' && (
              <BottomSheet title="Add Music" onClose={() => setEditMode('none')} height="70vh">
                <div className="space-y-4 pt-2">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                    <input
                      type="text"
                      value={musicSearchQuery}
                      onChange={(e) => {
                        setMusicSearchQuery(e.target.value);
                        searchMusic(e.target.value);
                      }}
                      placeholder="Search songs..."
                      className="w-full bg-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-white/40 outline-none"
                      autoFocus
                      aria-label="Search music"
                    />
                  </div>
                  
                  {!musicSearchQuery && (
                    <div className="flex items-center justify-between">
                      <p className="text-white/60 text-sm">Popular</p>
                      <button onClick={loadPopularMusic} className="text-white/40 text-xs hover:text-white">
                        Load more
                      </button>
                    </div>
                  )}
                  
                  <div className="space-y-2 max-h-[45vh] overflow-y-auto">
                    {(musicResults.length > 0 ? musicResults : musicTracks).map((track: any) => (
                      <button
                        key={track.id}
                        onClick={() => { 
                          setSelectedMusic(track); 
                          hapticFeedback('medium'); 
                          setEditMode('none');
                          setTimeout(() => saveToHistory(), 0);
                        }}
                        className={`w-full flex items-center gap-3 p-3 rounded-xl transition-colors active:scale-[0.98] ${
                          selectedMusic?.id === track.id ? 'bg-white/20' : 'bg-white/5 hover:bg-white/10'
                        }`}
                        aria-label={`Select ${track.name} by ${track.artist}`}
                      >
                        <img loading="lazy" src={track.cover} alt="" className="w-12 h-12 rounded-lg object-cover shadow-lg" />
                        <div className="flex-1 text-left">
                          <p className="text-white font-semibold text-sm truncate">{track.name}</p>
                          <p className="text-white/60 text-xs truncate">{track.artist}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-white/40 text-xs">{track.duration}</span>
                          {selectedMusic?.id === track.id ? (
                            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center">
                              <Check className="w-4 h-4 text-black" />
                            </div>
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                              <Play className="w-4 h-4 text-white" />
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </BottomSheet>
            )}

            {editMode === 'effects' && (
              <BottomSheet title="Effects & Filters" onClose={() => setEditMode('none')}>
                <div className="space-y-4 pt-2">
                  <button
                    onClick={() => { setShowArEffects(true); setEditMode('none'); }}
                    className="w-full flex items-center gap-4 p-4 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-xl border border-purple-500/30"
                  >
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                      <Wand2 className="w-6 h-6 text-white" />
                    </div>
                    <div className="text-left">
                      <p className="text-white font-semibold">AR Effects</p>
                      <p className="text-white/60 text-sm">Face filters, backgrounds & more</p>
                    </div>
                  </button>
                  
                  <div>
                    <p className="text-white/60 text-sm mb-3">Photo Filters</p>
                    <div className="flex gap-3 overflow-x-auto pb-2">
                      {photoFilters.map(filter => (
                        <button
                          key={filter.id}
                          onClick={() => { setActiveFilter(filter.id); hapticFeedback('light'); setTimeout(() => saveToHistory(), 0); }}
                          className={`shrink-0 ${activeFilter === filter.id ? 'ring-2 ring-white' : ''}`}
                          aria-label={`Apply ${filter.name} filter`}
                        >
                          <div 
                            className="w-16 h-16 rounded-xl overflow-hidden mb-1"
                            style={{ filter: filter.css }}
                          >
                            <img 
                              src={mediaPreview || ''} 
                              alt={filter.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <p className="text-white/60 text-xs text-center">{filter.name}</p>
                        </button>
                      ))}
                    </div>
                  </div>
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
