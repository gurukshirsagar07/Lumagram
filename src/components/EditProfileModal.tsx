import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { CreatorProfile } from '../types';
import { isValidUsernameFormat, LIMITS } from '../lib/imageUtils';
import { SafeImage } from './SafeImage';

interface EditProfileModalProps {
  profile: CreatorProfile;
  onClose: () => void;
  onSave: (updates: {
    username: string;
    displayName: string;
    bio: string;
    website: string;
  }) => Promise<void>;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  profile,
  onClose,
  onSave,
}) => {
  const [username, setUsername] = useState(profile.username);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio);
  const [website, setWebsite] = useState(profile.website);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedUsername = username.trim().toLowerCase();
    const trimmedName = displayName.trim();

    if (!isValidUsernameFormat(normalizedUsername)) {
      setError('Username must be 3–30 characters using lowercase letters, numbers, dots, or underscores.');
      return;
    }
    if (!trimmedName) {
      setError('Display name is required.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave({
        username: normalizedUsername,
        displayName: trimmedName.slice(0, LIMITS.displayNameMax),
        bio: bio.trim().slice(0, LIMITS.bioMax),
        website: website.trim().slice(0, LIMITS.websiteMax),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit profile"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-2xl"
      >
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-950 dark:text-white">
            Edit Profile
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="flex items-center gap-3.5 pb-1">
            <SafeImage
              src={profile.avatarUrl}
              alt={profile.displayName}
              className="w-14 h-14 rounded-full object-cover border border-zinc-200 dark:border-zinc-800"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                {profile.displayName}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                @{profile.username}
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-username"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Username
            </label>
            <input
              id="edit-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={LIMITS.usernameMax}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3.5 py-2 text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label
              htmlFor="edit-display-name"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Display Name
            </label>
            <input
              id="edit-display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={LIMITS.displayNameMax}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3.5 py-2 text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="edit-bio"
                className="text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                Bio
              </label>
              <span className="text-[11px] font-mono-num text-zinc-400">
                {bio.length}/{LIMITS.bioMax}
              </span>
            </div>
            <textarea
              id="edit-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={LIMITS.bioMax}
              placeholder="Tell people what you photograph..."
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3.5 py-2 text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-500 resize-none"
            />
          </div>

          <div>
            <label
              htmlFor="edit-website"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Website
            </label>
            <input
              id="edit-website"
              type="text"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              maxLength={LIMITS.websiteMax}
              placeholder="yourportfolio.com"
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3.5 py-2 text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-500"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-sm font-semibold hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
