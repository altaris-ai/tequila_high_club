import { useState, useRef, useCallback, Fragment } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Loader2, Gift, Users, Plus, X, Megaphone, Compass, MessageCircle } from "lucide-react";
import { Link } from "wouter";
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
import FeedTabs, { type FeedTabType } from "@/components/feed-tabs";
import PostOptionsModal from "@/components/post-options-modal";
import EditPostModal from "@/components/edit-post-modal";
import LikesModal from "@/components/likes-modal";
import LiveStreamsSection from "@/components/live-streams-section";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAppUser } from "@/hooks/use-app-user";
import { usePostActions } from "@/hooks/use-post-actions";
import { useFeed, useInfiniteScroll, usePullToRefresh } from "@/hooks/use-feed";
import { useImpressionTracker, useWatchTimeTracker, useVideoAutoplay, usePostImpressionObserver } from "@/hooks/use-engagement-tracking";
import { useToast } from "@/hooks/use-toast";
import { hapticFeedback } from "@/lib/haptics";
import type { CommunityPostMedia } from "@shared/schema";

function renderContentWithHashtags(content: string) {
  const parts = content.split(/(#\w+)/g);
  return parts.map((part, i) => 
    part.startsWith('#') ? (
      <span key={i} className="text-[#e05841] font-medium cursor-pointer hover:underline">{part}</span>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

function SponsoredPostCard({ post }: { post: any }) {
  if (!post?.title && !post?.content) return null;
  return (
    <div className="border border-amber-200 bg-amber-50 rounded-xl p-4 mb-4">
      <div className="flex items-center gap-2 mb-2">
        <Megaphone className="w-4 h-4 text-amber-600" />
        <span className="text-xs text-amber-600 font-medium">Sponsored</span>
      </div>
      {post.title && <h4 className="font-semibold text-gray-900">{post.title}</h4>}
      {post.content && <p className="text-sm text-gray-600 mt-1">{renderContentWithHashtags(post.content || '')}</p>}
      {post.media?.filter((m: any) => m.mediaType === 'video').map((media: any) => (
        <video
          key={media.id}
          src={media.mediaUrl}
          controls
          className="w-full rounded-lg mt-2"
          preload="metadata"
        />
      ))}
      {post.ctaText && post.ctaUrl && (
        <a href={post.ctaUrl} target="_blank" rel="noopener noreferrer"
          className="inline-block mt-3 px-4 py-2 bg-amber-500 text-white rounded-lg text-sm font-medium hover:bg-amber-600 transition-colors">
          {post.ctaText}
        </a>
      )}
    </div>
  );
}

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
  const [showNewPost, setShowNewPost] = useState(false);
  const [newPostContent, setNewPostContent] = useState("");
  const [clubTab, setClubTab] = useState<FeedTabType>('for_you');

  const feed = useFeed<CommunityPostWithUser>();
  const { trackImpression } = useImpressionTracker();
  const { startWatching, stopWatching } = useWatchTimeTracker();
  const { setVideoRef } = useVideoAutoplay(feed.posts);
  const { setPostRef } = usePostImpressionObserver(feed.posts, trackImpression, startWatching, stopWatching);
  const loadMoreRef = useInfiniteScroll(feed.fetchNextPage, feed.hasMore, feed.isFetchingMore);
  const pullToRefresh = usePullToRefresh(feed.handleRefresh);

  const createPostMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/community/posts", { content: newPostContent, type: "text" });
    },
    onSuccess: () => {
      setNewPostContent("");
      setShowNewPost(false);
      queryClient.invalidateQueries({ queryKey: ["/api/community/posts"] });
      toast({ title: "Posted!", description: "Your post is now live." });
    },
  });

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

  const { data: sponsoredPosts } = useQuery<any[]>({
    queryKey: ["/api/advertising/sponsored-posts"],
  });

  const { data: suggestedUsers = [] } = useQuery<{ id: number; username: string; displayName: string | null; profileImageUrl: string | null; level: number | null; reason?: string }[]>({
    queryKey: ["/api/feed/suggested-users"],
    enabled: !dismissedSuggestions,
    staleTime: 1000 * 60 * 5,
  });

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

            <div className="flex items-center justify-center gap-3 px-4 py-3 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
              <Link href="/explore">
                <button className="flex items-center gap-1.5 px-4 py-2.5 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-md text-sm font-semibold active:scale-95 transition-transform min-h-[44px]">
                  <Compass className="w-4 h-4" />
                  Explore
                </button>
              </Link>
              <Link href="/send-shot">
                <button className="flex items-center gap-1.5 px-4 py-2.5 bg-[#e05841] text-white rounded-md text-sm font-semibold shadow-sm active:scale-95 transition-transform min-h-[44px]">
                  <Gift className="w-4 h-4" />
                  Send a Shot
                </button>
              </Link>
              <button
                onClick={() => { hapticFeedback('light'); toast({ title: 'Messages', description: 'Coming soon!' }); }}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-md text-sm font-semibold active:scale-95 transition-transform min-h-[44px]"
              >
                <MessageCircle className="w-4 h-4" />
                Message
              </button>
            </div>

            <FeedTabs activeTab={clubTab} onTabChange={(tab) => {
              setClubTab(tab);
              if (tab === 'for_you' || tab === 'following') {
                feed.setFeedType(tab);
              }
            }} />

            {clubTab === 'live_shop' ? (
              <LiveStreamsSection showGoLive />
            ) : (
              <>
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
              ) : feed.posts.length > 0 ? (
                <>
                  {feed.posts.map((post, index) => (
                    <Fragment key={post.id}>
                      <PostCard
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
                        postRef={(el) => setPostRef(post.id, el)}
                        videoRef={setVideoRef}
                      />
                      {sponsoredPosts && index > 0 && index % 5 === 4 && sponsoredPosts[Math.floor(index / 5)] && (
                        <SponsoredPostCard post={sponsoredPosts[Math.floor(index / 5)]} />
                      )}
                    </Fragment>
                  ))}

                  <div ref={loadMoreRef} className="py-4 flex justify-center" aria-live="polite">
                    {feed.isFetchingMore && (
                      <div className="flex items-center space-x-2 text-gray-500 dark:text-gray-400" role="status">
                        <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                        <span className="text-sm">Loading more...</span>
                      </div>
                    )}
                    {!feed.hasMore && feed.posts.length > 0 && (
                      <p className="text-sm text-gray-500 dark:text-gray-400">You're all caught up!</p>
                    )}
                  </div>
                </>
              ) : (
                <EmptyState
                  icon={Users}
                  title="Be the first to post"
                  description="Share your tequila experiences with 10,000+ enthusiasts"
                  action={{ label: "Create a Post", href: "/club" }}
                />
              )}
                </section>
              </>
            )}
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

        {userId && showNewPost && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-end">
            <div className="bg-white w-full rounded-t-2xl p-4 pb-8 animate-in slide-in-from-bottom">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold">New Post</h3>
                <button onClick={() => setShowNewPost(false)} className="p-2"><X className="w-5 h-5" /></button>
              </div>
              <textarea
                value={newPostContent}
                onChange={(e) => setNewPostContent(e.target.value)}
                placeholder="What's on your mind about tequila?"
                className="w-full h-32 p-3 border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-[#e05841]"
                maxLength={500}
              />
              <p className="text-xs text-gray-400 mt-1">Use #hashtags to categorize your post</p>
              <div className="flex items-center justify-between mt-3">
                <span className="text-xs text-gray-400">{newPostContent.length}/500</span>
                <button
                  onClick={() => createPostMutation.mutate()}
                  disabled={!newPostContent.trim() || createPostMutation.isPending}
                  className="bg-[#e05841] text-white px-6 py-2 rounded-full font-medium disabled:opacity-50"
                >
                  {createPostMutation.isPending ? "Posting..." : "Post"}
                </button>
              </div>
            </div>
          </div>
        )}
      </ErrorBoundary>
    </MobileLayout>
  );
}
