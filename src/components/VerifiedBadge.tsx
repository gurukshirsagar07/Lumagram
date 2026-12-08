import React from 'react';

interface VerifiedBadgeProps {
  className?: string;
}

export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    aria-label="Verified account"
    className={`inline-block shrink-0 text-[#0095F6] ${className}`}
    fill="currentColor"
  >
    <path d="M12 2.25l2.12 1.66 2.66-.34 1.04 2.47 2.47 1.04-.34 2.66L21.75 12l-1.8 2.26.34 2.66-2.47 1.04-1.04 2.47-2.66-.34L12 21.75l-2.12-1.66-2.66.34-1.04-2.47-2.47-1.04.34-2.66L2.25 12l1.8-2.26-.34-2.66 2.47-1.04 1.04-2.47 2.66.34L12 2.25zm-1.18 13.06l5.02-5.02-1.24-1.24-3.78 3.78-1.65-1.65-1.24 1.24 2.89 2.89z" />
  </svg>
);
