import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Search, Send } from 'lucide-react';
import type { CreatorProfile, DirectMessageItem } from '../types';
import { formatRelativeTime, LIMITS } from '../lib/imageUtils';
import { SafeImage } from './SafeImage';
import { VerifiedBadge } from './VerifiedBadge';
import { FollowButton } from './FollowButton';

interface MessagesViewProps {
  creators: CreatorProfile[];
  currentUserAvatar: string;
  currentUsername: string;
  threads: Record<string, DirectMessageItem[]>;
  activeThreadId: string;
  followedIds: Set<string>;
  followersOfMeIds?: Set<string>;
  pendingFollowIds?: Set<string>;
  onSelectThread: (creatorId: string) => void;
  onSendMessage: (creatorId: string, text: string) => Promise<void>;
  onOpenProfile: (creatorId: string) => void;
  onToggleFollow: (creatorId: string, username: string) => void;
}

export const MessagesView: React.FC<MessagesViewProps> = ({
  creators,
  currentUserAvatar,
  currentUsername,
  threads,
  activeThreadId,
  followedIds,
  followersOfMeIds,
  pendingFollowIds,
  onSelectThread,
  onSendMessage,
  onOpenProfile,
  onToggleFollow,
}) => {
  const [draft, setDraft] = useState('');
  const [threadSearch, setThreadSearch] = useState('');
  const [myNote, setMyNote] = useState('Out shooting golden hour');
  const [editingNote, setEditingNote] = useState(false);
  const [sending, setSending] = useState(false);
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const filteredCreators = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    if (!q) return creators;
    return creators.filter(
      (c) =>
        c.displayName.toLowerCase().includes(q) ||
        c.username.toLowerCase().includes(q)
    );
  }, [creators, threadSearch]);

  const activeCreator =
    creators.find((c) => c.uid === activeThreadId) || creators[0];
  const activeMessages = activeCreator ? threads[activeCreator.uid] || [] : [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages.length, activeCreator?.uid]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCreator) return;
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    setSending(true);
    try {
      await onSendMessage(activeCreator.uid, trimmed);
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto h-[calc(100vh-8rem)] md:h-[calc(100vh-3rem)] border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 bg-white dark:bg-zinc-950">
      {/* Left Conversation List + Instagram Notes Bar */}
      <div
        className={`md:col-span-4 border-r border-zinc-200 dark:border-zinc-800 flex flex-col overflow-hidden ${
          mobileShowChat ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="px-4 pt-4 pb-3 border-b border-zinc-200 dark:border-zinc-800 space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-zinc-950 dark:text-white truncate">
              {currentUsername}
            </h1>
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {creators.length} chats
            </span>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={threadSearch}
              onChange={(e) => setThreadSearch(e.target.value)}
              placeholder="Search people..."
              className="w-full rounded-lg bg-zinc-100 dark:bg-zinc-900 pl-8 pr-3 py-1.5 text-xs text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none"
            />
          </div>

          {/* Instagram Notes Row */}
          <div className="flex items-start gap-3 overflow-x-auto no-scrollbar pt-2 pb-1">
            {/* Your Note */}
            <div className="flex flex-col items-center shrink-0 w-[68px]">
              <button
                type="button"
                onClick={() => setEditingNote((v) => !v)}
                className="relative flex flex-col items-center group"
              >
                <span className="mb-1 px-2 py-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-[10px] leading-tight text-zinc-700 dark:text-zinc-300 max-w-[68px] line-clamp-2 text-center">
                  {myNote || 'Leave a note'}
                </span>
                <SafeImage
                  src={currentUserAvatar}
                  alt="Your note"
                  className="w-11 h-11 rounded-full object-cover ring-1 ring-zinc-200 dark:ring-zinc-800"
                />
              </button>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1 truncate max-w-full">
                Your note
              </span>
            </div>

            {creators.slice(0, 7).map((creator) => (
              <button
                key={creator.uid}
                type="button"
                onClick={() => {
                  onSelectThread(creator.uid);
                  setMobileShowChat(true);
                }}
                className="flex flex-col items-center shrink-0 w-[68px] group"
              >
                <span className="mb-1 px-2 py-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-[10px] leading-tight text-zinc-700 dark:text-zinc-300 max-w-[68px] line-clamp-2 text-center">
                  {creator.note || 'Active now'}
                </span>
                <SafeImage
                  src={creator.avatarUrl}
                  alt={creator.displayName}
                  className="w-11 h-11 rounded-full object-cover ring-1 ring-zinc-200 dark:ring-zinc-800 group-hover:scale-105 transition-transform"
                />
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1 truncate max-w-full">
                  {creator.displayName.split(' ')[0]}
                </span>
              </button>
            ))}
          </div>

          {editingNote && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setEditingNote(false);
              }}
              className="flex items-center gap-1.5 pt-1"
            >
              <input
                type="text"
                value={myNote}
                onChange={(e) => setMyNote(e.target.value)}
                maxLength={45}
                placeholder="Share a short note..."
                className="flex-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1 text-xs text-zinc-950 dark:text-white focus:outline-none"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded-lg bg-[#0095F6] text-white text-xs font-semibold"
              >
                Save
              </button>
            </form>
          )}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-900">
          {filteredCreators.map((creator) => {
            const list = threads[creator.uid] || [];
            const lastMsg = list[list.length - 1];
            const isActive = activeCreator?.uid === creator.uid;
            return (
              <button
                key={creator.uid}
                type="button"
                onClick={() => {
                  onSelectThread(creator.uid);
                  setMobileShowChat(true);
                }}
                className={`w-full px-4 py-3 flex items-center gap-3 text-left transition-colors ${
                  isActive
                    ? 'bg-zinc-100 dark:bg-zinc-900'
                    : 'hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
                }`}
              >
                <SafeImage
                  src={creator.avatarUrl}
                  alt={creator.displayName}
                  className="w-12 h-12 rounded-full object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-zinc-950 dark:text-white truncate inline-flex items-center gap-1">
                      <span>{creator.displayName}</span>
                      {creator.isVerified && <VerifiedBadge className="w-3 h-3" />}
                    </span>
                    {lastMsg && (
                      <span className="text-[11px] text-zinc-400 shrink-0">
                        {formatRelativeTime(lastMsg.createdAtMs)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    {lastMsg
                      ? `${lastMsg.sender === 'me' ? 'You: ' : ''}${lastMsg.text}`
                      : `Message @${creator.username}`}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Active Thread */}
      <div
        className={`md:col-span-8 flex flex-col overflow-hidden ${
          mobileShowChat ? 'flex' : 'hidden md:flex'
        }`}
      >
        {activeCreator && (
          <>
            <div className="px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileShowChat(false)}
                  aria-label="Back to conversations"
                  className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenProfile(activeCreator.uid)}
                  className="flex items-center gap-3 text-left min-w-0"
                >
                  <SafeImage
                    src={activeCreator.avatarUrl}
                    alt={activeCreator.displayName}
                    className="w-9 h-9 rounded-full object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-zinc-950 dark:text-white truncate hover:underline inline-flex items-center gap-1">
                      <span>{activeCreator.displayName}</span>
                      {activeCreator.isVerified && <VerifiedBadge />}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                      @{activeCreator.username}
                    </p>
                  </div>
                </button>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <FollowButton
                  variant="compact"
                  isFollowing={followedIds.has(activeCreator.uid)}
                  isFollowedBy={followersOfMeIds?.has(activeCreator.uid)}
                  isPending={pendingFollowIds?.has(activeCreator.uid)}
                  username={activeCreator.username}
                  onClick={() => onToggleFollow(activeCreator.uid, activeCreator.username)}
                />
                <button
                  type="button"
                  onClick={() => onOpenProfile(activeCreator.uid)}
                  className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 whitespace-nowrap shrink-0"
                >
                  View profile
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              <div className="text-center pb-4">
                <SafeImage
                  src={activeCreator.avatarUrl}
                  alt={activeCreator.displayName}
                  className="w-16 h-16 rounded-full object-cover mx-auto mb-2"
                />
                <p className="text-sm font-semibold text-zinc-950 dark:text-white inline-flex items-center gap-1">
                  <span>{activeCreator.displayName}</span>
                  {activeCreator.isVerified && <VerifiedBadge />}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 max-w-xs mx-auto">
                  {activeCreator.bio}
                </p>
              </div>

              {activeMessages.map((msg) => {
                const isMine = msg.sender === 'me';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                        isMine
                          ? 'bg-[#0095F6] text-white rounded-br-sm'
                          : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 rounded-bl-sm'
                      }`}
                    >
                      <p className="break-words">{msg.text}</p>
                      <p
                        className={`text-[10px] mt-1 ${
                          isMine
                            ? 'text-white/75 text-right'
                            : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                      >
                        {formatRelativeTime(msg.createdAtMs)}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={handleSend}
              className="p-3.5 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-2.5"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={LIMITS.messageMax}
                placeholder={`Message ${activeCreator.displayName}...`}
                className="flex-1 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-4 py-2.5 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-zinc-500"
              />
              <button
                type="submit"
                disabled={!draft.trim() || sending}
                aria-label="Send message"
                className="w-10 h-10 rounded-full bg-[#0095F6] text-white flex items-center justify-center hover:bg-[#1877F2] disabled:opacity-35 transition-colors shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
