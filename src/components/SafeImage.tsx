import React, { useState } from 'react';
import { Camera } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  loading?: 'lazy' | 'eager';
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
  loading = 'lazy',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-zinc-100 via-zinc-200/70 to-zinc-100 dark:from-zinc-900 dark:via-zinc-800/80 dark:to-zinc-950 text-zinc-400 dark:text-zinc-500 ${className}`}
      >
        <Camera className="w-6 h-6 opacity-70" />
        {fallbackLabel && (
          <span className="mt-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 px-2 truncate max-w-full">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
