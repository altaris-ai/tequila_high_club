import MobileLayout from "@/components/mobile-layout";
import PageTransition from "@/components/page-transition";
import { ScanningProgress } from "@/components/progress-indicator";
import { Camera, Upload, Search, Loader2 } from "lucide-react";
import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";

export default function Scan() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const compressImage = (file: File, maxWidth: number = 800, quality: number = 0.7): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          
          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }
          
          canvas.width = width;
          canvas.height = height;
          
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Failed to get canvas context'));
            return;
          }
          
          ctx.drawImage(img, 0, 0, width, height);
          const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
          resolve(compressedBase64);
        };
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  };

  const processImage = async (file: File) => {
    // Accept image files and HEIC/HEIF formats (iPhone high quality photos)
    const isImage = file.type.startsWith('image/');
    const isHeic = file.name.toLowerCase().endsWith('.heic') || 
                   file.name.toLowerCase().endsWith('.heif') ||
                   file.type === 'image/heic' ||
                   file.type === 'image/heif';
    
    if (!isImage && !isHeic) {
      toast({
        title: "Invalid file",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);

    try {
      // Compress image to fit in localStorage and reduce API payload
      const compressedBase64 = await compressImage(file, 800, 0.7);
      
      // Save compressed image to localStorage
      localStorage.setItem('scannedImage', compressedBase64);
      
      // Navigate to results page
      setLocation('/scan-results');
    } catch (error) {
      toast({
        title: "Error processing image",
        description: "Please try again",
        variant: "destructive",
      });
      setIsProcessing(false);
    }
  };

  const handleCameraCapture = () => {
    cameraInputRef.current?.click();
  };

  const handleUploadPhoto = () => {
    uploadInputRef.current?.click();
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processImage(file);
    }
  };

  const handleManualSearch = () => {
    if (searchQuery.trim()) {
      // For manual search, we'll simulate finding a tequila by searching our database
      // In a real app, this would call an API to search by name
      localStorage.setItem('searchQuery', searchQuery);
      setLocation('/tequilas?search=' + encodeURIComponent(searchQuery));
    }
  };

  return (
    <MobileLayout>
      <PageTransition>
        <main className="pb-20 bg-white relative">
          <ScanningProgress isScanning={isProcessing} />
          {/* Hidden file inputs - accept HEIC/HEIF for iPhone high quality photos */}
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

        {/* Scan Header */}
        <section className="px-4 py-6 text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Scan Your Bottle</h1>
          <p className="text-gray-600">Get instant ratings, reviews, and detailed information about any tequila</p>
        </section>

        {/* Camera Section */}
        <section className="px-4 mb-8">
          <div className="bg-gray-100 rounded-2xl aspect-square flex items-center justify-center mb-6 relative overflow-hidden">
            {isProcessing ? (
              <div className="text-center">
                <Loader2 className="w-16 h-16 text-brand-red mx-auto mb-4 animate-spin" />
                <p className="text-gray-600 text-sm font-medium">Processing image...</p>
              </div>
            ) : (
              <div className="text-center">
                <Camera className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 text-sm">Position bottle in frame</p>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <motion.button 
              onClick={() => {
                hapticFeedback('medium');
                handleCameraCapture();
              }}
              disabled={isProcessing}
              className="w-full bg-brand-red hover:bg-red-600 disabled:bg-gray-300 text-white rounded-2xl p-4 shadow-lg touch-manipulation touch-target flex items-center justify-center space-x-3 transition-colors"
              whileTap={{ scale: 0.97 }}
            >
              <Camera className="w-6 h-6" />
              <span className="text-lg font-bold">Take Photo</span>
            </motion.button>

            <motion.button 
              onClick={() => {
                hapticFeedback('light');
                handleUploadPhoto();
              }}
              disabled={isProcessing}
              className="w-full bg-gray-100 hover:bg-gray-200 disabled:bg-gray-100 text-gray-700 rounded-2xl p-4 touch-manipulation touch-target flex items-center justify-center space-x-3 transition-colors"
              whileTap={{ scale: 0.97 }}
            >
              <Upload className="w-6 h-6" />
              <span className="text-lg font-semibold">Upload from Gallery</span>
            </motion.button>
          </div>
        </section>

        {/* Tips Section */}
        <section className="px-4 mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Scanning Tips</h2>
          <div className="space-y-3">
            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <h3 className="font-semibold text-gray-900 mb-1">Good Lighting</h3>
              <p className="text-gray-600 text-sm">Make sure the bottle label is clearly visible with good lighting</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <h3 className="font-semibold text-gray-900 mb-1">Clear Label</h3>
              <p className="text-gray-600 text-sm">Position the bottle so the brand name and type are readable</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <h3 className="font-semibold text-gray-900 mb-1">Fill the Frame</h3>
              <p className="text-gray-600 text-sm">Get close enough so the bottle takes up most of the photo</p>
            </div>
          </div>
        </section>

        {/* Manual Search */}
        <section className="px-4">
          <div className="bg-gray-50 rounded-2xl p-6">
            <h3 className="font-bold text-gray-900 mb-2">Can't scan? Search manually</h3>
            <p className="text-gray-600 text-sm mb-4">Type the brand and name of your tequila</p>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="e.g. Don Julio 1942"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleManualSearch()}
                className="w-full pl-10 pr-4 py-3 bg-white rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/20"
              />
            </div>
            {searchQuery && (
              <button
                onClick={handleManualSearch}
                className="mt-3 w-full bg-brand-red text-white rounded-lg py-2 px-4 font-medium text-sm hover:bg-red-600 transition-colors"
              >
                Search for "{searchQuery}"
              </button>
            )}
          </div>
        </section>
      </main>
      </PageTransition>
    </MobileLayout>
  );
}