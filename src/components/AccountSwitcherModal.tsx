import React, { useEffect, useState } from 'react';
import { Check, LogIn, LogOut, Plus, UserPlus, X } from 'lucide-react';
import type { CreatorProfile } from '../types';
import {
  ACCOUNT_AVATAR_OPTIONS,
  type ActiveSession,
  type LocalAccountRecord,
  type SavedGoogleAccount,
} from '../lib/accountsStore';
import { LIMITS } from '../lib/imageUtils';
import { SafeImage } from './SafeImage';

interface AccountSwitcherModalProps {
  activeSession: ActiveSession;
  activeGoogleProfile: CreatorProfile | null;
  savedGoogleAccounts: SavedGoogleAccount[];
  localAccounts: LocalAccountRecord[];
  authLoading: boolean;
  onClose: () => void;
  onSwitchToGoogle: () => void;
  onAddGoogleAccount: () => void;
  onSwitchToLocal: (accountId: string) => void;
  onCreateLocalAccount: (payload: {
    displayName: string;
    username: string;
    bio: string;
    avatarUrl: string;
  }) => void;
  onGoToLoginPage: () => void;
}

export const AccountSwitcherModal: React.FC<AccountSwitcherModalProps> = ({
  activeSession,
  activeGoogleProfile,
  savedGoogleAccounts,
  localAccounts,
  authLoading,
  onClose,
  onSwitchToGoogle,
  onAddGoogleAccount,
  onSwitchToLocal,
  onCreateLocalAccount,
  onGoToLoginPage,
}) => {
  const [creating, setCreating] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string>(ACCOUNT_AVATAR_OPTIONS[2].url);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const normalizeHandle = (raw: string) =>
    raw
      .toLowerCase()
      .replace(/[^a-z0-9_.]/g, '')
      .slice(0, LIMITS.usernameMax);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim().slice(0, LIMITS.displayNameMax);
    const cleanHandle = normalizeHandle(username || cleanName.replace(/\s+/g, '.'));
    if (!cleanName) {
      setError('Enter a display name.');
      return;
    }
    if (cleanHandle.length < 3) {
      setError('Username must be at least 3 characters.');
      return;
    }
    if (
      localAccounts.some((acc) => acc.profile.username.toLowerCase() === cleanHandle)
    ) {
      setError(`@${cleanHandle} already exists.`);
      return;
    }
    setError(null);
    onCreateLocalAccount({
      displayName: cleanName,
      username: cleanHandle,
      bio: bio.trim().slice(0, LIMITS.bioMax) || 'Visual diary & everyday frames.',
      avatarUrl,
    });
    onClose();
  };

  const otherSavedGoogle = savedGoogleAccounts.filter(
    (g) => g.uid !== activeGoogleProfile?.uid
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Switch accounts"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <span className="w-8" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-zinc-950 dark:text-white">
            {creating ? 'Create new account' : 'Switch accounts'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account switcher"
            className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {creating ? (
          <form onSubmit={handleCreate} className="p-5 space-y-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {ACCOUNT_AVATAR_OPTIONS.map((opt) => {
                const selected = avatarUrl === opt.url;
                return (
                  <button
                    key={opt.url}
                    type="button"
                    onClick={() => setAvatarUrl(opt.url)}
                    aria-label={opt.label}
                    className={`shrink-0 p-0.5 rounded-full border-2 transition-colors ${
                      selected
                        ? 'border-[#0095F6]'
                        : 'border-transparent hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <SafeImage
                      src={opt.url}
                      alt={opt.label}
                      className="w-11 h-11 rounded-full object-cover"
                    />
                  </button>
                );
              })}
            </div>

            <div className="space-y-3">
              <input
                type="text"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (!username) {
                    setUsername(normalizeHandle(e.target.value.replace(/\s+/g, '.')));
                  }
                }}
                maxLength={LIMITS.displayNameMax}
                placeholder="Display name (e.g. Samira Vance)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#0095F6]"
              />
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-zinc-400">
                  @
                </span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(normalizeHandle(e.target.value))}
                  maxLength={LIMITS.usernameMax}
                  placeholder="username"
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#0095F6]"
                />
              </div>
              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={LIMITS.bioMax}
                placeholder="Short bio (optional)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#0095F6]"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setError(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white whitespace-nowrap"
              >
                Back
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0095F6] hover:bg-[#1877F2] text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Create &amp; switch
              </button>
            </div>
          </form>
        ) : (
          <div>
            {/* Account Rows */}
            <div className="max-h-[300px] overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-900">
              {/* Signed-In Google Account */}
              {activeGoogleProfile && (
                <button
                  type="button"
                  onClick={() => {
                    onSwitchToGoogle();
                    onClose();
                  }}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-zinc-50 dark:hover:bg-zinc-900/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <SafeImage
                      src={activeGoogleProfile.avatarUrl}
                      alt={activeGoogleProfile.displayName}
                      className="w-11 h-11 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                        {activeGoogleProfile.username}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                        {activeGoogleProfile.displayName} · Google Cloud Sync
                      </p>
                    </div>
                  </div>
                  {activeSession.type === 'google' && (
                    <span className="w-6 h-6 rounded-full bg-[#0095F6] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                    </span>
                  )}
                </button>
              )}

              {/* Other Previously Used Google Accounts */}
              {otherSavedGoogle.map((gAcc) => (
                <button
                  key={gAcc.uid}
                  type="button"
                  disabled={authLoading}
                  onClick={() => {
                    onAddGoogleAccount();
                    onClose();
                  }}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-zinc-50 dark:hover:bg-zinc-900/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <SafeImage
                      src={gAcc.avatarUrl}
                      alt={gAcc.displayName}
                      className="w-11 h-11 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                        {gAcc.username}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                        {gAcc.displayName} · Sign in with Google
                      </p>
                    </div>
                  </div>
                  <LogIn className="w-4 h-4 text-zinc-400 shrink-0" />
                </button>
              ))}

              {/* Local User Accounts */}
              {localAccounts.map((acc) => {
                const isActive =
                  activeSession.type === 'local' && activeSession.accountId === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      onSwitchToLocal(acc.id);
                      onClose();
                    }}
                    className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-zinc-50 dark:hover:bg-zinc-900/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SafeImage
                        src={acc.profile.avatarUrl}
                        alt={acc.profile.displayName}
                        className="w-11 h-11 rounded-full object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                          {acc.profile.username}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                          {acc.profile.displayName} · Local account
                        </p>
                      </div>
                    </div>
                    {isActive && (
                      <span className="w-6 h-6 rounded-full bg-[#0095F6] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Footer Account Actions */}
            <div className="border-t border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-900 text-sm">
              <button
                type="button"
                disabled={authLoading}
                onClick={() => {
                  onAddGoogleAccount();
                  onClose();
                }}
                className="w-full px-5 py-3 flex items-center justify-center gap-2 font-semibold text-[#0095F6] hover:bg-zinc-50 dark:hover:bg-zinc-900/60 transition-colors disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {activeGoogleProfile ? 'Add another Google account' : 'Log in with Google'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setCreating(true)}
                className="w-full px-5 py-3 flex items-center justify-center gap-2 font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-900/60 transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                <span>Create new local account</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToLoginPage();
                }}
                className="w-full px-5 py-3 flex items-center justify-center gap-2 font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50/70 dark:hover:bg-rose-950/30 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Log out to login page</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
