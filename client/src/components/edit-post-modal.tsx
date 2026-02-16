import { useState, useEffect, memo } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";

interface EditPostModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialContent: string;
  onSave: (content: string) => void;
  isSaving: boolean;
}

function EditPostModal({ isOpen, onClose, initialContent, onSave, isSaving }: EditPostModalProps) {
  const [content, setContent] = useState(initialContent);

  useEffect(() => {
    if (isOpen) setContent(initialContent);
  }, [isOpen, initialContent]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || content === initialContent) return;
    onSave(content.trim());
  };

  const charCount = content.length;
  const maxChars = 2200;
  const isOverLimit = charCount > maxChars;

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="bottom" className="rounded-t-3xl h-[60vh]" aria-label="Edit post">
        <SheetHeader className="border-b border-gray-100 dark:border-gray-800 pb-3">
          <div className="flex items-center justify-between">
            <button
              onClick={onClose}
              className="text-sm font-medium text-gray-500"
              disabled={isSaving}
            >
              Cancel
            </button>
            <SheetTitle className="text-base">Edit Post</SheetTitle>
            <motion.button
              onClick={handleSubmit}
              disabled={isSaving || !content.trim() || content === initialContent || isOverLimit}
              className="text-sm font-semibold text-[#e05841] disabled:text-gray-300 disabled:dark:text-gray-600"
              whileTap={{ scale: 0.95 }}
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
            </motion.button>
          </div>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex flex-col h-full pt-4">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="flex-1 w-full resize-none bg-transparent text-gray-900 dark:text-white text-base focus:outline-none placeholder-gray-400"
            placeholder="What's on your mind?"
            autoFocus
            disabled={isSaving}
            aria-label="Post content"
          />
          <div className="flex items-center justify-between py-3 border-t border-gray-100 dark:border-gray-800">
            <span className={`text-xs ${isOverLimit ? 'text-red-500 font-semibold' : 'text-gray-400'}`}>
              {charCount}/{maxChars}
            </span>
            {content !== initialContent && (
              <span className="text-xs text-[#e05841]">Modified</span>
            )}
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export default memo(EditPostModal);
