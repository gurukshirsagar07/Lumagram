import type { CreatorProfile, DirectMessageItem, FeedPost, PostComment } from '../types';
import { ASSETS } from '../data/curatedData';

export interface LocalAccountRecord {
  id: string;
  profile: CreatorProfile;
  likedPostIds: string[];
  savedPostIds: string[];
  followedIds: string[];
  messages: DirectMessageItem[];
  commentsByPost: Record<string, PostComment[]>;
  isStarter?: boolean;
}

export interface SavedGoogleAccount {
  uid: string;
  username: string;
  displayName: string;
  avatarUrl: string;
}

export type ActiveSession =
  | { type: 'login' }
  | { type: 'google' }
  | { type: 'local'; accountId: string };

const LOCAL_ACCOUNTS_KEY = 'lumagram-local-accounts-v1';
const LOCAL_POSTS_KEY = 'lumagram-local-posts-v1';
const SAVED_GOOGLE_KEY = 'lumagram-saved-google-accounts-v1';
const ACTIVE_SESSION_KEY = 'lumagram-active-session-v1';

export const ACCOUNT_AVATAR_OPTIONS: { label: string; url: string }[] = [
  { label: 'Studio Portrait', url: ASSETS.avatarMaya },
  { label: 'Urban Frame', url: ASSETS.avatarMarcus },
  { label: 'Warm Natural', url: ASSETS.avatarChloe },
  { label: 'Coastal Light', url: ASSETS.avatarMarina },
  { label: 'Minimalist', url: ASSETS.avatarLiam },
  { label: 'Editorial', url: ASSETS.avatarElena },
  { label: 'Gallery', url: ASSETS.avatarPriya },
  { label: 'Night Tone', url: ASSETS.avatarZara },
];

export const DEFAULT_LOCAL_ACCOUNTS: LocalAccountRecord[] = [
  {
    id: 'local_alex_rivera',
    isStarter: true,
    profile: {
      uid: 'local_alex_rivera',
      username: 'alex.studio',
      displayName: 'Alex Rivera',
      bio: 'Visual diary, coffee walks, and street photography on 35mm.',
      avatarUrl: ASSETS.avatarLiam,
      website: 'alexrivera.co',
      followersCount: 184,
      followingCount: 5,
    },
    likedPostIds: ['curated_post_1', 'curated_post_4'],
    savedPostIds: ['curated_post_2'],
    followedIds: [
      'creator_marcus_cole',
      'creator_marina_silva',
      'creator_chloe_park',
      'creator_maya_lin',
      'creator_elena_rossi',
    ],
    messages: [],
    commentsByPost: {},
  },
  {
    id: 'local_nina_patel',
    isStarter: true,
    profile: {
      uid: 'local_nina_patel',
      username: 'nina.roams',
      displayName: 'Nina Patel',
      bio: 'Architecture notes, ceramics, and weekend coastal drives.',
      avatarUrl: ASSETS.avatarPriya,
      website: 'ninaroams.journal',
      followersCount: 312,
      followingCount: 3,
    },
    likedPostIds: ['curated_post_3', 'curated_post_5'],
    savedPostIds: ['curated_post_1', 'curated_post_6'],
    followedIds: ['creator_maya_lin', 'creator_sora_sato', 'creator_noah_keller'],
    messages: [],
    commentsByPost: {},
  },
];

export function loadLocalAccounts(): LocalAccountRecord[] {
  if (typeof window === 'undefined') return DEFAULT_LOCAL_ACCOUNTS;
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    if (!raw) return DEFAULT_LOCAL_ACCOUNTS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as LocalAccountRecord[];
    }
  } catch {
    // ignore malformed storage
  }
  return DEFAULT_LOCAL_ACCOUNTS;
}

export function saveLocalAccounts(accounts: LocalAccountRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // ignore quota errors
  }
}

export function loadLocalCommunityPosts(): FeedPost[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_POSTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as FeedPost[];
    }
  } catch {
    // ignore malformed storage
  }
  return [];
}

export function saveLocalCommunityPosts(posts: FeedPost[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_POSTS_KEY, JSON.stringify(posts));
  } catch {
    // ignore quota errors
  }
}

export function loadSavedGoogleAccounts(): SavedGoogleAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SAVED_GOOGLE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as SavedGoogleAccount[];
    }
  } catch {
    // ignore malformed storage
  }
  return [];
}

export function saveSavedGoogleAccounts(accounts: SavedGoogleAccount[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SAVED_GOOGLE_KEY, JSON.stringify(accounts));
  } catch {
    // ignore quota errors
  }
}

export function loadInitialSession(): ActiveSession {
  if (typeof window === 'undefined') return { type: 'login' };
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return { type: 'login' };
    const parsed = JSON.parse(raw) as ActiveSession;
    if (parsed.type === 'login' || parsed.type === 'google') return parsed;
    if (parsed.type === 'local' && typeof parsed.accountId === 'string') return parsed;
  } catch {
    // ignore malformed storage
  }
  return { type: 'login' };
}

export function persistActiveSession(session: ActiveSession): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore quota errors
  }
}
