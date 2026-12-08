import React, { useState } from 'react';
import { Check, Moon, Sun, Trash2, UserPlus } from 'lucide-react';
import type { CreatorProfile } from '../types';
import { ASSETS } from '../data/curatedData';
import {
  ACCOUNT_AVATAR_OPTIONS,
  type LocalAccountRecord,
  type SavedGoogleAccount,
} from '../lib/accountsStore';
import { LIMITS } from '../lib/imageUtils';
import { SafeImage } from './SafeImage';

interface LoginPageProps {
  darkMode: boolean;
  authLoading: boolean;
  activeGoogleProfile: CreatorProfile | null;
  savedGoogleAccounts: SavedGoogleAccount[];
  localAccounts: LocalAccountRecord[];
  onToggleDarkMode: () => void;
  onContinueWithGoogle: () => void;
  onResumeGoogleSession: () => void;
  onSelectLocalAccount: (accountId: string) => void;
  onCreateLocalAccount: (payload: {
    displayName: string;
    username: string;
    bio: string;
    avatarUrl: string;
  }) => void;
  onDeleteLocalAccount: (accountId: string) => void;
}

const GoogleIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45c-.28 1.48-1.12 2.74-2.38 3.58v2.98h3.85c2.25-2.07 3.57-5.13 3.57-8.59z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.85-2.98c-1.07.72-2.45 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.28v3.08C3.25 21.29 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.25 14.29c-.24-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.63H1.28C.47 8.24 0 10.07 0 12s.47 3.76 1.28 5.37l3.97-3.08z"
    />
    <path
      fill="#EA4335"
      d="M12 4.74c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.71 1.28 6.63l3.97 3.08C6.2 6.86 8.86 4.74 12 4.74z"
    />
  </svg>
);

export const LoginPage: React.FC<LoginPageProps> = ({
  darkMode,
  authLoading,
  activeGoogleProfile,
  savedGoogleAccounts,
  localAccounts,
  onToggleDarkMode,
  onContinueWithGoogle,
  onResumeGoogleSession,
  onSelectLocalAccount,
  onCreateLocalAccount,
  onDeleteLocalAccount,
}) => {
  const [mode, setMode] = useState<'login' | 'create'>('login');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string>(ACCOUNT_AVATAR_OPTIONS[0].url);
  const [error, setError] = useState<string | null>(null);

  const normalizeHandle = (raw: string) =>
    raw
      .toLowerCase()
      .replace(/[^a-z0-9_.]/g, '')
      .slice(0, LIMITS.usernameMax);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim().slice(0, LIMITS.displayNameMax);
    const cleanHandle = normalizeHandle(username || cleanName.replace(/\s+/g, '.'));

    if (!cleanName) {
      setError('Enter a display name for your account.');
      return;
    }
    if (cleanHandle.length < 3) {
      setError('Username must be at least 3 characters (letters, numbers, . or _).');
      return;
    }
    const taken = localAccounts.some(
      (acc) => acc.profile.username.toLowerCase() === cleanHandle
    );
    if (taken) {
      setError(`@${cleanHandle} is already in your account list. Choose another username.`);
      return;
    }

    setError(null);
    onCreateLocalAccount({
      displayName: cleanName,
      username: cleanHandle,
      bio: bio.trim().slice(0, LIMITS.bioMax) || 'Everyday frames & visual notes.',
      avatarUrl,
    });
  };

  // Deduplicate saved Google accounts excluding the currently authenticated one
  const otherSavedGoogle = savedGoogleAccounts.filter(
    (g) => g.uid !== activeGoogleProfile?.uid
  );

  return (
    <div className="min-h-screen bg-white dark:bg-[#050505] text-zinc-950 dark:text-zinc-100 flex flex-col transition-colors">
      {/* Minimal Top Utility Bar */}
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8">
        <span className="font-display italic font-bold text-2xl tracking-tight text-zinc-950 dark:text-white whitespace-nowrap shrink-0">
          Lumagram
        </span>

        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          <span>{darkMode ? 'Light mode' : 'Dark mode'}</span>
        </button>
      </header>

      {/* Main Balanced Two-Column Editorial Split */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-6 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        {/* Left Column: Curated Photography Collage */}
        <section
          aria-label="Featured community photography"
          className="hidden lg:flex lg:col-span-7 flex-col justify-between gap-5"
        >
          <div className="space-y-2.5 max-w-xl">
            <h1 className="font-display text-4xl xl:text-[42px] font-bold tracking-tight leading-[1.12] text-zinc-950 dark:text-white text-balance">
              Share moments, follow creators, and switch accounts effortlessly.
            </h1>
            <p className="text-[15px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Sign in with Google for Cloud Firestore sync across devices, or create and switch between multiple user accounts anytime.
            </p>
          </div>

          <div className="grid grid-cols-12 gap-3 flex-1 min-h-[400px]">
            <div className="col-span-7 rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80">
              <SafeImage
                src={ASSETS.kyoto}
                alt="Kyoto morning street photograph"
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="col-span-5 grid grid-rows-2 gap-3">
              <div className="rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80">
                <SafeImage
                  src={ASSETS.nycStreet}
                  alt="New York golden hour street style"
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80">
                <SafeImage
                  src={ASSETS.coastal}
                  alt="Coastal cliff sunset"
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
            <span>Stories &amp; Reels</span>
            <span aria-hidden="true">·</span>
            <span>Live Community Feed</span>
            <span aria-hidden="true">·</span>
            <span>7-Day D3 Insights</span>
            <span aria-hidden="true">·</span>
            <span>Multi-Account Switcher</span>
          </div>
        </section>

        {/* Right Column: Login & Multi-Account Card */}
        <section className="lg:col-span-5 flex flex-col justify-center">
          <div className="w-full max-w-md mx-auto lg:max-w-none rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 sm:p-8 space-y-6">
            <div className="text-center space-y-1.5">
              <p className="font-display italic font-bold text-3xl tracking-tight text-zinc-950 dark:text-white">
                Lumagram
              </p>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                {mode === 'login'
                  ? 'Log in to your account or choose a profile'
                  : 'Create a new user account to switch between profiles'}
              </p>
            </div>

            {/* Clean Segmented Switch: Log in | Create account */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('create');
                  setError(null);
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  mode === 'create'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                Create account
              </button>
            </div>

            {mode === 'login' ? (
              <div className="space-y-5">
                {/* Primary Google Sign-In CTA */}
                <button
                  type="button"
                  onClick={onContinueWithGoogle}
                  disabled={authLoading}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0095F6] hover:bg-[#1877F2] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2.5 disabled:opacity-50 whitespace-nowrap"
                >
                  <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center shrink-0">
                    <GoogleIcon />
                  </span>
                  <span>
                    {authLoading
                      ? 'Opening Google sign-in...'
                      : activeGoogleProfile
                        ? 'Sign in with another Google account'
                        : 'Continue with Google'}
                  </span>
                </button>

                {/* Divider */}
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
                  <span className="text-xs text-zinc-400 dark:text-zinc-500">
                    Saved accounts
                  </span>
                  <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
                </div>

                {/* Multi-Account List */}
                <div className="divide-y divide-zinc-100 dark:divide-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden max-h-[280px] overflow-y-auto">
                  {/* Active Google Account (instant resume) */}
                  {activeGoogleProfile && (
                    <div className="px-3.5 py-3 flex items-center justify-between gap-3 bg-zinc-50/70 dark:bg-zinc-900/50">
                      <div className="flex items-center gap-3 min-w-0">
                        <SafeImage
                          src={activeGoogleProfile.avatarUrl}
                          alt={activeGoogleProfile.displayName}
                          className="w-10 h-10 rounded-full object-cover shrink-0"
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
                      <button
                        type="button"
                        onClick={onResumeGoogleSession}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0095F6] hover:bg-[#1877F2] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        Continue
                      </button>
                    </div>
                  )}

                  {/* Previously Signed-In Google Accounts */}
                  {otherSavedGoogle.map((gAcc) => (
                    <div
                      key={gAcc.uid}
                      className="px-3.5 py-3 flex items-center justify-between gap-3 bg-white dark:bg-zinc-950"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <SafeImage
                          src={gAcc.avatarUrl}
                          alt={gAcc.displayName}
                          className="w-10 h-10 rounded-full object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                            {gAcc.username}
                          </p>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                            {gAcc.displayName} · Google account
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onContinueWithGoogle}
                        disabled={authLoading}
                        className="px-3.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        Log in
                      </button>
                    </div>
                  ))}

                  {/* Local Workspace Accounts */}
                  {localAccounts.map((acc) => (
                    <div
                      key={acc.id}
                      className="px-3.5 py-3 flex items-center justify-between gap-3 bg-white dark:bg-zinc-950 hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <SafeImage
                          src={acc.profile.avatarUrl}
                          alt={acc.profile.displayName}
                          className="w-10 h-10 rounded-full object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                            {acc.profile.username}
                          </p>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                            {acc.profile.displayName} · {acc.followedIds.length} following
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!acc.isStarter && (
                          <button
                            type="button"
                            onClick={() => onDeleteLocalAccount(acc.id)}
                            aria-label={`Remove ${acc.profile.username}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-rose-500 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectLocalAccount(acc.id)}
                          className="px-3.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                        >
                          Log in
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMode('create');
                    setError(null);
                  }}
                  className="w-full py-2 px-4 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Create another user account</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreateSubmit} className="space-y-4">
                {/* Avatar Selector */}
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Choose profile photo
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {ACCOUNT_AVATAR_OPTIONS.map((opt) => {
                      const selected = avatarUrl === opt.url;
                      return (
                        <button
                          key={opt.url}
                          type="button"
                          onClick={() => setAvatarUrl(opt.url)}
                          aria-label={opt.label}
                          className={`relative p-1 rounded-xl border transition-all flex items-center justify-center ${
                            selected
                              ? 'border-[#0095F6] bg-[#0095F6]/5'
                              : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600'
                          }`}
                        >
                          <SafeImage
                            src={opt.url}
                            alt={opt.label}
                            className="w-12 h-12 rounded-full object-cover"
                          />
                          {selected && (
                            <span className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-[#0095F6] text-white flex items-center justify-center">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="create-display-name"
                    className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
                  >
                    Full name
                  </label>
                  <input
                    id="create-display-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => {
                      setDisplayName(e.target.value);
                      if (!username) {
                        setUsername(normalizeHandle(e.target.value.replace(/\s+/g, '.')));
                      }
                    }}
                    maxLength={LIMITS.displayNameMax}
                    placeholder="Jordan Lee"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#0095F6]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="create-username"
                    className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-zinc-400">
                      @
                    </span>
                    <input
                      id="create-username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(normalizeHandle(e.target.value))}
                      maxLength={LIMITS.usernameMax}
                      placeholder="jordan.frames"
                      className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#0095F6]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="create-bio"
                    className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
                  >
                    Bio (optional)
                  </label>
                  <input
                    id="create-bio"
                    type="text"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    maxLength={LIMITS.bioMax}
                    placeholder="Street photography & weekend travel."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#0095F6]"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0095F6] hover:bg-[#1877F2] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Create &amp; log in
                </button>
              </form>
            )}
          </div>
        </section>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-6 py-5 text-center text-xs text-zinc-400 dark:text-zinc-500">
        About · Help · Privacy · Terms · Locations · © 2026 Lumagram
      </footer>
    </div>
  );
};
