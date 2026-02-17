import { useState, useRef, useCallback, memo } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, Bookmark, Volume2, VolumeX, Heart, MoreHorizontal } from "lucide-react";
import AgaveIcon from "@/components/agave-icon";
import MediaCarousel from "@/components/media-carousel";
import AnimatedHeart from "@/components/animated-heart";
import PostReactions from "@/components/post-reactions";
import { hapticFeedback } from "@/lib/haptics";
import type { CommunityPost, CommunityPostMedia, PostComment } from "@shared/schema";

type PostCommentWithUser = PostComment & { username: string; avatar?: string };

export type CommunityPostWithUser = CommunityPost & {
  username: string;
  avatar?: string;
  media?: CommunityPostMedia[];
  topComments?: PostCommentWithUser[];
};

interface PostCardProps {
  post: CommunityPostWithUser;
  isLiked: boolean;
  isSaved: boolean;
  isMuted: boolean;
  isOwnPost: boolean;
  onLike: (postId: number) => void;
  onSave: (postId: number) => void;
  onComment: (postId: number) => void;
  onShare: (post: CommunityPostWithUser) => void;
  onMuteToggle: () => void;
  onDoubleTap: (postId: number) => void;
  onMediaClick: (media: CommunityPostMedia[], index: number) => void;
  onMoreOptions: (post: CommunityPostWithUser) => void;
  onHashtagClick?: (tag: string) => void;
  postRef?: (el: HTMLDivElement | null) => void;
  videoRef?: (postId: number, el: HTMLVideoElement | null) => void;
}

const parseContent = (content: string, onHashtagClick?: (tag: string) => void) => {
  const parts: (string | JSX.Element)[] = [];
  const regex = /(@\w+|#\w+)/g;
  let lastIndex = 0;
  let match;
  let key = 0;
  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex) parts.push(content.slice(lastIndex, match.index));
    const text = match[0];
    if (text.startsWith('@')) {
      parts.push(
        <Link key={key++} href={`/user/${text.slice(1)}`}>
          <span className="text-brand-red hover:underline cursor-pointer font-medium">{text}</span>
        </Link>
      );
    } else {
      parts.push(
        <span
          key={key++}
          className="text-blue-500 dark:text-blue-400 cursor-pointer hover:underline"
          onClick={(e) => {
            e.stopPropagation();
            onHashtagClick?.(text.slice(1).toLowerCase());
          }}
        >{text}</span>
      );
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < content.length) parts.push(content.slice(lastIndex));
  return parts;
};

const formatTimeAgo = (createdAt: Date | null) => {
  if (!createdAt) return 'Recently';
  const seconds = Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 4) return `${weeks}w ago`;
  return new Date(createdAt).toLocaleDateString();
};

function PostCard({
  post,
  isLiked,
  isSaved,
  isMuted,
  isOwnPost,
  onLike,
  onSave,
  onComment,
  onShare,
  onMuteToggle,
  onDoubleTap,
  onMediaClick,
  onMoreOptions,
  onHashtagClick,
  postRef,
  videoRef,
}: PostCardProps) {
  const [showHeartAnimation, setShowHeartAnimation] = useState(false);
  const lastTapRef = useRef<number>(0);

  const handleTap = useCallback(() => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      if (!isLiked) {
        setShowHeartAnimation(true);
        onLike(post.id);
        setTimeout(() => setShowHeartAnimation(false), 800);
      }
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  }, [isLiked, onLike, post.id]);

  const userAvatar = post.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.username}`;

  return (
    <article
      ref={postRef}
      data-post-id={post.id}
      className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 relative"
      role="article"
      aria-label={`Post by ${post.username}`}
    >
      {/* Post Header */}
      <div className="flex items-center justify-between px-4 py-2.5">
        <Link href={`/user/${post.username}`}>
          <div className="flex items-center gap-2.5 cursor-pointer" role="link" aria-label={`View ${post.username}'s profile`}>
            <img
              src={userAvatar}
              alt={`${post.username}'s avatar`}
              className="w-9 h-9 rounded-full object-cover border border-gray-200 dark:border-gray-600"
              loading="lazy"
            />
            <div>
              <span className="font-semibold text-sm text-gray-900 dark:text-white">{post.username}</span>
              {post.location && (
                <p className="text-xs text-gray-500 dark:text-gray-400">{post.location}</p>
              )}
            </div>
          </div>
        </Link>
        <button
          onClick={() => onMoreOptions(post)}
          className="p-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          aria-label="More options"
        >
          <MoreHorizontal className="w-5 h-5" />
        </button>
      </div>

      {/* Media Section */}
      <div className="relative" onClick={handleTap}>
        {post.media && post.media.length > 0 ? (
          <MediaCarousel
            media={post.media}
            className=""
            postId={post.id}
            onMediaClick={(mediaItem) => {
              const mediaIndex = post.media?.findIndex(m => m.id === mediaItem.id) || 0;
              onMediaClick(post.media || [], mediaIndex);
            }}
          />
        ) : post.imageUrl?.match(/\.(mp4|mov|webm)$/i) ? (
          <div className="relative w-full aspect-[4/5]" data-video-post-id={post.id}>
            <video
              ref={(el) => videoRef?.(post.id, el)}
              src={post.imageUrl}
              className="w-full h-full object-cover"
              loop
              muted={isMuted}
              playsInline
              aria-label="Post video"
            />
            <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-sm px-2.5 py-1 rounded-full flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-white" aria-hidden="true" />
              <span className="text-white text-sm font-medium">{(post.likes || 0).toLocaleString()}</span>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); onMuteToggle(); }}
              className="absolute bottom-4 right-4 w-10 h-10 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center text-white"
              aria-label={isMuted ? "Unmute video" : "Mute video"}
            >
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>
        ) : post.imageUrl ? (
          <img
            src={post.imageUrl}
            alt="Post content"
            className="w-full aspect-[4/5] object-cover"
            loading="lazy"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        ) : null}

        <AnimatedHeart show={showHeartAnimation} />
      </div>

      {/* Actions Bar */}
      <div className="px-4 pt-3 pb-3">
        <div className="flex items-center justify-center gap-6 mb-2" role="toolbar" aria-label="Post actions">
          <motion.button
            onClick={() => onLike(post.id)}
            className={`flex items-center gap-1.5 ${isLiked ? 'text-[#e05841]' : 'text-gray-700 dark:text-gray-300'}`}
            aria-label={isLiked ? 'Unlike post' : 'Like post'}
            aria-pressed={isLiked}
            whileTap={{ scale: 1.2 }}
          >
            <motion.div
              animate={isLiked ? { scale: [1, 1.3, 1] } : {}}
              transition={{ duration: 0.3 }}
            >
              <AgaveIcon filled={isLiked} className="w-6 h-6" />
            </motion.div>
          </motion.button>
          <motion.button
            className="flex items-center gap-1 text-gray-700 dark:text-gray-300"
            whileTap={{ scale: 0.95 }}
            onClick={() => { hapticFeedback('light'); onComment(post.id); }}
            aria-label={`Comment on post. ${post.comments || 0} comments`}
          >
            <MessageCircle className="w-6 h-6" aria-hidden="true" />
            {(post.comments || 0) > 0 && (
              <span className="text-sm font-medium">{post.comments}</span>
            )}
          </motion.button>
          <motion.button
            className="flex items-center gap-1 text-gray-700 dark:text-gray-300"
            whileTap={{ scale: 0.95 }}
            onClick={() => onShare(post)}
            aria-label="Share post"
          >
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
            </svg>
          </motion.button>
          <motion.button
            className={`${isSaved ? 'text-[#e05841]' : 'text-gray-700 dark:text-gray-300'}`}
            whileTap={{ scale: 0.95 }}
            onClick={() => onSave(post.id)}
            aria-label={isSaved ? 'Remove from saved' : 'Save post'}
            aria-pressed={isSaved}
          >
            <Bookmark className={`w-6 h-6 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
          </motion.button>
        </div>

        {/* Reactions */}
        <PostReactions postId={post.id} />

        {/* Caption */}
        <p className="text-sm text-gray-900 dark:text-white line-clamp-1">
          <Link href={`/user/${post.username}`}>
            <span className="font-semibold hover:text-[#e05841] cursor-pointer transition-colors">@{post.username}</span>
          </Link>{' '}
          {parseContent(post.content, onHashtagClick)}
        </p>

        {/* Timestamp */}
        <p className="text-xs text-gray-400 mt-1.5">
          <time dateTime={post.createdAt ? new Date(post.createdAt).toISOString() : undefined}>
            {formatTimeAgo(post.createdAt)}
          </time>
        </p>
      </div>
    </article>
  );
}

export default memo(PostCard);
