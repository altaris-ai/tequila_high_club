import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { X, Heart, Send, CornerDownRight, Loader2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { useAppUser } from "@/hooks/use-app-user";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import type { PostComment } from "@shared/schema";

type CommentWithUser = PostComment & { 
  username: string; 
  avatar?: string;
  replyCount?: number;
  replies?: CommentWithUser[];
};

interface CommentsModalProps {
  postId: number;
  isOpen: boolean;
  onClose: () => void;
}

export function CommentsModal({ postId, isOpen, onClose }: CommentsModalProps) {
  const [newComment, setNewComment] = useState("");
  const [replyingTo, setReplyingTo] = useState<{ id: number; username: string } | null>(null);
  const [expandedReplies, setExpandedReplies] = useState<Set<number>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);
  const { userId, user } = useAppUser();

  const { data: likedCommentIds } = useQuery<number[]>({
    queryKey: ["/api/community/liked-comment-ids"],
    queryFn: async () => {
      const res = await fetch("/api/community/liked-comment-ids", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch liked comments");
      const data = await res.json();
      return data.likedCommentIds ?? [];
    },
    enabled: isOpen && !!userId,
  });

  const likedComments = new Set(likedCommentIds ?? []);

  const { data: comments, isLoading } = useQuery<CommentWithUser[]>({
    queryKey: ["/api/community/posts", postId, "comments"],
    queryFn: async () => {
      const res = await fetch(`/api/community/posts/${postId}/comments`);
      if (!res.ok) throw new Error("Failed to fetch comments");
      return res.json();
    },
    enabled: isOpen && postId > 0,
  });

  const addCommentMutation = useMutation({
    mutationFn: async (data: { content: string; parentId?: number }) => {
      if (postId <= 0) throw new Error("Invalid post ID");
      const res = await apiRequest("POST", `/api/community/posts/${postId}/comments`, {
        userId,
        content: data.content,
        parentId: data.parentId || null,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community/posts", postId, "comments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/community/posts"] });
      setNewComment("");
      setReplyingTo(null);
      hapticSuccess();
    },
  });

  useEffect(() => {
    if (replyingTo && inputRef.current) {
      inputRef.current.focus();
    }
  }, [replyingTo]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    addCommentMutation.mutate({
      content: newComment,
      parentId: replyingTo?.id,
    });
  };

  const toggleReplies = (commentId: number) => {
    const newSet = new Set(expandedReplies);
    if (newSet.has(commentId)) {
      newSet.delete(commentId);
    } else {
      newSet.add(commentId);
    }
    setExpandedReplies(newSet);
  };

  const likeMutation = useMutation({
    mutationFn: async (commentId: number) => {
      const res = await apiRequest("POST", `/api/comments/${commentId}/like`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community/liked-comment-ids"] });
    },
  });

  const toggleLike = (commentId: number) => {
    hapticFeedback('light');
    likeMutation.mutate(commentId);
  };

  const formatTime = (date: Date | string | null) => {
    if (!date) return "";
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    if (hours < 1) return "Just now";
    if (hours < 24) return `${hours}h`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d`;
    return `${Math.floor(days / 7)}w`;
  };

  const renderComment = (comment: CommentWithUser, isReply = false) => (
    <motion.div
      key={comment.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex gap-3 ${isReply ? "ml-10 mt-3" : ""}`}
      role="article"
      aria-label={`Comment by ${comment.username}`}
    >
      <img
        src={comment.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${comment.username}`}
        alt={`${comment.username}'s avatar`}
        className={`rounded-full object-cover ${isReply ? "w-7 h-7" : "w-9 h-9"}`}
        loading="lazy"
      />
      <div className="flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <span className="font-semibold text-sm text-gray-900 dark:text-white">
              @{comment.username}
            </span>
            <span className="text-xs text-gray-400 ml-2" aria-label={`posted ${formatTime(comment.createdAt)}`}>
              {formatTime(comment.createdAt)}
            </span>
            <p className="text-sm text-gray-700 dark:text-gray-300 mt-0.5">
              {comment.content}
            </p>
            <div className="flex items-center gap-4 mt-1">
              <button
                onClick={() => {
                  setReplyingTo({ id: comment.id, username: comment.username });
                }}
                className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                aria-label={`Reply to ${comment.username}`}
              >
                Reply
              </button>
              {!isReply && comment.replyCount && comment.replyCount > 0 && (
                <button
                  onClick={() => toggleReplies(comment.id)}
                  className="text-xs text-[#e05841] flex items-center gap-1"
                  aria-expanded={expandedReplies.has(comment.id)}
                  aria-label={`${expandedReplies.has(comment.id) ? 'Hide' : 'View'} ${comment.replyCount} ${comment.replyCount === 1 ? 'reply' : 'replies'}`}
                >
                  <CornerDownRight className="w-3 h-3" aria-hidden="true" />
                  {expandedReplies.has(comment.id) ? "Hide" : "View"} {comment.replyCount} {comment.replyCount === 1 ? "reply" : "replies"}
                </button>
              )}
            </div>
          </div>
          <button 
            onClick={() => toggleLike(comment.id)}
            className="p-1"
            aria-label={likedComments.has(comment.id) ? 'Unlike comment' : 'Like comment'}
            aria-pressed={likedComments.has(comment.id)}
          >
            <Heart 
              className={`w-4 h-4 ${likedComments.has(comment.id) ? "fill-[#e05841] text-[#e05841]" : "text-gray-400"}`}
              aria-hidden="true"
            />
          </button>
        </div>
        
        <AnimatePresence>
          {!isReply && expandedReplies.has(comment.id) && comment.replies && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-3 mt-2"
            >
              {comment.replies.map((reply) => renderComment(reply, true))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="bottom" className="h-[60vh] rounded-t-3xl p-0" aria-label="Comments">
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold" id="comments-title">Comments</h2>
            <button onClick={onClose} className="p-1" aria-label="Close comments">
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4" role="list" aria-label="Comment list" aria-busy={isLoading}>
            {isLoading ? (
              <div className="flex justify-center py-8" role="status" aria-label="Loading comments">
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" aria-hidden="true" />
              </div>
            ) : comments && comments.length > 0 ? (
              comments.filter(c => !c.parentId).map((comment) => renderComment(comment))
            ) : (
              <div className="text-center py-8 text-gray-500" role="status">
                <p>No comments yet</p>
                <p className="text-sm">Be the first to comment!</p>
              </div>
            )}
          </div>

          <form 
            onSubmit={handleSubmit}
            className="flex items-center gap-2 px-4 py-3 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900"
            aria-label={replyingTo ? `Reply to ${replyingTo.username}` : 'Add a comment'}
          >
            {replyingTo && (
              <div className="absolute -top-8 left-4 flex items-center gap-2 text-sm bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full">
                <span className="text-gray-500">Replying to</span>
                <span className="font-medium text-[#e05841]">@{replyingTo.username}</span>
                <button 
                  type="button"
                  onClick={() => setReplyingTo(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
            <img
              src={user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.username || 'me'}`}
              alt="Your avatar"
              className="w-8 h-8 rounded-full object-cover"
            />
            <input
              ref={inputRef}
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={replyingTo ? `Reply to @${replyingTo.username}...` : "Add a comment..."}
              className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e05841]/50"
            />
            <button
              type="submit"
              disabled={!newComment.trim() || addCommentMutation.isPending}
              className="text-[#e05841] font-semibold disabled:opacity-50"
              aria-label={addCommentMutation.isPending ? 'Posting comment...' : 'Post comment'}
            >
              {addCommentMutation.isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
