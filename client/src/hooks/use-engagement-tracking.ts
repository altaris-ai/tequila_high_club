import { useRef, useCallback, useEffect } from "react";
import { useAppUser } from "@/hooks/use-app-user";

export function useImpressionTracker() {
  const { userId } = useAppUser();
  const trackedPosts = useRef<Set<number>>(new Set());

  const trackImpression = useCallback((postId: number) => {
    if (trackedPosts.current.has(postId) || !userId) return;
    trackedPosts.current.add(postId);
    fetch('/api/engagement/impression', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, postId }),
    }).catch(() => {});
  }, [userId]);

  return { trackImpression };
}

export function useWatchTimeTracker() {
  const { userId } = useAppUser();
  const watchSessions = useRef<Map<number, { startTime: number }>>(new Map());

  const startWatching = useCallback((postId: number) => {
    if (!watchSessions.current.has(postId)) {
      watchSessions.current.set(postId, { startTime: Date.now() });
    }
  }, []);

  const stopWatching = useCallback((postId: number) => {
    const session = watchSessions.current.get(postId);
    if (session) {
      const watchTime = (Date.now() - session.startTime) / 1000;
      if (watchTime >= 1 && userId) {
        fetch('/api/engagement/watch-time', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId,
            postId,
            watchTimeSeconds: Math.round(watchTime),
            completionPercentage: Math.min(100, Math.round(watchTime * 10)),
          }),
        }).catch(() => {});
      }
      watchSessions.current.delete(postId);
    }
  }, [userId]);

  return { startWatching, stopWatching };
}

export function useVideoAutoplay(posts: { id: number }[]) {
  const videoRefs = useRef<Map<number, HTMLVideoElement>>(new Map());

  const setVideoRef = useCallback((postId: number, el: HTMLVideoElement | null) => {
    if (el) videoRefs.current.set(postId, el);
    else videoRefs.current.delete(postId);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          const postId = parseInt(entry.target.getAttribute('data-video-post-id') || '0');
          const video = videoRefs.current.get(postId);
          if (video) {
            if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
              videoRefs.current.forEach((v, id) => {
                if (id !== postId && !v.paused) v.pause();
              });
              video.play().catch(() => {});
            } else {
              video.pause();
            }
          }
        });
      },
      { threshold: 0.5 }
    );

    const containers = document.querySelectorAll('[data-video-post-id]');
    containers.forEach(container => observer.observe(container));
    return () => observer.disconnect();
  }, [posts]);

  return { videoRefs, setVideoRef };
}

export function usePostImpressionObserver(
  posts: { id: number }[],
  trackImpression: (postId: number) => void,
  startWatching: (postId: number) => void,
  stopWatching: (postId: number) => void,
) {
  const postRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const videoRefs = useRef<Map<number, HTMLVideoElement>>(new Map());

  const setPostRef = useCallback((postId: number, el: HTMLDivElement | null) => {
    if (el) postRefs.current.set(postId, el);
    else postRefs.current.delete(postId);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const postId = parseInt(entry.target.getAttribute('data-post-id') || '0');
          if (entry.isIntersecting && postId) {
            trackImpression(postId);
            const videoEl = videoRefs.current.get(postId);
            if (videoEl) {
              videoEl.play().catch(() => {});
              startWatching(postId);
            }
          } else if (!entry.isIntersecting && postId) {
            const videoEl = videoRefs.current.get(postId);
            if (videoEl) {
              videoEl.pause();
              stopWatching(postId);
            }
          }
        });
      },
      { threshold: 0.5 }
    );

    postRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [posts, trackImpression, startWatching, stopWatching]);

  return { postRefs, setPostRef, videoRefs };
}
