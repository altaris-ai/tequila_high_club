import { useState, memo, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { hapticFeedback } from "@/lib/haptics";
import { useAppUser } from "@/hooks/use-app-user";

const REACTION_EMOJIS = ['🔥', '🥃', '💯', '🌵', '👏', '😂'] as const;

interface PostReactionsProps {
  postId: number;
  compact?: boolean;
}

function PostReactions({ postId, compact = true }: PostReactionsProps) {
  const { userId } = useAppUser();
  const [showPicker, setShowPicker] = useState(false);

  const { data: reactions = [] } = useQuery<{ emoji: string; count: number }[]>({
    queryKey: ["/api/community/posts", postId, "reactions"],
    queryFn: async () => {
      const res = await fetch(`/api/community/posts/${postId}/reactions`);
      if (!res.ok) return [];
      return res.json();
    },
    staleTime: 30000,
  });

  const { data: userReactions = [] } = useQuery<{ postId: number; emoji: string }[]>({
    queryKey: ["/api/community/user-reactions"],
    enabled: !!userId,
    staleTime: 30000,
  });

  const myReactions = new Set(
    userReactions.filter(r => r.postId === postId).map(r => r.emoji)
  );

  const reactMutation = useMutation({
    mutationFn: async (emoji: string) => {
      const res = await apiRequest('POST', `/api/community/posts/${postId}/react`, { emoji });
      return res.json();
    },
    onMutate: async (emoji) => {
      await queryClient.cancelQueries({ queryKey: ["/api/community/user-reactions"] });
      const prevUserReactions = queryClient.getQueryData<{ postId: number; emoji: string }[]>(["/api/community/user-reactions"]);
      const wasReacted = myReactions.has(emoji);
      queryClient.setQueryData(["/api/community/user-reactions"],
        wasReacted
          ? (prevUserReactions || []).filter(r => !(r.postId === postId && r.emoji === emoji))
          : [...(prevUserReactions || []), { postId, emoji }]
      );
      hapticFeedback('light');
      return { prevUserReactions };
    },
    onError: (_err, _emoji, context) => {
      if (context?.prevUserReactions) {
        queryClient.setQueryData(["/api/community/user-reactions"], context.prevUserReactions);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community/posts", postId, "reactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/community/user-reactions"] });
    },
  });

  const handleReact = useCallback((emoji: string) => {
    reactMutation.mutate(emoji);
    setShowPicker(false);
  }, [reactMutation]);

  const totalReactions = reactions.reduce((sum, r) => sum + r.count, 0);

  if (compact && totalReactions === 0 && !showPicker) {
    return (
      <button
        onClick={() => setShowPicker(true)}
        className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors py-1"
        aria-label="Add reaction"
      >
        + React
      </button>
    );
  }

  return (
    <div className="relative">
      {/* Reaction badges */}
      {reactions.length > 0 && (
        <div className="flex items-center gap-1 flex-wrap mb-1" role="group" aria-label="Post reactions">
          {reactions.map(({ emoji, count }) => (
            <motion.button
              key={emoji}
              onClick={() => handleReact(emoji)}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs transition-colors ${
                myReactions.has(emoji)
                  ? 'bg-[#e05841]/10 border border-[#e05841]/30 text-[#e05841]'
                  : 'bg-gray-100 dark:bg-gray-700 border border-transparent text-gray-600 dark:text-gray-300'
              }`}
              whileTap={{ scale: 0.9 }}
              aria-label={`${emoji} ${count} reaction${count > 1 ? 's' : ''}`}
              aria-pressed={myReactions.has(emoji)}
            >
              <span>{emoji}</span>
              <span className="font-medium">{count}</span>
            </motion.button>
          ))}
          <motion.button
            onClick={() => setShowPicker(!showPicker)}
            className="w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 text-xs flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            whileTap={{ scale: 0.9 }}
            aria-label="Add reaction"
            aria-expanded={showPicker}
          >
            +
          </motion.button>
        </div>
      )}

      {/* Reaction picker */}
      <AnimatePresence>
        {showPicker && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            className="flex items-center gap-1 bg-white dark:bg-gray-800 shadow-lg border border-gray-200 dark:border-gray-600 rounded-full px-2 py-1.5 mt-1"
            role="toolbar"
            aria-label="Reaction picker"
          >
            {REACTION_EMOJIS.map((emoji) => (
              <motion.button
                key={emoji}
                onClick={() => handleReact(emoji)}
                className={`w-8 h-8 rounded-full flex items-center justify-center text-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                  myReactions.has(emoji) ? 'bg-[#e05841]/10 ring-1 ring-[#e05841]/30' : ''
                }`}
                whileHover={{ scale: 1.2 }}
                whileTap={{ scale: 0.85 }}
                aria-label={`React with ${emoji}`}
                aria-pressed={myReactions.has(emoji)}
              >
                {emoji}
              </motion.button>
            ))}
            <button
              onClick={() => setShowPicker(false)}
              className="ml-1 text-gray-400 text-xs"
              aria-label="Close reaction picker"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default memo(PostReactions);
