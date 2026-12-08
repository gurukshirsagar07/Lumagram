import React, { useEffect, useState } from 'react';
import { Bookmark, ChevronLeft, ChevronRight, Heart, Send, Trash2, X } from 'lucide-react';
import type { FeedPost, PostComment } from '../types';
import { getFilterClass } from '../data/curatedData';
import { formatCount, formatRelativeTime, LIMITS } from '../lib/imageUtils';
import { SafeImage } from './SafeImage';
import { VerifiedBadge } from './VerifiedBadge';
import { FollowButton } from './FollowButton';

interface PostDetailModalProps {
  post: FeedPost;
  comments: PostComment[];
  isLiked: boolean;
  isSaved: boolean;
  isFollowing: boolean;
  isFollowedBy?: boolean;
  isFollowPending?: boolean;
  isOwnPost: boolean;
  currentUserId?: string;
  onClose: () => void;
  onToggleLike: (post: FeedPost) => void;
  onToggleSave: (post: FeedPost) => void;
  onToggleFollow: (authorId: string, authorUsername: string) => void;
  onAddComment: (post: FeedPost, text: string) => Promise<void>;
  onDeleteComment?: (post: FeedPost, comment: PostComment) => Promise<void>;
  onOpenProfile: (authorId: string) => void;
  onSharePost: (post: FeedPost) => void;
}

export const PostDetailModal: React.FC<PostDetailModalProps> = ({
  post,
  comments,
  isLiked,
  isSaved,
  isFollowing,
  isFollowedBy = false,
  isFollowPending = false,
  isOwnPost,
  currentUserId,
  onClose,
  onToggleLike,
  onToggleSave,
  onToggleFollow,
  onAddComment,
  onDeleteComment,
  onOpenProfile,
  onSharePost,
}) => {
  const [slideIndex, setSlideIndex] = useState(0);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const mediaList = post.images && post.images.length > 0 ? post.images : [post.imageUrl];
  const isCarousel = mediaList.length > 1;
  const activeImage = mediaList[slideIndex] || post.imageUrl;

  useEffect(() => {
    setSlideIndex(0);
  }, [post.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (isCarousel && e.key === 'ArrowRight') {
        setSlideIndex((i) => Math.min(mediaList.length - 1, i + 1));
      }
      if (isCarousel && e.key === 'ArrowLeft') {
        setSlideIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, isCarousel, mediaList.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      await onAddComment(post, trimmed);
      setCommentText('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Post by ${post.authorUsername}`}
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close post view"
        className="fixed top-4 right-4 z-50 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
      >
        <X className="w-5 h-5" />
      </button>

      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[90vh] bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-2xl"
      >
        {/* High-Resolution Photograph Pane */}
        <div className="relative lg:col-span-7 bg-zinc-950 flex items-center justify-center max-h-[48vh] lg:max-h-[86vh] overflow-hidden">
          <SafeImage
            src={activeImage}
            alt={post.caption || `Photograph by ${post.authorUsername}`}
            loading="eager"
            className={`w-full h-full object-contain max-h-[48vh] lg:max-h-[86vh] ${getFilterClass(
              post.filterName
            )}`}
          />

          {isCarousel && slideIndex > 0 && (
            <button
              type="button"
              aria-label="Previous slide"
              onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 text-zinc-900 flex items-center justify-center shadow"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          {isCarousel && slideIndex < mediaList.length - 1 && (
            <button
              type="button"
              aria-label="Next slide"
              onClick={() => setSlideIndex((i) => Math.min(mediaList.length - 1, i + 1))}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 text-zinc-900 flex items-center justify-center shadow"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
          {isCarousel && (
            <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-1.5">
              {mediaList.map((_, idx) => (
                <span
                  key={idx}
                  className={`w-1.5 h-1.5 rounded-full ${
                    idx === slideIndex ? 'bg-white' : 'bg-white/40'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Details & Comments Pane */}
        <div className="lg:col-span-5 flex flex-col max-h-[42vh] lg:max-h-[86vh] border-t lg:border-t-0 lg:border-l border-zinc-200 dark:border-zinc-800">
          {/* Author Header */}
          <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenProfile(post.authorId);
              }}
              className="flex items-center gap-3 text-left min-w-0"
            >
              <SafeImage
                src={post.authorAvatarUrl}
                alt={post.authorDisplayName}
                className="w-9 h-9 rounded-full object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-zinc-950 dark:text-white truncate hover:underline inline-flex items-center gap-1">
                  <span>{post.authorUsername}</span>
                  {post.authorVerified && <VerifiedBadge />}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  {post.location
                    ? `${post.location} · ${formatRelativeTime(post.createdAtMs)}`
                    : formatRelativeTime(post.createdAtMs)}
                </p>
              </div>
            </button>
            {!isOwnPost && (
              <FollowButton
                variant="post"
                isFollowing={isFollowing}
                isFollowedBy={isFollowedBy}
                isPending={isFollowPending}
                username={post.authorUsername}
                onClick={() => onToggleFollow(post.authorId, post.authorUsername)}
              />
            )}
          </div>

          {/* Scrollable Caption + Comments */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {post.caption && (
              <div className="flex items-start gap-3">
                <SafeImage
                  src={post.authorAvatarUrl}
                  alt={post.authorDisplayName}
                  className="w-8 h-8 rounded-full object-cover shrink-0 mt-0.5"
                />
                <div className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenProfile(post.authorId);
                    }}
                    className="font-semibold text-zinc-950 dark:text-white mr-1.5 hover:underline"
                  >
                    {post.authorUsername}
                  </button>
                  {post.caption}
                </div>
              </div>
            )}

            {comments.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 py-4 text-center">
                No comments yet. Start the conversation below.
              </p>
            ) : (
              <div className="space-y-3.5 pt-1">
                {comments.map((comment) => {
                  const canDelete =
                    currentUserId &&
                    (comment.authorId === currentUserId || post.authorId === currentUserId) &&
                    comment.source !== 'curated';
                  return (
                    <div key={comment.id} className="flex items-start gap-3 group">
                      <SafeImage
                        src={comment.authorAvatarUrl}
                        alt={comment.authorUsername}
                        className="w-8 h-8 rounded-full object-cover shrink-0 mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-snug break-words">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenProfile(comment.authorId);
                            }}
                            className="font-semibold text-zinc-950 dark:text-white mr-1.5 hover:underline"
                          >
                            {comment.authorUsername}
                          </button>
                          {comment.text}
                        </p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-zinc-400 dark:text-zinc-500">
                          <span>{formatRelativeTime(comment.createdAtMs)}</span>
                          {canDelete && onDeleteComment && (
                            <button
                              type="button"
                              onClick={() => void onDeleteComment(post, comment)}
                              className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-rose-500 hover:underline inline-flex items-center gap-1 transition-opacity"
                            >
                              <Trash2 className="w-3 h-3" />
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Action Bar & Composer */}
          <div className="border-t border-zinc-200 dark:border-zinc-800 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onToggleLike(post)}
                  aria-label={isLiked ? 'Unlike' : 'Like'}
                  className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                >
                  <Heart
                    className={`w-[22px] h-[22px] ${
                      isLiked
                        ? 'fill-[#FF3040] text-[#FF3040]'
                        : 'text-zinc-900 dark:text-zinc-100'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onSharePost(post)}
                  aria-label="Share"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                >
                  <Send className="w-[21px] h-[21px]" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onToggleSave(post)}
                aria-label={isSaved ? 'Remove bookmark' : 'Save post'}
                className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
              >
                <Bookmark
                  className={`w-[22px] h-[22px] ${
                    isSaved ? 'fill-zinc-950 dark:fill-white' : ''
                  }`}
                />
              </button>
            </div>

            <p className="text-sm font-semibold text-zinc-950 dark:text-white">
              <span className="font-mono-num">{formatCount(post.likesCount)}</span>{' '}
              {post.likesCount === 1 ? 'like' : 'likes'}
            </p>

            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-900"
            >
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                maxLength={LIMITS.commentMax}
                placeholder="Add a comment..."
                className="flex-1 bg-transparent text-sm text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none py-1.5"
              />
              <button
                type="submit"
                disabled={!commentText.trim() || submitting}
                className="text-sm font-semibold text-[#0095F6] hover:text-[#1877F2] disabled:opacity-40 whitespace-nowrap shrink-0 px-2 py-1"
              >
                {submitting ? 'Posting...' : 'Post'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
