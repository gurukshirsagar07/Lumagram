import React, { useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Send,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { FeedPost, PostComment } from '../types';
import { getFilterClass } from '../data/curatedData';
import { formatCount, formatRelativeTime, LIMITS } from '../lib/imageUtils';
import { SafeImage } from './SafeImage';
import { VerifiedBadge } from './VerifiedBadge';
import { FollowButton } from './FollowButton';

interface PostCardProps {
  post: FeedPost;
  comments: PostComment[];
  isLiked: boolean;
  isSaved: boolean;
  isFollowing: boolean;
  isFollowedBy?: boolean;
  isFollowPending?: boolean;
  isOwnPost: boolean;
  hasStory: boolean;
  onToggleLike: (post: FeedPost) => void;
  onToggleSave: (post: FeedPost) => void;
  onToggleFollow: (authorId: string, authorUsername: string) => void;
  onAddComment: (post: FeedPost, text: string) => Promise<void>;
  onOpenDetail: (post: FeedPost) => void;
  onOpenProfile: (authorId: string) => void;
  onOpenStory?: (authorId: string) => void;
  onHashtagClick: (tag: string) => void;
  onSharePost: (post: FeedPost) => void;
  onEditCaption?: (post: FeedPost, newCaption: string, newLocation: string) => Promise<void>;
  onDeletePost?: (post: FeedPost) => Promise<void>;
}

export const PostCard: React.FC<PostCardProps> = ({
  post,
  comments,
  isLiked,
  isSaved,
  isFollowing,
  isFollowedBy = false,
  isFollowPending = false,
  isOwnPost,
  hasStory,
  onToggleLike,
  onToggleSave,
  onToggleFollow,
  onAddComment,
  onOpenDetail,
  onOpenProfile,
  onOpenStory,
  onHashtagClick,
  onSharePost,
  onEditCaption,
  onDeletePost,
}) => {
  const [slideIndex, setSlideIndex] = useState(0);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption);
  const [editLocation, setEditLocation] = useState(post.location);
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const lastTapRef = useRef<number>(0);
  const commentInputRef = useRef<HTMLInputElement>(null);

  const mediaList = post.images && post.images.length > 0 ? post.images : [post.imageUrl];
  const isCarousel = mediaList.length > 1;
  const activeImage = mediaList[slideIndex] || post.imageUrl;

  const aspectClass =
    post.aspectRatio === '3:4'
      ? 'aspect-[4/5]'
      : post.aspectRatio === '4:3'
        ? 'aspect-[4/3]'
        : 'aspect-square';

  const handleMediaClick = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 320) {
      if (!isLiked) {
        onToggleLike(post);
      }
      setShowHeartBurst(true);
      window.setTimeout(() => setShowHeartBurst(false), 680);
    }
    lastTapRef.current = now;
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed || submittingComment) return;
    setSubmittingComment(true);
    try {
      await onAddComment(post, trimmed);
      setCommentText('');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onEditCaption || savingEdit) return;
    setSavingEdit(true);
    try {
      await onEditCaption(post, editCaption.trim(), editLocation.trim());
      setIsEditing(false);
    } finally {
      setSavingEdit(false);
    }
  };

  const renderCaptionWithHashtags = (text: string) => {
    const parts = text.split(/(#[a-zA-Z0-9_]+)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('#') && part.length > 1) {
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onHashtagClick(part.slice(1))}
            className="text-[#00376B] dark:text-[#E0F1FF] font-normal hover:underline cursor-pointer"
          >
            {part}
          </button>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const totalComments = Math.max(post.commentsCount, comments.length);
  const previewComments = comments.slice(-2);
  const firstLiker = post.likedByPreview?.[0];

  return (
    <article className="border-b border-zinc-200/90 dark:border-zinc-800/80 pb-5 mb-5">
      {/* Header Row */}
      <div className="flex items-center justify-between py-2.5 px-0.5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() =>
              hasStory && onOpenStory ? onOpenStory(post.authorId) : onOpenProfile(post.authorId)
            }
            aria-label={`View ${post.authorUsername}`}
            className={`shrink-0 rounded-full p-[2px] transition-transform active:scale-95 ${
              hasStory
                ? 'bg-gradient-to-tr from-yellow-400 via-rose-500 to-fuchsia-600'
                : 'bg-zinc-200 dark:bg-zinc-800'
            }`}
          >
            <div className="bg-white dark:bg-[#050505] p-[2px] rounded-full">
              <SafeImage
                src={post.authorAvatarUrl}
                alt={post.authorDisplayName}
                className="w-8 h-8 rounded-full object-cover"
              />
            </div>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm leading-tight">
              <button
                type="button"
                onClick={() => onOpenProfile(post.authorId)}
                className="font-semibold text-zinc-950 dark:text-zinc-100 hover:opacity-70 transition-opacity truncate inline-flex items-center gap-1"
              >
                <span>{post.authorUsername}</span>
                {post.authorVerified && <VerifiedBadge />}
              </button>
              <span className="text-zinc-400 dark:text-zinc-600" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 shrink-0">
                {formatRelativeTime(post.createdAtMs)}
              </span>
            </div>
            {post.location && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                {post.location}
              </p>
            )}
          </div>
        </div>

        {/* Follow Button + Post Options Menu */}
        <div className="flex items-center gap-1.5 shrink-0">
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

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setMenuOpen((o) => !o);
                setConfirmDelete(false);
              }}
              aria-label="Post options"
              className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              <MoreHorizontal className="w-5 h-5" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-1 w-52 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-lg py-1.5 z-20 text-sm">
                {!isOwnPost && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onToggleFollow(post.authorId, post.authorUsername);
                    }}
                    className={`w-full px-3.5 py-2 text-left font-medium hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors ${
                      isFollowing
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-[#0095F6]'
                    }`}
                  >
                    {isFollowing
                      ? `Unfollow @${post.authorUsername}`
                      : isFollowedBy
                        ? `Follow back @${post.authorUsername}`
                        : `Follow @${post.authorUsername}`}
                  </button>
                )}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenDetail(post);
                }}
                className="w-full px-3.5 py-2 text-left text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
              >
                Go to post
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSharePost(post);
                }}
                className="w-full px-3.5 py-2 text-left text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
              >
                Copy link
              </button>
              {isOwnPost && (post.source === 'firestore' || post.id.startsWith('local_post_')) && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setEditCaption(post.caption);
                      setEditLocation(post.location);
                      setIsEditing(true);
                    }}
                    className="w-full px-3.5 py-2 text-left text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors flex items-center gap-2"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit caption
                  </button>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="w-full px-3.5 py-2 text-left text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors flex items-center gap-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete post
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setConfirmDelete(false);
                        if (onDeletePost) void onDeletePost(post);
                      }}
                      className="w-full px-3.5 py-2 text-left font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors flex items-center gap-2"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Confirm delete
                    </button>
                  )}
                </>
              )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Media Stage (Carousel + Double-Tap to Like) */}
      <div
        onClick={handleMediaClick}
        className={`relative w-full ${aspectClass} overflow-hidden rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 cursor-pointer select-none group`}
      >
        <SafeImage
          src={activeImage}
          alt={post.caption || `Photograph by ${post.authorUsername}`}
          className={`w-full h-full object-cover ${getFilterClass(post.filterName)}`}
        />

        {/* Carousel Slide Counter */}
        {isCarousel && (
          <div className="pointer-events-none absolute top-3 right-3 px-2.5 py-1 rounded-full bg-zinc-950/70 backdrop-blur-sm text-white text-[11px] font-semibold font-mono-num">
            {slideIndex + 1}/{mediaList.length}
          </div>
        )}

        {/* Carousel Left / Right Chevrons */}
        {isCarousel && slideIndex > 0 && (
          <button
            type="button"
            aria-label="Previous photo"
            onClick={(e) => {
              e.stopPropagation();
              setSlideIndex((i) => Math.max(0, i - 1));
            }}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 dark:bg-zinc-900/85 text-zinc-900 dark:text-white shadow-md flex items-center justify-center hover:scale-105 transition-transform"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        {isCarousel && slideIndex < mediaList.length - 1 && (
          <button
            type="button"
            aria-label="Next photo"
            onClick={(e) => {
              e.stopPropagation();
              setSlideIndex((i) => Math.min(mediaList.length - 1, i + 1));
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 dark:bg-zinc-900/85 text-zinc-900 dark:text-white shadow-md flex items-center justify-center hover:scale-105 transition-transform"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}

        {/* Carousel Bottom Dots inside Media */}
        {isCarousel && (
          <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-1.5 pointer-events-none">
            {mediaList.map((_, idx) => (
              <span
                key={idx}
                className={`rounded-full transition-all ${
                  idx === slideIndex
                    ? 'w-1.5 h-1.5 bg-white shadow'
                    : 'w-1.5 h-1.5 bg-white/50'
                }`}
              />
            ))}
          </div>
        )}

        <AnimatePresence>
          {showHeartBurst && (
            <motion.div
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1.15, opacity: 1 }}
              exit={{ scale: 1.45, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <Heart className="w-24 h-24 fill-white text-white drop-shadow-2xl" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Action Bar */}
      <div className="flex items-center justify-between pt-2.5 px-0.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onToggleLike(post)}
            aria-label={isLiked ? 'Unlike post' : 'Like post'}
            className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors active:scale-90"
          >
            <Heart
              className={`w-[23px] h-[23px] transition-transform duration-150 ${
                isLiked ? 'fill-[#FF3040] text-[#FF3040] scale-110' : ''
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => commentInputRef.current?.focus()}
            aria-label="Comment on post"
            className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
          >
            <MessageCircle className="w-[23px] h-[23px]" />
          </button>

          <button
            type="button"
            onClick={() => onSharePost(post)}
            aria-label="Share post"
            className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
          >
            <Send className="w-[21px] h-[21px]" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onToggleSave(post)}
          aria-label={isSaved ? 'Remove from saved' : 'Save post'}
          className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors active:scale-90"
        >
          <Bookmark
            className={`w-[23px] h-[23px] ${
              isSaved ? 'fill-zinc-950 dark:fill-white text-zinc-950 dark:text-white' : ''
            }`}
          />
        </button>
      </div>

      {/* Instagram-Authentic "Liked by ... and others" Row */}
      <div className="px-0.5 mt-1 flex items-center gap-2">
        {post.likedByPreview && post.likedByPreview.length > 0 && post.likesCount > 1 ? (
          <>
            <div className="flex -space-x-1.5 shrink-0">
              {post.likedByPreview.slice(0, 2).map((liker) => (
                <SafeImage
                  key={liker.username}
                  src={liker.avatarUrl}
                  alt={liker.username}
                  className="w-4 h-4 rounded-full object-cover ring-1 ring-white dark:ring-[#050505]"
                />
              ))}
            </div>
            <p className="text-sm text-zinc-900 dark:text-zinc-100 leading-tight">
              Liked by{' '}
              <span className="font-semibold">{firstLiker?.username}</span> and{' '}
              <span className="font-semibold font-mono-num">
                {formatCount(Math.max(1, post.likesCount - 1))} others
              </span>
            </p>
          </>
        ) : (
          <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
            <span className="font-mono-num">{formatCount(post.likesCount)}</span>{' '}
            {post.likesCount === 1 ? 'like' : 'likes'}
          </p>
        )}
      </div>

      {/* Caption or Inline Edit Form */}
      {isEditing ? (
        <form onSubmit={handleSaveEdit} className="mt-2.5 space-y-2 px-0.5">
          <input
            type="text"
            value={editLocation}
            onChange={(e) => setEditLocation(e.target.value)}
            maxLength={LIMITS.locationMax}
            placeholder="Location"
            className="w-full px-3 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-500"
          />
          <textarea
            rows={2}
            value={editCaption}
            onChange={(e) => setEditCaption(e.target.value)}
            maxLength={LIMITS.captionMax}
            className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-500 resize-none"
          />
          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-3 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#0095F6] text-white disabled:opacity-50"
            >
              {savingEdit ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      ) : (
        post.caption && (
          <p className="mt-1.5 px-0.5 text-sm leading-snug text-zinc-900 dark:text-zinc-200">
            <button
              type="button"
              onClick={() => onOpenProfile(post.authorId)}
              className="font-semibold text-zinc-950 dark:text-white mr-1.5 hover:underline inline-flex items-center gap-1"
            >
              <span>{post.authorUsername}</span>
              {post.authorVerified && <VerifiedBadge className="w-3 h-3" />}
            </button>
            {renderCaptionWithHashtags(post.caption)}
          </p>
        )
      )}

      {/* Comments Preview */}
      {totalComments > 0 && (
        <div className="mt-1.5 px-0.5 space-y-1">
          {totalComments > 2 && (
            <button
              type="button"
              onClick={() => onOpenDetail(post)}
              className="text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
            >
              View all <span className="font-mono-num">{totalComments}</span> comments
            </button>
          )}
          {previewComments.map((c) => (
            <p key={c.id} className="text-sm text-zinc-800 dark:text-zinc-300 leading-snug">
              <button
                type="button"
                onClick={() => onOpenProfile(c.authorId)}
                className="font-semibold text-zinc-950 dark:text-zinc-100 mr-1.5 hover:underline"
              >
                {c.authorUsername}
              </button>
              {c.text}
            </p>
          ))}
        </div>
      )}

      {/* Inline Add Comment Composer */}
      <form onSubmit={handleSubmitComment} className="mt-2 px-0.5 flex items-center gap-2">
        <input
          ref={commentInputRef}
          type="text"
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          maxLength={LIMITS.commentMax}
          placeholder="Add a comment..."
          className="flex-1 bg-transparent text-sm text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 py-1 focus:outline-none"
        />
        {commentText.trim().length > 0 && (
          <button
            type="submit"
            disabled={submittingComment}
            className="text-sm font-semibold text-[#0095F6] hover:text-[#1877F2] disabled:opacity-40 whitespace-nowrap shrink-0 px-1"
          >
            {submittingComment ? 'Posting...' : 'Post'}
          </button>
        )}
      </form>
    </article>
  );
};
