import { useState, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Share2, Send, Bookmark, Copy, X, Flag, Edit3, Trash2, AlertTriangle } from "lucide-react";
import { hapticFeedback } from "@/lib/haptics";
import type { CommunityPostWithUser } from "./post-card";

interface PostOptionsModalProps {
  post: CommunityPostWithUser | null;
  isOpen: boolean;
  onClose: () => void;
  isOwnPost: boolean;
  isSaved: boolean;
  onShareToStory: () => void;
  onShare: () => void;
  onSave: () => void;
  onCopyText: () => void;
  onNotInterested: () => void;
  onReport: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function PostOptionsModal({
  post,
  isOpen,
  onClose,
  isOwnPost,
  isSaved,
  onShareToStory,
  onShare,
  onSave,
  onCopyText,
  onNotInterested,
  onReport,
  onEdit,
  onDelete,
}: PostOptionsModalProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleClose = () => {
    setShowDeleteConfirm(false);
    onClose();
  };

  const options = [
    ...(isOwnPost ? [
      { label: 'Edit Post', icon: <Edit3 className="w-5 h-5" />, onClick: () => { hapticFeedback('light'); onEdit(); handleClose(); } },
      { label: 'Delete Post', icon: <Trash2 className="w-5 h-5 text-red-500" />, onClick: () => { hapticFeedback('medium'); setShowDeleteConfirm(true); }, destructive: true },
    ] : []),
    { label: 'Share to Story', icon: <Share2 className="w-5 h-5 text-[#e05841]" />, onClick: () => { hapticFeedback('light'); onShareToStory(); handleClose(); } },
    { label: 'Share Post', icon: <Send className="w-5 h-5" />, onClick: () => { hapticFeedback('light'); onShare(); handleClose(); } },
    { label: isSaved ? 'Remove from Saved' : 'Save Post', icon: <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-current text-[#e05841]' : ''}`} />, onClick: () => { onSave(); handleClose(); } },
    { label: 'Copy Text', icon: <Copy className="w-5 h-5" />, onClick: () => { onCopyText(); handleClose(); } },
    ...(!isOwnPost ? [
      { label: 'Not interested', icon: <X className="w-5 h-5" />, onClick: () => { onNotInterested(); handleClose(); } },
      { label: 'Report Post', icon: <Flag className="w-5 h-5 text-red-500" />, onClick: () => { onReport(); handleClose(); }, destructive: true },
    ] : []),
  ];

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <SheetContent side="bottom" className="rounded-t-3xl pb-8" aria-label="Post options">
        <SheetHeader className="border-b border-gray-100 dark:border-gray-800 pb-3 mb-2">
          <SheetTitle className="text-center text-base">Options</SheetTitle>
        </SheetHeader>

        <AnimatePresence mode="wait">
          {showDeleteConfirm ? (
            <motion.div
              key="confirm"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="py-6 px-4"
            >
              <div className="flex flex-col items-center text-center mb-6">
                <div className="w-14 h-14 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-4">
                  <AlertTriangle className="w-7 h-7 text-red-500" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Delete Post?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  This action cannot be undone. The post and all its comments will be permanently removed.
                </p>
              </div>
              <div className="flex gap-3">
                <motion.button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-700 font-semibold text-gray-700 dark:text-gray-300"
                  whileTap={{ scale: 0.97 }}
                >
                  Cancel
                </motion.button>
                <motion.button
                  onClick={() => { onDelete(); handleClose(); }}
                  className="flex-1 py-3 rounded-xl bg-red-500 text-white font-semibold"
                  whileTap={{ scale: 0.97 }}
                >
                  Delete
                </motion.button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="options"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="py-2"
            >
              {options.map((option, i) => (
                <motion.button
                  key={option.label}
                  onClick={option.onClick}
                  className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-xl transition-colors ${
                    option.destructive
                      ? 'hover:bg-red-50 dark:hover:bg-red-900/20'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                  whileTap={{ scale: 0.98 }}
                  aria-label={option.label}
                >
                  {option.icon}
                  <span className={`text-sm font-medium ${option.destructive ? 'text-red-500' : 'text-gray-900 dark:text-white'}`}>
                    {option.label}
                  </span>
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </SheetContent>
    </Sheet>
  );
}

export default memo(PostOptionsModal);
