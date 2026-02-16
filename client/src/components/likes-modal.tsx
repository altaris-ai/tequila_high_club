import { memo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { hapticFeedback } from "@/lib/haptics";

type Liker = {
  username: string;
  displayName: string;
  avatar: string | null;
  isFollowing: boolean;
};

interface LikesModalProps {
  postId: number | null;
  isOpen: boolean;
  onClose: () => void;
  onFollow: (username: string) => void;
}

function LikesModal({ postId, isOpen, onClose, onFollow }: LikesModalProps) {
  const { data: likers = [] } = useQuery<Liker[]>({
    queryKey: ["/api/community/posts", postId, "likers"],
    queryFn: async () => {
      if (!postId) return [];
      const res = await fetch(`/api/community/posts/${postId}/likers`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: isOpen && !!postId,
  });

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="bottom" className="h-[70vh] rounded-t-3xl" aria-label="Post likes">
        <SheetHeader className="border-b border-gray-100 dark:border-gray-800 pb-3">
          <SheetTitle className="text-center">Likes</SheetTitle>
        </SheetHeader>
        <div className="overflow-y-auto py-4 space-y-3" role="list" aria-label="Users who liked this post">
          {likers.length === 0 && (
            <p className="text-center text-gray-400 py-8 text-sm">No likes yet</p>
          )}
          {likers.map((user) => (
            <Link key={user.username} href={`/user/${user.username}`} onClick={onClose}>
              <motion.div
                className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                whileTap={{ scale: 0.98 }}
                role="listitem"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-r from-[#e05841] to-[#f2994a] flex items-center justify-center text-white font-bold text-lg" aria-hidden="true">
                    {(user.displayName || user.username || '?').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{user.username}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{user.displayName}</p>
                  </div>
                </div>
                <motion.button
                  className={`px-4 py-1.5 rounded-lg text-sm font-semibold ${
                    user.isFollowing
                      ? 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                      : 'bg-[#e05841] text-white'
                  }`}
                  whileTap={{ scale: 0.95 }}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    hapticFeedback('light');
                    onFollow(user.username);
                  }}
                  aria-label={user.isFollowing ? `Unfollow ${user.username}` : `Follow ${user.username}`}
                >
                  {user.isFollowing ? 'Following' : 'Follow'}
                </motion.button>
              </motion.div>
            </Link>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default memo(LikesModal);
