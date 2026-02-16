import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { useToast } from "@/hooks/use-toast";
import { useAppUser } from "@/hooks/use-app-user";
import { useCallback, useRef } from "react";

const RATE_LIMIT_MS = 500;

function useRateLimiter() {
  const lastAction = useRef<Map<string, number>>(new Map());
  return useCallback((key: string): boolean => {
    const now = Date.now();
    const last = lastAction.current.get(key) || 0;
    if (now - last < RATE_LIMIT_MS) return false;
    lastAction.current.set(key, now);
    return true;
  }, []);
}

export function usePostActions() {
  const { userId } = useAppUser();
  const { toast } = useToast();
  const rateLimiter = useRateLimiter();

  const likeMutation = useMutation({
    mutationFn: async (postId: number) => {
      const res = await apiRequest('POST', `/api/community/posts/${postId}/like-toggle`);
      return res.json();
    },
    onMutate: async (postId: number) => {
      await queryClient.cancelQueries({ queryKey: ["/api/community/liked-ids"] });
      const prev = queryClient.getQueryData<{ likedPostIds: number[] }>(["/api/community/liked-ids"]);
      const wasLiked = prev?.likedPostIds?.includes(postId);
      queryClient.setQueryData(["/api/community/liked-ids"], {
        likedPostIds: wasLiked
          ? (prev?.likedPostIds || []).filter(id => id !== postId)
          : [...(prev?.likedPostIds || []), postId],
      });
      hapticSuccess();
      return { prev };
    },
    onError: (_err, _postId, context) => {
      if (context?.prev) {
        queryClient.setQueryData(["/api/community/liked-ids"], context.prev);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community/liked-ids"] });
      queryClient.invalidateQueries({ queryKey: ["/api/feed/personalized"] });
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (postId: number): Promise<{ saved: boolean; postId: number }> => {
      const response = await apiRequest('POST', `/api/community/posts/${postId}/save`);
      const data = await response.json();
      return { ...data, postId };
    },
    onMutate: async (postId: number) => {
      await queryClient.cancelQueries({ queryKey: ["/api/community/saved"] });
      const prev = queryClient.getQueryData<{ savedPostIds: number[] }>(["/api/community/saved"]);
      const wasSaved = prev?.savedPostIds?.includes(postId);
      queryClient.setQueryData(["/api/community/saved"], {
        savedPostIds: wasSaved
          ? (prev?.savedPostIds || []).filter(id => id !== postId)
          : [...(prev?.savedPostIds || []), postId],
      });
      hapticFeedback('medium');
      return { prev };
    },
    onError: (_err, _postId, context) => {
      if (context?.prev) {
        queryClient.setQueryData(["/api/community/saved"], context.prev);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community/saved"] });
    },
  });

  const followMutation = useMutation({
    mutationFn: async (username: string) => {
      return apiRequest('POST', `/api/users/${username}/follow`);
    },
    onSuccess: (_data, username) => {
      queryClient.invalidateQueries({ queryKey: ["/api/feed/suggested-users"] });
      toast({ title: `Following @${username}!` });
    },
    onError: () => {
      toast({ title: "Failed to follow", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (postId: number) => {
      await apiRequest('DELETE', `/api/community/posts/${postId}`);
      return postId;
    },
    onSuccess: (postId) => {
      queryClient.invalidateQueries({ queryKey: ["/api/feed/personalized"] });
      queryClient.invalidateQueries({ queryKey: ["/api/community/posts"] });
      toast({ title: "Post deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete post", variant: "destructive" });
    },
  });

  const editMutation = useMutation({
    mutationFn: async ({ postId, content }: { postId: number; content: string }) => {
      const res = await apiRequest('PATCH', `/api/community/posts/${postId}`, { content });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/feed/personalized"] });
      queryClient.invalidateQueries({ queryKey: ["/api/community/posts"] });
      toast({ title: "Post updated" });
    },
    onError: () => {
      toast({ title: "Failed to update post", variant: "destructive" });
    },
  });

  const reportMutation = useMutation({
    mutationFn: async (postId: number) => {
      await apiRequest("POST", "/api/report", { contentType: 'post', contentId: postId, reason: 'spam' });
    },
    onSuccess: () => {
      toast({ title: 'Post reported', description: 'We\'ll review this post.' });
    },
    onError: () => {
      toast({ title: 'Failed to report', variant: 'destructive' });
    },
  });

  const handleLike = useCallback((postId: number) => {
    if (!rateLimiter(`like-${postId}`)) return;
    likeMutation.mutate(postId);
  }, [likeMutation, rateLimiter]);

  const handleSave = useCallback((postId: number) => {
    if (!rateLimiter(`save-${postId}`)) return;
    saveMutation.mutate(postId);
  }, [saveMutation, rateLimiter]);

  const handleFollow = useCallback((username: string) => {
    if (!rateLimiter(`follow-${username}`)) return;
    hapticFeedback('medium');
    followMutation.mutate(username);
  }, [followMutation, rateLimiter]);

  const handleDelete = useCallback((postId: number) => {
    if (!rateLimiter(`delete-${postId}`)) return;
    deleteMutation.mutate(postId);
  }, [deleteMutation, rateLimiter]);

  const handleEdit = useCallback((postId: number, content: string) => {
    editMutation.mutate({ postId, content });
  }, [editMutation]);

  const handleReport = useCallback((postId: number) => {
    if (!rateLimiter(`report-${postId}`)) return;
    reportMutation.mutate(postId);
  }, [reportMutation, rateLimiter]);

  const handleNotInterested = useCallback(async (postId: number) => {
    if (!rateLimiter(`noti-${postId}`)) return;
    try {
      await fetch('/api/feedback/negative', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, targetType: 'post', targetId: postId, feedbackType: 'not_interested' }),
      });
      hapticFeedback('light');
      toast({ title: 'Got it', description: "You'll see less content like this" });
      return true;
    } catch {
      toast({ title: 'Something went wrong', variant: 'destructive' });
      return false;
    }
  }, [userId, toast, rateLimiter]);

  const trackEngagement = useCallback(async (action: string, targetType: string, targetId: number) => {
    if (!userId) return;
    try {
      await fetch('/api/engagement/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, action, targetType, targetId }),
      });
    } catch {}
  }, [userId]);

  return {
    handleLike,
    handleSave,
    handleFollow,
    handleDelete,
    handleEdit,
    handleReport,
    handleNotInterested,
    trackEngagement,
    likeMutation,
    saveMutation,
    followMutation,
    deleteMutation,
    editMutation,
  };
}
