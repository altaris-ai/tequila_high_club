import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, X, Check, User, Wine, MapPin, Link as LinkIcon, Upload, Loader2 } from 'lucide-react';
import { hapticFeedback } from '@/lib/haptics';
import { useToast } from '@/hooks/use-toast';
import { useUpload } from '@/hooks/use-upload';
import { useAppUser } from '@/hooks/use-app-user';

interface ProfileData {
  displayName: string;
  username: string;
  bio: string;
  location: string;
  website: string;
  favoriteTequila: string;
  avatar: string;
}

interface ProfileEditorProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProfileEditor({ isOpen, onClose }: ProfileEditorProps) {
  const { user: appUser, updateProfile } = useAppUser();
  const [data, setData] = useState<ProfileData>({
    displayName: '',
    username: '',
    bio: '',
    location: '',
    website: '',
    favoriteTequila: '',
    avatar: '',
  });
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && appUser) {
      setData({
        displayName: appUser.displayName || '',
        username: appUser.username || '',
        bio: appUser.bio || '',
        location: appUser.location || '',
        website: appUser.website || '',
        favoriteTequila: appUser.favoriteTequila || '',
        avatar: appUser.avatar || '',
      });
    }
  }, [isOpen, appUser]);

  const handleSave = async () => {
    hapticFeedback('medium');
    updateProfile.mutate(
      {
        displayName: data.displayName,
        bio: data.bio,
        location: data.location,
        website: data.website,
        favoriteTequila: data.favoriteTequila,
        avatar: data.avatar,
      },
      {
        onSuccess: () => {
          toast({
            title: 'Profile updated!',
            description: 'Your changes have been saved.',
          });
          onClose();
        },
        onError: (error: Error) => {
          toast({
            title: 'Failed to update profile',
            description: error.message || 'Something went wrong. Please try again.',
            variant: 'destructive',
          });
        },
      }
    );
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { uploadFile, isUploading } = useUpload({
    onSuccess: (response) => {
      setData(prev => ({
        ...prev,
        avatar: response.objectPath,
      }));
      toast({
        title: "Photo uploaded!",
        description: "Your profile picture has been updated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAvatarClick = () => {
    hapticFeedback('light');
    fileInputRef.current?.click();
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file",
        description: "Please select an image file.",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select an image under 5MB.",
        variant: "destructive",
      });
      return;
    }

    await uploadFile(file);
  };

  const isSubmitting = updateProfile.isPending;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-gray-900 w-full max-w-md rounded-t-3xl h-[90vh] flex flex-col"
          >
            <div className="flex-shrink-0 flex items-center justify-between px-4 py-4 border-b border-gray-100 dark:border-gray-800">
              <motion.button
                onClick={onClose}
                className="p-2 text-gray-500 dark:text-gray-400"
                whileTap={{ scale: 0.9 }}
              >
                <X className="w-5 h-5" />
              </motion.button>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Edit Profile</h2>
              <motion.button
                onClick={handleSave}
                disabled={isSubmitting}
                className="p-2 text-brand-red font-medium disabled:opacity-50"
                whileTap={{ scale: 0.9 }}
              >
                {isSubmitting ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    className="w-5 h-5 border-2 border-brand-red border-t-transparent rounded-full"
                  />
                ) : (
                  <Check className="w-5 h-5" />
                )}
              </motion.button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6 pb-10">
              <div className="flex flex-col items-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <motion.div 
                  className="relative cursor-pointer"
                  onClick={handleAvatarClick}
                  whileTap={{ scale: 0.95 }}
                >
                  <motion.div
                    key={data.avatar}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`w-24 h-24 rounded-full overflow-hidden border-4 border-gray-100 dark:border-gray-700 ${isUploading ? 'opacity-50' : ''}`}
                  >
                    {data.avatar ? (
                      <img
                        src={data.avatar}
                        alt="Avatar"
                        className="w-full h-full object-cover"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                        <User className="w-10 h-10 text-gray-400" />
                      </div>
                    )}
                  </motion.div>
                  <motion.div
                    className="absolute bottom-0 right-0 w-8 h-8 bg-brand-red rounded-full flex items-center justify-center shadow-lg"
                    whileTap={{ scale: 0.9 }}
                  >
                    {isUploading ? (
                      <Loader2 className="w-4 h-4 text-white animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4 text-white" />
                    )}
                  </motion.div>
                </motion.div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Tap to upload your photo</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    <User className="w-4 h-4 inline mr-2" />
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={data.displayName}
                    onChange={(e) => setData(prev => ({ ...prev, displayName: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-red focus:border-transparent outline-none"
                    placeholder="Your name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    @Username
                  </label>
                  <input
                    type="text"
                    value={data.username}
                    onChange={(e) => setData(prev => ({ ...prev, username: e.target.value.replace(/\s/g, '') }))}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-red focus:border-transparent outline-none"
                    placeholder="username"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Bio
                  </label>
                  <textarea
                    value={data.bio}
                    onChange={(e) => setData(prev => ({ ...prev, bio: e.target.value }))}
                    rows={3}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-red focus:border-transparent outline-none resize-none"
                    placeholder="Tell us about your tequila journey..."
                  />
                  <p className="text-xs text-gray-400 mt-1">{data.bio.length}/150 characters</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    <Wine className="w-4 h-4 inline mr-2" />
                    Favorite Tequila
                  </label>
                  <input
                    type="text"
                    value={data.favoriteTequila}
                    onChange={(e) => setData(prev => ({ ...prev, favoriteTequila: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-red focus:border-transparent outline-none"
                    placeholder="Your go-to bottle"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    <MapPin className="w-4 h-4 inline mr-2" />
                    Location
                  </label>
                  <input
                    type="text"
                    value={data.location}
                    onChange={(e) => setData(prev => ({ ...prev, location: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-red focus:border-transparent outline-none"
                    placeholder="City, Country"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    <LinkIcon className="w-4 h-4 inline mr-2" />
                    Website
                  </label>
                  <input
                    type="url"
                    value={data.website}
                    onChange={(e) => setData(prev => ({ ...prev, website: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-red focus:border-transparent outline-none"
                    placeholder="https://yourwebsite.com"
                  />
                </div>

                <motion.button
                  onClick={handleSave}
                  disabled={isSubmitting}
                  className="w-full py-4 bg-brand-red text-white rounded-xl font-semibold text-lg mt-6 disabled:opacity-50"
                  whileTap={{ scale: 0.98 }}
                >
                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
