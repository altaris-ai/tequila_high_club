import { useState, useEffect, useRef, useCallback } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  X, RotateCcw, MessageCircle, ShoppingBag, Users, Send,
  Mic, MicOff, Video, VideoOff, Zap
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useLiveStream, type FloatingReaction } from "@/hooks/use-live-stream";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function LiveBroadcast() {
  const [, params] = useRoute("/broadcast/:id");
  const [, navigate] = useLocation();
  const streamId = params?.id ? parseInt(params.id) : 0;
  const { user } = useAuth();
  const { toast } = useToast();

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [showChat, setShowChat] = useState(true);
  const [chatInput, setChatInput] = useState("");
  const [elapsedTime, setElapsedTime] = useState(0);
  const [showProducts, setShowProducts] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { data: stream } = useQuery<any>({
    queryKey: ["/api/live-streams", streamId],
    enabled: !!streamId,
  });

  const { data: products = [] } = useQuery<any[]>({
    queryKey: [`/api/live-shopping/streams/${streamId}/products`],
    enabled: !!streamId,
  });

  const {
    isConnected,
    messages,
    viewerCount,
    reactions,
    sendMessage,
    sendReaction,
    chatContainerRef,
  } = useLiveStream({
    streamId,
    userId: user?.id ? parseInt(user.id) : 0,
    username: (user as any)?.username || "Host",
    enabled: !!streamId && !!user,
  });

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setElapsedTime((prev) => prev + 1);
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const startCamera = useCallback(async (facing: "user" | "environment" = "user") => {
    try {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraReady(true);
      setCameraError(null);
    } catch (err: any) {
      console.error("Camera error:", err);
      setCameraError(
        err.name === "NotAllowedError"
          ? "Camera access denied. Please allow camera permissions."
          : "Could not access camera. Make sure no other app is using it."
      );
    }
  }, []);

  useEffect(() => {
    startCamera(facingMode);
    return () => {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const flipCamera = async () => {
    const newMode = facingMode === "user" ? "environment" : "user";
    setFacingMode(newMode);
    await startCamera(newMode);
  };

  const toggleMic = () => {
    if (mediaStreamRef.current) {
      const audioTracks = mediaStreamRef.current.getAudioTracks();
      audioTracks.forEach((t) => (t.enabled = !t.enabled));
      setIsMuted(!isMuted);
    }
  };

  const toggleCamera = () => {
    if (mediaStreamRef.current) {
      const videoTracks = mediaStreamRef.current.getVideoTracks();
      videoTracks.forEach((t) => (t.enabled = !t.enabled));
      setIsCameraOff(!isCameraOff);
    }
  };

  const endStream = async () => {
    try {
      await apiRequest("POST", `/api/live-streams/${streamId}/end`);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/sellers/me/streams"] });
      queryClient.invalidateQueries({ queryKey: ["/api/live-streams"] });
      queryClient.invalidateQueries({ queryKey: ["/api/live-shopping/streams"] });
      toast({ title: "Stream Ended", description: "Your live stream has been stopped." });
      navigate("/seller-dashboard");
    } catch {
      toast({ title: "Error", description: "Failed to end stream", variant: "destructive" });
    }
  };

  const handleSendChat = () => {
    if (!chatInput.trim()) return;
    sendMessage(chatInput.trim());
    setChatInput("");
  };

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`absolute inset-0 w-full h-full object-cover ${facingMode === "user" ? "scale-x-[-1]" : ""}`}
      />

      {cameraError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-10">
          <div className="text-center px-6">
            <VideoOff className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <p className="text-white text-lg mb-2">Camera Unavailable</p>
            <p className="text-gray-400 text-sm mb-4">{cameraError}</p>
            <button
              onClick={() => startCamera(facingMode)}
              className="px-4 py-2 bg-[#e05841] text-white rounded-lg text-sm"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      <div className="relative z-20 flex flex-col h-full">
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 bg-red-600 px-2.5 py-1 rounded-full animate-pulse">
              <div className="w-2 h-2 bg-white rounded-full" />
              <span className="text-white text-xs font-bold">LIVE</span>
            </div>
            <div className="bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-full flex items-center gap-1">
              <Users className="w-3 h-3 text-white" />
              <span className="text-white text-xs font-medium">{viewerCount}</span>
            </div>
            <div className="bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-full">
              <span className="text-white text-xs font-medium">{formatTime(elapsedTime)}</span>
            </div>
          </div>

          <button
            onClick={endStream}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-1.5 rounded-full text-xs font-bold transition-colors"
          >
            End
          </button>
        </div>

        {stream && (
          <div className="px-4 mb-2">
            <div className="bg-black/40 backdrop-blur-sm rounded-lg px-3 py-2">
              <p className="text-white text-sm font-semibold truncate">{stream.title}</p>
              {stream.description && (
                <p className="text-gray-300 text-xs truncate">{stream.description}</p>
              )}
            </div>
          </div>
        )}

        <div className="flex-1" />

        <AnimatePresence>
          {reactions.map((r: FloatingReaction) => (
            <motion.div
              key={r.id}
              initial={{ opacity: 1, y: 0, x: r.x }}
              animate={{ opacity: 0, y: -200 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.5, ease: "easeOut" }}
              className="absolute bottom-40 text-3xl pointer-events-none"
              style={{ left: `${r.x}%` }}
            >
              {r.emoji}
            </motion.div>
          ))}
        </AnimatePresence>

        {showProducts && products.length > 0 && (
          <div className="px-4 mb-2">
            <div className="bg-black/60 backdrop-blur-md rounded-xl p-3 max-h-40 overflow-y-auto">
              <p className="text-white text-xs font-semibold mb-2">Products ({products.length})</p>
              {products.map((p: any) => (
                <div key={p.id || p.productId} className="flex items-center gap-2 mb-2">
                  {(p.productImageUrl || p.imageUrl) && (
                    <img src={p.productImageUrl || p.imageUrl} alt="" className="w-8 h-8 rounded object-cover" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-xs truncate">{p.productName || p.name}</p>
                    <p className="text-green-400 text-xs font-bold">${(p.specialPrice || p.productPrice || p.price || 0).toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {showChat && (
          <div className="px-4 mb-2">
            <div
              ref={chatContainerRef}
              className="max-h-48 overflow-y-auto space-y-1"
            >
              {messages.length === 0 && (
                <p className="text-gray-400 text-xs text-center py-4">Chat messages will appear here</p>
              )}
              {messages.map((msg, i) => (
                <div key={msg.id || i} className="flex items-start gap-2">
                  <div className="bg-black/40 backdrop-blur-sm rounded-lg px-2.5 py-1 max-w-[85%]">
                    <span className="text-[#e05841] text-xs font-semibold mr-1.5">{msg.username}</span>
                    <span className="text-white text-xs">{msg.message}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="px-4 pb-2">
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center bg-black/50 backdrop-blur-sm rounded-full px-3 py-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendChat()}
                placeholder="Say something to your viewers..."
                className="flex-1 bg-transparent text-white text-sm placeholder-gray-400 outline-none"
              />
              <button onClick={handleSendChat} className="ml-2">
                <Send className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4 px-4 pb-6 pt-1">
          <button
            onClick={flipCamera}
            className="w-11 h-11 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center"
          >
            <RotateCcw className="w-5 h-5 text-white" />
          </button>

          <button
            onClick={toggleMic}
            className={`w-11 h-11 rounded-full flex items-center justify-center ${
              isMuted ? "bg-red-600" : "bg-black/50 backdrop-blur-sm"
            }`}
          >
            {isMuted ? <MicOff className="w-5 h-5 text-white" /> : <Mic className="w-5 h-5 text-white" />}
          </button>

          <button
            onClick={toggleCamera}
            className={`w-11 h-11 rounded-full flex items-center justify-center ${
              isCameraOff ? "bg-red-600" : "bg-black/50 backdrop-blur-sm"
            }`}
          >
            {isCameraOff ? <VideoOff className="w-5 h-5 text-white" /> : <Video className="w-5 h-5 text-white" />}
          </button>

          <button
            onClick={() => setShowChat(!showChat)}
            className={`w-11 h-11 rounded-full flex items-center justify-center ${
              showChat ? "bg-white/20" : "bg-black/50 backdrop-blur-sm"
            }`}
          >
            <MessageCircle className="w-5 h-5 text-white" />
          </button>

          <button
            onClick={() => setShowProducts(!showProducts)}
            className={`w-11 h-11 rounded-full flex items-center justify-center ${
              showProducts ? "bg-white/20" : "bg-black/50 backdrop-blur-sm"
            }`}
          >
            <ShoppingBag className="w-5 h-5 text-white" />
          </button>

          <button
            onClick={() => sendReaction("🔥")}
            className="w-11 h-11 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center"
          >
            <span className="text-lg">🔥</span>
          </button>
        </div>
      </div>
    </div>
  );
}
