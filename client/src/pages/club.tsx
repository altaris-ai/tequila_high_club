import { useState, useRef, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Loader2, Hash, X } from "lucide-react";
import MobileLayout from "@/components/mobile-layout";
import ErrorBoundary from "@/components/error-boundary";
import CreatePostModal from "@/components/create-post-modal";
import MediaFullscreenModal from "@/components/media-fullscreen-modal";
import { PostSkeleton } from "@/components/shimmer-skeleton";
import PageTransition from "@/components/page-transition";
import StoriesBar from "@/components/stories-bar";
import { ShareToStoryModal } from "@/components/share-to-story-modal";
import { CommentsModal } from "@/components/comments-modal";
import ShareSheetModal from "@/components/share-sheet-modal";
import EmptyState from "@/components/empty-state";
import PostCard, { type CommunityPostWithUser } from "@/components/post-card";
import FeedHeader from "@/components/feed-header";
import FeedTabs from "@/components/feed-tabs";
import PostOptionsModal from "@/components/post-options-modal";
import EditPostModal from "@/components/edit-post-modal";
import LikesModal from "@/components/likes-modal";
import { useAppUser } from "@/hooks/use-app-user";
import { usePostActions } from "@/hooks/use-post-actions";
import { useFeed, useInfiniteScroll, usePullToRefresh } from "@/hooks/use-feed";
import { useImpressionTracker, useWatchTimeTracker, useVideoAutoplay, usePostImpressionObserver } from "@/hooks/use-engagement-tracking";
import { useToast } from "@/hooks/use-toast";
import { hapticFeedback } from "@/lib/haptics";
import type { CommunityPostMedia } from "@shared/schema";

export default function Community() {
  const { user: appUser, userId } = useAppUser();
  const { toast } = useToast();
  const actions = usePostActions();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [fullscreenMedia, setFullscreenMedia] = useState<{ media: CommunityPostMedia[]; initialIndex: number } | null>(null);
  const [sharePost, setSharePost] = useState<CommunityPostWithUser | null>(null);
  const [commentsPostId, setCommentsPostId] = useState<number | null>(null);
  const [shareSheetPost, setShareSheetPost] = useState<CommunityPostWithUser | null>(null);
  const [likesModalPostId, setLikesModalPostId] = useState<number | null>(null);
  const [optionsPost, setOptionsPost] = useState<CommunityPostWithUser | null>(null);
  const [editPost, setEditPost] = useState<CommunityPostWithUser | null>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [dismissedSuggestions, setDismissedSuggestions] = useState(false);
  const [activeHashtag, setActiveHashtag] = useState<string | null>(null);

  const feed = useFeed<CommunityPostWithUser>();
  const { trackImpression } = useImpressionTracker();
  const { startWatching, stopWatching } = useWatchTimeTracker();
  const { setVideoRef } = useVideoAutoplay(feed.posts);
  const { setPostRef } = usePostImpressionObserver(feed.posts, trackImpression, startWatching, stopWatching);
  const loadMoreRef = useInfiniteScroll(feed.fetchNextPage, feed.hasMore, feed.isFetchingMore);
  const pullToRefresh = usePullToRefresh(feed.handleRefresh);

  const { data: likedIdsData } = useQuery<{ likedPostIds: number[] }>({
    queryKey: ["/api/community/liked-ids"],
    enabled: !!userId,
    staleTime: 0,
  });
  const likedPosts = new Set(likedIdsData?.likedPostIds || []);

  const { data: savedData } = useQuery<{ savedPostIds: number[] }>({
    queryKey: ["/api/community/saved"],
    staleTime: 0,
  });
  const savedPosts = new Set(savedData?.savedPostIds || []);

  const { data: suggestedUsers = [] } = useQuery<{ id: number; username: string; displayName: string | null; profileImageUrl: string | null; level: number | null; reason?: string }[]>({
    queryKey: ["/api/feed/suggested-users"],
    enabled: !dismissedSuggestions,
    staleTime: 1000 * 60 * 5,
  });

  const { data: trendingHashtags = [] } = useQuery<{ name: string; count: number }[]>({
    queryKey: ["/api/community/hashtags/trending"],
    staleTime: 1000 * 60 * 5,
  });

  const filteredPosts = useMemo(() => {
    if (!activeHashtag) return feed.posts;
    return feed.posts.filter(post => {
      const contentMatch = post.content?.toLowerCase().includes(`#${activeHashtag}`);
      const tagsMatch = (post as any).tags?.some((t: string) => t.toLowerCase() === activeHashtag);
      return contentMatch || tagsMatch;
    });
  }, [feed.posts, activeHashtag]);

  const handleHashtagClick = useCallback((tag: string) => {
    hapticFeedback('light');
    setActiveHashtag(prev => prev === tag ? null : tag);
  }, []);

  const userProfile = appUser ? {
    displayName: appUser.displayName || appUser.username || 'User',
    username: appUser.username || 'user',
    avatar: appUser.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${appUser.username || 'user'}`,
  } : null;

  const handleShare = useCallback((post: CommunityPostWithUser) => {
    hapticFeedback('light');
    setShareSheetPost(post);
  }, []);

  const handleNotInterested = useCallback(async (postId: number) => {
    const success = await actions.handleNotInterested(postId);
    if (success) feed.removePost(postId);
  }, [actions, feed]);

  const handleCopyText = useCallback((text: string) => {
    navigator.clipboard.writeText(text || '');
    toast({ title: 'Text copied!' });
  }, [toast]);

  return (
    <MobileLayout>
      <ErrorBoundary>
        <PageTransition>
          <main className="pb-20 bg-gray-50/50 dark:bg-gray-900 min-h-screen" role="main" aria-label="Club feed">
            <StoriesBar />

            <FeedHeader
              userProfile={userProfile}
              suggestedUsers={suggestedUsers}
              showSuggestions={!dismissedSuggestions}
              onDismissSuggestions={() => setDismissedSuggestions(true)}
              onFollow={actions.handleFollow}
              onCreatePost={() => { hapticFeedback('medium'); setIsCreateModalOpen(true); }}
            />

            {/* Pull-to-refresh indicator */}
            <motion.div
              className="flex justify-center items-center overflow-hidden bg-white dark:bg-gray-900"
              style={{ height: pullToRefresh.pullDistance }}
              animate={{ height: pullToRefresh.pullDistance }}
              aria-live="polite"
              aria-label={pullToRefresh.isRefreshing ? 'Refreshing feed' : ''}
            >
              {pullToRefresh.pullDistance > 0 && (
                <motion.div
                  className={`w-6 h-6 border-2 border-[#e05841] border-t-transparent rounded-full ${pullToRefresh.isRefreshing ? 'animate-spin' : ''}`}
                  style={{ rotate: pullToRefresh.pullDistance * 3, opacity: Math.min(pullToRefresh.pullDistance / 60, 1) }}
                  aria-hidden="true"
                />
              )}
            </motion.div>

            <FeedTabs activeTab={feed.feedType} onTabChange={feed.setFeedType} />

            {trendingHashtags.length > 0 && (
              <div className="bg-white dark:bg-gray-900 px-4 py-3 border-b border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide -mx-1 px-1">
                  {activeHashtag && (
                    <motion.button
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      onClick={() => { setActiveHashtag(null); hapticFeedback('light'); }}
                      className="flex items-center gap-1 px-3 py-1.5 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full text-xs font-medium whitespace-nowrap shrink-0"
                    >
                      <X className="w-3 h-3" />
                      Clear
                    </motion.button>
                  )}
                  {trendingHashtags.map((tag) => (
                    <motion.button
                      key={tag.name}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleHashtagClick(tag.name)}
                      className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        activeHashtag === tag.name
                          ? 'bg-[#e05841] text-white'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                      }`}
                    >
                      <Hash className="w-3 h-3" />
                      {tag.name}
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            <section
              {...pullToRefresh.touchHandlers}
              className="space-y-0"
              role="feed"
              aria-label={feed.feedType === 'for_you' ? 'For You feed' : 'Following feed'}
              aria-busy={feed.isLoading}
            >
              {feed.isLoading ? (
                <div role="status" aria-label="Loading posts">
                  {[...Array(3)].map((_, i) => <PostSkeleton key={i} />)}
                </div>
              ) : filteredPosts.length > 0 ? (
                <>
                  {activeHashtag && (
                    <div className="px-4 py-2 bg-blue-50 dark:bg-blue-900/20 border-b border-blue-100 dark:border-blue-800">
                      <p className="text-xs text-blue-600 dark:text-blue-400">
                        Showing posts with <span className="font-semibold">#{activeHashtag}</span>
                      </p>
                    </div>
                  )}
                  {filteredPosts.map((post, index) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      isLiked={likedPosts.has(post.id)}
                      isSaved={savedPosts.has(post.id)}
                      isMuted={isMuted}
                      isOwnPost={post.userId === userId}
                      onLike={actions.handleLike}
                      onSave={actions.handleSave}
                      onComment={setCommentsPostId}
                      onShare={handleShare}
                      onMuteToggle={() => setIsMuted(!isMuted)}
                      onDoubleTap={() => {}}
                      onMediaClick={(media, idx) => setFullscreenMedia({ media, initialIndex: idx })}
                      onMoreOptions={setOptionsPost}
                      onHashtagClick={handleHashtagClick}
                      postRef={(el) => setPostRef(post.id, el)}
                      videoRef={setVideoRef}
                    />
                  ))}

                  <div ref={loadMoreRef} className="py-4 flex justify-center" aria-live="polite">
                    {feed.isFetchingMore && (
                      <div className="flex items-center space-x-2 text-gray-500 dark:text-gray-400" role="status">
                        <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                        <span className="text-sm">Loading more...</span>
                      </div>
                    )}
                    {!feed.hasMore && filteredPosts.length > 0 && (
                      <p className="text-sm text-gray-500 dark:text-gray-400">You're all caught up!</p>
                    )}
                  </div>
                </>
              ) : activeHashtag ? (
                <div className="flex flex-col items-center justify-center py-16 px-4">
                  <Hash className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-3" />
                  <p className="text-gray-500 dark:text-gray-400 text-sm text-center">
                    No posts found with <span className="font-semibold">#{activeHashtag}</span>
                  </p>
                  <button
                    onClick={() => setActiveHashtag(null)}
                    className="mt-3 text-[#e05841] text-sm font-medium"
                  >
                    Clear filter
                  </button>
                </div>
              ) : (
                <EmptyState type="community" />
              )}
            </section>
          </main>
        </PageTransition>

        {/* Modals */}
        <CreatePostModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} />

        <MediaFullscreenModal
          isOpen={!!fullscreenMedia}
          onClose={() => setFullscreenMedia(null)}
          media={fullscreenMedia?.media || []}
          initialIndex={fullscreenMedia?.initialIndex || 0}
        />

        <ShareToStoryModal
          isOpen={!!sharePost}
          onClose={() => setSharePost(null)}
          postId={sharePost?.id || 0}
          postImage={sharePost?.media?.[0]?.mediaUrl}
          postContent={sharePost?.content}
          postUsername={sharePost?.username}
        />

        <CommentsModal
          isOpen={!!commentsPostId}
          onClose={() => setCommentsPostId(null)}
          postId={commentsPostId || 0}
        />

        <LikesModal
          postId={likesModalPostId}
          isOpen={!!likesModalPostId}
          onClose={() => setLikesModalPostId(null)}
          onFollow={actions.handleFollow}
        />

        <PostOptionsModal
          post={optionsPost}
          isOpen={!!optionsPost}
          onClose={() => setOptionsPost(null)}
          isOwnPost={optionsPost?.userId === userId}
          isSaved={optionsPost ? savedPosts.has(optionsPost.id) : false}
          onShareToStory={() => { if (optionsPost) setSharePost(optionsPost); }}
          onShare={() => { if (optionsPost) handleShare(optionsPost); }}
          onSave={() => { if (optionsPost) actions.handleSave(optionsPost.id); }}
          onCopyText={() => { if (optionsPost) handleCopyText(optionsPost.content); }}
          onNotInterested={() => { if (optionsPost) handleNotInterested(optionsPost.id); }}
          onReport={() => { if (optionsPost) actions.handleReport(optionsPost.id); }}
          onEdit={() => { if (optionsPost) setEditPost(optionsPost); }}
          onDelete={() => {
            if (optionsPost) {
              actions.handleDelete(optionsPost.id);
              feed.removePost(optionsPost.id);
            }
          }}
        />

        <EditPostModal
          isOpen={!!editPost}
          onClose={() => setEditPost(null)}
          initialContent={editPost?.content || ''}
          onSave={(content) => {
            if (editPost) {
              actions.handleEdit(editPost.id, content);
              feed.updatePost(editPost.id, { content } as Partial<CommunityPostWithUser>);
              setEditPost(null);
            }
          }}
          isSaving={actions.editMutation.isPending}
        />

        <ShareSheetModal
          isOpen={!!shareSheetPost}
          onClose={() => setShareSheetPost(null)}
          postId={shareSheetPost?.id || 0}
          postUrl={`${window.location.origin}/community?post=${shareSheetPost?.id || 0}`}
          content={shareSheetPost?.content || ''}
          imageUrl={shareSheetPost?.media?.[0]?.mediaUrl}
          onShareToStory={() => {
            if (shareSheetPost) {
              setSharePost(shareSheetPost);
              setShareSheetPost(null);
            }
          }}
          onSave={() => { if (shareSheetPost) actions.handleSave(shareSheetPost.id); }}
          isSaved={shareSheetPost ? savedPosts.has(shareSheetPost.id) : false}
        />
      </ErrorBoundary>
    </MobileLayout>
  );
}
