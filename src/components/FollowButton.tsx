import React from 'react';
import { Check, ChevronDown, UserPlus } from 'lucide-react';

export type FollowButtonVariant = 'post' | 'profile' | 'story' | 'compact';

interface FollowButtonProps {
  isFollowing: boolean;
  isFollowedBy?: boolean;
  isPending?: boolean;
  variant?: FollowButtonVariant;
  username?: string;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
}

export const FollowButton: React.FC<FollowButtonProps> = ({
  isFollowing,
  isFollowedBy = false,
  isPending = false,
  variant = 'post',
  username,
  onClick,
  className = '',
}) => {
  const followLabel = isFollowedBy ? 'Follow back' : 'Follow';
  const ariaLabel = isFollowing
    ? username
      ? `Following ${username}`
      : 'Following'
    : username
      ? `${followLabel} ${username}`
      : followLabel;

  if (variant === 'post') {
    return (
      <button
        type="button"
        disabled={isPending}
        onClick={onClick}
        aria-label={ariaLabel}
        aria-pressed={isFollowing}
        className={`inline-flex items-center justify-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition-all active:scale-95 whitespace-nowrap shrink-0 disabled:opacity-50 ${
          isFollowing
            ? 'bg-zinc-100 dark:bg-zinc-800/90 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700'
            : 'bg-[#0095F6] text-white hover:bg-[#1877F2]'
        } ${className}`}
      >
        {isFollowing ? (
          <>
            <Check className="w-3.5 h-3.5 stroke-[2.4]" />
            <span>Following</span>
          </>
        ) : (
          <span>{followLabel}</span>
        )}
      </button>
    );
  }

  if (variant === 'profile') {
    return (
      <button
        type="button"
        disabled={isPending}
        onClick={onClick}
        aria-label={ariaLabel}
        aria-pressed={isFollowing}
        className={`inline-flex items-center justify-center gap-1.5 px-5 py-1.5 rounded-lg text-xs font-semibold transition-all active:scale-95 whitespace-nowrap shrink-0 disabled:opacity-50 ${
          isFollowing
            ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700'
            : 'bg-[#0095F6] text-white hover:bg-[#1877F2]'
        } ${className}`}
      >
        {isFollowing ? (
          <>
            <span>Following</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-80" />
          </>
        ) : (
          <>
            <UserPlus className="w-3.5 h-3.5" />
            <span>{followLabel}</span>
          </>
        )}
      </button>
    );
  }

  if (variant === 'story') {
    return (
      <button
        type="button"
        disabled={isPending}
        onClick={onClick}
        aria-label={ariaLabel}
        aria-pressed={isFollowing}
        className={`inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
          isFollowing
            ? 'border-white/40 bg-white/15 text-white hover:bg-white/25'
            : 'border-white bg-white/10 text-white hover:bg-white/25'
        } ${className}`}
      >
        {isFollowing ? 'Following' : followLabel}
      </button>
    );
  }

  // 'compact' variant (modals, search rows, suggested lists)
  return (
    <button
      type="button"
      disabled={isPending}
      onClick={onClick}
      aria-label={ariaLabel}
      aria-pressed={isFollowing}
      className={`inline-flex items-center justify-center gap-1 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all active:scale-95 whitespace-nowrap shrink-0 disabled:opacity-50 ${
        isFollowing
          ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700'
          : 'bg-[#0095F6] text-white hover:bg-[#1877F2]'
      } ${className}`}
    >
      {isFollowing ? 'Following' : followLabel}
    </button>
  );
};
