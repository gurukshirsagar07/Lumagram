import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, Pause, Play, Send, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { StoryGroup } from '../types';
import { SafeImage } from './SafeImage';
import { VerifiedBadge } from './VerifiedBadge';
import { FollowButton } from './FollowButton';

interface StoryViewerProps {
  stories: StoryGroup[];
  initialGroupIndex: number;
  followedIds: Set<string>;
  followersOfMeIds?: Set<string>;
  pendingFollowIds?: Set<string>;
  currentUserId?: string;
  onClose: () => void;
  onStorySeen: (storyId: string) => void;
  onToggleFollow: (creatorId: string, username: string) => void;
  onReplyToCreator: (creatorId: string, text: string) => void;
  onOpenProfile: (creatorId: string) => void;
}

const SLIDE_DURATION_MS = 5500;

export const StoryViewer: React.FC<StoryViewerProps> = ({
  stories,
  initialGroupIndex,
  followedIds,
  followersOfMeIds,
  pendingFollowIds,
  currentUserId,
  onClose,
  onStorySeen,
  onToggleFollow,
  onReplyToCreator,
  onOpenProfile,
}) => {
  const [groupIndex, setGroupIndex] = useState(initialGroupIndex);
  const [slideIndex, setSlideIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [likedSlideIds, setLikedSlideIds] = useState<Set<string>>(new Set());
  const [replyText, setReplyText] = useState('');
  const [replySentFeedback, setReplySentFeedback] = useState(false);

  const activeGroup = stories[groupIndex];
  const activeSlide = activeGroup?.slides[slideIndex];

  useEffect(() => {
    if (activeGroup) {
      onStorySeen(activeGroup.id);
    }
  }, [activeGroup, onStorySeen]);

  const goNext = () => {
    if (!activeGroup) return;
    if (slideIndex < activeGroup.slides.length - 1) {
      setSlideIndex((prev) => prev + 1);
      setProgress(0);
    } else if (groupIndex < stories.length - 1) {
      setGroupIndex((prev) => prev + 1);
      setSlideIndex(0);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const goPrev = () => {
    if (slideIndex > 0) {
      setSlideIndex((prev) => prev - 1);
      setProgress(0);
    } else if (groupIndex > 0) {
      const prevGroup = stories[groupIndex - 1];
      setGroupIndex((prev) => prev - 1);
      setSlideIndex(Math.max(0, prevGroup.slides.length - 1));
      setProgress(0);
    } else {
      setProgress(0);
    }
  };

  useEffect(() => {
    if (paused || !activeSlide) return;
    const stepMs = 50;
    const increment = (stepMs / SLIDE_DURATION_MS) * 100;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + increment >= 100) {
          goNext();
          return 0;
        }
        return prev + increment;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === ' ' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  if (!activeGroup || !activeSlide) return null;

  const isSlideLiked = likedSlideIds.has(activeSlide.id);

  const handleToggleLike = () => {
    setLikedSlideIds((prev) => {
      const next = new Set(prev);
      if (next.has(activeSlide.id)) next.delete(activeSlide.id);
      else next.add(activeSlide.id);
      return next;
    });
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed) return;
    onReplyToCreator(activeGroup.creatorId, `Replied to story: "${trimmed}"`);
    setReplyText('');
    setReplySentFeedback(true);
    window.setTimeout(() => setReplySentFeedback(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/95 backdrop-blur-md flex items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${activeGroup.username} story`}
    >
      {/* Close button */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close story viewer"
        className="fixed top-4 right-4 z-50 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Desktop Previous Arrow */}
      <button
        type="button"
        onClick={goPrev}
        aria-label="Previous story"
        className="hidden sm:flex mr-5 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white items-center justify-center transition-colors shrink-0"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      {/* Story Card Frame */}
      <div className="relative w-full h-full sm:w-[410px] sm:h-[730px] sm:max-h-[90vh] sm:rounded-2xl overflow-hidden bg-zinc-900 shadow-2xl flex flex-col">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSlide.id}
            initial={{ opacity: 0.4, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.4 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0"
          >
            <SafeImage
              src={activeSlide.imageUrl}
              alt={activeSlide.caption}
              loading="eager"
              className="w-full h-full object-cover"
            />
          </motion.div>
        </AnimatePresence>

        {/* Measured top & bottom contrast scrims */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/75 via-black/35 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />

        {/* Tap zones */}
        <div className="absolute inset-0 flex z-10">
          <button
            type="button"
            aria-label="Previous slide"
            onClick={goPrev}
            className="w-1/3 h-full cursor-pointer focus:outline-none"
          />
          <button
            type="button"
            aria-label={paused ? 'Resume story' : 'Pause story'}
            onClick={() => setPaused((p) => !p)}
            className="w-1/3 h-full cursor-pointer focus:outline-none"
          />
          <button
            type="button"
            aria-label="Next slide"
            onClick={goNext}
            className="w-1/3 h-full cursor-pointer focus:outline-none"
          />
        </div>

        {/* Top Progress Bars + Author Header */}
        <div className="relative z-20 p-3.5 pt-4">
          <div className="flex gap-1.5 mb-3">
            {activeGroup.slides.map((slide, idx) => (
              <div
                key={slide.id}
                className="flex-1 h-0.5 bg-white/30 rounded-full overflow-hidden"
              >
                <div
                  className="h-full bg-white transition-all duration-75"
                  style={{
                    width:
                      idx < slideIndex
                        ? '100%'
                        : idx === slideIndex
                          ? `${progress}%`
                          : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenProfile(activeGroup.creatorId);
              }}
              className="flex items-center gap-2.5 text-left group min-w-0"
            >
              <SafeImage
                src={activeGroup.avatarUrl}
                alt={activeGroup.displayName}
                className="w-9 h-9 rounded-full object-cover ring-1 ring-white/40 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-white text-sm font-semibold leading-tight group-hover:underline">
                  <span className="truncate">{activeGroup.username}</span>
                  {activeGroup.isVerified && <VerifiedBadge />}
                  <span className="text-white/70 font-normal text-xs ml-0.5 shrink-0">
                    {activeSlide.timestampLabel}
                  </span>
                </div>
                <p className="text-xs text-white/80 truncate">{activeSlide.location}</p>
              </div>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              {activeGroup.creatorId !== currentUserId && (
                <FollowButton
                  variant="story"
                  isFollowing={followedIds.has(activeGroup.creatorId)}
                  isFollowedBy={followersOfMeIds?.has(activeGroup.creatorId)}
                  isPending={pendingFollowIds?.has(activeGroup.creatorId)}
                  username={activeGroup.username}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFollow(activeGroup.creatorId, activeGroup.username);
                  }}
                />
              )}
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Play story' : 'Pause story'}
                className="w-9 h-9 rounded-full bg-black/25 hover:bg-black/45 text-white flex items-center justify-center transition-colors"
              >
                {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Caption + Reply Bar */}
        <div className="relative z-20 mt-auto p-4 space-y-3">
          <p className="text-sm text-white/95 leading-relaxed drop-shadow-sm">
            {activeSlide.caption}
          </p>

          {replySentFeedback && (
            <p className="text-xs font-medium text-emerald-300">
              Sent reply to {activeGroup.username}
            </p>
          )}

          <form onSubmit={handleSendReply} className="flex items-center gap-2.5">
            <input
              type="text"
              value={replyText}
              onFocus={() => setPaused(true)}
              onBlur={() => setPaused(false)}
              onChange={(e) => setReplyText(e.target.value)}
              maxLength={300}
              placeholder={`Reply to ${activeGroup.username}...`}
              className="flex-1 bg-white/10 backdrop-blur-md border border-white/25 rounded-full px-4 py-2.5 text-sm text-white placeholder:text-white/65 focus:outline-none focus:border-white/70"
            />
            <button
              type="button"
              onClick={handleToggleLike}
              aria-label="Like story"
              className="w-10 h-10 rounded-full flex items-center justify-center text-white hover:bg-white/10 transition-colors shrink-0"
            >
              <Heart
                className={`w-5 h-5 transition-transform ${
                  isSlideLiked ? 'fill-rose-500 text-rose-500 scale-110' : 'text-white'
                }`}
              />
            </button>
            <button
              type="submit"
              disabled={!replyText.trim()}
              aria-label="Send story reply"
              className="w-10 h-10 rounded-full flex items-center justify-center text-white hover:bg-white/10 disabled:opacity-40 transition-colors shrink-0"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>

      {/* Desktop Next Arrow */}
      <button
        type="button"
        onClick={goNext}
        aria-label="Next story"
        className="hidden sm:flex ml-5 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white items-center justify-center transition-colors shrink-0"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
};
