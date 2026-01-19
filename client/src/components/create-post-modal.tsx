import { useState, useRef } from "react";
import { X, Camera, Image, Video, ChevronLeft, ChevronRight } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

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
  const [content, setContent] = useState("");
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createPostMutation = useMutation({
    mutationFn: async (data: { content: string; mediaItems: MediaItem[] }) => {
      // First create the post
      const postResponse = await fetch('/api/community/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 1, // TODO: Get from auth context
          content: data.content,
          imageUrl: data.mediaItems.length > 0 ? data.mediaItems[0].preview : null, // Use first media as legacy imageUrl
        }),
      });

      if (!postResponse.ok) throw new Error('Failed to create post');
      const post = await postResponse.json();

      // Upload all media items in parallel for faster processing
      if (data.mediaItems.length > 0) {
        const uploadPromises = data.mediaItems.map(async (mediaItem, index) => {
          // Optimize file before conversion to reduce upload time
          const optimizedFile = await optimizeMediaFile(mediaItem.file, mediaItem.type);
          
          // Convert optimized file to base64 for proper storage
          const base64Data = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.readAsDataURL(optimizedFile);
          });
          
          const mediaResponse = await fetch('/api/community/posts/media', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              postId: post.id,
              mediaType: mediaItem.type,
              mediaUrl: base64Data,
              aspectRatio: mediaItem.aspectRatio,
              orderIndex: index,
            }),
          });

          if (!mediaResponse.ok) throw new Error(`Failed to upload media ${index + 1}`);
          return mediaResponse.json();
        });

        // Wait for all uploads to complete
        await Promise.all(uploadPromises);
      }

      return post;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
      toast({ title: "Post created successfully!" });
      onClose();
      setContent("");
      setMediaItems([]);
      setCurrentMediaIndex(0);
    },
    onError: () => {
      toast({ 
        title: "Failed to create post",
        description: "Please try again.",
        variant: "destructive"
      });
    },
  });

  // Optimize media files to reduce upload time
  const optimizeMediaFile = async (file: File, type: 'image' | 'video'): Promise<File> => {
    if (type === 'image') {
      // Compress images larger than 2MB
      if (file.size > 2 * 1024 * 1024) {
        return new Promise((resolve) => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d')!;
          const img = document.createElement('img');
          
          img.onload = () => {
            // Calculate new dimensions (max 1920x1920)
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
    }
    
    // Return original file if no optimization needed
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
          else resolve(ratio > 1 ? '16:9' : '9:16');
        };
        img.src = URL.createObjectURL(file);
      }
    });
  };

  const handleFileSelect = async (files: FileList | null, type: 'image' | 'video') => {
    if (!files) return;

    for (let i = 0; i < Math.min(files.length, 10 - mediaItems.length); i++) {
      const file = files[i];
      
      // Validate file type
      if (type === 'image' && !file.type.startsWith('image/')) continue;
      if (type === 'video' && !file.type.startsWith('video/')) continue;

      // Detect aspect ratio
      const aspectRatio = await detectAspectRatio(file);
      
      const mediaItem: MediaItem = {
        file,
        type,
        aspectRatio,
        preview: URL.createObjectURL(file),
      };

      setMediaItems(prev => [...prev, mediaItem]);
    }
  };

  const removeMediaItem = (index: number) => {
    setMediaItems(prev => {
      const newItems = prev.filter((_, i) => i !== index);
      if (currentMediaIndex >= newItems.length && newItems.length > 0) {
        setCurrentMediaIndex(newItems.length - 1);
      } else if (newItems.length === 0) {
        setCurrentMediaIndex(0);
      }
      return newItems;
    });
  };

  const nextMedia = () => {
    setCurrentMediaIndex(prev => (prev + 1) % mediaItems.length);
  };

  const prevMedia = () => {
    setCurrentMediaIndex(prev => (prev - 1 + mediaItems.length) % mediaItems.length);
  };

  const getAspectRatioClass = (aspectRatio: string) => {
    switch (aspectRatio) {
      case '1:1': return 'aspect-square';
      case '4:5': return 'aspect-[4/5]';
      case '16:9': return 'aspect-video';
      case '9:16': return 'aspect-[9/16]';
      default: return 'aspect-square';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end sm:items-center justify-center">
      <div className="bg-white w-full max-w-lg mx-4 rounded-t-2xl sm:rounded-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold">Create Post</h2>
          <button onClick={onClose}>
            <X className="w-6 h-6 text-gray-400" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Text Content */}
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share your tequila experience..."
            className="w-full h-24 p-3 border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent"
            maxLength={500}
          />

          {/* Media Preview */}
          {mediaItems.length > 0 && (
            <div className="mt-4">
              <div className="relative">
                <div className={`relative ${getAspectRatioClass(mediaItems[currentMediaIndex].aspectRatio)} rounded-lg overflow-hidden bg-gray-100`}>
                  {mediaItems[currentMediaIndex].type === 'video' ? (
                    <video
                      src={mediaItems[currentMediaIndex].preview}
                      className="w-full h-full object-cover"
                      controls
                    />
                  ) : (
                    <img
                      src={mediaItems[currentMediaIndex].preview}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  )}
                  
                  {/* Remove button */}
                  <button
                    onClick={() => removeMediaItem(currentMediaIndex)}
                    className="absolute top-2 right-2 bg-black bg-opacity-50 text-white p-1 rounded-full"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  {/* Navigation arrows for multiple media */}
                  {mediaItems.length > 1 && (
                    <>
                      <button
                        onClick={prevMedia}
                        className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        onClick={nextMedia}
                        className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </div>

                {/* Media indicators */}
                {mediaItems.length > 1 && (
                  <div className="flex justify-center mt-2 space-x-1">
                    {mediaItems.map((_, index) => (
                      <button
                        key={index}
                        onClick={() => setCurrentMediaIndex(index)}
                        className={`w-2 h-2 rounded-full ${
                          index === currentMediaIndex ? 'bg-brand-red' : 'bg-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                )}

                {/* Aspect ratio indicator */}
                <div className="mt-2 text-xs text-gray-500 text-center">
                  {mediaItems[currentMediaIndex].aspectRatio} • {mediaItems[currentMediaIndex].type}
                </div>
              </div>
            </div>
          )}

          {/* Media Upload Buttons */}
          <div className="mt-4 flex space-x-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={mediaItems.length >= 10}
              className="flex-1 flex items-center justify-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Image className="w-5 h-5 mr-2 text-gray-600" />
              <span className="text-sm text-gray-600">Photo</span>
            </button>
            
            <button
              onClick={() => videoInputRef.current?.click()}
              disabled={mediaItems.length >= 10}
              className="flex-1 flex items-center justify-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Video className="w-5 h-5 mr-2 text-gray-600" />
              <span className="text-sm text-gray-600">Video</span>
            </button>
          </div>

          {mediaItems.length > 0 && (
            <div className="mt-2 text-xs text-gray-500 text-center">
              {mediaItems.length}/10 media items
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100">
          <button
            onClick={() => createPostMutation.mutate({ content, mediaItems })}
            disabled={!content.trim() || createPostMutation.isPending}
            className="w-full bg-brand-red text-white py-3 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {createPostMutation.isPending ? 'Uploading Content...' : 'Share Post'}
          </button>
        </div>

        {/* Hidden file inputs */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => handleFileSelect(e.target.files, 'image')}
          className="hidden"
        />
        <input
          ref={videoInputRef}
          type="file"
          accept="video/*"
          multiple
          onChange={(e) => handleFileSelect(e.target.files, 'video')}
          className="hidden"
        />
      </div>
    </div>
  );
}