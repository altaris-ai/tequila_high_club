import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { hapticFeedback } from "@/lib/haptics";
import { useAppUser } from "@/hooks/use-app-user";

type PostsResponse<T> = {
  posts: T[];
  hasMore: boolean;
};

export function useFeed<T extends { id: number }>() {
  const { userId } = useAppUser();
  const [allPosts, setAllPosts] = useState<T[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedType, setFeedType] = useState<'for_you' | 'following'>('for_you');

  const { data, isLoading, isError, refetch } = useQuery<PostsResponse<T>>({
    queryKey: ["/api/feed/personalized", feedType],
    queryFn: async () => {
      const response = await fetch(`/api/feed/personalized?limit=10&offset=0&feedType=${feedType}&userId=${userId || ''}`);
      if (!response.ok) {
        const fallback = await fetch(`/api/community/posts?limit=10&offset=0&sortBy=trending`);
        if (!fallback.ok) throw new Error('Failed to fetch posts');
        return fallback.json();
      }
      return response.json();
    },
  });

  useEffect(() => {
    if (data?.posts) {
      setAllPosts(data.posts);
      setHasMore(data.hasMore);
      setOffset(data.posts.length);
    }
  }, [data]);

  useEffect(() => {
    setAllPosts([]);
    setOffset(0);
    setHasMore(true);
    refetch();
  }, [feedType]);

  const fetchNextPage = useCallback(async () => {
    if (isFetchingMore || !hasMore) return;
    setIsFetchingMore(true);
    try {
      const response = await fetch(`/api/feed/personalized?limit=10&offset=${offset}&feedType=${feedType}&userId=${userId || ''}`);
      let result: PostsResponse<T>;
      if (!response.ok) {
        const fallback = await fetch(`/api/community/posts?limit=10&offset=${offset}&sortBy=trending`);
        if (!fallback.ok) throw new Error('Failed to fetch');
        result = await fallback.json();
      } else {
        result = await response.json();
      }
      if (result.posts?.length > 0) {
        setAllPosts(prev => {
          const existingIds = new Set(prev.map(p => p.id));
          const newPosts = result.posts.filter(p => !existingIds.has(p.id));
          return [...prev, ...newPosts];
        });
        setOffset(prev => prev + result.posts.length);
        setHasMore(result.hasMore);
      } else {
        setHasMore(false);
      }
    } catch (error) {
      console.error('Error fetching more posts:', error);
    } finally {
      setIsFetchingMore(false);
    }
  }, [isFetchingMore, hasMore, offset, feedType, userId]);

  const handleRefresh = useCallback(async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    hapticFeedback('medium');
    try {
      await refetch();
      setAllPosts([]);
      setOffset(0);
      setHasMore(true);
    } finally {
      setIsRefreshing(false);
    }
  }, [isRefreshing, refetch]);

  const removePost = useCallback((postId: number) => {
    setAllPosts(prev => prev.filter(p => p.id !== postId));
  }, []);

  const updatePost = useCallback((postId: number, updates: Partial<T>) => {
    setAllPosts(prev => prev.map(p => p.id === postId ? { ...p, ...updates } : p));
  }, []);

  return {
    posts: allPosts,
    isLoading,
    isError,
    hasMore,
    isFetchingMore,
    isRefreshing,
    feedType,
    setFeedType,
    fetchNextPage,
    handleRefresh,
    removePost,
    updatePost,
    refetch,
  };
}

export function useInfiniteScroll(callback: () => void, hasMore: boolean, isFetching: boolean) {
  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isFetching) {
          callback();
        }
      },
      { threshold: 0.1 }
    );
    if (loadMoreRef.current) observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasMore, isFetching, callback]);

  return loadMoreRef;
}

export function usePullToRefresh(onRefresh: () => Promise<void>) {
  const pullStartY = useRef(0);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (window.scrollY <= 0) {
      pullStartY.current = e.touches[0].clientY;
    }
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (window.scrollY <= 0 && pullStartY.current > 0) {
      const distance = Math.max(0, e.touches[0].clientY - pullStartY.current);
      setPullDistance(Math.min(distance * 0.5, 80));
    }
  }, []);

  const handleTouchEnd = useCallback(async () => {
    if (pullDistance > 60 && !isRefreshing) {
      setIsRefreshing(true);
      await onRefresh();
      setIsRefreshing(false);
    }
    setPullDistance(0);
    pullStartY.current = 0;
  }, [pullDistance, isRefreshing, onRefresh]);

  return {
    pullDistance,
    isRefreshing,
    touchHandlers: {
      onTouchStart: handleTouchStart,
      onTouchMove: handleTouchMove,
      onTouchEnd: handleTouchEnd,
    },
  };
}
