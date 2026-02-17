import { Camera, Upload, Sparkles, Zap, X, Image, Crown, Check, History, Clock } from "lucide-react";
import { useState, useRef, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";

type ScanMode = "label" | "menu";

export default function Scan() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [scanMode, setScanMode] = useState<ScanMode>("label");
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<"annual" | "monthly">("annual");
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [needsTapToStart, setNeedsTapToStart] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const { data: scanHistoryData } = useQuery<any[]>({
    queryKey: ["/api/scan/history"],
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = useCallback(async () => {
    try {
      // Check if getUserMedia is available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError("Camera not supported on this browser");
        return;
      }

      // Try multiple constraint configurations for maximum compatibility
      const constraintsList: MediaStreamConstraints[] = [
        // Preferred: rear camera with reasonable resolution
        {
          video: {
            facingMode: { exact: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        },
        // Fallback 1: rear camera, any resolution
        {
          video: { facingMode: "environment" },
          audio: false,
        },
        // Fallback 2: any camera
        {
          video: true,
          audio: false,
        },
      ];

      let stream: MediaStream | null = null;
      let lastError: Error | null = null;

      for (const constraints of constraintsList) {
        try {
          stream = await navigator.mediaDevices.getUserMedia(constraints);
          break; // Success, exit loop
        } catch (err) {
          lastError = err as Error;
          console.log("Camera constraint failed, trying next...", err);
        }
      }

      if (!stream) {
        throw lastError || new Error("Failed to access camera");
      }

      streamRef.current = stream;
      setCameraStream(stream);
      setCameraError(null);

      // Attach stream to video element with iOS-specific handling
      const attachStream = () => {
        if (videoRef.current) {
          // Set attributes before setting srcObject for iOS
          videoRef.current.setAttribute('playsinline', 'true');
          videoRef.current.setAttribute('webkit-playsinline', 'true');
          videoRef.current.setAttribute('muted', 'true');
          videoRef.current.muted = true;
          
          videoRef.current.srcObject = stream;
          
          // Track if video plays successfully
          videoRef.current.onplaying = () => {
            console.log("Camera video is now playing");
            setVideoPlaying(true);
            setNeedsTapToStart(false);
          };
          
          // Multiple play attempts for iOS reliability
          const attemptPlay = async (attempt = 1) => {
            if (!videoRef.current) return;
            
            try {
              await videoRef.current.play();
              console.log("Camera video playing on attempt", attempt);
              setVideoPlaying(true);
              setNeedsTapToStart(false);
            } catch (playError: any) {
              console.log("Play attempt", attempt, "failed:", playError);
              // iOS autoplay restriction - need user gesture
              if (playError.name === 'NotAllowedError' || playError.name === 'AbortError') {
                console.log("iOS autoplay blocked - showing tap to start");
                setNeedsTapToStart(true);
              } else if (attempt < 3) {
                setTimeout(() => attemptPlay(attempt + 1), 200);
              }
            }
          };
          
          // Wait for video to be ready, then play
          videoRef.current.onloadedmetadata = () => {
            attemptPlay();
          };
          
          // Also try after canplay event (more reliable on some iOS versions)
          videoRef.current.oncanplay = () => {
            attemptPlay();
          };
          
          // Immediate attempt in case already ready
          if (videoRef.current.readyState >= 2) {
            attemptPlay();
          }
        }
      };

      // Use requestAnimationFrame for DOM timing
      requestAnimationFrame(attachStream);
      
    } catch (error: any) {
      console.error("Camera error:", error);
      if (error.name === 'NotAllowedError') {
        setCameraError("Camera permission denied. Please allow camera access in your browser settings.");
      } else if (error.name === 'NotFoundError') {
        setCameraError("No camera found on this device.");
      } else if (error.name === 'NotReadableError') {
        setCameraError("Camera is in use by another app.");
      } else if (error.name === 'OverconstrainedError') {
        setCameraError("Camera doesn't support required settings.");
      } else {
        setCameraError("Camera not available. Try uploading a photo instead.");
      }
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setCameraStream(null);
    }
  }, []);

  useEffect(() => {
    startCamera();
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [startCamera]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && showPremiumModal) {
        setShowPremiumModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showPremiumModal]);

  const compressImage = (file: File, maxWidth: number = 800, quality: number = 0.7): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new window.Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;

          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Failed to get canvas context"));
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          const compressedBase64 = canvas.toDataURL("image/jpeg", quality);
          resolve(compressedBase64);
        };
        img.onerror = () => reject(new Error("Failed to load image"));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(file);
    });
  };

  const captureFromVideo = async () => {
    if (!videoRef.current || !cameraStream) {
      cameraInputRef.current?.click();
      return;
    }

    hapticFeedback("heavy");
    setIsProcessing(true);

    try {
      const canvas = document.createElement("canvas");
      const videoWidth = videoRef.current.videoWidth || 1280;
      const videoHeight = videoRef.current.videoHeight || 720;
      
      console.log('Camera capture dimensions:', videoWidth, 'x', videoHeight);
      
      // Ensure minimum canvas size for good OCR
      canvas.width = Math.max(videoWidth, 640);
      canvas.height = Math.max(videoHeight, 480);
      const ctx = canvas.getContext("2d");
      
      if (!ctx) throw new Error("Failed to get canvas context");
      
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const imageBase64 = canvas.toDataURL("image/jpeg", 0.92);
      
      console.log('=== CAMERA CAPTURE ===');
      console.log('Canvas size:', canvas.width, 'x', canvas.height);
      console.log('Image base64 length:', imageBase64.length, 'chars');
      console.log('Image data prefix:', imageBase64.substring(0, 50));
      
      // Validate image size - should be at least 50KB of base64
      if (imageBase64.length < 50000) {
        console.error('Image too small! Length:', imageBase64.length);
        toast({
          title: "Image quality issue",
          description: `Camera image too small (${Math.round(imageBase64.length/1000)}KB). Try gallery upload instead.`,
          variant: "destructive",
        });
        setIsProcessing(false);
        return;
      }
      
      // Clear old data first
      localStorage.removeItem("scannedImage");
      localStorage.setItem("scannedImage", imageBase64);
      
      // Verify it was stored correctly
      const stored = localStorage.getItem("scannedImage");
      console.log('Stored image length:', stored?.length, 'chars');
      
      if (stored?.length !== imageBase64.length) {
        console.error('localStorage truncation! Original:', imageBase64.length, 'Stored:', stored?.length);
        toast({
          title: "Storage error",
          description: "Image was truncated. Please try gallery upload instead.",
          variant: "destructive",
        });
        setIsProcessing(false);
        return;
      }
      
      localStorage.setItem("scanMode", scanMode);
      
      hapticSuccess();
      setLocation("/scan-results");
    } catch (error) {
      toast({
        title: "Capture failed",
        description: "Please try again or upload a photo",
        variant: "destructive",
      });
      setIsProcessing(false);
    }
  };

  const processImage = async (file: File) => {
    const isImage = file.type.startsWith("image/");
    const isHeic =
      file.name.toLowerCase().endsWith(".heic") ||
      file.name.toLowerCase().endsWith(".heif") ||
      file.type === "image/heic" ||
      file.type === "image/heif";

    if (!isImage && !isHeic) {
      toast({
        title: "Invalid file",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    hapticFeedback("medium");

    try {
      const compressedBase64 = await compressImage(file, 1600, 0.9);
      localStorage.setItem("scannedImage", compressedBase64);
      localStorage.setItem("scanMode", scanMode);
      hapticSuccess();
      setLocation("/scan-results");
    } catch (error) {
      toast({
        title: "Error processing image",
        description: "Please try again",
        variant: "destructive",
      });
      setIsProcessing(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processImage(file);
    }
  };

  const handleClose = () => {
    stopCamera();
    setLocation("/");
  };

  const toggleFlash = async () => {
    if (!cameraStream) return;
    
    const track = cameraStream.getVideoTracks()[0];
    const capabilities = track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
    
    if (capabilities.torch) {
      const newFlashState = !flashEnabled;
      await track.applyConstraints({
        advanced: [{ torch: newFlashState } as MediaTrackConstraintSet & { torch: boolean }],
      });
      setFlashEnabled(newFlashState);
      hapticFeedback("light");
    } else {
      toast({
        title: "Flash not available",
        description: "Your device doesn't support flash",
      });
    }
  };

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*,.heic,.heif,image/heic,image/heif"
        capture="environment"
        onChange={handleFileSelect}
        className="hidden"
      />
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*,.heic,.heif,image/heic,image/heif"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Camera View */}
      <div className="flex-1 relative overflow-hidden">
        {cameraStream ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="absolute inset-0 w-full h-full object-cover"
              onClick={() => {
                // iOS user gesture - try to play video on tap
                if (videoRef.current && !videoPlaying) {
                  videoRef.current.play()
                    .then(() => {
                      setVideoPlaying(true);
                      setNeedsTapToStart(false);
                    })
                    .catch(console.error);
                }
              }}
            />
            {/* iOS Tap to Start Overlay */}
            {needsTapToStart && !videoPlaying && (
              <div 
                className="absolute inset-0 flex items-center justify-center bg-black/50 z-10"
                onClick={() => {
                  if (videoRef.current) {
                    videoRef.current.play()
                      .then(() => {
                        setVideoPlaying(true);
                        setNeedsTapToStart(false);
                      })
                      .catch(console.error);
                  }
                }}
              >
                <motion.button
                  className="px-8 py-4 bg-white text-black rounded-full font-semibold flex items-center gap-2 shadow-lg"
                  whileTap={{ scale: 0.95 }}
                >
                  <Camera className="w-6 h-6" />
                  Tap to Start Camera
                </motion.button>
              </div>
            )}
          </>
        ) : cameraError ? (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
            <div className="text-center text-white p-6">
              <Camera className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-sm opacity-70">{cameraError}</p>
              <button
                onClick={() => cameraInputRef.current?.click()}
                className="mt-4 px-6 py-2 bg-white text-black rounded-full font-medium"
              >
                Upload Photo Instead
              </button>
            </div>
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
            <div className="text-center text-white">
              <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-sm opacity-70">Starting camera...</p>
            </div>
          </div>
        )}

        {/* Processing Overlay */}
        <AnimatePresence>
          {isProcessing && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 flex items-center justify-center z-20"
            >
              <div className="text-center text-white">
                <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                <p className="font-medium">Analyzing tequila...</p>
                <p className="text-sm opacity-70 mt-1">This may take a moment</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Bar */}
        <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between p-4 pt-12">
          <motion.button
            onClick={handleClose}
            aria-label="Close scanner"
            className="w-10 h-10 bg-black/40 backdrop-blur-sm rounded-full flex items-center justify-center"
            whileTap={{ scale: 0.9 }}
          >
            <X className="w-5 h-5 text-white" />
          </motion.button>

          <span className="text-white/80 text-xs font-medium tracking-wide uppercase">Auto</span>

          <motion.button
            onClick={toggleFlash}
            aria-label={flashEnabled ? "Turn off flash" : "Turn on flash"}
            className={`w-10 h-10 backdrop-blur-sm rounded-full flex items-center justify-center ${
              flashEnabled ? "bg-yellow-400" : "bg-black/40"
            }`}
            whileTap={{ scale: 0.9 }}
          >
            <Zap className={`w-5 h-5 ${flashEnabled ? "text-black" : "text-white"}`} />
          </motion.button>
        </div>

        {/* Viewfinder Corners */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="relative w-[280px] h-[380px]">
            {/* Top Left */}
            <div className="absolute top-0 left-0 w-12 h-12 border-l-[3px] border-t-[3px] border-white rounded-tl-xl" />
            {/* Top Right */}
            <div className="absolute top-0 right-0 w-12 h-12 border-r-[3px] border-t-[3px] border-white rounded-tr-xl" />
            {/* Bottom Left */}
            <div className="absolute bottom-0 left-0 w-12 h-12 border-l-[3px] border-b-[3px] border-white rounded-bl-xl" />
            {/* Bottom Right */}
            <div className="absolute bottom-0 right-0 w-12 h-12 border-r-[3px] border-b-[3px] border-white rounded-br-xl" />
          </div>
        </div>

        {/* Scan Mode Toggle */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10">
          <div className="bg-black/50 backdrop-blur-md rounded-full p-1 flex">
            <button
              onClick={() => {
                setScanMode("label");
                hapticFeedback("light");
              }}
              className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${
                scanMode === "label"
                  ? "bg-white text-black"
                  : "text-white/80 hover:text-white"
              }`}
            >
              Tequila label
            </button>
            <button
              onClick={() => {
                setScanMode("menu");
                hapticFeedback("light");
              }}
              className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${
                scanMode === "menu"
                  ? "bg-white text-black"
                  : "text-white/80 hover:text-white"
              }`}
            >
              Menu
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="bg-black px-6 pb-8 pt-4">
        {/* Action Buttons Row */}
        <div className="flex items-center justify-center gap-8 mb-5">
          {/* Gallery Button */}
          <motion.button
            onClick={() => {
              hapticFeedback("light");
              uploadInputRef.current?.click();
            }}
            aria-label="Upload from gallery"
            className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center"
            whileTap={{ scale: 0.9 }}
            disabled={isProcessing}
          >
            <Image className="w-5 h-5 text-white" />
          </motion.button>

          {/* Capture Button */}
          <motion.button
            onClick={captureFromVideo}
            disabled={isProcessing}
            aria-label="Scan tequila bottle"
            className="w-[72px] h-[72px] rounded-full bg-gradient-to-b from-brand-red to-red-600 flex items-center justify-center shadow-lg shadow-red-500/30 relative"
            whileTap={{ scale: 0.95 }}
          >
            <Sparkles className="w-7 h-7 text-white" />
            <div className="absolute inset-1 rounded-full border-2 border-white/30" />
          </motion.button>

          {/* Premium Button */}
          <motion.button
            onClick={() => {
              hapticFeedback("light");
              setShowPremiumModal(true);
            }}
            aria-label="View premium subscription"
            className="w-12 h-12 bg-gradient-to-b from-yellow-400 to-yellow-500 rounded-full flex items-center justify-center shadow-lg shadow-yellow-500/20"
            whileTap={{ scale: 0.9 }}
          >
            <Crown className="w-5 h-5 text-black" />
          </motion.button>
        </div>

        {/* Scan History Button */}
        <motion.div
          onClick={() => {
            hapticFeedback("light");
            setShowHistory(true);
          }}
          className="bg-white rounded-2xl p-4 flex items-center gap-4 cursor-pointer mb-3"
          whileTap={{ scale: 0.98 }}
        >
          <div className="w-14 h-14 bg-brand-red/10 rounded-xl flex items-center justify-center">
            <History className="w-6 h-6 text-brand-red" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-gray-900">Scan History</h3>
            <p className="text-gray-500 text-sm">
              View your recent scans ({scanHistoryData?.length || 0})
            </p>
          </div>
        </motion.div>

        {/* Compare Tequilas Card */}
        <motion.div
          onClick={() => {
            hapticFeedback("light");
            setShowPremiumModal(true);
          }}
          className="bg-white rounded-2xl p-4 flex items-center gap-4 cursor-pointer"
          whileTap={{ scale: 0.98 }}
        >
          <div className="w-14 h-14 bg-gray-100 rounded-xl flex items-center justify-center relative">
            <div className="absolute inset-0 flex items-end justify-center pb-1">
              <div className="w-4 h-8 bg-gray-300 rounded-sm mx-0.5" />
              <div className="w-4 h-10 bg-gray-400 rounded-sm mx-0.5" />
              <div className="w-4 h-6 bg-gray-300 rounded-sm mx-0.5" />
            </div>
            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
              <Check className="w-3 h-3 text-white" />
            </div>
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-gray-900">Pick the right tequila</h3>
            <p className="text-gray-500 text-sm">
              By quickly comparing multiple scans here
            </p>
          </div>
        </motion.div>
      </div>

      {/* Scan History Modal */}
      <AnimatePresence>
        {showHistory && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-[60]"
              onClick={() => setShowHistory(false)}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-[70] bg-white dark:bg-gray-900 rounded-t-3xl max-h-[60vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="flex justify-center pt-3 pb-2 cursor-pointer"
                onClick={() => setShowHistory(false)}
              >
                <div className="w-10 h-1 bg-gray-300 rounded-full" />
              </div>
              <div className="px-6 pb-2 flex items-center gap-2">
                <History className="w-5 h-5 text-brand-red" />
                <h3 className="font-bold text-lg text-gray-900 dark:text-white">Scan History</h3>
              </div>
              <div className="px-6 pb-8 overflow-y-auto max-h-[45vh]">
                {!scanHistoryData || scanHistoryData.length === 0 ? (
                  <p className="text-gray-500 text-sm text-center py-6">No scans yet. Start scanning tequila bottles!</p>
                ) : (
                  <div className="space-y-3">
                    {scanHistoryData.map((scan: any) => (
                      <div
                        key={scan.id}
                        className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 flex items-center gap-3"
                      >
                        <div className="w-10 h-10 bg-brand-red/10 rounded-full flex items-center justify-center flex-shrink-0">
                          <Camera className="w-5 h-5 text-brand-red" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 dark:text-white text-sm truncate">
                            {scan.detectedBrand || "Unknown Brand"}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            {scan.detectedType && <span>{scan.detectedType}</span>}
                            {scan.confidence && (
                              <span className={`font-medium ${scan.confidence >= 70 ? 'text-green-600' : 'text-orange-500'}`}>
                                {Math.round(scan.confidence)}% match
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-gray-400 flex-shrink-0">
                          <Clock className="w-3 h-3" />
                          {scan.createdAt ? new Date(scan.createdAt).toLocaleDateString() : ""}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Premium Modal */}
      <AnimatePresence>
        {showPremiumModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-[60]"
              onClick={() => setShowPremiumModal(false)}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-[70] bg-black rounded-t-3xl max-h-[85vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Premium subscription options"
            >
              {/* Drag Handle - tap to close */}
              <div 
                className="flex justify-center pt-3 pb-2 cursor-pointer"
                onClick={() => setShowPremiumModal(false)}
              >
                <div className="w-10 h-1 bg-gray-600 rounded-full" />
              </div>

              {/* Compare Feature Card */}
              <div className="px-6 pb-4">
                <div className="bg-white rounded-2xl p-4 flex items-center gap-4">
                  <div className="w-14 h-14 bg-gray-100 rounded-xl flex items-center justify-center relative">
                    <div className="absolute inset-0 flex items-end justify-center pb-1">
                      <div className="w-4 h-8 bg-gray-300 rounded-sm mx-0.5" />
                      <div className="w-4 h-10 bg-gray-400 rounded-sm mx-0.5" />
                      <div className="w-4 h-6 bg-gray-300 rounded-sm mx-0.5" />
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-gray-900">Pick the right tequila</h3>
                    <p className="text-gray-500 text-sm">
                      By quickly comparing multiple scans here
                    </p>
                  </div>
                </div>
              </div>

              {/* Premium Card */}
              <div className="px-6 pb-8">
                <div className="bg-gradient-to-br from-brand-red via-red-600 to-red-800 rounded-3xl p-6 relative overflow-hidden">
                  {/* Background Pattern */}
                  <div className="absolute inset-0 opacity-10">
                    <div className="absolute top-0 right-0 w-40 h-40 bg-white rounded-full blur-3xl" />
                    <div className="absolute bottom-0 left-0 w-32 h-32 bg-white rounded-full blur-3xl" />
                  </div>

                  <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-white font-bold text-xl tracking-tight">
                        TEQUILA HIGH CLUB
                      </span>
                      <span className="text-white/80 font-medium">Premium</span>
                    </div>

                    <p className="text-white/90 mb-6 leading-relaxed">
                      Unlimited AI bottle scans, save your scan history, get personalized recommendations, and track your tequila journey.
                    </p>

                    {/* Plan Options */}
                    <div className="space-y-3 mb-6">
                      {/* Annual Plan */}
                      <motion.button
                        onClick={() => {
                          setSelectedPlan("annual");
                          hapticFeedback("light");
                        }}
                        className={`w-full p-4 rounded-2xl flex items-center justify-between transition-all ${
                          selectedPlan === "annual"
                            ? "bg-white"
                            : "bg-white/10 border border-white/20"
                        }`}
                        whileTap={{ scale: 0.98 }}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`font-semibold ${
                              selectedPlan === "annual" ? "text-gray-900" : "text-white"
                            }`}
                          >
                            Annual
                          </span>
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                              selectedPlan === "annual"
                                ? "bg-green-100 text-green-700"
                                : "bg-white/20 text-white"
                            }`}
                          >
                            Save 17%
                          </span>
                        </div>
                        <div className="text-right">
                          <span
                            className={`font-bold ${
                              selectedPlan === "annual" ? "text-gray-900" : "text-white"
                            }`}
                          >
                            $99/year
                          </span>
                          <span
                            className={`text-sm ml-1 ${
                              selectedPlan === "annual" ? "text-gray-500" : "text-white/70"
                            }`}
                          >
                            ($8.25/month)
                          </span>
                        </div>
                        <div
                          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                            selectedPlan === "annual"
                              ? "border-brand-red bg-brand-red"
                              : "border-white/50"
                          }`}
                        >
                          {selectedPlan === "annual" && (
                            <Check className="w-4 h-4 text-white" />
                          )}
                        </div>
                      </motion.button>

                      {/* Monthly Plan */}
                      <motion.button
                        onClick={() => {
                          setSelectedPlan("monthly");
                          hapticFeedback("light");
                        }}
                        className={`w-full p-4 rounded-2xl flex items-center justify-between transition-all ${
                          selectedPlan === "monthly"
                            ? "bg-white"
                            : "bg-white/10 border border-white/20"
                        }`}
                        whileTap={{ scale: 0.98 }}
                      >
                        <span
                          className={`font-semibold ${
                            selectedPlan === "monthly" ? "text-gray-900" : "text-white"
                          }`}
                        >
                          Monthly
                        </span>
                        <span
                          className={`font-bold ${
                            selectedPlan === "monthly" ? "text-gray-900" : "text-white"
                          }`}
                        >
                          $9.99/month
                        </span>
                        <div
                          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                            selectedPlan === "monthly"
                              ? "border-brand-red bg-brand-red"
                              : "border-white/50"
                          }`}
                        >
                          {selectedPlan === "monthly" && (
                            <Check className="w-4 h-4 text-white" />
                          )}
                        </div>
                      </motion.button>
                    </div>

                    {/* Continue Button */}
                    <motion.button
                      onClick={() => {
                        hapticFeedback("medium");
                        setShowPremiumModal(false);
                        toast({
                          title: "Premium subscription",
                          description: "Subscription flow will be available soon!",
                        });
                      }}
                      className="w-full bg-white text-gray-900 font-bold py-4 rounded-2xl text-lg shadow-lg"
                      whileTap={{ scale: 0.98 }}
                    >
                      Continue
                    </motion.button>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
