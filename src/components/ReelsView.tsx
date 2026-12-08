import React, { useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Heart,
  MessageCircle,
  Music2,
  Pause,
  Play,
  Send,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { FeedPost, ReelItem } from '../types';
import { formatCount } from '../lib/imageUtils';
import { SafeImage } from './SafeImage';
import { VerifiedBadge } from './VerifiedBadge';

interface ReelsViewProps {
  reels: ReelItem[];
  postsById: Record<string, FeedPost>;
  likedPostIds: Set<string>;
  savedPostIds: Set<string>;
  followedIds: Set<string>;
  onToggleLike: (post: FeedPost) => void;
  onToggleSave: (post: FeedPost) => void;
  onToggleFollow: (creatorId: string, username: string) => void;
  onOpenComments: (postId: string) => void;
  onOpenProfile: (creatorId: string) => void;
  onSharePost: (post: FeedPost) => void;
}

export const ReelsView: React.FC<ReelsViewProps> = ({
  reels,
  postsById,
  likedPostIds,
  savedPostIds,
  followedIds,
  onToggleLike,
  onToggleSave,
  onToggleFollow,
  onOpenComments,
  onOpenProfile,
  onSharePost,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [burstReelId, setBurstReelId] = useState<string | null>(null);
  const lastTapRef = useRef<number>(0);

  const activeReel = reels[currentIndex] || reels[0];
  if (!activeReel) return null;

  const linkedPost = postsById[activeReel.postId];
  const isLiked = likedPostIds.has(activeReel.postId);
  const isSaved = savedPostIds.has(activeReel.postId);
  const isFollowing = followedIds.has(activeReel.creatorId);

  const handleStageTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      if (linkedPost && !isLiked) {
        onToggleLike(linkedPost);
      }
      setBurstReelId(activeReel.id);
      window.setTimeout(() => setBurstReelId(null), 650);
    } else {
      setPaused((p) => !p);
    }
    lastTapRef.current = now;
  };

  const goPrev = () => {
    setPaused(false);
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : reels.length - 1));
  };

  const goNext = () => {
    setPaused(false);
    setCurrentIndex((prev) => (prev < reels.length - 1 ? prev + 1 : 0));
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-3 sm:px-6 py-4 sm:py-6">
      <div className="flex items-center gap-5">
        {/* Main Vertical Reel Frame */}
        <div className="relative w-[min(92vw,395px)] h-[calc(100vh-8.5rem)] md:h-[min(86vh,760px)] rounded-2xl overflow-hidden bg-zinc-950 shadow-2xl border border-zinc-200/20 dark:border-zinc-800 select-none">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeReel.id}
              initial={{ opacity: 0.45, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0.45, y: -24 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={handleStageTap}
              className="absolute inset-0 cursor-pointer"
            >
              <motion.div
                animate={paused ? { scale: 1.03 } : { scale: [1, 1.08, 1] }}
                transition={
                  paused
                    ? { duration: 0.2 }
                    : { duration: 14, repeat: Infinity, ease: 'easeInOut' }
                }
                className="w-full h-full"
              >
                <SafeImage
                  src={activeReel.imageUrl}
                  alt={activeReel.caption}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </motion.div>
            </motion.div>
          </AnimatePresence>

          {/* Top & Bottom Scrims */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/60 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-60 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />

          {/* Top Reels Header & Index */}
          <div className="absolute top-4 inset-x-4 flex items-center justify-between text-white z-10 pointer-events-none">
            <span className="text-base font-bold tracking-tight drop-shadow-sm">
              Reels
            </span>
            <span className="text-xs font-mono-num text-white/80">
              {currentIndex + 1} / {reels.length}
            </span>
          </div>

          {/* Center Pause Indicator */}
          {paused && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10">
              <div className="w-16 h-16 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white">
                <Play className="w-7 h-7 fill-white ml-1" />
              </div>
            </div>
          )}

          {/* Double-Tap Heart Burst */}
          <AnimatePresence>
            {burstReelId === activeReel.id && (
              <motion.div
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1.15, opacity: 1 }}
                exit={{ scale: 1.45, opacity: 0 }}
                transition={{ duration: 0.28 }}
                className="pointer-events-none absolute inset-0 flex items-center justify-center z-20"
              >
                <Heart className="w-24 h-24 fill-white text-white drop-shadow-2xl" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Creator Metadata & Audio Line */}
          <div className="absolute bottom-4 left-4 right-16 z-10 text-white space-y-2.5">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenProfile(activeReel.creatorId)}
                className="flex items-center gap-2 min-w-0"
              >
                <SafeImage
                  src={activeReel.avatarUrl}
                  alt={activeReel.displayName}
                  className="w-9 h-9 rounded-full object-cover ring-1 ring-white/60 shrink-0"
                />
                <span className="text-sm font-semibold truncate hover:underline">
                  {activeReel.username}
                </span>
                {activeReel.isVerified && <VerifiedBadge />}
              </button>
              <button
                type="button"
                onClick={() =>
                  onToggleFollow(activeReel.creatorId, activeReel.username)
                }
                className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  isFollowing
                    ? 'border-white/40 bg-white/15 text-white'
                    : 'border-white bg-transparent text-white hover:bg-white/15'
                }`}
              >
                {isFollowing ? 'Following' : 'Follow'}
              </button>
            </div>

            <p className="text-sm leading-snug text-white/95 line-clamp-2">
              {activeReel.caption}
            </p>

            <div className="flex items-center gap-2 text-xs text-white/85">
              <Music2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{activeReel.audioTitle}</span>
            </div>
          </div>

          {/* Right-Side Floating Instagram Reels Action Rail */}
          <div className="absolute bottom-4 right-3 z-10 flex flex-col items-center gap-4 text-white">
            <button
              type="button"
              onClick={() => linkedPost && onToggleLike(linkedPost)}
              aria-label="Like reel"
              className="flex flex-col items-center gap-1"
            >
              <div className="w-11 h-11 rounded-full bg-black/25 hover:bg-black/45 backdrop-blur-sm flex items-center justify-center transition-colors">
                <Heart
                  className={`w-6 h-6 ${
                    isLiked ? 'fill-rose-500 text-rose-500' : 'text-white'
                  }`}
                />
              </div>
              <span className="text-xs font-semibold font-mono-num drop-shadow-sm">
                {formatCount(activeReel.likesCount + (isLiked ? 1 : 0))}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenComments(activeReel.postId)}
              aria-label="Open reel comments"
              className="flex flex-col items-center gap-1"
            >
              <div className="w-11 h-11 rounded-full bg-black/25 hover:bg-black/45 backdrop-blur-sm flex items-center justify-center transition-colors">
                <MessageCircle className="w-6 h-6 text-white" />
              </div>
              <span className="text-xs font-semibold font-mono-num drop-shadow-sm">
                {formatCount(activeReel.commentsCount)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => linkedPost && onSharePost(linkedPost)}
              aria-label="Share reel"
              className="flex flex-col items-center gap-1"
            >
              <div className="w-11 h-11 rounded-full bg-black/25 hover:bg-black/45 backdrop-blur-sm flex items-center justify-center transition-colors">
                <Send className="w-5 h-5 text-white" />
              </div>
              <span className="text-xs font-semibold font-mono-num drop-shadow-sm">
                {formatCount(activeReel.sharesCount)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => linkedPost && onToggleSave(linkedPost)}
              aria-label="Save reel"
              className="w-11 h-11 rounded-full bg-black/25 hover:bg-black/45 backdrop-blur-sm flex items-center justify-center transition-colors"
            >
              <Bookmark
                className={`w-5 h-5 ${
                  isSaved ? 'fill-white text-white' : 'text-white'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play' : 'Pause'}
              className="w-8 h-8 rounded-md overflow-hidden border-2 border-white/80 mt-1"
            >
              <SafeImage
                src={activeReel.avatarUrl}
                alt="Audio cover"
                className="w-full h-full object-cover"
              />
            </button>
          </div>
        </div>

        {/* Desktop Up / Down Reel Switcher */}
        <div className="hidden sm:flex flex-col gap-3">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous reel"
            className="w-11 h-11 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900 flex items-center justify-center transition-colors shadow-sm"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Play reel' : 'Pause reel'}
            className="w-11 h-11 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900 flex items-center justify-center transition-colors shadow-sm"
          >
            {paused ? <Play className="w-4 h-4 ml-0.5" /> : <Pause className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next reel"
            className="w-11 h-11 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900 flex items-center justify-center transition-colors shadow-sm"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
