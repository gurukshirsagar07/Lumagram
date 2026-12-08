import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  Camera,
  ChevronDown,
  Copy,
  Globe,
  Grid3X3,
  Heart,
  MessageCircle,
  Plus,
  Search,
  Send,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import type { CreatorProfile, FeedPost } from '../types';
import { getFilterClass } from '../data/curatedData';
import { formatCount } from '../lib/imageUtils';
import { SafeImage } from './SafeImage';
import { VerifiedBadge } from './VerifiedBadge';
import { ProfileEngagementChart } from './ProfileEngagementChart';
import { FollowButton } from './FollowButton';

interface ProfileViewProps {
  profile: CreatorProfile;
  currentUserProfile?: CreatorProfile | null;
  allCreators: CreatorProfile[];
  followedIds: Set<string>;
  followersOfMeIds: Set<string>;
  pendingFollowIds: Set<string>;
  isOwnProfile: boolean;
  isSignedIn: boolean;
  isFollowing: boolean;
  hasStory?: boolean;
  authoredPosts: FeedPost[];
  followingPosts: FeedPost[];
  savedPosts: FeedPost[];
  likedPosts: FeedPost[];
  followingCountOverride?: number;
  onToggleFollow: (creatorId: string, username: string) => void;
  onMessageCreator: (creatorId: string) => void;
  onEditProfile: () => void;
  onOpenCreate: () => void;
  onOpenPost: (post: FeedPost) => void;
  onOpenProfile: (creatorId: string) => void;
  onOpenStory?: (creatorId: string) => void;
  onOpenAccountSwitcher?: () => void;
  onSignIn: () => void;
}

type ProfileTab = 'posts' | 'saved' | 'likes';
type ConnectionsModalMode = 'followers' | 'following' | null;

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  currentUserProfile,
  allCreators,
  followedIds,
  followersOfMeIds,
  pendingFollowIds,
  isOwnProfile,
  isSignedIn,
  isFollowing,
  hasStory = false,
  authoredPosts,
  followingPosts,
  savedPosts,
  likedPosts,
  followingCountOverride,
  onToggleFollow,
  onMessageCreator,
  onEditProfile,
  onOpenCreate,
  onOpenPost,
  onOpenProfile,
  onOpenStory,
  onOpenAccountSwitcher,
  onSignIn,
}) => {
  const [activeTab, setActiveTab] = useState<ProfileTab>('posts');
  const [showFollowingSheet, setShowFollowingSheet] = useState(false);
  const [showSuggestedStrip, setShowSuggestedStrip] = useState(false);
  const [connectionsModal, setConnectionsModal] = useState<ConnectionsModalMode>(null);
  const [connectionsSearch, setConnectionsSearch] = useState('');

  // Reset per-profile overlays when switching accounts
  useEffect(() => {
    setShowFollowingSheet(false);
    setShowSuggestedStrip(false);
    setConnectionsModal(null);
    setConnectionsSearch('');
  }, [profile.uid]);

  // Close overlays on Escape
  useEffect(() => {
    if (!showFollowingSheet && !connectionsModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowFollowingSheet(false);
        setConnectionsModal(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showFollowingSheet, connectionsModal]);

  const effectiveTab: ProfileTab = !isOwnProfile ? 'posts' : activeTab;
  const displayedPosts =
    effectiveTab === 'saved'
      ? savedPosts
      : effectiveTab === 'likes'
        ? likedPosts
        : authoredPosts;

  const displayedFollowing =
    typeof followingCountOverride === 'number'
      ? followingCountOverride
      : profile.followingCount;

  const displayedFollowers = profile.followersCount + (!isOwnProfile && isFollowing ? 1 : 0);
  const isFollowedByThisAccount = !isOwnProfile && followersOfMeIds.has(profile.uid);
  const isFollowPending = pendingFollowIds.has(profile.uid);

  const suggestedPeers = useMemo(() => {
    return allCreators
      .filter(
        (c) =>
          c.uid !== profile.uid &&
          c.uid !== currentUserProfile?.uid &&
          c.uid !== 'guest_viewer'
      )
      .slice(0, 6);
  }, [allCreators, profile.uid, currentUserProfile?.uid]);

  const connectionsList = useMemo(() => {
    if (!connectionsModal) return [];

    let list: CreatorProfile[] = [];
    if (isOwnProfile) {
      if (connectionsModal === 'following') {
        list = allCreators.filter(
          (c) => followedIds.has(c.uid) && c.uid !== profile.uid
        );
      } else {
        list = allCreators.filter(
          (c) => followersOfMeIds.has(c.uid) && c.uid !== profile.uid
        );
      }
    } else {
      const others = allCreators.filter(
        (c) =>
          c.uid !== profile.uid &&
          c.uid !== currentUserProfile?.uid &&
          c.uid !== 'guest_viewer'
      );
      if (connectionsModal === 'followers') {
        list = [...others];
        if (isFollowing && currentUserProfile) {
          list = [currentUserProfile, ...list];
        }
      } else {
        // Show a realistic subset of accounts this creator follows
        list = [...others].reverse().slice(0, Math.min(8, others.length));
      }
    }

    const q = connectionsSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) =>
        c.username.toLowerCase().includes(q) ||
        c.displayName.toLowerCase().includes(q)
    );
  }, [
    connectionsModal,
    connectionsSearch,
    isOwnProfile,
    allCreators,
    followedIds,
    followersOfMeIds,
    profile.uid,
    currentUserProfile,
    isFollowing,
  ]);

  const handleProfileFollowClick = () => {
    if (isFollowing) {
      setShowFollowingSheet(true);
    } else {
      onToggleFollow(profile.uid, profile.username);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {/* Profile Header */}
      <section className="flex flex-col sm:flex-row items-start sm:items-center gap-6 sm:gap-12 pb-8">
        <button
          type="button"
          onClick={() => onOpenStory && onOpenStory(profile.uid)}
          aria-label={`View ${profile.username} story`}
          className="shrink-0 focus:outline-none"
        >
          <div
            className={`p-[3px] rounded-full ${
              hasStory || isOwnProfile
                ? 'bg-gradient-to-tr from-yellow-400 via-rose-500 to-fuchsia-600'
                : 'bg-zinc-200 dark:bg-zinc-800'
            }`}
          >
            <div className="p-[3px] rounded-full bg-white dark:bg-[#050505]">
              <SafeImage
                src={profile.avatarUrl}
                alt={profile.displayName}
                className="w-24 h-24 sm:w-36 sm:h-36 rounded-full object-cover"
              />
            </div>
          </div>
        </button>

        <div className="flex-1 min-w-0 w-full space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            {isOwnProfile && onOpenAccountSwitcher ? (
              <button
                type="button"
                onClick={onOpenAccountSwitcher}
                aria-label="Switch user account"
                className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white inline-flex items-center gap-1.5 hover:opacity-75 transition-opacity"
              >
                <span>{profile.username}</span>
                {profile.isVerified && <VerifiedBadge className="w-4 h-4" />}
                <ChevronDown className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
              </button>
            ) : (
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white inline-flex items-center gap-1.5">
                <span>{profile.username}</span>
                {profile.isVerified && <VerifiedBadge className="w-4 h-4" />}
              </h1>
            )}

            {isOwnProfile ? (
              isSignedIn ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={onEditProfile}
                    className="px-4 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors whitespace-nowrap"
                  >
                    Edit profile
                  </button>
                  {onOpenAccountSwitcher && (
                    <button
                      type="button"
                      onClick={onOpenAccountSwitcher}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors whitespace-nowrap"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      Switch
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onOpenCreate}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0095F6] text-white text-xs font-semibold hover:bg-[#1877F2] transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New post
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="px-4 py-1.5 rounded-lg bg-[#0095F6] text-white text-xs font-semibold hover:bg-[#1877F2] transition-colors whitespace-nowrap"
                >
                  Sign in with Google
                </button>
              )
            ) : (
              <div className="flex items-center gap-2 flex-wrap">
                <FollowButton
                  variant="profile"
                  isFollowing={isFollowing}
                  isFollowedBy={isFollowedByThisAccount}
                  isPending={isFollowPending}
                  username={profile.username}
                  onClick={handleProfileFollowClick}
                />
                <button
                  type="button"
                  onClick={() => onMessageCreator(profile.uid)}
                  className="px-4 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors whitespace-nowrap"
                >
                  Message
                </button>
                <button
                  type="button"
                  onClick={() => setShowSuggestedStrip((v) => !v)}
                  aria-label="Toggle suggested accounts"
                  aria-expanded={showSuggestedStrip}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                    showSuggestedStrip
                      ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Interactive Tabular Counts */}
          <div className="flex items-center gap-7 text-sm">
            <div>
              <span className="font-semibold font-mono-num text-zinc-950 dark:text-white">
                {formatCount(authoredPosts.length)}
              </span>{' '}
              <span className="text-zinc-600 dark:text-zinc-400">
                {authoredPosts.length === 1 ? 'post' : 'posts'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setConnectionsSearch('');
                setConnectionsModal('followers');
              }}
              className="hover:opacity-75 transition-opacity focus:outline-none text-left"
            >
              <span className="font-semibold font-mono-num text-zinc-950 dark:text-white">
                {formatCount(displayedFollowers)}
              </span>{' '}
              <span className="text-zinc-600 dark:text-zinc-400">followers</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setConnectionsSearch('');
                setConnectionsModal('following');
              }}
              className="hover:opacity-75 transition-opacity focus:outline-none text-left"
            >
              <span className="font-semibold font-mono-num text-zinc-950 dark:text-white">
                {formatCount(displayedFollowing)}
              </span>{' '}
              <span className="text-zinc-600 dark:text-zinc-400">following</span>
            </button>
          </div>

          {/* Display Name, Bio & Website */}
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-zinc-950 dark:text-white">
              {profile.displayName}
            </p>
            {profile.bio && (
              <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed max-w-lg">
                {profile.bio}
              </p>
            )}
            {profile.website && (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00376B] dark:text-[#E0F1FF] pt-0.5">
                <Globe className="w-3.5 h-3.5" />
                <span>{profile.website}</span>
              </p>
            )}
            {!isOwnProfile && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 pt-1">
                {isFollowedByThisAccount && isFollowing
                  ? 'You follow each other'
                  : isFollowedByThisAccount
                    ? 'Follows you'
                    : profile.mutualContext || ''}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Expandable Suggested Accounts Strip (Instagram Similar Accounts) */}
      {!isOwnProfile && showSuggestedStrip && suggestedPeers.length > 0 && (
        <section
          aria-label="Suggested accounts"
          className="mb-8 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Suggested for you
            </h2>
            <button
              type="button"
              onClick={() => setShowSuggestedStrip(false)}
              aria-label="Close suggested accounts"
              className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1">
            {suggestedPeers.map((peer) => {
              const peerFollowed = followedIds.has(peer.uid);
              return (
                <div
                  key={peer.uid}
                  className="w-36 shrink-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3 flex flex-col items-center text-center gap-2"
                >
                  <button
                    type="button"
                    onClick={() => onOpenProfile(peer.uid)}
                    className="flex flex-col items-center gap-1.5 min-w-0 w-full focus:outline-none"
                  >
                    <SafeImage
                      src={peer.avatarUrl}
                      alt={peer.displayName}
                      className="w-14 h-14 rounded-full object-cover"
                    />
                    <p className="text-xs font-semibold text-zinc-950 dark:text-white truncate max-w-full inline-flex items-center gap-0.5 hover:underline">
                      <span className="truncate">{peer.username}</span>
                      {peer.isVerified && <VerifiedBadge className="w-3 h-3 shrink-0" />}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate max-w-full">
                      {peer.displayName}
                    </p>
                  </button>
                  <FollowButton
                    variant="compact"
                    isFollowing={peerFollowed}
                    isFollowedBy={followersOfMeIds.has(peer.uid)}
                    isPending={pendingFollowIds.has(peer.uid)}
                    username={peer.username}
                    onClick={() => onToggleFollow(peer.uid, peer.username)}
                    className="w-full mt-auto"
                  />
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Story Highlights Strip */}
      {profile.highlights && profile.highlights.length > 0 && (
        <section
          aria-label="Story highlights"
          className="flex items-center gap-6 overflow-x-auto no-scrollbar pb-8 border-b border-zinc-200 dark:border-zinc-800"
        >
          {profile.highlights.map((hl) => (
            <button
              key={hl.id}
              type="button"
              onClick={() => onOpenStory && onOpenStory(hl.storyCreatorId)}
              className="flex flex-col items-center gap-1.5 shrink-0 group focus:outline-none"
            >
              <div className="p-[2px] rounded-full border border-zinc-300 dark:border-zinc-700 group-hover:border-zinc-500 transition-colors">
                <div className="p-[2px] rounded-full bg-white dark:bg-[#050505]">
                  <SafeImage
                    src={hl.coverUrl}
                    alt={hl.title}
                    className="w-16 h-16 rounded-full object-cover"
                  />
                </div>
              </div>
              <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200 max-w-[74px] truncate">
                {hl.title}
              </span>
            </button>
          ))}
        </section>
      )}

      {/* 7-Day Engagement Chart (D3) — shown within My Profile */}
      {isOwnProfile && (
        <ProfileEngagementChart
          authoredPosts={authoredPosts}
          followingPosts={followingPosts}
          onOpenCreate={onOpenCreate}
        />
      )}

      {/* Profile Tabs */}
      <div
        className={`flex items-center justify-center gap-8 border-b border-zinc-200 dark:border-zinc-800 ${
          !profile.highlights?.length ? 'border-t border-zinc-200 dark:border-zinc-800' : ''
        }`}
      >
        <button
          type="button"
          onClick={() => setActiveTab('posts')}
          className={`flex items-center gap-2 py-3.5 text-xs font-semibold tracking-wide border-t-2 -mt-px transition-colors whitespace-nowrap ${
            effectiveTab === 'posts'
              ? 'border-zinc-950 dark:border-white text-zinc-950 dark:text-white'
              : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          <Grid3X3 className="w-3.5 h-3.5" />
          Posts
        </button>

        {isOwnProfile && (
          <>
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              className={`flex items-center gap-2 py-3.5 text-xs font-semibold tracking-wide border-t-2 -mt-px transition-colors whitespace-nowrap ${
                effectiveTab === 'saved'
                  ? 'border-zinc-950 dark:border-white text-zinc-950 dark:text-white'
                  : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              Saved ({savedPosts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('likes')}
              className={`flex items-center gap-2 py-3.5 text-xs font-semibold tracking-wide border-t-2 -mt-px transition-colors whitespace-nowrap ${
                effectiveTab === 'likes'
                  ? 'border-zinc-950 dark:border-white text-zinc-950 dark:text-white'
                  : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              Liked ({likedPosts.length})
            </button>
          </>
        )}
      </div>

      {/* 3-Column Photo Grid */}
      {displayedPosts.length === 0 ? (
        <div className="py-16 text-center space-y-3">
          <div className="w-14 h-14 rounded-full border border-zinc-300 dark:border-zinc-700 flex items-center justify-center mx-auto text-zinc-400">
            <Camera className="w-6 h-6" />
          </div>
          <h2 className="text-base font-semibold text-zinc-950 dark:text-white">
            {effectiveTab === 'saved'
              ? 'No saved photographs yet'
              : effectiveTab === 'likes'
                ? 'No liked posts yet'
                : 'Share your first photograph'}
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-xs mx-auto">
            {effectiveTab === 'saved'
              ? 'Bookmark any post from the feed or Explore to collect inspiration here.'
              : effectiveTab === 'likes'
                ? 'Double-tap or press the heart on frames you admire.'
                : 'Published frames appear directly on your profile grid and community feed.'}
          </p>
          {isOwnProfile && effectiveTab === 'posts' && (
            <button
              type="button"
              onClick={onOpenCreate}
              className="mt-2 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0095F6] text-white text-sm font-semibold hover:bg-[#1877F2] transition-colors"
            >
              <Plus className="w-4 h-4" />
              Create post
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1 sm:gap-1.5 mt-4">
          {displayedPosts.map((post) => {
            const isCarousel = Boolean(post.images && post.images.length > 1);
            return (
              <button
                key={post.id}
                type="button"
                onClick={() => onOpenPost(post)}
                className="group relative aspect-square overflow-hidden bg-zinc-100 dark:bg-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0095F6]"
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
                    className="absolute top-2.5 right-2.5 text-white drop-shadow-md"
                  >
                    <Copy className="w-4 h-4" />
                  </span>
                )}
                <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-5 text-white text-sm font-semibold">
                  <span className="inline-flex items-center gap-1.5 font-mono-num">
                    <Heart className="w-4 h-4 fill-white" />
                    {formatCount(post.likesCount)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono-num">
                    <MessageCircle className="w-4 h-4 fill-white" />
                    {post.commentsCount}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Instagram-Style Following Options Modal (Unfollow confirmation & account actions) */}
      {showFollowingSheet && !isOwnProfile && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Manage following ${profile.username}`}
          onClick={() => setShowFollowingSheet(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-2xl"
          >
            <div className="p-5 flex flex-col items-center text-center border-b border-zinc-200 dark:border-zinc-800">
              <SafeImage
                src={profile.avatarUrl}
                alt={profile.displayName}
                className="w-16 h-16 rounded-full object-cover mb-2.5"
              />
              <p className="text-sm font-semibold text-zinc-950 dark:text-white inline-flex items-center gap-1">
                <span>{profile.username}</span>
                {profile.isVerified && <VerifiedBadge />}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {profile.displayName}
              </p>
            </div>

            <div className="divide-y divide-zinc-200/80 dark:divide-zinc-800/80 text-sm">
              <button
                type="button"
                onClick={() => {
                  setShowFollowingSheet(false);
                  onMessageCreator(profile.uid);
                }}
                className="w-full px-4 py-3 flex items-center justify-center gap-2 font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>Send message</span>
              </button>

              {hasStory && onOpenStory && (
                <button
                  type="button"
                  onClick={() => {
                    setShowFollowingSheet(false);
                    onOpenStory(profile.uid);
                  }}
                  className="w-full px-4 py-3 font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
                >
                  View story
                </button>
              )}

              <button
                type="button"
                disabled={isFollowPending}
                onClick={() => {
                  setShowFollowingSheet(false);
                  onToggleFollow(profile.uid, profile.username);
                }}
                className="w-full px-4 py-3 flex items-center justify-center gap-2 font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors disabled:opacity-50"
              >
                <UserMinus className="w-4 h-4" />
                <span>Unfollow</span>
              </button>

              <button
                type="button"
                onClick={() => setShowFollowingSheet(false)}
                className="w-full px-4 py-3 font-medium text-zinc-500 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Followers / Following Interactive Modal */}
      {connectionsModal && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={connectionsModal === 'followers' ? 'Followers' : 'Following'}
          onClick={() => setConnectionsModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[78vh] rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <span className="w-8" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-white capitalize">
                {connectionsModal}
              </h2>
              <button
                type="button"
                onClick={() => setConnectionsModal(null)}
                aria-label="Close list"
                className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-900">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={connectionsSearch}
                  onChange={(e) => setConnectionsSearch(e.target.value)}
                  placeholder="Search people..."
                  className="w-full rounded-lg bg-zinc-100 dark:bg-zinc-900 pl-8 pr-3 py-1.5 text-xs text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-900">
              {connectionsList.length === 0 ? (
                <div className="py-12 px-6 text-center space-y-1.5">
                  <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                    {connectionsSearch.trim()
                      ? 'No matching accounts'
                      : connectionsModal === 'following'
                        ? 'Not following anyone yet'
                        : 'No followers to show yet'}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {connectionsSearch.trim()
                      ? 'Try a different username or display name.'
                      : 'Accounts you follow will appear right here.'}
                  </p>
                </div>
              ) : (
                connectionsList.map((account) => {
                  const isSelf =
                    account.uid === currentUserProfile?.uid ||
                    account.uid === 'guest_viewer';
                  const followingThisAccount = followedIds.has(account.uid);
                  return (
                    <div
                      key={account.uid}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setConnectionsModal(null);
                          onOpenProfile(account.uid);
                        }}
                        className="flex items-center gap-3 min-w-0 text-left"
                      >
                        <SafeImage
                          src={account.avatarUrl}
                          alt={account.displayName}
                          className="w-10 h-10 rounded-full object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-950 dark:text-white truncate hover:underline inline-flex items-center gap-1">
                            <span>{account.username}</span>
                            {account.isVerified && <VerifiedBadge className="w-3 h-3" />}
                          </p>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                            {account.displayName}
                          </p>
                        </div>
                      </button>

                      {!isSelf && (
                        <FollowButton
                          variant="compact"
                          isFollowing={followingThisAccount}
                          isFollowedBy={followersOfMeIds.has(account.uid)}
                          isPending={pendingFollowIds.has(account.uid)}
                          username={account.username}
                          onClick={() => onToggleFollow(account.uid, account.username)}
                        />
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
