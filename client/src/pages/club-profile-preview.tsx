import MobileLayout from "@/components/mobile-layout";
import { ArrowLeft, Grid3X3, Bookmark, Heart, Wine, MapPin, MoreHorizontal, Edit2, Trash2, X, Check, Plus, Play, Image as ImageIcon, Link as LinkIcon } from "lucide-react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { ProfileEditor } from "@/components/profile-editor";
import CreatePostModal from "@/components/create-post-modal";
import MediaFullscreenModal from "@/components/media-fullscreen-modal";

const DEFAULT_PROFILE = {
  displayName: 'Tequila Enthusiast',
  username: 'agavelover',
  bio: 'Exploring the world of fine tequilas one sip at a time.',
  location: 'Los Angeles, CA',
  website: '',
  favoriteTequila: 'Fortaleza Still Strength',
  avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=tequila&backgroundColor=amber',
};

const PROFILE_STORAGE_KEY = 'thc_user_profile';

type Post = {
  id: number;
  content?: string;
  imageUrl?: string;
  likes: number;
  comments: number;
  createdAt?: string;
};

export default function ClubProfilePreview() {
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState<'posts' | 'saved' | 'liked'>('posts');
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [editCaption, setEditCaption] = useState('');
  const [postMenuOpen, setPostMenuOpen] = useState<number | null>(null);
  const [isProfileEditing, setIsProfileEditing] = useState(false);
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [fullscreenMedia, setFullscreenMedia] = useState<{
    media: Array<{ id: number; mediaUrl: string; mediaType: string; aspectRatio: string; orderIndex: number | null }>;
    initialIndex: number;
  } | null>(null);
  const { toast } = useToast();

  const getStoredProfile = () => {
    const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return DEFAULT_PROFILE;
      }
    }
    return DEFAULT_PROFILE;
  };

  const profileData = getStoredProfile();

  const { data: userPosts = [], isLoading } = useQuery<Post[]>({
    queryKey: ['/api/community/posts/user', profileData.username],
  });
  
  const { data: savedPosts = [], isLoading: isSavedLoading } = useQuery<Post[]>({
    queryKey: ['/api/community/saved/posts'],
    enabled: activeTab === 'saved',
  });
  
  const { data: likedPosts = [], isLoading: isLikedLoading } = useQuery<Post[]>({
    queryKey: ['/api/community/liked/posts'],
    enabled: activeTab === 'liked',
  });
  
  const isTabLoading = (activeTab === 'saved' && isSavedLoading) || 
                       (activeTab === 'liked' && isLikedLoading) ||
                       (activeTab === 'posts' && isLoading);

  const stats = {
    posts: userPosts.length || 3,
    followers: 87,
    following: 43,
  };

  const demoPosts: Post[] = userPosts.length > 0 ? userPosts : [
    { id: 1, imageUrl: 'https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=400&h=400&fit=crop', likes: 24, comments: 3, content: 'Amazing tasting experience!' },
    { id: 2, imageUrl: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400&h=400&fit=crop', likes: 18, comments: 5, content: 'Found this gem at the local bar' },
    { id: 3, imageUrl: 'https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=400&h=400&fit=crop', likes: 32, comments: 8, content: 'Weekend vibes with my favorite tequila' },
  ];
  
  const getDisplayPosts = () => {
    switch (activeTab) {
      case 'saved':
        return savedPosts;
      case 'liked':
        return likedPosts;
      case 'posts':
      default:
        return userPosts.length > 0 ? userPosts : demoPosts;
    }
  };
  
  const displayPosts = getDisplayPosts();
  
  const openPostFullscreen = (post: Post) => {
    hapticFeedback('light');
    const isVideo = post.imageUrl?.match(/\.(mp4|mov|webm)$/i);
    setFullscreenMedia({
      media: [{
        id: post.id,
        mediaUrl: post.imageUrl || '',
        mediaType: isVideo ? 'video' : 'image',
        aspectRatio: '4:5',
        orderIndex: 0
      }],
      initialIndex: 0
    });
  };

  const updatePostMutation = useMutation({
    mutationFn: async ({ id, content }: { id: number; content: string }) => {
      return apiRequest('PATCH', `/api/community/posts/${id}`, { content });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts/user'] });
      toast({ title: 'Post updated!', description: 'Your caption has been saved.' });
      hapticSuccess();
      setIsEditModalOpen(false);
      setSelectedPost(null);
    },
    onError: () => {
      toast({ title: 'Update failed', description: 'Could not update your post.', variant: 'destructive' });
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest('DELETE', `/api/community/posts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts/user'] });
      toast({ title: 'Post deleted', description: 'Your post has been removed.' });
      hapticSuccess();
      setIsDeleteModalOpen(false);
      setSelectedPost(null);
    },
    onError: () => {
      toast({ title: 'Delete failed', description: 'Could not delete your post.', variant: 'destructive' });
    },
  });

  const handleEditClick = (post: Post) => {
    setSelectedPost(post);
    setEditCaption(post.content || '');
    setPostMenuOpen(null);
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (post: Post) => {
    setSelectedPost(post);
    setPostMenuOpen(null);
    setIsDeleteModalOpen(true);
  };

  const handleSaveEdit = () => {
    if (selectedPost) {
      updatePostMutation.mutate({ id: selectedPost.id, content: editCaption });
    }
  };

  const handleConfirmDelete = () => {
    if (selectedPost) {
      deletePostMutation.mutate(selectedPost.id);
    }
  };

  const isOwnProfile = true;

  return (
    <MobileLayout>
      <main className="pb-20 bg-white dark:bg-gray-900 min-h-screen">
        <div className="sticky top-0 z-10 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center justify-between px-4 py-3">
            <Link href="/community">
              <motion.button whileTap={{ scale: 0.9 }} className="p-1">
                <ArrowLeft className="w-6 h-6 text-gray-900 dark:text-white" />
              </motion.button>
            </Link>
            <h1 className="font-bold text-gray-900 dark:text-white">@{profileData.username}</h1>
            {isOwnProfile ? (
              <Link href="/profile">
                <motion.button whileTap={{ scale: 0.9 }} className="p-1">
                  <Edit2 className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                </motion.button>
              </Link>
            ) : (
              <div className="w-6" />
            )}
          </div>
        </div>

        {isOwnProfile && (
          <div className="bg-gradient-to-b from-red-50 to-white dark:from-gray-800 dark:to-gray-900 px-4 py-2">
            <p className="text-center text-xs text-brand-red font-medium">
              Your Profile - Tap posts to edit or delete
            </p>
          </div>
        )}

        <section className="px-4 py-6">
          <div className="flex items-center gap-6 mb-6">
            <div className="relative">
              <img
                src={profileData.avatar}
                alt={profileData.displayName}
                className="w-20 h-20 rounded-full object-cover border-2 border-gray-100 dark:border-gray-700"
              />
            </div>
            <div className="flex-1 flex justify-around">
              <div className="text-center">
                <p className="text-xl font-bold text-gray-900 dark:text-white">{stats.posts}</p>
                <p className="text-xs text-gray-500">Posts</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-gray-900 dark:text-white">{stats.followers}</p>
                <p className="text-xs text-gray-500">Followers</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-gray-900 dark:text-white">{stats.following}</p>
                <p className="text-xs text-gray-500">Following</p>
              </div>
            </div>
          </div>

          <div className="mb-4">
            <h2 className="font-bold text-gray-900 dark:text-white">{profileData.displayName}</h2>
            <p className="text-sm text-gray-500">@{profileData.username}</p>
          </div>

          {profileData.bio && (
            <p className="text-gray-700 dark:text-gray-300 text-sm mb-3">{profileData.bio}</p>
          )}

          <div className="flex flex-wrap gap-3 text-sm text-gray-500 dark:text-gray-400 mb-3">
            {profileData.favoriteTequila && (
              <div className="flex items-center gap-1">
                <Wine className="w-4 h-4 text-brand-red" />
                <span>{profileData.favoriteTequila}</span>
              </div>
            )}
            {profileData.location && (
              <div className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                <span>{profileData.location}</span>
              </div>
            )}
            {profileData.website && (
              <a 
                href={profileData.website.startsWith('http') ? profileData.website : `https://${profileData.website}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-brand-red hover:underline"
              >
                <LinkIcon className="w-4 h-4" />
                <span>{profileData.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
              </a>
            )}
          </div>

          {/* Gamification Stats */}
          <div className="flex items-center gap-4 py-2 px-3 bg-gray-50 dark:bg-gray-800 rounded-xl mb-4 text-sm">
            <div className="flex items-center gap-1.5">
              <span>🏆</span>
              <span className="text-gray-600 dark:text-gray-400">Level</span>
              <span className="font-bold text-gray-900 dark:text-white">1</span>
            </div>
            <div className="text-gray-300">|</div>
            <div className="flex items-center gap-1.5">
              <span>⚡</span>
              <span className="text-gray-600 dark:text-gray-400">XP</span>
              <span className="font-bold text-gray-900 dark:text-white">0</span>
            </div>
            <div className="text-gray-300">|</div>
            <div className="flex items-center gap-1.5">
              <span>🔥</span>
              <span className="text-gray-600 dark:text-gray-400">Streak</span>
              <span className="font-bold text-gray-900 dark:text-white">0 days</span>
            </div>
          </div>

          {isOwnProfile ? (
            <div className="flex gap-2">
              <button 
                onClick={() => {
                  hapticFeedback('light');
                  setIsProfileEditing(true);
                }}
                className="flex-1 py-2.5 border border-gray-200 dark:border-gray-700 rounded-lg font-medium text-gray-700 dark:text-gray-300"
              >
                Edit Profile
              </button>
              <button 
                onClick={() => {
                  hapticFeedback('medium');
                  setIsCreatePostOpen(true);
                }}
                className="flex-1 py-2.5 bg-brand-red text-white rounded-lg font-medium"
              >
                Create Post
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button className="flex-1 py-2.5 bg-brand-red text-white rounded-lg font-medium">
                Follow
              </button>
              <button className="flex-1 py-2.5 border border-gray-200 dark:border-gray-700 rounded-lg font-medium text-gray-700 dark:text-gray-300">
                Message
              </button>
            </div>
          )}
        </section>

        <div className="border-t border-gray-100 dark:border-gray-800">
          <div className="flex">
            <button
              onClick={() => setActiveTab('posts')}
              className={`flex-1 py-3 flex items-center justify-center gap-2 border-b-2 transition-colors ${
                activeTab === 'posts'
                  ? 'border-brand-red text-brand-red'
                  : 'border-transparent text-gray-500'
              }`}
            >
              <Grid3X3 className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('saved')}
              className={`flex-1 py-3 flex items-center justify-center gap-2 border-b-2 transition-colors ${
                activeTab === 'saved'
                  ? 'border-brand-red text-brand-red'
                  : 'border-transparent text-gray-500'
              }`}
            >
              <Bookmark className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('liked')}
              className={`flex-1 py-3 flex items-center justify-center gap-2 border-b-2 transition-colors ${
                activeTab === 'liked'
                  ? 'border-brand-red text-brand-red'
                  : 'border-transparent text-gray-500'
              }`}
            >
              <Heart className="w-5 h-5" />
            </button>
          </div>
        </div>

        {isTabLoading ? (
          <div className="grid grid-cols-3 gap-0.5">
            {[1,2,3,4,5,6].map((i) => (
              <div key={i} className="aspect-square bg-gray-100 dark:bg-gray-800 animate-pulse" />
            ))}
          </div>
        ) : displayPosts.length === 0 ? (
          <div className="py-16 text-center">
            <ImageIcon className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
            <p className="text-gray-500 dark:text-gray-400">
              {activeTab === 'saved' ? 'No saved posts yet' : activeTab === 'liked' ? 'No liked posts yet' : 'No posts yet'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-0.5">
            {displayPosts.map((post) => (
              <motion.div 
                key={post.id} 
                className="aspect-square relative group cursor-pointer"
                onClick={() => openPostFullscreen(post)}
                whileTap={{ scale: 0.98 }}
              >
                {post.imageUrl?.match(/\.(mp4|mov|webm)$/i) ? (
                  <>
                    <video
                      src={post.imageUrl}
                      className="w-full h-full object-cover"
                      muted
                    />
                    <div className="absolute top-2 right-2">
                      <Play className="w-5 h-5 text-white drop-shadow-lg fill-white" />
                    </div>
                  </>
                ) : (
                  <img
                    src={post.imageUrl || 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400&h=400&fit=crop'}
                    alt="Post"
                    className="w-full h-full object-cover"
                  />
                )}
                
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                  <div className="flex items-center gap-1 text-white">
                    <Heart className="w-5 h-5 fill-white" />
                    <span className="font-semibold">{post.likes}</span>
                  </div>
                </div>

                {isOwnProfile && activeTab === 'posts' && (
                  <div className="absolute top-2 right-2 z-10">
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        hapticFeedback('light');
                        setPostMenuOpen(postMenuOpen === post.id ? null : post.id);
                      }}
                      className="w-8 h-8 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center"
                    >
                      <MoreHorizontal className="w-4 h-4 text-white" />
                    </motion.button>

                    <AnimatePresence>
                      {postMenuOpen === post.id && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.9, y: -10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.9, y: -10 }}
                          className="absolute top-10 right-0 bg-white dark:bg-gray-800 rounded-xl shadow-xl overflow-hidden min-w-[140px] z-20"
                        >
                          <button
                            onClick={(e) => { e.stopPropagation(); handleEditClick(post); }}
                            className="w-full px-4 py-3 flex items-center gap-3 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                            <span className="text-sm font-medium">Edit Caption</span>
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDeleteClick(post); }}
                            className="w-full px-4 py-3 flex items-center gap-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span className="text-sm font-medium">Delete Post</span>
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}


        <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
          <DialogContent className="max-w-sm mx-auto">
            <DialogHeader>
              <DialogTitle>Edit Caption</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {selectedPost?.imageUrl && (
                <img
                  src={selectedPost.imageUrl}
                  alt="Post preview"
                  className="w-full aspect-square object-cover rounded-lg"
                />
              )}
              <Textarea
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                placeholder="Write a caption..."
                className="min-h-[100px] resize-none"
              />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setIsEditModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1 bg-brand-red hover:bg-brand-red/90"
                  onClick={handleSaveEdit}
                  disabled={updatePostMutation.isPending}
                >
                  {updatePostMutation.isPending ? 'Saving...' : 'Save'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
          <DialogContent className="max-w-sm mx-auto">
            <DialogHeader>
              <DialogTitle className="text-center">Delete Post?</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-center text-gray-500 dark:text-gray-400">
                This action cannot be undone. Your post will be permanently deleted.
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setIsDeleteModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={handleConfirmDelete}
                  disabled={deletePostMutation.isPending}
                >
                  {deletePostMutation.isPending ? 'Deleting...' : 'Delete'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </main>
      
      <ProfileEditor
        isOpen={isProfileEditing}
        onClose={() => setIsProfileEditing(false)}
        onSave={(data) => {
          localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(data));
          setIsProfileEditing(false);
          window.location.reload();
        }}
        initialData={profileData}
      />
      
      <CreatePostModal
        isOpen={isCreatePostOpen}
        onClose={() => setIsCreatePostOpen(false)}
      />
      
      <MediaFullscreenModal
        isOpen={!!fullscreenMedia}
        onClose={() => setFullscreenMedia(null)}
        media={fullscreenMedia?.media || []}
        initialIndex={fullscreenMedia?.initialIndex || 0}
      />
    </MobileLayout>
  );
}
