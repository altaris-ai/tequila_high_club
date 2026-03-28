import { useState, useRef, useEffect } from "react";
import { X, Camera, Image, Video, ChevronLeft, ChevronRight, MapPin, AtSign, Hash, Music2, Smile, Loader2, Navigation, Search } from "lucide-react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { useAppUser } from "@/hooks/use-app-user";
import { apiRequest } from "@/lib/queryClient";
import { useUpload } from "@/hooks/use-upload";

interface GeoLocation {
  lat: number;
  lng: number;
  name: string;
}

interface MediaItem {
  file: File;
  type: 'image' | 'video';
  aspectRatio: '1:1' | '4:5' | '16:9' | '9:16';
  preview: string;
}

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CreatePostModal({ isOpen, onClose }: CreatePostModalProps) {
  const [step, setStep] = useState<'select' | 'edit' | 'caption'>('select');
  const [content, setContent] = useState("");
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [location, setLocation] = useState("");
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [locationSearch, setLocationSearch] = useState("");
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [musicTrack, setMusicTrack] = useState("");
  const [musicArtist, setMusicArtist] = useState("");
  const [showMusicPicker, setShowMusicPicker] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [showTagInput, setShowTagInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user: appUser, userId } = useAppUser();

  const { data: searchedLocations = [] } = useQuery<string[]>({
    queryKey: ["/api/locations/search", locationSearch],
    queryFn: async () => {
      if (locationSearch.length < 2) return [];
      try {
        const res = await fetch(`/api/locations/search?q=${encodeURIComponent(locationSearch)}`);
        if (!res.ok) return [];
        const data = await res.json();
        return data.locations || [];
      } catch {
        return [];
      }
    },
    enabled: showLocationPicker && locationSearch.length >= 2,
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  });

  const getCurrentLocation = async () => {
    if (!navigator.geolocation) {
      toast({ title: "Geolocation not supported", variant: "destructive" });
      return;
    }
    
    setIsGettingLocation(true);
    hapticFeedback('light');
    
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        });
      });
      
      const { latitude, longitude } = position.coords;
      setUserCoords({ lat: latitude, lng: longitude });
      
      try {
        const res = await fetch(`/api/locations/reverse?lat=${latitude}&lng=${longitude}`);
        if (res.ok) {
          const data = await res.json();
          if (data.location) {
            setLocation(data.location);
            setShowLocationPicker(false);
            hapticSuccess();
          }
        }
      } catch {
        setLocation(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        setShowLocationPicker(false);
        hapticSuccess();
      }
    } catch (error) {
      console.error("Geolocation error:", error);
      toast({ 
        title: "Location access denied", 
        description: "Please enable location access or enter manually.",
        variant: "destructive" 
      });
    } finally {
      setIsGettingLocation(false);
    }
  };

  const popularLocations = [
    "Jalisco, Mexico", "Guadalajara, Mexico", "Tequila, Mexico",
    "Los Angeles, CA", "New York, NY", "Miami, FL", "Chicago, IL",
    "Austin, TX", "San Diego, CA", "Las Vegas, NV"
  ];
  
  const displayedLocations = locationSearch.length >= 2 ? searchedLocations : popularLocations;

  const musicTracks = [
    { name: "Cielito Lindo", artist: "Traditional" },
    { name: "La Bamba", artist: "Ritchie Valens" },
    { name: "Smooth", artist: "Santana" },
    { name: "Despacito", artist: "Luis Fonsi" },
    { name: "Bailando", artist: "Enrique Iglesias" },
    { name: "Vivir Mi Vida", artist: "Marc Anthony" },
    { name: "Suavemente", artist: "Elvis Crespo" },
  ];

  const createPostMutation = useMutation({
    mutationFn: async (data: { content: string; mediaItems: MediaItem[]; location: string; musicTrack: string; musicArtist: string; tags: string[]; latitude?: number; longitude?: number }) => {
      if (!userId) throw new Error('You must be logged in to create a post');

      let firstMediaObjectPath: string | null = null;

      if (data.mediaItems.length > 0) {
        const uploadResults = await Promise.all(data.mediaItems.map(async (mediaItem, index) => {
          const optimizedFile = await optimizeMediaFile(mediaItem.file, mediaItem.type);

          const urlResponse = await fetch('/api/uploads/request-url', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              name: optimizedFile.name,
              size: optimizedFile.size,
              contentType: optimizedFile.type || 'application/octet-stream',
            }),
          });
          if (!urlResponse.ok) throw new Error(`Failed to get upload URL for media ${index + 1}`);
          const { uploadURL, objectPath } = await urlResponse.json();

          const putResponse = await fetch(uploadURL, {
            method: 'PUT',
            body: optimizedFile,
            headers: { 'Content-Type': optimizedFile.type || 'application/octet-stream' },
          });
          if (!putResponse.ok) throw new Error(`Failed to upload media ${index + 1}`);

          return { objectPath, mediaItem, index };
        }));

        firstMediaObjectPath = uploadResults[0]?.objectPath || null;

        const postResponse = await apiRequest('POST', '/api/community/posts', {
          userId,
          content: data.content,
          imageUrl: firstMediaObjectPath,
          location: data.location || null,
          latitude: data.latitude || null,
          longitude: data.longitude || null,
          musicTrack: data.musicTrack || null,
          musicArtist: data.musicArtist || null,
          tags: data.tags.length > 0 ? data.tags : null,
        });

        const post = await postResponse.json();

        await Promise.all(uploadResults.map(async ({ objectPath, mediaItem, index }) => {
          const mediaResponse = await fetch('/api/community/posts/media', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              postId: post.id,
              mediaType: mediaItem.type,
              mediaUrl: objectPath,
              aspectRatio: mediaItem.aspectRatio,
              orderIndex: index,
            }),
          });
          if (!mediaResponse.ok) throw new Error(`Failed to save media ${index + 1}`);
          return mediaResponse.json();
        }));

        return post;
      }

      const postResponse = await apiRequest('POST', '/api/community/posts', {
        userId,
        content: data.content,
        imageUrl: null,
        location: data.location || null,
        latitude: data.latitude || null,
        longitude: data.longitude || null,
        musicTrack: data.musicTrack || null,
        musicArtist: data.musicArtist || null,
        tags: data.tags.length > 0 ? data.tags : null,
      });

      const post = await postResponse.json();
      return post;
    },
    onSuccess: () => {
      hapticSuccess();
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
      toast({ title: "Post shared!" });
      handleClose();
    },
    onError: () => {
      toast({ title: "Failed to create post", variant: "destructive" });
    },
  });

  const optimizeMediaFile = async (file: File, type: 'image' | 'video'): Promise<File> => {
    if (type === 'image' && file.size > 2 * 1024 * 1024) {
      return new Promise((resolve) => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d')!;
        const img = document.createElement('img');
        
        img.onload = () => {
          const maxSize = 1920;
          let { width, height } = img;
          
          if (width > height && width > maxSize) {
            height = (height * maxSize) / width;
            width = maxSize;
          } else if (height > maxSize) {
            width = (width * maxSize) / height;
            height = maxSize;
          }
          
          canvas.width = width;
          canvas.height = height;
          ctx.drawImage(img, 0, 0, width, height);
          
          canvas.toBlob((blob) => {
            resolve(new File([blob!], file.name, { type: 'image/jpeg' }));
          }, 'image/jpeg', 0.8);
        };
        
        img.src = URL.createObjectURL(file);
      });
    }
    return file;
  };

  const detectAspectRatio = (file: File): Promise<'1:1' | '4:5' | '16:9' | '9:16'> => {
    return new Promise((resolve) => {
      if (file.type.startsWith('video/')) {
        const video = document.createElement('video');
        video.onloadedmetadata = () => {
          const ratio = video.videoWidth / video.videoHeight;
          if (Math.abs(ratio - 16/9) < 0.1) resolve('16:9');
          else if (Math.abs(ratio - 9/16) < 0.1) resolve('9:16');
          else if (Math.abs(ratio - 1) < 0.1) resolve('1:1');
          else resolve('4:5');
        };
        video.src = URL.createObjectURL(file);
      } else {
        const img = document.createElement('img');
        img.onload = () => {
          const ratio = img.width / img.height;
          if (Math.abs(ratio - 1) < 0.1) resolve('1:1');
          else if (Math.abs(ratio - 4/5) < 0.1) resolve('4:5');
          else if (Math.abs(ratio - 16/9) < 0.1) resolve('16:9');
          else if (Math.abs(ratio - 9/16) < 0.1) resolve('9:16');
          else resolve(ratio > 1 ? '16:9' : '4:5');
        };
        img.src = URL.createObjectURL(file);
      }
    });
  };

  const handleFileSelect = async (files: FileList | null) => {
    if (!files) return;
    hapticFeedback('light');

    for (let i = 0; i < Math.min(files.length, 10 - mediaItems.length); i++) {
      const file = files[i];
      const type = file.type.startsWith('video/') ? 'video' : 'image';
      const aspectRatio = await detectAspectRatio(file);
      
      const mediaItem: MediaItem = {
        file,
        type,
        aspectRatio,
        preview: URL.createObjectURL(file),
      };

      setMediaItems(prev => [...prev, mediaItem]);
    }
    setStep('edit');
  };

  const removeMediaItem = (index: number) => {
    hapticFeedback('light');
    setMediaItems(prev => {
      const newItems = prev.filter((_, i) => i !== index);
      if (currentMediaIndex >= newItems.length && newItems.length > 0) {
        setCurrentMediaIndex(newItems.length - 1);
      } else if (newItems.length === 0) {
        setCurrentMediaIndex(0);
        setStep('select');
      }
      return newItems;
    });
  };

  const handleClose = () => {
    setContent("");
    setMediaItems([]);
    setCurrentMediaIndex(0);
    setStep('select');
    setLocation("");
    setMusicTrack("");
    setMusicArtist("");
    setTags([]);
    setTagInput("");
    setShowLocationPicker(false);
    setShowMusicPicker(false);
    setShowTagInput(false);
    onClose();
  };

  const addTag = (tag: string) => {
    const cleanTag = tag.replace(/^#/, '').trim();
    if (cleanTag && !tags.includes(cleanTag) && tags.length < 30) {
      setTags([...tags, cleanTag]);
      setTagInput("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const getAspectRatioClass = (aspectRatio: string) => {
    switch (aspectRatio) {
      case '1:1': return 'aspect-square';
      case '4:5': return 'aspect-[4/5]';
      case '16:9': return 'aspect-video';
      case '9:16': return 'aspect-[9/16]';
      default: return 'aspect-[4/5]';
    }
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
          <button onClick={step === 'select' ? handleClose : () => setStep(step === 'caption' ? 'edit' : 'select')} className="text-white">
            {step === 'select' ? <X className="w-6 h-6" /> : <ChevronLeft className="w-6 h-6" />}
          </button>
          <h2 className="text-white font-semibold text-lg">
            {step === 'select' ? 'New Post' : step === 'edit' ? 'Edit' : 'New Post'}
          </h2>
          {step === 'select' ? (
            <div className="w-6" />
          ) : step === 'edit' ? (
            <button 
              onClick={() => setStep('caption')}
              className="text-[#e05841] font-semibold"
            >
              Next
            </button>
          ) : (
            <button 
              onClick={() => createPostMutation.mutate({ content, mediaItems, location, musicTrack, musicArtist, tags, latitude: userCoords?.lat, longitude: userCoords?.lng })}
              disabled={createPostMutation.isPending || !userId}
              className="text-[#e05841] font-semibold disabled:opacity-50"
            >
              {createPostMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Share'}
            </button>
          )}
        </div>

        {step === 'select' && (
          <div className="flex-1 flex flex-col items-center justify-center p-8">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-center"
            >
              <div className="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-6">
                <Camera className="w-12 h-12 text-white" />
              </div>
              <h3 className="text-white text-xl font-semibold mb-2">Create New Post</h3>
              <p className="text-white/60 text-sm mb-8">Share photos and videos with your followers</p>
              
              <motion.button
                onClick={() => fileInputRef.current?.click()}
                className="bg-[#e05841] text-white px-8 py-3 rounded-lg font-semibold text-base"
                whileTap={{ scale: 0.95 }}
              >
                Select from Gallery
              </motion.button>

              <div className="flex items-center gap-6 mt-8 justify-center">
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center gap-2 text-white/70 hover:text-white transition-colors"
                >
                  <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center">
                    <Image className="w-6 h-6" />
                  </div>
                  <span className="text-xs">Photo</span>
                </button>
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center gap-2 text-white/70 hover:text-white transition-colors"
                >
                  <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center">
                    <Video className="w-6 h-6" />
                  </div>
                  <span className="text-xs">Video</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {step === 'edit' && mediaItems.length > 0 && (
          <div className="flex-1 flex flex-col">
            <div className="flex-1 flex items-center justify-center bg-black relative">
              <div className={`relative w-full max-w-md ${getAspectRatioClass(mediaItems[currentMediaIndex].aspectRatio)}`}>
                {mediaItems[currentMediaIndex].type === 'video' ? (
                  <video
                    src={mediaItems[currentMediaIndex].preview}
                    className="w-full h-full object-contain"
                    controls
                    autoPlay
                    muted
                    loop
                  />
                ) : (
                  <img
                    src={mediaItems[currentMediaIndex].preview}
                    alt="Preview"
                    className="w-full h-full object-contain"
                  />
                )}
                
                <button
                  onClick={() => removeMediaItem(currentMediaIndex)}
                  className="absolute top-3 right-3 bg-black/60 text-white p-2 rounded-full"
                >
                  <X className="w-5 h-5" />
                </button>

                {mediaItems.length > 1 && (
                  <>
                    <button
                      onClick={() => setCurrentMediaIndex(prev => (prev - 1 + mediaItems.length) % mediaItems.length)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/60 text-white p-2 rounded-full"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setCurrentMediaIndex(prev => (prev + 1) % mediaItems.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/60 text-white p-2 rounded-full"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {mediaItems.length > 1 && (
              <div className="flex justify-center py-3 gap-1.5 bg-black">
                {mediaItems.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentMediaIndex(index)}
                    className={`w-2 h-2 rounded-full transition-all ${
                      index === currentMediaIndex ? 'bg-[#e05841] w-4' : 'bg-white/40'
                    }`}
                  />
                ))}
              </div>
            )}

            <div className="p-4 bg-gray-900 border-t border-white/10">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={mediaItems.length >= 10}
                  className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-lg text-white text-sm disabled:opacity-50"
                >
                  <Image className="w-4 h-4" />
                  Add More
                </button>
                <span className="text-white/50 text-sm">{mediaItems.length}/10</span>
              </div>
            </div>
          </div>
        )}

        {step === 'caption' && (
          <div className="flex-1 flex flex-col bg-gray-900">
            {!userId && (
              <div className="px-4 py-3 bg-yellow-500/10 border-b border-yellow-500/20 text-yellow-400 text-sm text-center">
                Please log in to share a post
              </div>
            )}
            {appUser && (
              <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
                <div className="w-8 h-8 rounded-full overflow-hidden bg-white/10 flex-shrink-0">
                  {appUser.avatar ? (
                    <img src={appUser.avatar} alt={appUser.username} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/60 text-sm font-semibold">
                      {appUser.username?.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <span className="text-white text-sm font-medium">{appUser.username}</span>
              </div>
            )}
            <div className="flex p-4 gap-4 border-b border-white/10">
              {mediaItems.length > 0 && (
                <div className="w-16 h-20 rounded overflow-hidden flex-shrink-0">
                  <img 
                    src={mediaItems[0].preview} 
                    alt="" 
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write a caption..."
                className="flex-1 bg-transparent text-white placeholder:text-white/40 resize-none outline-none text-base"
                rows={4}
                maxLength={2200}
                autoFocus
              />
            </div>

            <div className="flex-1 overflow-y-auto">
              <button 
                onClick={() => setShowLocationPicker(!showLocationPicker)}
                className="w-full flex items-center justify-between p-4 text-white border-b border-white/10 hover:bg-white/5"
              >
                <div className="flex items-center gap-3">
                  <MapPin className={`w-5 h-5 ${location ? 'text-[#e05841]' : 'text-white/60'}`} />
                  <span>{location || 'Add location'}</span>
                </div>
                {location ? (
                  <button onClick={(e) => { e.stopPropagation(); setLocation(''); }} className="text-white/40 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                ) : (
                  <ChevronLeft className="w-5 h-5 text-white/40 rotate-180" />
                )}
              </button>

              {showLocationPicker && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="bg-black/50 border-b border-white/10"
                >
                  <div className="p-3 space-y-2">
                    <button
                      onClick={getCurrentLocation}
                      disabled={isGettingLocation}
                      className="w-full flex items-center gap-3 bg-[#e05841]/20 text-[#e05841] rounded-lg px-4 py-3 text-sm font-medium disabled:opacity-50"
                    >
                      {isGettingLocation ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Navigation className="w-5 h-5" />
                      )}
                      <span>{isGettingLocation ? 'Getting your location...' : 'Use current location'}</span>
                    </button>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                      <input
                        type="text"
                        placeholder="Search locations..."
                        value={locationSearch}
                        onChange={(e) => setLocationSearch(e.target.value)}
                        className="w-full bg-white/10 text-white placeholder:text-white/40 rounded-lg pl-10 pr-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div className="px-3 pb-3 space-y-1 max-h-40 overflow-y-auto">
                    {displayedLocations.map((loc) => (
                      <button
                        key={loc}
                        onClick={() => { 
                          setLocation(loc); 
                          setShowLocationPicker(false); 
                          setLocationSearch("");
                          hapticFeedback('light'); 
                        }}
                        className="w-full flex items-center gap-2 text-left px-3 py-2 text-white/80 hover:bg-white/10 rounded text-sm"
                      >
                        <MapPin className="w-4 h-4 text-white/40 flex-shrink-0" />
                        {loc}
                      </button>
                    ))}
                    {locationSearch.length >= 2 && searchedLocations.length === 0 && (
                      <div className="text-center py-3 text-white/40 text-sm">
                        No locations found
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              <button 
                onClick={() => setShowMusicPicker(!showMusicPicker)}
                className="w-full flex items-center justify-between p-4 text-white border-b border-white/10 hover:bg-white/5"
              >
                <div className="flex items-center gap-3">
                  <Music2 className={`w-5 h-5 ${musicTrack ? 'text-[#e05841]' : 'text-white/60'}`} />
                  <span>{musicTrack ? `${musicTrack} - ${musicArtist}` : 'Add music'}</span>
                </div>
                {musicTrack ? (
                  <button onClick={(e) => { e.stopPropagation(); setMusicTrack(''); setMusicArtist(''); }} className="text-white/40 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                ) : (
                  <ChevronLeft className="w-5 h-5 text-white/40 rotate-180" />
                )}
              </button>

              {showMusicPicker && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="bg-black/50 border-b border-white/10 max-h-40 overflow-y-auto"
                >
                  {musicTracks.map((track) => (
                    <button
                      key={track.name}
                      onClick={() => { 
                        setMusicTrack(track.name); 
                        setMusicArtist(track.artist); 
                        setShowMusicPicker(false); 
                        hapticFeedback('light'); 
                      }}
                      className={`w-full flex items-center gap-3 p-3 hover:bg-white/10 ${musicTrack === track.name ? 'bg-[#e05841]/20' : ''}`}
                    >
                      <Music2 className="w-4 h-4 text-white/60" />
                      <div className="text-left">
                        <p className="text-white text-sm">{track.name}</p>
                        <p className="text-white/50 text-xs">{track.artist}</p>
                      </div>
                    </button>
                  ))}
                </motion.div>
              )}

              <button 
                onClick={() => setShowTagInput(!showTagInput)}
                className="w-full flex items-center justify-between p-4 text-white border-b border-white/10 hover:bg-white/5"
              >
                <div className="flex items-center gap-3">
                  <Hash className={`w-5 h-5 ${tags.length > 0 ? 'text-[#e05841]' : 'text-white/60'}`} />
                  <span>{tags.length > 0 ? `${tags.length} tags` : 'Add hashtags'}</span>
                </div>
                <ChevronLeft className="w-5 h-5 text-white/40 rotate-180" />
              </button>

              {showTagInput && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="bg-black/50 border-b border-white/10 p-3"
                >
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      placeholder="Add a hashtag..."
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && addTag(tagInput)}
                      className="flex-1 bg-white/10 text-white placeholder:text-white/40 rounded-lg px-3 py-2 text-sm"
                    />
                    <button
                      onClick={() => addTag(tagInput)}
                      disabled={!tagInput.trim()}
                      className="bg-[#e05841] text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50"
                    >
                      Add
                    </button>
                  </div>
                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag) => (
                        <span key={tag} className="bg-[#e05841]/20 text-[#e05841] px-3 py-1 rounded-full text-sm flex items-center gap-1">
                          #{tag}
                          <button onClick={() => removeTag(tag)}>
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2 mt-2">
                    {['tequila', 'mezcal', 'agave', 'cocktails', 'shots', 'cheers', 'bar', 'nightlife'].map((suggestion) => (
                      !tags.includes(suggestion) && (
                        <button
                          key={suggestion}
                          onClick={() => addTag(suggestion)}
                          className="bg-white/10 text-white/60 px-3 py-1 rounded-full text-xs hover:bg-white/20"
                        >
                          #{suggestion}
                        </button>
                      )
                    ))}
                  </div>
                </motion.div>
              )}
            </div>

            <div className="p-4 text-white/40 text-xs text-right border-t border-white/10">
              {content.length}/2,200
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          multiple
          onChange={(e) => handleFileSelect(e.target.files)}
          className="hidden"
        />
      </motion.div>
    </AnimatePresence>
  );
}
