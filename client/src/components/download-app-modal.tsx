import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Smartphone, Camera, Users, MessageCircle, Star, X } from 'lucide-react';
import { SiApple, SiGoogleplay } from 'react-icons/si';

interface DownloadAppModalProps {
  open: boolean;
  onClose: () => void;
  feature?: string;
}

export function DownloadAppModal({ open, onClose, feature }: DownloadAppModalProps) {
  const featureText = feature ? `Access ${feature} and more` : 'Get the full Tequila High Club experience';
  
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="sm:max-w-md mx-4">
        <DialogHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-gradient-to-br from-brand-red to-orange-500 rounded-2xl flex items-center justify-center mb-4">
            <Smartphone className="w-8 h-8 text-white" />
          </div>
          <DialogTitle className="text-xl font-bold text-center">
            Download the App
          </DialogTitle>
          <DialogDescription className="text-center text-gray-600">
            {featureText}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-3 my-4">
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
            <Camera className="w-5 h-5 text-brand-red" />
            <span className="text-sm text-gray-700">AI-powered bottle scanner</span>
          </div>
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
            <Star className="w-5 h-5 text-brand-red" />
            <span className="text-sm text-gray-700">Premium masterclasses</span>
          </div>
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
            <Users className="w-5 h-5 text-brand-red" />
            <span className="text-sm text-gray-700">Community & social features</span>
          </div>
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
            <MessageCircle className="w-5 h-5 text-brand-red" />
            <span className="text-sm text-gray-700">Direct messaging</span>
          </div>
        </div>
        
        <div className="space-y-3">
          <Button 
            className="w-full bg-black hover:bg-gray-800 text-white h-12 text-base"
            onClick={() => window.open('https://apps.apple.com', '_blank')}
          >
            <SiApple className="w-5 h-5 mr-2" />
            Download on App Store
          </Button>
          <Button 
            className="w-full bg-green-600 hover:bg-green-700 text-white h-12 text-base"
            onClick={() => window.open('https://play.google.com', '_blank')}
          >
            <SiGoogleplay className="w-5 h-5 mr-2" />
            Get it on Google Play
          </Button>
        </div>
        
        <button 
          onClick={onClose}
          className="mt-2 text-center text-sm text-gray-500 hover:text-gray-700 w-full"
        >
          Continue browsing on web
        </button>
      </DialogContent>
    </Dialog>
  );
}

export function DownloadAppBanner({ feature, onClose }: { feature?: string; onClose?: () => void }) {
  return (
    <div className="bg-gradient-to-r from-brand-red to-orange-500 text-white p-4 rounded-xl">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
            <Smartphone className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-semibold">Get the App</h4>
            <p className="text-sm text-white/90">
              {feature ? `Unlock ${feature}` : 'Full access to all features'}
            </p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-white/70 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>
      <div className="flex gap-2 mt-3">
        <Button 
          size="sm"
          className="flex-1 bg-black hover:bg-gray-800 text-white"
          onClick={() => window.open('https://apps.apple.com', '_blank')}
        >
          <SiApple className="w-4 h-4 mr-1" />
          iOS
        </Button>
        <Button 
          size="sm"
          className="flex-1 bg-white text-gray-900 hover:bg-gray-100"
          onClick={() => window.open('https://play.google.com', '_blank')}
        >
          <SiGoogleplay className="w-4 h-4 mr-1" />
          Android
        </Button>
      </div>
    </div>
  );
}
