import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Compass,
  Copy,
  Heart,
  Home,
  LogOut,
  MessageCircle,
  Moon,
  PlusSquare,
  Search,
  Send,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './firebase';
import type {
  ActivityNotification,
  AspectRatioOption,
  CreatorProfile,
  DirectMessageItem,
  FeedPost,
  FilterName,
  NavTab,
  PostComment,
} from './types';
import {
  ASSETS,
  CURATED_CREATORS,
  CURATED_POSTS,
  CURATED_REELS,
  CURATED_STORIES,
  getFilterClass,
  INITIAL_DM_THREADS,
  INITIAL_NOTIFICATIONS,
} from './data/curatedData';
import {
  createDocumentId,
  formatCount,
  LIMITS,
  sanitizeUsername,
} from './lib/imageUtils';
import {
  loadInitialSession,
  loadLocalAccounts,
  loadLocalCommunityPosts,
  loadSavedGoogleAccounts,
  persistActiveSession,
  saveLocalAccounts,
  saveLocalCommunityPosts,
  saveSavedGoogleAccounts,
  type ActiveSession,
  type LocalAccountRecord,
  type SavedGoogleAccount,
} from './lib/accountsStore';
import { SafeImage } from './components/SafeImage';
import { VerifiedBadge } from './components/VerifiedBadge';
import { PostCard } from './components/PostCard';
import { StoryViewer } from './components/StoryViewer';
import { PostDetailModal } from './components/PostDetailModal';
import { CreatePostModal } from './components/CreatePostModal';
import { EditProfileModal } from './components/EditProfileModal';
import { MessagesView } from './components/MessagesView';
import { ProfileView } from './components/ProfileView';
import { ReelsView } from './components/ReelsView';
import { LoginPage } from './components/LoginPage';
import { AccountSwitcherModal } from './components/AccountSwitcherModal';

const EXPLORE_CATEGORIES = [
  'All',
  'Street',
  'Travel',
  'Food',
  'Nature',
  'Music',
  'Architecture',
  'Craft',
  'Community',
] as const;

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number') return ts;
  if (ts && typeof ts === 'object' && 'seconds' in ts) {
    const sec = (ts as { seconds: number }).seconds;
    return sec * 1000;
  }
  return Date.now();
}

export default function App() {
  // Theme state (Light / Dark)
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('lumagram-theme') === 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('lumagram-theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('lumagram-theme', 'light');
    }
  }, [darkMode]);

  // Auth, Multi-Account & Session state
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [googleProfile, setGoogleProfile] = useState<CreatorProfile | null>(null);
  const [communityProfiles, setCommunityProfiles] = useState<CreatorProfile[]>([]);
  const [authLoading, setAuthLoading] = useState(false);

  const [activeSession, setActiveSession] = useState<ActiveSession>(() =>
    loadInitialSession()
  );
  const [localAccounts, setLocalAccounts] = useState<LocalAccountRecord[]>(() =>
    loadLocalAccounts()
  );
  const [localCommunityPosts, setLocalCommunityPosts] = useState<FeedPost[]>(() =>
    loadLocalCommunityPosts()
  );
  const [savedGoogleAccounts, setSavedGoogleAccounts] = useState<SavedGoogleAccount[]>(
    () => loadSavedGoogleAccounts()
  );
  const [accountSwitcherOpen, setAccountSwitcherOpen] = useState(false);

  useEffect(() => {
    persistActiveSession(activeSession);
  }, [activeSession]);

  useEffect(() => {
    saveLocalAccounts(localAccounts);
  }, [localAccounts]);

  useEffect(() => {
    saveLocalCommunityPosts(localCommunityPosts);
  }, [localCommunityPosts]);

  useEffect(() => {
    saveSavedGoogleAccounts(savedGoogleAccounts);
  }, [savedGoogleAccounts]);

  // Navigation & UI state
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [feedMode, setFeedMode] = useState<'for_you' | 'following'>('for_you');
  const [showAllSuggested, setShowAllSuggested] = useState(false);
  const [viewingProfileId, setViewingProfileId] = useState<string | null>(null);
  const [activeStoryIndex, setActiveStoryIndex] = useState<number | null>(null);
  const [seenStories, setSeenStories] = useState<Set<string>>(new Set());
  const [detailPostId, setDetailPostId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const storiesRailRef = useRef<HTMLDivElement>(null);

  // Search & Explore filters
  const [searchQuery, setSearchQuery] = useState('');
  const [exploreCategory, setExploreCategory] = useState<string>('All');
  const [activeHashtag, setActiveHashtag] = useState<string | null>(null);

  // Live Firestore collections (for Google-authenticated sessions)
  const [firestorePosts, setFirestorePosts] = useState<FeedPost[]>([]);
  const [firestoreCommentsByPost, setFirestoreCommentsByPost] = useState<
    Record<string, PostComment[]>
  >({});
  const [editorialNotesByPost, setEditorialNotesByPost] = useState<
    Record<string, PostComment[]>
  >({});
  const [firestoreLikedPostIds, setFirestoreLikedPostIds] = useState<Set<string>>(
    new Set()
  );
  const [firestoreSavedPostIds, setFirestoreSavedPostIds] = useState<Set<string>>(
    new Set()
  );
  const [firestoreFollowedIds, setFirestoreFollowedIds] = useState<Set<string>>(
    new Set()
  );
  const [pendingFollowIds, setPendingFollowIds] = useState<Set<string>>(new Set());

  // Direct Messages & Notifications
  const [activeThreadId, setActiveThreadId] = useState<string>(
    CURATED_CREATORS[0].uid
  );
  const [persistedMessages, setPersistedMessages] = useState<DirectMessageItem[]>([]);
  const [notifications, setNotifications] = useState<ActivityNotification[]>(
    INITIAL_NOTIFICATIONS
  );

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 2600);
  }, []);

  // ---------------------------------------------------------------------------
  // 1. Firebase Authentication & Profile Bootstrap
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      setAuthReady(true);

      if (!user) {
        setGoogleProfile(null);
        setProfileReady(false);
        setFirestorePosts([]);
        setCommunityProfiles([]);
        setPersistedMessages([]);
        setEditorialNotesByPost({});
        setFirestoreLikedPostIds(new Set());
        setFirestoreSavedPostIds(new Set());
        setFirestoreFollowedIds(new Set());
        return;
      }

      const profilePath = `users/${user.uid}`;
      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);
        let resolvedProfile: CreatorProfile;

        if (snap.exists()) {
          const data = snap.data();
          resolvedProfile = {
            uid: user.uid,
            username: String(
              data.username || sanitizeUsername(user.displayName || 'photographer', user.uid)
            ),
            displayName: String(data.displayName || user.displayName || 'Photographer'),
            bio: String(data.bio || ''),
            avatarUrl: String(data.avatarUrl || user.photoURL || ASSETS.avatarMaya),
            website: String(data.website || ''),
            followersCount: 128,
            followingCount: 0,
          };
        } else {
          const baseName = user.displayName || user.email?.split('@')[0] || 'photographer';
          const newUsername = sanitizeUsername(baseName, user.uid);
          const displayName = (user.displayName || 'Photographer').slice(0, LIMITS.displayNameMax);
          const avatarUrl = (user.photoURL || ASSETS.avatarMaya).slice(0, LIMITS.avatarUrlMax);

          await setDoc(userRef, {
            uid: user.uid,
            username: newUsername,
            displayName,
            bio: 'Visual diary & everyday frames.',
            avatarUrl,
            website: '',
            isPublic: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          resolvedProfile = {
            uid: user.uid,
            username: newUsername,
            displayName,
            bio: 'Visual diary & everyday frames.',
            avatarUrl,
            website: '',
            followersCount: 128,
            followingCount: 0,
          };
        }

        setGoogleProfile(resolvedProfile);
        setSavedGoogleAccounts((prev) => {
          const entry: SavedGoogleAccount = {
            uid: resolvedProfile.uid,
            username: resolvedProfile.username,
            displayName: resolvedProfile.displayName,
            avatarUrl: resolvedProfile.avatarUrl,
          };
          return [entry, ...prev.filter((item) => item.uid !== entry.uid)].slice(0, 6);
        });
        setProfileReady(true);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, profilePath);
      }
    });

    return () => unsubscribe();
  }, []);

  // Return cleanly to LoginPage if persisted Google session expired
  useEffect(() => {
    if (authReady && activeSession.type === 'google' && !fbUser) {
      setActiveSession({ type: 'login' });
    }
  }, [authReady, activeSession.type, fbUser]);

  // ---------------------------------------------------------------------------
  // 2. Real-Time Firestore Listeners (attached strictly when authenticated)
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!authReady || !fbUser) return;

    const uid = fbUser.uid;
    const unsubs: (() => void)[] = [];

    const postsQ = query(collection(db, 'posts'), where('visibility', '==', 'public'));
    unsubs.push(
      onSnapshot(
        postsQ,
        (snapshot) => {
          const loaded: FeedPost[] = snapshot.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              source: 'firestore',
              authorId: String(data.authorId || ''),
              authorUsername: String(data.authorUsername || 'member'),
              authorDisplayName: String(data.authorDisplayName || 'Member'),
              authorAvatarUrl: String(data.authorAvatarUrl || ASSETS.avatarMaya),
              imageUrl: String(data.imageUrl || ''),
              aspectRatio: (data.aspectRatio as AspectRatioOption) || '1:1',
              caption: String(data.caption || ''),
              location: String(data.location || ''),
              filterName: (data.filterName as FilterName) || 'Original',
              category: 'Community',
              likesCount: Number(data.likesCount || 0),
              commentsCount: Number(data.commentsCount || 0),
              createdAtMs: toMillis(data.createdAt),
            };
          });
          loaded.sort((a, b) => b.createdAtMs - a.createdAtMs);
          setFirestorePosts(loaded);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'posts')
      )
    );

    const usersQ = query(collection(db, 'users'), where('isPublic', '==', true));
    unsubs.push(
      onSnapshot(
        usersQ,
        (snapshot) => {
          const loaded: CreatorProfile[] = snapshot.docs.map((d) => {
            const data = d.data();
            return {
              uid: d.id,
              username: String(data.username || 'member'),
              displayName: String(data.displayName || 'Member'),
              bio: String(data.bio || ''),
              avatarUrl: String(data.avatarUrl || ASSETS.avatarMaya),
              website: String(data.website || ''),
              followersCount: 128,
              followingCount: 0,
            };
          });
          setCommunityProfiles(loaded);
          const mine = loaded.find((p) => p.uid === uid);
          if (mine) setGoogleProfile(mine);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'users')
      )
    );

    const likesPath = `users/${uid}/likes`;
    const likesQ = query(collection(db, 'users', uid, 'likes'), where('userId', '==', uid));
    unsubs.push(
      onSnapshot(
        likesQ,
        (snapshot) => {
          const ids = new Set<string>();
          snapshot.docs.forEach((d) => ids.add(d.id));
          setFirestoreLikedPostIds(ids);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, likesPath)
      )
    );

    const savedPath = `users/${uid}/saved`;
    const savedQ = query(collection(db, 'users', uid, 'saved'), where('userId', '==', uid));
    unsubs.push(
      onSnapshot(
        savedQ,
        (snapshot) => {
          const ids = new Set<string>();
          snapshot.docs.forEach((d) => ids.add(d.id));
          setFirestoreSavedPostIds(ids);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, savedPath)
      )
    );

    const followsPath = `users/${uid}/follows`;
    const followsQ = query(
      collection(db, 'users', uid, 'follows'),
      where('userId', '==', uid)
    );
    unsubs.push(
      onSnapshot(
        followsQ,
        (snapshot) => {
          const ids = new Set<string>();
          snapshot.docs.forEach((d) => ids.add(d.id));
          setFirestoreFollowedIds(ids);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, followsPath)
      )
    );

    const messagesPath = `users/${uid}/messages`;
    const messagesQ = query(
      collection(db, 'users', uid, 'messages'),
      where('userId', '==', uid)
    );
    unsubs.push(
      onSnapshot(
        messagesQ,
        (snapshot) => {
          const msgs: DirectMessageItem[] = snapshot.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              threadId: String(data.threadId || ''),
              sender: data.sender === 'peer' ? 'peer' : 'me',
              text: String(data.text || ''),
              createdAtMs: toMillis(data.createdAt),
            };
          });
          msgs.sort((a, b) => a.createdAtMs - b.createdAtMs);
          setPersistedMessages(msgs);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, messagesPath)
      )
    );

    const notesPath = `users/${uid}/notes`;
    const notesQ = query(collection(db, 'users', uid, 'notes'), where('userId', '==', uid));
    unsubs.push(
      onSnapshot(
        notesQ,
        (snapshot) => {
          const grouped: Record<string, PostComment[]> = {};
          snapshot.docs.forEach((d) => {
            const data = d.data();
            const pid = String(data.postId || '');
            if (!grouped[pid]) grouped[pid] = [];
            grouped[pid].push({
              id: d.id,
              postId: pid,
              authorId: String(data.userId || uid),
              authorUsername: String(data.authorUsername || 'you'),
              authorAvatarUrl: String(data.authorAvatarUrl || ASSETS.avatarMaya),
              text: String(data.text || ''),
              createdAtMs: toMillis(data.createdAt),
              source: 'note',
            });
          });
          Object.values(grouped).forEach((arr) =>
            arr.sort((a, b) => a.createdAtMs - b.createdAtMs)
          );
          setEditorialNotesByPost(grouped);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, notesPath)
      )
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, fbUser]);

  // Listen to live comments for Firestore posts
  useEffect(() => {
    if (!authReady || !fbUser || firestorePosts.length === 0) return;

    const unsubs = firestorePosts.slice(0, 20).map((post) => {
      const commentsPath = `posts/${post.id}/comments`;
      const q = query(
        collection(db, 'posts', post.id, 'comments'),
        where('postId', '==', post.id),
        where('visibility', '==', 'public')
      );
      return onSnapshot(
        q,
        (snapshot) => {
          const loaded: PostComment[] = snapshot.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              postId: post.id,
              authorId: String(data.authorId || ''),
              authorUsername: String(data.authorUsername || 'member'),
              authorAvatarUrl: String(data.authorAvatarUrl || ASSETS.avatarMaya),
              text: String(data.text || ''),
              createdAtMs: toMillis(data.createdAt),
              source: 'firestore',
            };
          });
          loaded.sort((a, b) => a.createdAtMs - b.createdAtMs);
          setFirestoreCommentsByPost((prev) => ({ ...prev, [post.id]: loaded }));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, commentsPath)
      );
    });

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, fbUser, firestorePosts]);

  // ---------------------------------------------------------------------------
  // 3. Derived Active Account & Combined Data
  // ---------------------------------------------------------------------------
  const isGoogleSession = activeSession.type === 'google' && Boolean(fbUser);

  const activeLocalAccount: LocalAccountRecord | null = useMemo(() => {
    if (activeSession.type !== 'local') return null;
    return (
      localAccounts.find((a) => a.id === activeSession.accountId) ||
      localAccounts[0] ||
      null
    );
  }, [activeSession, localAccounts]);

  const myProfile: CreatorProfile | null = isGoogleSession
    ? googleProfile
    : activeLocalAccount?.profile || null;

  const activeUserId = myProfile?.uid;

  const likedPostIds = useMemo(() => {
    if (isGoogleSession) return firestoreLikedPostIds;
    return new Set(activeLocalAccount?.likedPostIds || []);
  }, [isGoogleSession, firestoreLikedPostIds, activeLocalAccount]);

  const savedPostIds = useMemo(() => {
    if (isGoogleSession) return firestoreSavedPostIds;
    return new Set(activeLocalAccount?.savedPostIds || []);
  }, [isGoogleSession, firestoreSavedPostIds, activeLocalAccount]);

  const followedIds = useMemo(() => {
    if (isGoogleSession) return firestoreFollowedIds;
    return new Set(activeLocalAccount?.followedIds || []);
  }, [isGoogleSession, firestoreFollowedIds, activeLocalAccount]);

  const updateActiveLocalAccount = useCallback(
    (updater: (acc: LocalAccountRecord) => LocalAccountRecord) => {
      if (activeSession.type !== 'local') return;
      const targetAccId = activeSession.accountId;
      setLocalAccounts((prev) =>
        prev.map((acc) => (acc.id === targetAccId ? updater(acc) : acc))
      );
    },
    [activeSession]
  );

  const allPosts: FeedPost[] = useMemo(() => {
    const adjustedCurated = CURATED_POSTS.map((post) => {
      const likedByMe = likedPostIds.has(post.id);
      const extraNotes = isGoogleSession
        ? editorialNotesByPost[post.id] || []
        : activeLocalAccount?.commentsByPost[post.id] || [];
      return {
        ...post,
        likesCount: post.likesCount + (likedByMe ? 1 : 0),
        commentsCount: (post.initialComments?.length || 0) + extraNotes.length,
      };
    });
    const combined = [...firestorePosts, ...localCommunityPosts, ...adjustedCurated];
    return combined;
  }, [
    firestorePosts,
    localCommunityPosts,
    likedPostIds,
    isGoogleSession,
    editorialNotesByPost,
    activeLocalAccount,
  ]);

  const homeFeedPosts = useMemo(() => {
    if (feedMode === 'for_you') return allPosts;
    return allPosts.filter(
      (post) =>
        followedIds.has(post.authorId) ||
        (activeUserId ? post.authorId === activeUserId : false)
    );
  }, [allPosts, feedMode, followedIds, activeUserId]);

  const postsById = useMemo(() => {
    const map: Record<string, FeedPost> = {};
    allPosts.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [allPosts]);

  const getCommentsForPost = useCallback(
    (post: FeedPost): PostComment[] => {
      if (post.source === 'firestore') {
        return firestoreCommentsByPost[post.id] || [];
      }
      if (post.id.startsWith('local_post_')) {
        return post.initialComments || [];
      }
      const base = post.initialComments || [];
      const userNotes = isGoogleSession
        ? editorialNotesByPost[post.id] || []
        : activeLocalAccount?.commentsByPost[post.id] || [];
      return [...base, ...userNotes];
    },
    [firestoreCommentsByPost, isGoogleSession, editorialNotesByPost, activeLocalAccount]
  );

  const allCreators: CreatorProfile[] = useMemo(() => {
    const map = new Map<string, CreatorProfile>();
    CURATED_CREATORS.forEach((c) => map.set(c.uid, c));
    localAccounts.forEach((acc) => {
      map.set(acc.profile.uid, {
        ...acc.profile,
        followingCount: acc.followedIds.length,
      });
    });
    communityProfiles.forEach((c) => map.set(c.uid, c));
    if (googleProfile) map.set(googleProfile.uid, googleProfile);
    return Array.from(map.values());
  }, [localAccounts, communityProfiles, googleProfile]);

  const combinedDmThreads = useMemo(() => {
    const result: Record<string, DirectMessageItem[]> = {};
    CURATED_CREATORS.forEach((c) => {
      result[c.uid] = [...(INITIAL_DM_THREADS[c.uid] || [])];
    });
    const extra = isGoogleSession
      ? persistedMessages
      : activeLocalAccount?.messages || [];
    extra.forEach((msg) => {
      if (!result[msg.threadId]) result[msg.threadId] = [];
      result[msg.threadId].push(msg);
    });
    Object.values(result).forEach((arr) =>
      arr.sort((a, b) => a.createdAtMs - b.createdAtMs)
    );
    return result;
  }, [isGoogleSession, persistedMessages, activeLocalAccount]);

  const followersOfMeIds = useMemo(() => {
    const ids = new Set<string>([
      'creator_marcus_cole',
      'creator_marina_silva',
      'creator_noah_keller',
    ]);
    notifications.forEach((n) => {
      if (n.type === 'follow' && n.actorId) {
        ids.add(n.actorId);
      }
    });
    if (activeUserId) {
      localAccounts.forEach((acc) => {
        if (acc.id !== activeUserId && acc.followedIds.includes(activeUserId)) {
          ids.add(acc.id);
        }
      });
      ids.delete(activeUserId);
    }
    return ids;
  }, [notifications, activeUserId, localAccounts]);

  const guestProfile: CreatorProfile = useMemo(
    () => ({
      uid: 'guest_viewer',
      username: 'guest.studio',
      displayName: 'Guest Visitor',
      bio: 'Sign in with Google or choose a local account to publish photos and track engagement.',
      avatarUrl: ASSETS.avatarMaya,
      website: '',
      followersCount: followersOfMeIds.size,
      followingCount: followedIds.size,
    }),
    [followedIds.size, followersOfMeIds.size]
  );

  const activeProfileTarget: CreatorProfile = useMemo(() => {
    if (viewingProfileId) {
      const found = allCreators.find((c) => c.uid === viewingProfileId);
      if (found) return found;
      const authoredPost = allPosts.find((p) => p.authorId === viewingProfileId);
      if (authoredPost) {
        return {
          uid: authoredPost.authorId,
          username: authoredPost.authorUsername,
          displayName: authoredPost.authorDisplayName,
          bio: 'Community photographer on Lumagram.',
          avatarUrl: authoredPost.authorAvatarUrl,
          website: '',
          followersCount: 42,
          followingCount: 18,
          isVerified: authoredPost.authorVerified,
        };
      }
    }
    return myProfile || guestProfile;
  }, [viewingProfileId, allCreators, allPosts, myProfile, guestProfile]);

  const isViewingOwnProfile =
    !viewingProfileId ||
    (myProfile ? viewingProfileId === myProfile.uid : viewingProfileId === 'guest_viewer');

  // ---------------------------------------------------------------------------
  // 4. Interactive & Multi-Account Handlers
  // ---------------------------------------------------------------------------
  const handleSignInWithGoogle = async () => {
    if (authLoading) return;
    setAuthLoading(true);
    try {
      await signInWithGoogle(true);
      setActiveSession({ type: 'google' });
      setViewingProfileId(null);
      setActiveTab('home');
      showToast('Signed in with Google');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Unable to complete Google sign-in');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResumeGoogleSession = () => {
    if (!fbUser) {
      void handleSignInWithGoogle();
      return;
    }
    setActiveSession({ type: 'google' });
    setViewingProfileId(null);
    setActiveTab('home');
    showToast(`Switched to @${googleProfile?.username || 'account'}`);
  };

  const handleSelectLocalAccount = (accountId: string) => {
    const found = localAccounts.find((a) => a.id === accountId);
    if (!found) return;
    setActiveSession({ type: 'local', accountId });
    setViewingProfileId(null);
    setActiveTab('home');
    showToast(`Logged in as @${found.profile.username}`);
  };

  const handleCreateLocalAccount = (payload: {
    displayName: string;
    username: string;
    bio: string;
    avatarUrl: string;
  }) => {
    const newId = createDocumentId('local_user');
    const newRecord: LocalAccountRecord = {
      id: newId,
      profile: {
        uid: newId,
        username: payload.username,
        displayName: payload.displayName,
        bio: payload.bio,
        avatarUrl: payload.avatarUrl,
        website: '',
        followersCount: 1,
        followingCount: 2,
      },
      likedPostIds: [],
      savedPostIds: [],
      followedIds: ['creator_maya_lin', 'creator_marcus_cole'],
      messages: [],
      commentsByPost: {},
    };
    setLocalAccounts((prev) => [newRecord, ...prev]);
    setActiveSession({ type: 'local', accountId: newId });
    setViewingProfileId(null);
    setActiveTab('home');
    showToast(`Created & logged in as @${payload.username}`);
  };

  const handleDeleteLocalAccount = (accountId: string) => {
    setLocalAccounts((prev) => prev.filter((a) => a.id !== accountId));
    if (activeSession.type === 'local' && activeSession.accountId === accountId) {
      setActiveSession({ type: 'login' });
    }
    showToast('Account removed');
  };

  const handleLogoutToLoginPage = async () => {
    if (isGoogleSession && fbUser) {
      await signOutUser();
    }
    setViewingProfileId(null);
    setAccountSwitcherOpen(false);
    setActiveSession({ type: 'login' });
    showToast('Logged out');
  };

  const handlePublishPost = async (payload: {
    imageUrl: string;
    aspectRatio: AspectRatioOption;
    filterName: FilterName;
    caption: string;
    location: string;
  }) => {
    if (!myProfile) {
      setActiveSession({ type: 'login' });
      return;
    }

    if (!isGoogleSession || !fbUser || !profileReady) {
      const localPost: FeedPost = {
        id: createDocumentId('local_post'),
        source: 'curated',
        authorId: myProfile.uid,
        authorUsername: myProfile.username,
        authorDisplayName: myProfile.displayName,
        authorAvatarUrl: myProfile.avatarUrl,
        imageUrl: payload.imageUrl.slice(0, LIMITS.imageUrlMax),
        aspectRatio: payload.aspectRatio,
        caption: payload.caption.slice(0, LIMITS.captionMax),
        location: payload.location.slice(0, LIMITS.locationMax),
        filterName: payload.filterName,
        category: 'Community',
        likesCount: 0,
        commentsCount: 0,
        createdAtMs: Date.now(),
        initialComments: [],
      };
      setLocalCommunityPosts((prev) => [localPost, ...prev]);
      setActiveTab('home');
      setFeedMode('for_you');
      showToast('Photograph shared to feed');
      return;
    }

    const postId = createDocumentId('post');
    const postPath = `posts/${postId}`;
    try {
      await setDoc(doc(db, 'posts', postId), {
        authorId: fbUser.uid,
        authorUsername: myProfile.username,
        authorDisplayName: myProfile.displayName,
        authorAvatarUrl: myProfile.avatarUrl.slice(0, LIMITS.avatarUrlMax),
        imageUrl: payload.imageUrl.slice(0, LIMITS.imageUrlMax),
        aspectRatio: payload.aspectRatio,
        caption: payload.caption.slice(0, LIMITS.captionMax),
        location: payload.location.slice(0, LIMITS.locationMax),
        filterName: payload.filterName,
        likesCount: 0,
        commentsCount: 0,
        lastCommentId: '',
        visibility: 'public',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setActiveTab('home');
      setFeedMode('for_you');
      showToast('Photograph shared to feed');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, postPath);
    }
  };

  const handleToggleLike = async (post: FeedPost) => {
    const currentlyLiked = likedPostIds.has(post.id);

    if (!isGoogleSession || !fbUser || !profileReady) {
      updateActiveLocalAccount((acc) => {
        const nextLikes = currentlyLiked
          ? acc.likedPostIds.filter((id) => id !== post.id)
          : [...acc.likedPostIds, post.id];
        return { ...acc, likedPostIds: nextLikes };
      });
      if (post.id.startsWith('local_post_')) {
        setLocalCommunityPosts((prev) =>
          prev.map((p) =>
            p.id === post.id
              ? { ...p, likesCount: Math.max(0, p.likesCount + (currentlyLiked ? -1 : 1)) }
              : p
          )
        );
      }
      return;
    }

    const uid = fbUser.uid;
    const likeRef = doc(db, 'users', uid, 'likes', post.id);

    if (post.source === 'curated') {
      if (post.id.startsWith('local_post_')) {
        setLocalCommunityPosts((prev) =>
          prev.map((p) =>
            p.id === post.id
              ? { ...p, likesCount: Math.max(0, p.likesCount + (currentlyLiked ? -1 : 1)) }
              : p
          )
        );
      }
      const path = `users/${uid}/likes/${post.id}`;
      try {
        if (currentlyLiked) {
          await deleteDoc(likeRef);
        } else {
          await setDoc(likeRef, {
            userId: uid,
            postId: post.id,
            targetType: 'curated',
            createdAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
      return;
    }

    const batchPath = `posts/${post.id}`;
    try {
      const batch = writeBatch(db);
      const postRef = doc(db, 'posts', post.id);
      if (currentlyLiked) {
        batch.delete(likeRef);
        batch.update(postRef, {
          likesCount: Math.max(0, post.likesCount - 1),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(likeRef, {
          userId: uid,
          postId: post.id,
          targetType: 'firestore',
          createdAt: serverTimestamp(),
        });
        batch.update(postRef, {
          likesCount: post.likesCount + 1,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, batchPath);
    }
  };

  const handleToggleSave = async (post: FeedPost) => {
    const currentlySaved = savedPostIds.has(post.id);

    if (!isGoogleSession || !fbUser || !profileReady) {
      updateActiveLocalAccount((acc) => {
        const nextSaved = currentlySaved
          ? acc.savedPostIds.filter((id) => id !== post.id)
          : [...acc.savedPostIds, post.id];
        return { ...acc, savedPostIds: nextSaved };
      });
      showToast(currentlySaved ? 'Removed from Saved' : 'Saved to your collection');
      return;
    }

    const uid = fbUser.uid;
    const savedPath = `users/${uid}/saved/${post.id}`;
    const savedRef = doc(db, 'users', uid, 'saved', post.id);

    try {
      if (currentlySaved) {
        await deleteDoc(savedRef);
        showToast('Removed from Saved');
      } else {
        await setDoc(savedRef, {
          userId: uid,
          postId: post.id,
          imageUrl: post.imageUrl.slice(0, LIMITS.imageUrlMax),
          caption: post.caption.slice(0, LIMITS.captionMax),
          authorUsername: post.authorUsername.slice(0, LIMITS.usernameMax).padEnd(3, '_'),
          createdAt: serverTimestamp(),
        });
        showToast('Saved to your collection');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, savedPath);
    }
  };

  const handleToggleFollow = async (targetId: string, targetUsername: string) => {
    if (!targetId || targetId === 'guest_viewer') return;
    if (activeUserId && targetId === activeUserId) return;
    if (pendingFollowIds.has(targetId)) return;

    const isFollowing = followedIds.has(targetId);
    const safeUsername = (targetUsername.trim() || 'member')
      .slice(0, LIMITS.usernameMax)
      .padEnd(3, '_');

    if (!isGoogleSession || !fbUser || !profileReady) {
      updateActiveLocalAccount((acc) => {
        const nextFollowed = isFollowing
          ? acc.followedIds.filter((id) => id !== targetId)
          : [...acc.followedIds, targetId];
        return {
          ...acc,
          followedIds: nextFollowed,
          profile: { ...acc.profile, followingCount: nextFollowed.length },
        };
      });
      showToast(isFollowing ? `Unfollowed @${targetUsername}` : `Following @${targetUsername}`);
      return;
    }

    // Optimistic update for instant feedback across posts, modals, and profiles
    setFirestoreFollowedIds((prev) => {
      const next = new Set(prev);
      if (isFollowing) next.delete(targetId);
      else next.add(targetId);
      return next;
    });

    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(targetId)) {
      showToast(isFollowing ? `Unfollowed @${targetUsername}` : `Following @${targetUsername}`);
      return;
    }

    setPendingFollowIds((prev) => {
      const next = new Set(prev);
      next.add(targetId);
      return next;
    });

    const uid = fbUser.uid;
    const followPath = `users/${uid}/follows/${targetId}`;
    const followRef = doc(db, 'users', uid, 'follows', targetId);

    try {
      if (isFollowing) {
        await deleteDoc(followRef);
        showToast(`Unfollowed @${targetUsername}`);
      } else {
        await setDoc(followRef, {
          userId: uid,
          targetId,
          targetUsername: safeUsername,
          createdAt: serverTimestamp(),
        });
        showToast(`Following @${targetUsername}`);
      }
    } catch (error) {
      setFirestoreFollowedIds((prev) => {
        const next = new Set(prev);
        if (isFollowing) next.add(targetId);
        else next.delete(targetId);
        return next;
      });
      handleFirestoreError(error, OperationType.WRITE, followPath);
    } finally {
      setPendingFollowIds((prev) => {
        const next = new Set(prev);
        next.delete(targetId);
        return next;
      });
    }
  };

  const handleAddComment = async (post: FeedPost, text: string) => {
    const trimmed = text.trim().slice(0, LIMITS.commentMax);
    if (!trimmed || !myProfile) return;

    if (post.id.startsWith('local_post_')) {
      const newComment: PostComment = {
        id: createDocumentId('local_c'),
        postId: post.id,
        authorId: myProfile.uid,
        authorUsername: myProfile.username,
        authorAvatarUrl: myProfile.avatarUrl,
        text: trimmed,
        createdAtMs: Date.now(),
        source: 'note',
      };
      setLocalCommunityPosts((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? {
                ...p,
                commentsCount: p.commentsCount + 1,
                initialComments: [...(p.initialComments || []), newComment],
              }
            : p
        )
      );
      return;
    }

    if (!isGoogleSession || !fbUser || !profileReady) {
      const localComment: PostComment = {
        id: createDocumentId('local_c'),
        postId: post.id,
        authorId: myProfile.uid,
        authorUsername: myProfile.username,
        authorAvatarUrl: myProfile.avatarUrl,
        text: trimmed,
        createdAtMs: Date.now(),
        source: 'note',
      };
      updateActiveLocalAccount((acc) => ({
        ...acc,
        commentsByPost: {
          ...acc.commentsByPost,
          [post.id]: [...(acc.commentsByPost[post.id] || []), localComment],
        },
      }));
      return;
    }

    const uid = fbUser.uid;

    if (post.source === 'curated') {
      const noteId = createDocumentId('note');
      const notePath = `users/${uid}/notes/${noteId}`;
      try {
        await setDoc(doc(db, 'users', uid, 'notes', noteId), {
          userId: uid,
          postId: post.id,
          authorUsername: myProfile.username,
          authorAvatarUrl: myProfile.avatarUrl.slice(0, LIMITS.avatarUrlMax),
          text: trimmed,
          createdAt: serverTimestamp(),
        });
        setNotifications((prev) => [
          {
            id: createDocumentId('notif'),
            actorUsername: myProfile.username,
            actorAvatarUrl: myProfile.avatarUrl,
            actorId: myProfile.uid,
            actionText: `commented on @${post.authorUsername}'s post`,
            postThumbnail: post.imageUrl,
            postId: post.id,
            timestampLabel: 'Just now',
            type: 'comment',
          },
          ...prev,
        ]);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, notePath);
      }
      return;
    }

    const commentId = createDocumentId('cmt');
    const commentPath = `posts/${post.id}/comments/${commentId}`;
    try {
      const batch = writeBatch(db);
      const commentRef = doc(db, 'posts', post.id, 'comments', commentId);
      const postRef = doc(db, 'posts', post.id);
      batch.set(commentRef, {
        postId: post.id,
        authorId: uid,
        authorUsername: myProfile.username,
        authorAvatarUrl: myProfile.avatarUrl.slice(0, LIMITS.avatarUrlMax),
        text: trimmed,
        visibility: 'public',
        createdAt: serverTimestamp(),
      });
      batch.update(postRef, {
        commentsCount: post.commentsCount + 1,
        lastCommentId: commentId,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, commentPath);
    }
  };

  const handleDeleteComment = async (post: FeedPost, comment: PostComment) => {
    if (post.id.startsWith('local_post_')) {
      setLocalCommunityPosts((prev) =>
        prev.map((p) => {
          if (p.id !== post.id) return p;
          const remaining = (p.initialComments || []).filter((c) => c.id !== comment.id);
          return {
            ...p,
            commentsCount: remaining.length,
            initialComments: remaining,
          };
        })
      );
      showToast('Comment removed');
      return;
    }

    if (!isGoogleSession || !fbUser) {
      updateActiveLocalAccount((acc) => ({
        ...acc,
        commentsByPost: {
          ...acc.commentsByPost,
          [post.id]: (acc.commentsByPost[post.id] || []).filter(
            (c) => c.id !== comment.id
          ),
        },
      }));
      showToast('Comment removed');
      return;
    }

    if (comment.source === 'note') {
      const notePath = `users/${fbUser.uid}/notes/${comment.id}`;
      try {
        await deleteDoc(doc(db, 'users', fbUser.uid, 'notes', comment.id));
        showToast('Comment removed');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, notePath);
      }
      return;
    }
    if (comment.source === 'firestore') {
      const commentPath = `posts/${post.id}/comments/${comment.id}`;
      try {
        await deleteDoc(doc(db, 'posts', post.id, 'comments', comment.id));
        showToast('Comment removed');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, commentPath);
      }
    }
  };

  const handleEditCaption = async (
    post: FeedPost,
    newCaption: string,
    newLocation: string
  ) => {
    if (post.id.startsWith('local_post_')) {
      setLocalCommunityPosts((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? {
                ...p,
                caption: newCaption.slice(0, LIMITS.captionMax),
                location: newLocation.slice(0, LIMITS.locationMax),
              }
            : p
        )
      );
      showToast('Post updated');
      return;
    }

    if (!isGoogleSession || !fbUser || post.source !== 'firestore') return;
    const postPath = `posts/${post.id}`;
    try {
      await updateDoc(doc(db, 'posts', post.id), {
        caption: newCaption.slice(0, LIMITS.captionMax),
        location: newLocation.slice(0, LIMITS.locationMax),
        updatedAt: serverTimestamp(),
      });
      showToast('Post updated');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, postPath);
    }
  };

  const handleDeletePost = async (post: FeedPost) => {
    if (post.id.startsWith('local_post_')) {
      setLocalCommunityPosts((prev) => prev.filter((p) => p.id !== post.id));
      if (detailPostId === post.id) setDetailPostId(null);
      showToast('Post deleted');
      return;
    }

    if (!isGoogleSession || !fbUser || post.source !== 'firestore') return;
    const postPath = `posts/${post.id}`;
    try {
      await deleteDoc(doc(db, 'posts', post.id));
      if (detailPostId === post.id) setDetailPostId(null);
      showToast('Post deleted');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, postPath);
    }
  };

  const handleSaveProfile = async (updates: {
    username: string;
    displayName: string;
    bio: string;
    website: string;
  }) => {
    if (!isGoogleSession || !fbUser) {
      updateActiveLocalAccount((acc) => ({
        ...acc,
        profile: { ...acc.profile, ...updates },
      }));
      if (activeUserId) {
        setLocalCommunityPosts((prev) =>
          prev.map((p) =>
            p.authorId === activeUserId
              ? {
                  ...p,
                  authorUsername: updates.username,
                  authorDisplayName: updates.displayName,
                }
              : p
          )
        );
      }
      showToast('Profile saved');
      return;
    }

    const profilePath = `users/${fbUser.uid}`;
    try {
      await updateDoc(doc(db, 'users', fbUser.uid), {
        username: updates.username,
        displayName: updates.displayName,
        bio: updates.bio,
        website: updates.website,
        updatedAt: serverTimestamp(),
      });
      setGoogleProfile((prev) => (prev ? { ...prev, ...updates } : prev));
      showToast('Profile saved');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, profilePath);
    }
  };

  const handleSendMessage = async (creatorId: string, text: string) => {
    const trimmed = text.trim().slice(0, LIMITS.messageMax);
    if (!trimmed) return;

    if (!isGoogleSession || !fbUser || !profileReady) {
      const localMsg: DirectMessageItem = {
        id: createDocumentId('dm'),
        threadId: creatorId,
        sender: 'me',
        text: trimmed,
        createdAtMs: Date.now(),
      };
      updateActiveLocalAccount((acc) => ({
        ...acc,
        messages: [...acc.messages, localMsg],
      }));
      return;
    }

    const uid = fbUser.uid;
    const msgId = createDocumentId('dm');
    const msgPath = `users/${uid}/messages/${msgId}`;
    try {
      await setDoc(doc(db, 'users', uid, 'messages', msgId), {
        userId: uid,
        threadId: creatorId,
        sender: 'me',
        text: trimmed,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, msgPath);
    }
  };

  const handleOpenProfile = (creatorId: string) => {
    setViewingProfileId(creatorId);
    setActiveTab('profile');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenMyProfile = () => {
    setViewingProfileId(null);
    setActiveTab('profile');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenStoryByCreator = (creatorId: string) => {
    const idx = CURATED_STORIES.findIndex((s) => s.creatorId === creatorId);
    if (idx !== -1) {
      setActiveStoryIndex(idx);
    } else {
      handleOpenProfile(creatorId);
    }
  };

  const handleHashtagClick = (tag: string) => {
    setActiveHashtag(tag.toLowerCase());
    setExploreCategory('All');
    setActiveTab('explore');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSharePost = (post: FeedPost) => {
    const url = `${window.location.origin}/?post=${encodeURIComponent(post.id)}`;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(url);
    }
    showToast(`Link copied for @${post.authorUsername}'s post`);
  };

  const handleStorySeen = useCallback((storyId: string) => {
    setSeenStories((prev) => {
      if (prev.has(storyId)) return prev;
      const next = new Set(prev);
      next.add(storyId);
      return next;
    });
  }, []);

  const scrollStories = (direction: 'left' | 'right') => {
    const el = storiesRailRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === 'left' ? -280 : 280,
      behavior: 'smooth',
    });
  };

  // Filtered Explore & Search datasets
  const explorePosts = useMemo(() => {
    return allPosts.filter((post) => {
      if (activeHashtag) {
        return post.caption.toLowerCase().includes(`#${activeHashtag}`);
      }
      if (exploreCategory === 'All') return true;
      return post.category === exploreCategory;
    });
  }, [allPosts, exploreCategory, activeHashtag]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return { creators: allCreators, posts: allPosts.slice(0, 9) };
    }
    const creators = allCreators.filter(
      (c) =>
        c.username.toLowerCase().includes(q) ||
        c.displayName.toLowerCase().includes(q) ||
        c.bio.toLowerCase().includes(q)
    );
    const posts = allPosts.filter(
      (p) =>
        p.caption.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.authorUsername.toLowerCase().includes(q)
    );
    return { creators, posts };
  }, [searchQuery, allCreators, allPosts]);

  const activeDetailPost = useMemo(
    () => allPosts.find((p) => p.id === detailPostId) || null,
    [allPosts, detailPostId]
  );

  const suggestedCreators = showAllSuggested
    ? CURATED_CREATORS
    : CURATED_CREATORS.slice(0, 5);

  const navItems: {
    id: NavTab | 'create';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'explore', label: 'Explore', icon: Compass },
    { id: 'reels', label: 'Reels', icon: Clapperboard },
    { id: 'messages', label: 'Messages', icon: Send },
    { id: 'notifications', label: 'Notifications', icon: Heart },
    { id: 'create', label: 'Create', icon: PlusSquare },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  const handleNavSelect = (id: NavTab | 'create') => {
    if (id === 'create') {
      setCreateOpen(true);
      return;
    }
    if (id === 'profile') {
      setViewingProfileId(null);
    }
    if (id === 'explore') {
      setActiveHashtag(null);
    }
    setActiveTab(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (activeSession.type === 'login') {
    return (
      <>
        <LoginPage
          darkMode={darkMode}
          authLoading={authLoading}
          activeGoogleProfile={googleProfile}
          savedGoogleAccounts={savedGoogleAccounts}
          localAccounts={localAccounts}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onContinueWithGoogle={() => void handleSignInWithGoogle()}
          onResumeGoogleSession={handleResumeGoogleSession}
          onSelectLocalAccount={handleSelectLocalAccount}
          onCreateLocalAccount={handleCreateLocalAccount}
          onDeleteLocalAccount={handleDeleteLocalAccount}
        />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold shadow-xl whitespace-nowrap"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#050505] text-zinc-950 dark:text-zinc-100 transition-colors">
      {/* Mobile Top Bar (Compact 52px) */}
      <header className="md:hidden sticky top-0 z-30 h-[52px] px-4 bg-white/90 dark:bg-[#050505]/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => handleNavSelect('home')}
          className="font-display italic font-bold text-xl tracking-tight text-zinc-950 dark:text-white whitespace-nowrap shrink-0"
        >
          Lumagram
        </button>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => handleNavSelect('search')}
            aria-label="Search"
            className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            <Search className="w-[19px] h-[19px]" />
          </button>
          <button
            type="button"
            onClick={() => handleNavSelect('notifications')}
            aria-label="Notifications"
            className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            <Heart className="w-[19px] h-[19px]" />
          </button>
          <button
            type="button"
            onClick={() => handleNavSelect('messages')}
            aria-label="Messages"
            className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            <Send className="w-[19px] h-[19px]" />
          </button>
          <button
            type="button"
            onClick={() => setAccountSwitcherOpen(true)}
            aria-label="Switch user account"
            className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            <ArrowLeftRight className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            {darkMode ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>
        </div>
      </header>

      {/* Desktop Left Navigation Rail (Instagram Web Layout) */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 z-30 w-[76px] xl:w-[244px] flex-col justify-between border-r border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#050505] px-3 py-6">
        <div className="space-y-6">
          {/* Brand Wordmark */}
          <div className="px-2 xl:px-3">
            <button
              type="button"
              onClick={() => handleNavSelect('home')}
              className="font-display italic font-bold text-2xl tracking-tight text-zinc-950 dark:text-white whitespace-nowrap shrink-0 text-left"
            >
              <span className="hidden xl:inline">Lumagram</span>
              <span className="xl:hidden">L</span>
            </button>
          </div>

          {/* Primary Nav Items */}
          <nav aria-label="Primary navigation" className="space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.id !== 'create' &&
                activeTab === item.id &&
                (item.id !== 'profile' || isViewingOwnProfile);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavSelect(item.id)}
                  className={`w-full flex items-center justify-center xl:justify-start gap-3.5 px-3 py-2.5 rounded-xl text-[15px] transition-colors whitespace-nowrap ${
                    isActive
                      ? 'font-bold text-zinc-950 dark:text-white bg-zinc-100/90 dark:bg-zinc-900'
                      : 'font-normal text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100/70 dark:hover:bg-zinc-900/70 hover:text-zinc-950 dark:hover:text-white'
                  }`}
                >
                  {item.id === 'profile' && myProfile ? (
                    <SafeImage
                      src={myProfile.avatarUrl}
                      alt={myProfile.displayName}
                      className={`w-6 h-6 rounded-full object-cover shrink-0 ${
                        isActive ? 'ring-2 ring-zinc-950 dark:ring-white' : ''
                      }`}
                    />
                  ) : (
                    <Icon
                      className={`w-[22px] h-[22px] shrink-0 ${
                        isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'
                      }`}
                    />
                  )}
                  <span className="hidden xl:inline">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility Actions */}
        <div className="space-y-1.5 pt-4 border-t border-zinc-200 dark:border-zinc-800/80">
          <button
            type="button"
            onClick={() => setAccountSwitcherOpen(true)}
            className="w-full flex items-center justify-center xl:justify-start gap-3.5 px-3 py-2.5 rounded-xl text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap"
          >
            <ArrowLeftRight className="w-5 h-5 shrink-0" />
            <span className="hidden xl:inline">Switch accounts</span>
          </button>

          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="w-full flex items-center justify-center xl:justify-start gap-3.5 px-3 py-2.5 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap"
          >
            {darkMode ? (
              <Sun className="w-5 h-5 shrink-0" />
            ) : (
              <Moon className="w-5 h-5 shrink-0" />
            )}
            <span className="hidden xl:inline">
              {darkMode ? 'Light mode' : 'Dark mode'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void handleLogoutToLoginPage()}
            className="w-full flex items-center justify-center xl:justify-start gap-3.5 px-3 py-2.5 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span className="hidden xl:inline">Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Stage */}
      <main className="md:pl-[76px] xl:pl-[244px] pb-20 md:pb-10">
        {/* ================= HOME FEED VIEW ================= */}
        {activeTab === 'home' && (
          <div className="max-w-[970px] mx-auto px-4 sm:px-6 pt-4 sm:pt-7 grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Center Stories + Feed Stream */}
            <div className="lg:col-span-8 max-w-[630px] w-full mx-auto">
              {/* Instagram "For you / Following" Feed Tabs */}
              <div className="flex items-center gap-6 border-b border-zinc-200/80 dark:border-zinc-800/80 mb-4">
                <button
                  type="button"
                  onClick={() => setFeedMode('for_you')}
                  className={`pb-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap ${
                    feedMode === 'for_you'
                      ? 'border-zinc-950 dark:border-white text-zinc-950 dark:text-white'
                      : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                  }`}
                >
                  For you
                </button>
                <button
                  type="button"
                  onClick={() => setFeedMode('following')}
                  className={`pb-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap ${
                    feedMode === 'following'
                      ? 'border-zinc-950 dark:border-white text-zinc-950 dark:text-white'
                      : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                  }`}
                >
                  Following
                </button>
              </div>

              {/* 10-Person Scrollable Stories Tray with Desktop Arrows */}
              <section aria-label="Stories" className="relative mb-6">
                <button
                  type="button"
                  aria-label="Scroll stories left"
                  onClick={() => scrollStories('left')}
                  className="hidden sm:flex absolute left-1 top-6 z-10 w-7 h-7 rounded-full bg-white/90 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 shadow-md items-center justify-center hover:scale-105 transition-transform"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div
                  ref={storiesRailRef}
                  className="flex items-center gap-3.5 overflow-x-auto no-scrollbar pb-2 px-0.5"
                >
                  {/* Your Story / Quick Publish Tile */}
                  <button
                    type="button"
                    onClick={() => setCreateOpen(true)}
                    className="flex flex-col items-center gap-1.5 shrink-0 group focus:outline-none w-[70px]"
                  >
                    <div className="relative p-[2.5px] rounded-full border border-zinc-300 dark:border-zinc-700 group-hover:border-zinc-500 transition-colors">
                      <div className="p-[2px] rounded-full bg-white dark:bg-[#050505]">
                        <SafeImage
                          src={myProfile?.avatarUrl || ASSETS.avatarMaya}
                          alt="Your story"
                          className="w-[58px] h-[58px] rounded-full object-cover"
                        />
                      </div>
                      <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-[#0095F6] text-white text-xs font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#050505]">
                        +
                      </span>
                    </div>
                    <span className="text-[11px] text-zinc-600 dark:text-zinc-400 max-w-full truncate">
                      Your story
                    </span>
                  </button>

                  {CURATED_STORIES.map((story, idx) => {
                    const seen = seenStories.has(story.id);
                    return (
                      <button
                        key={story.id}
                        type="button"
                        onClick={() => setActiveStoryIndex(idx)}
                        className="flex flex-col items-center gap-1.5 shrink-0 group focus:outline-none w-[70px]"
                      >
                        <div
                          className={`p-[2.5px] rounded-full transition-transform group-active:scale-95 ${
                            seen
                              ? 'bg-zinc-300 dark:bg-zinc-700'
                              : 'bg-gradient-to-tr from-yellow-400 via-rose-500 to-fuchsia-600'
                          }`}
                        >
                          <div className="p-[2px] rounded-full bg-white dark:bg-[#050505]">
                            <SafeImage
                              src={story.avatarUrl}
                              alt={story.displayName}
                              className="w-[58px] h-[58px] rounded-full object-cover"
                            />
                          </div>
                        </div>
                        <span className="text-[11px] text-zinc-800 dark:text-zinc-200 max-w-full truncate">
                          {story.username}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  aria-label="Scroll stories right"
                  onClick={() => scrollStories('right')}
                  className="hidden sm:flex absolute right-1 top-6 z-10 w-7 h-7 rounded-full bg-white/90 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 shadow-md items-center justify-center hover:scale-105 transition-transform"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </section>

              {/* Classic Centered 470px Instagram Photo Feed */}
              <section aria-label="Photography feed" className="max-w-[470px] mx-auto">
                {homeFeedPosts.length === 0 ? (
                  <div className="py-16 text-center border border-zinc-200 dark:border-zinc-800 rounded-2xl px-6 space-y-3">
                    <p className="text-sm font-semibold text-zinc-950 dark:text-white">
                      You aren’t following anyone in this feed yet
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Switch to For you or follow creators from Suggested for you to populate your Following stream.
                    </p>
                    <button
                      type="button"
                      onClick={() => setFeedMode('for_you')}
                      className="px-4 py-2 rounded-lg bg-[#0095F6] text-white text-xs font-semibold"
                    >
                      Browse For you
                    </button>
                  </div>
                ) : (
                  homeFeedPosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      comments={getCommentsForPost(post)}
                      isLiked={likedPostIds.has(post.id)}
                      isSaved={savedPostIds.has(post.id)}
                      isFollowing={followedIds.has(post.authorId)}
                      isFollowedBy={followersOfMeIds.has(post.authorId)}
                      isFollowPending={pendingFollowIds.has(post.authorId)}
                      isOwnPost={Boolean(activeUserId && post.authorId === activeUserId)}
                      hasStory={CURATED_STORIES.some((s) => s.creatorId === post.authorId)}
                      onToggleLike={(p) => void handleToggleLike(p)}
                      onToggleSave={(p) => void handleToggleSave(p)}
                      onToggleFollow={(id, u) => void handleToggleFollow(id, u)}
                      onAddComment={handleAddComment}
                      onOpenDetail={(p) => setDetailPostId(p.id)}
                      onOpenProfile={handleOpenProfile}
                      onOpenStory={handleOpenStoryByCreator}
                      onHashtagClick={handleHashtagClick}
                      onSharePost={handleSharePost}
                      onEditCaption={handleEditCaption}
                      onDeletePost={handleDeletePost}
                    />
                  ))
                )}
              </section>
            </div>

            {/* Right Contextual Sidebar (Desktop lg+) */}
            <aside className="hidden lg:block lg:col-span-4 pt-2">
              <div className="sticky top-8 space-y-6">
                {/* Active Account Summary with Instagram-style Switch button */}
                {myProfile && (
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleOpenMyProfile}
                      className="flex items-center gap-3 min-w-0 text-left"
                    >
                      <SafeImage
                        src={myProfile.avatarUrl}
                        alt={myProfile.displayName}
                        className="w-11 h-11 rounded-full object-cover shrink-0 border border-zinc-200 dark:border-zinc-800"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zinc-950 dark:text-white truncate hover:underline">
                          {myProfile.username}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                          {myProfile.displayName}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAccountSwitcherOpen(true)}
                      className="text-xs font-semibold text-[#0095F6] hover:text-[#1877F2] whitespace-nowrap shrink-0"
                    >
                      Switch
                    </button>
                  </div>
                )}

                {/* Suggested for you (Expandable to all 10 people!) */}
                <div>
                  <div className="flex items-center justify-between mb-3.5">
                    <h2 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                      Suggested for you
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowAllSuggested((v) => !v)}
                      className="text-xs font-semibold text-zinc-950 dark:text-zinc-200 hover:opacity-70"
                    >
                      {showAllSuggested ? 'Show less' : `See All (${CURATED_CREATORS.length})`}
                    </button>
                  </div>

                  <div className="space-y-3">
                    {suggestedCreators.map((creator) => {
                      const isFollowing = followedIds.has(creator.uid);
                      return (
                        <div
                          key={creator.uid}
                          className="flex items-center justify-between gap-3"
                        >
                          <button
                            type="button"
                            onClick={() => handleOpenProfile(creator.uid)}
                            className="flex items-center gap-3 min-w-0 text-left"
                          >
                            <SafeImage
                              src={creator.avatarUrl}
                              alt={creator.displayName}
                              className="w-10 h-10 rounded-full object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-zinc-950 dark:text-white truncate hover:underline inline-flex items-center gap-1">
                                <span>{creator.username}</span>
                                {creator.isVerified && <VerifiedBadge className="w-3 h-3" />}
                              </p>
                              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                                {creator.mutualContext || creator.displayName}
                              </p>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleToggleFollow(creator.uid, creator.username)
                            }
                            className={`text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              isFollowing
                                ? 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                                : 'text-[#0095F6] hover:text-[#1877F2]'
                            }`}
                          >
                            {isFollowing ? 'Following' : 'Follow'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Quiet Instagram-Style Footer */}
                <footer className="pt-4 border-t border-zinc-200/80 dark:border-zinc-800/80 text-[11px] text-zinc-400 dark:text-zinc-500 space-y-1.5">
                  <p>About · Help · Press · Privacy · Terms · Locations</p>
                  <p>© 2026 Lumagram</p>
                </footer>
              </div>
            </aside>
          </div>
        )}

        {/* ================= REELS VIEW ================= */}
        {activeTab === 'reels' && (
          <ReelsView
            reels={CURATED_REELS}
            postsById={postsById}
            likedPostIds={likedPostIds}
            savedPostIds={savedPostIds}
            followedIds={followedIds}
            onToggleLike={(p) => void handleToggleLike(p)}
            onToggleSave={(p) => void handleToggleSave(p)}
            onToggleFollow={(id, u) => void handleToggleFollow(id, u)}
            onOpenComments={(postId) => setDetailPostId(postId)}
            onOpenProfile={handleOpenProfile}
            onSharePost={handleSharePost}
          />
        )}

        {/* ================= EXPLORE BENTO GRID VIEW ================= */}
        {activeTab === 'explore' && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
                  {activeHashtag ? `#${activeHashtag}` : 'Explore'}
                </h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                  {activeHashtag
                    ? `Showing posts tagged #${activeHashtag}`
                    : 'Discover creators, street photography, cafes, music, and live community posts'}
                </p>
              </div>

              {activeHashtag && (
                <button
                  type="button"
                  onClick={() => setActiveHashtag(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear tag filter
                </button>
              )}
            </div>

            {/* Interactive Category Filter Bar */}
            {!activeHashtag && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {EXPLORE_CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setExploreCategory(category)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      exploreCategory === category
                        ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                        : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            )}

            {/* Dynamic Instagram Explore Grid */}
            {explorePosts.length === 0 ? (
              <div className="py-16 text-center border border-zinc-200 dark:border-zinc-800 rounded-2xl">
                <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                  No photographs match this filter yet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setExploreCategory('All');
                    setActiveHashtag(null);
                  }}
                  className="mt-3 text-xs font-semibold text-[#0095F6] hover:underline"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-1.5 sm:gap-2 auto-rows-[200px] sm:auto-rows-[270px]">
                {explorePosts.map((post, idx) => {
                  const isFeatured = idx === 0 && explorePosts.length >= 3;
                  const isCarousel = Boolean(post.images && post.images.length > 1);
                  return (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => setDetailPostId(post.id)}
                      className={`group relative overflow-hidden rounded-sm sm:rounded-md bg-zinc-100 dark:bg-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0095F6] ${
                        isFeatured ? 'col-span-2 row-span-2' : 'col-span-1 row-span-1'
                      }`}
                    >
                      <SafeImage
                        src={post.imageUrl}
                        alt={post.caption || `Photograph by ${post.authorUsername}`}
                        className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${getFilterClass(
                          post.filterName
                        )}`}
                      />
                      {isCarousel && (
                        <span
                          aria-label="Multiple photos"
                          className="absolute top-3 right-3 text-white drop-shadow-md"
                        >
                          <Copy className="w-4 h-4" />
                        </span>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-4 text-left text-white">
                        <div className="flex items-center gap-2">
                          <SafeImage
                            src={post.authorAvatarUrl}
                            alt={post.authorDisplayName}
                            className="w-6 h-6 rounded-full object-cover ring-1 ring-white/50"
                          />
                          <span className="text-xs font-semibold truncate inline-flex items-center gap-1">
                            <span>{post.authorUsername}</span>
                            {post.authorVerified && <VerifiedBadge className="w-3 h-3" />}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="truncate pr-3 text-white/90">
                            {post.location || post.category}
                          </span>
                          <div className="flex items-center gap-3 shrink-0 font-mono-num">
                            <span className="inline-flex items-center gap-1">
                              <Heart className="w-3.5 h-3.5 fill-white" />
                              {formatCount(post.likesCount)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MessageCircle className="w-3.5 h-3.5 fill-white" />
                              {post.commentsCount}
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= SEARCH VIEW ================= */}
        {activeTab === 'search' && (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
            <div>
              <h1 className="font-display text-2xl font-bold text-zinc-950 dark:text-white mb-4">
                Search
              </h1>
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search people, cities, captions, or #hashtags..."
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 pl-11 pr-4 py-3 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-zinc-500"
                />
              </div>
            </div>

            {/* Matching People */}
            <section className="space-y-3">
              <h2 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                People ({searchResults.creators.length})
              </h2>
              {searchResults.creators.length === 0 ? (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  No matching accounts found.
                </p>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
                  {searchResults.creators.map((creator) => {
                    const isFollowing = followedIds.has(creator.uid);
                    return (
                      <div
                        key={creator.uid}
                        className="px-4 py-3.5 flex items-center justify-between gap-3 bg-white dark:bg-zinc-950"
                      >
                        <button
                          type="button"
                          onClick={() => handleOpenProfile(creator.uid)}
                          className="flex items-center gap-3.5 min-w-0 text-left"
                        >
                          <SafeImage
                            src={creator.avatarUrl}
                            alt={creator.displayName}
                            className="w-11 h-11 rounded-full object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-zinc-950 dark:text-white truncate hover:underline inline-flex items-center gap-1">
                              <span>{creator.username}</span>
                              {creator.isVerified && <VerifiedBadge />}
                            </p>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                              {creator.displayName} ·{' '}
                              {formatCount(creator.followersCount + (isFollowing ? 1 : 0))}{' '}
                              followers
                            </p>
                          </div>
                        </button>
                        {creator.uid !== activeUserId && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleToggleFollow(creator.uid, creator.username)
                            }
                            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              isFollowing
                                ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200'
                                : 'bg-[#0095F6] text-white hover:bg-[#1877F2]'
                            }`}
                          >
                            {isFollowing ? 'Following' : 'Follow'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Matching Posts */}
            <section className="space-y-3">
              <h2 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                Posts
              </h2>
              {searchResults.posts.length === 0 ? (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  No matching posts found.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-1.5">
                  {searchResults.posts.map((post) => (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => setDetailPostId(post.id)}
                      className="aspect-square rounded-sm overflow-hidden bg-zinc-100 dark:bg-zinc-900 group"
                    >
                      <SafeImage
                        src={post.imageUrl}
                        alt={post.caption || post.location}
                        className={`w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03] ${getFilterClass(
                          post.filterName
                        )}`}
                      />
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================= MESSAGES VIEW ================= */}
        {activeTab === 'messages' && (
          <div className="px-3 sm:px-6 py-4 sm:py-6">
            <MessagesView
              creators={CURATED_CREATORS}
              currentUserAvatar={myProfile?.avatarUrl || ASSETS.avatarMaya}
              currentUsername={myProfile?.username || 'lumagram.inbox'}
              threads={combinedDmThreads}
              activeThreadId={activeThreadId}
              followedIds={followedIds}
              followersOfMeIds={followersOfMeIds}
              pendingFollowIds={pendingFollowIds}
              onSelectThread={setActiveThreadId}
              onSendMessage={handleSendMessage}
              onOpenProfile={handleOpenProfile}
              onToggleFollow={(id, u) => void handleToggleFollow(id, u)}
            />
          </div>
        )}

        {/* ================= NOTIFICATIONS / ACTIVITY VIEW ================= */}
        {activeTab === 'notifications' && (
          <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
            <div>
              <h1 className="font-display text-2xl font-bold text-zinc-950 dark:text-white">
                Notifications
              </h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                Recent likes, comments, and new followers
              </p>
            </div>

            <div className="divide-y divide-zinc-200/80 dark:divide-zinc-800/80 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden bg-white dark:bg-zinc-950">
              {notifications.map((item) => {
                const actorIsFollowed = item.actorId ? followedIds.has(item.actorId) : false;
                return (
                  <div
                    key={item.id}
                    className="px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => item.actorId && handleOpenProfile(item.actorId)}
                        className="shrink-0"
                      >
                        <SafeImage
                          src={item.actorAvatarUrl}
                          alt={item.actorUsername}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      </button>
                      <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-snug">
                        <button
                          type="button"
                          onClick={() => item.actorId && handleOpenProfile(item.actorId)}
                          className="font-semibold text-zinc-950 dark:text-white mr-1 hover:underline"
                        >
                          {item.actorUsername}
                        </button>
                        {item.actionText}{' '}
                        <span className="text-xs text-zinc-400 ml-1">
                          {item.timestampLabel}
                        </span>
                      </p>
                    </div>
                    {item.postThumbnail && item.postId ? (
                      <button
                        type="button"
                        onClick={() => setDetailPostId(item.postId!)}
                        className="w-11 h-11 rounded-md overflow-hidden shrink-0 bg-zinc-100 dark:bg-zinc-900"
                      >
                        <SafeImage
                          src={item.postThumbnail}
                          alt="Post thumbnail"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ) : (
                      item.actorId && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleToggleFollow(item.actorId!, item.actorUsername)
                          }
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                            actorIsFollowed
                              ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200'
                              : 'bg-[#0095F6] text-white'
                          }`}
                        >
                          {actorIsFollowed ? 'Following' : 'Follow back'}
                        </button>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= PROFILE VIEW ================= */}
        {activeTab === 'profile' && (
          <ProfileView
            profile={activeProfileTarget}
            currentUserProfile={myProfile || guestProfile}
            allCreators={allCreators}
            followedIds={followedIds}
            followersOfMeIds={followersOfMeIds}
            pendingFollowIds={pendingFollowIds}
            isOwnProfile={isViewingOwnProfile}
            isSignedIn={Boolean(myProfile)}
            isFollowing={followedIds.has(activeProfileTarget.uid)}
            hasStory={CURATED_STORIES.some((s) => s.creatorId === activeProfileTarget.uid)}
            authoredPosts={allPosts.filter(
              (p) => p.authorId === activeProfileTarget.uid
            )}
            followingPosts={allPosts.filter(
              (p) =>
                followedIds.has(p.authorId) ||
                (activeUserId ? p.authorId === activeUserId : false)
            )}
            savedPosts={allPosts.filter((p) => savedPostIds.has(p.id))}
            likedPosts={allPosts.filter((p) => likedPostIds.has(p.id))}
            followingCountOverride={isViewingOwnProfile ? followedIds.size : undefined}
            onToggleFollow={(id, u) => void handleToggleFollow(id, u)}
            onMessageCreator={(creatorId) => {
              setActiveThreadId(creatorId);
              setActiveTab('messages');
            }}
            onEditProfile={() => setEditProfileOpen(true)}
            onOpenCreate={() => setCreateOpen(true)}
            onOpenPost={(p) => setDetailPostId(p.id)}
            onOpenProfile={handleOpenProfile}
            onOpenStory={handleOpenStoryByCreator}
            onOpenAccountSwitcher={() => setAccountSwitcherOpen(true)}
            onSignIn={() => void handleSignInWithGoogle()}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (56px, Instagram 5-Tab Layout) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white/95 dark:bg-[#050505]/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-5 items-center"
      >
        {(
          [
            { id: 'home', label: 'Home', icon: Home },
            { id: 'explore', label: 'Explore', icon: Compass },
            { id: 'reels', label: 'Reels', icon: Clapperboard },
            { id: 'create', label: 'Create', icon: PlusSquare },
            { id: 'profile', label: 'Profile', icon: UserIcon },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const isActive = item.id !== 'create' && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavSelect(item.id)}
              aria-label={item.label}
              className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                isActive
                  ? 'text-zinc-950 dark:text-white'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ================= MODALS & OVERLAYS ================= */}
      {activeStoryIndex !== null && (
        <StoryViewer
          stories={CURATED_STORIES}
          initialGroupIndex={activeStoryIndex}
          followedIds={followedIds}
          followersOfMeIds={followersOfMeIds}
          pendingFollowIds={pendingFollowIds}
          currentUserId={activeUserId}
          onClose={() => setActiveStoryIndex(null)}
          onStorySeen={handleStorySeen}
          onToggleFollow={(id, u) => void handleToggleFollow(id, u)}
          onReplyToCreator={(creatorId, text) => {
            void handleSendMessage(creatorId, text);
          }}
          onOpenProfile={handleOpenProfile}
        />
      )}

      {activeDetailPost && (
        <PostDetailModal
          post={activeDetailPost}
          comments={getCommentsForPost(activeDetailPost)}
          isLiked={likedPostIds.has(activeDetailPost.id)}
          isSaved={savedPostIds.has(activeDetailPost.id)}
          isFollowing={followedIds.has(activeDetailPost.authorId)}
          isFollowedBy={followersOfMeIds.has(activeDetailPost.authorId)}
          isFollowPending={pendingFollowIds.has(activeDetailPost.authorId)}
          isOwnPost={Boolean(activeUserId && activeDetailPost.authorId === activeUserId)}
          currentUserId={activeUserId}
          onClose={() => setDetailPostId(null)}
          onToggleLike={(p) => void handleToggleLike(p)}
          onToggleSave={(p) => void handleToggleSave(p)}
          onToggleFollow={(id, u) => void handleToggleFollow(id, u)}
          onAddComment={handleAddComment}
          onDeleteComment={handleDeleteComment}
          onOpenProfile={handleOpenProfile}
          onSharePost={handleSharePost}
        />
      )}

      {createOpen && (
        <CreatePostModal
          isAuthenticated={Boolean(myProfile)}
          onRequestSignIn={() => void handleSignInWithGoogle()}
          onClose={() => setCreateOpen(false)}
          onPublish={handlePublishPost}
        />
      )}

      {editProfileOpen && myProfile && (
        <EditProfileModal
          profile={myProfile}
          onClose={() => setEditProfileOpen(false)}
          onSave={handleSaveProfile}
        />
      )}

      {accountSwitcherOpen && (
        <AccountSwitcherModal
          activeSession={activeSession}
          activeGoogleProfile={googleProfile}
          savedGoogleAccounts={savedGoogleAccounts}
          localAccounts={localAccounts}
          authLoading={authLoading}
          onClose={() => setAccountSwitcherOpen(false)}
          onSwitchToGoogle={handleResumeGoogleSession}
          onAddGoogleAccount={() => void handleSignInWithGoogle()}
          onSwitchToLocal={handleSelectLocalAccount}
          onCreateLocalAccount={handleCreateLocalAccount}
          onGoToLoginPage={() => void handleLogoutToLoginPage()}
        />
      )}

      {/* Quiet Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-18 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold shadow-xl whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
