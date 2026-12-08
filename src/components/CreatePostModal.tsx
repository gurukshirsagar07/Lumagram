import React, { useRef, useState } from 'react';
import { ImagePlus, MapPin, SlidersHorizontal, Upload, X } from 'lucide-react';
import type { AspectRatioOption, FilterName } from '../types';
import { FILTER_PRESETS, getFilterClass, STUDIO_SAMPLE_PHOTOS } from '../data/curatedData';
import { compressImageFile, LIMITS } from '../lib/imageUtils';
import { SafeImage } from './SafeImage';

interface CreatePostModalProps {
  isAuthenticated: boolean;
  onRequestSignIn: () => void;
  onClose: () => void;
  onPublish: (payload: {
    imageUrl: string;
    aspectRatio: AspectRatioOption;
    filterName: FilterName;
    caption: string;
    location: string;
  }) => Promise<void>;
}

export const CreatePostModal: React.FC<CreatePostModalProps> = ({
  isAuthenticated,
  onRequestSignIn,
  onClose,
  onPublish,
}) => {
  const [imageUrl, setImageUrl] = useState<string>(STUDIO_SAMPLE_PHOTOS[0].url);
  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>('3:4');
  const [filterName, setFilterName] = useState<FilterName>('Original');
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState(STUDIO_SAMPLE_PHOTOS[0].defaultLocation);
  const [compressing, setCompressing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a JPEG, PNG, or WebP photograph.');
      return;
    }
    setErrorMsg('');
    setCompressing(true);
    try {
      const compressed = await compressImageFile(file);
      setImageUrl(compressed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load image.');
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequestSignIn();
      return;
    }
    if (!imageUrl) {
      setErrorMsg('Choose or upload a photograph before sharing.');
      return;
    }
    setPublishing(true);
    setErrorMsg('');
    try {
      await onPublish({
        imageUrl,
        aspectRatio,
        filterName,
        caption: caption.trim().slice(0, LIMITS.captionMax),
        location: location.trim().slice(0, LIMITS.locationMax),
      });
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not publish post. Please try again.'
      );
    } finally {
      setPublishing(false);
    }
  };

  const previewAspectClass =
    aspectRatio === '3:4'
      ? 'aspect-[3/4] max-h-[420px]'
      : aspectRatio === '4:3'
        ? 'aspect-[4/3] max-h-[380px]'
        : 'aspect-square max-h-[400px]';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Create new post"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden flex flex-col shadow-2xl"
      >
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-950 dark:text-white">
            Create new post
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Two-Column Studio Workspace */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12"
        >
          {/* Left: Live Photograph Preview & Upload Controls */}
          <div className="lg:col-span-7 bg-zinc-50 dark:bg-zinc-900/60 p-5 flex flex-col items-center justify-between gap-4 border-b lg:border-b-0 lg:border-r border-zinc-200 dark:border-zinc-800">
            <div className="w-full flex items-center justify-between gap-3">
              {/* Aspect Ratio Segmented Control */}
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-800/90">
                {(['1:1', '3:4', '4:3'] as AspectRatioOption[]).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setAspectRatio(ratio)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      aspectRatio === ratio
                        ? 'bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white shadow-sm'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>

              {/* Upload From Computer */}
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={compressing}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {compressing ? 'Processing...' : 'Upload photo'}
                </button>
              </div>
            </div>

            {/* Active Framed Preview */}
            <div className="w-full flex items-center justify-center py-2">
              <div
                className={`w-full ${previewAspectClass} mx-auto rounded-xl overflow-hidden bg-zinc-200 dark:bg-zinc-800 shadow-sm`}
              >
                <SafeImage
                  src={imageUrl}
                  alt="Post preview"
                  loading="eager"
                  className={`w-full h-full object-cover transition-all duration-150 ${getFilterClass(
                    filterName
                  )}`}
                />
              </div>
            </div>

            {/* Studio Sample Picker */}
            <div className="w-full">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2 flex items-center gap-1.5">
                <ImagePlus className="w-3.5 h-3.5" />
                Or choose from the editorial camera roll
              </p>
              <div className="grid grid-cols-6 gap-2">
                {STUDIO_SAMPLE_PHOTOS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      setImageUrl(sample.url);
                      if (!location.trim()) setLocation(sample.defaultLocation);
                    }}
                    title={sample.label}
                    className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                      imageUrl === sample.url
                        ? 'border-rose-500 scale-[0.98]'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={sample.url}
                      alt={sample.label}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Film Filters, Caption & Publish */}
          <div className="lg:col-span-5 p-5 flex flex-col justify-between gap-5">
            <div className="space-y-5">
              {/* Film Filters */}
              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2.5 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Film Filter
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-4 lg:grid-cols-3 gap-2">
                  {FILTER_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => setFilterName(preset.name)}
                      className={`group flex flex-col items-center gap-1 p-1 rounded-lg border transition-colors ${
                        filterName === preset.name
                          ? 'border-zinc-950 dark:border-white bg-zinc-50 dark:bg-zinc-900'
                          : 'border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-900/60'
                      }`}
                    >
                      <div className="w-full aspect-square rounded-md overflow-hidden bg-zinc-200 dark:bg-zinc-800">
                        <SafeImage
                          src={imageUrl}
                          alt={preset.label}
                          className={`w-full h-full object-cover ${preset.className}`}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                        {preset.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Caption */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="post-caption"
                    className="text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    Caption
                  </label>
                  <span className="text-[11px] font-mono-num text-zinc-400">
                    {caption.length}/{LIMITS.captionMax}
                  </span>
                </div>
                <textarea
                  id="post-caption"
                  rows={4}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  maxLength={LIMITS.captionMax}
                  placeholder="Write a story behind this frame... Add #hashtags to index in Explore."
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-500 resize-none"
                />
              </div>

              {/* Location */}
              <div>
                <label
                  htmlFor="post-location"
                  className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1.5"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Location
                </label>
                <input
                  id="post-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  maxLength={LIMITS.locationMax}
                  placeholder="City, neighborhood, or landmark"
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3.5 py-2 text-sm text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-500"
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {errorMsg}
                </p>
              )}
            </div>

            {/* Publish Action */}
            <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
              {!isAuthenticated && (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Sign in with Google to publish posts to the live feed.
                </p>
              )}
              <button
                type="submit"
                disabled={publishing || compressing}
                className="w-full py-2.5 px-4 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap"
              >
                {!isAuthenticated
                  ? 'Sign in with Google to Share'
                  : publishing
                    ? 'Sharing photograph...'
                    : 'Share Post'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
