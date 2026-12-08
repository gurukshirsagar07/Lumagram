export type NavTab =
  | 'home'
  | 'search'
  | 'explore'
  | 'reels'
  | 'messages'
  | 'notifications'
  | 'profile';

export type AspectRatioOption = '1:1' | '3:4' | '4:3';

export type FilterName =
  | 'Original'
  | 'Clarendon'
  | 'Juno'
  | 'Lark'
  | 'Moon'
  | 'Aden'
  | 'Reyes';

export interface StoryHighlight {
  id: string;
  title: string;
  coverUrl: string;
  storyCreatorId: string;
}

export interface CreatorProfile {
  uid: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  website: string;
  followersCount: number;
  followingCount: number;
  isCurated?: boolean;
  isVerified?: boolean;
  mutualContext?: string;
  note?: string;
  highlights?: StoryHighlight[];
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorUsername: string;
  authorAvatarUrl: string;
  text: string;
  createdAtMs: number;
  source: 'curated' | 'firestore' | 'note';
}

export interface FeedPost {
  id: string;
  source: 'curated' | 'firestore';
  authorId: string;
  authorUsername: string;
  authorDisplayName: string;
  authorAvatarUrl: string;
  authorVerified?: boolean;
  imageUrl: string;
  images?: string[];
  aspectRatio: AspectRatioOption;
  caption: string;
  location: string;
  filterName: FilterName;
  category:
    | 'Street'
    | 'Travel'
    | 'Food'
    | 'Architecture'
    | 'Craft'
    | 'Nature'
    | 'Music'
    | 'Community';
  cameraSpec?: string;
  likesCount: number;
  likedByPreview?: { username: string; avatarUrl: string }[];
  commentsCount: number;
  createdAtMs: number;
  initialComments?: PostComment[];
}

export interface ReelItem {
  id: string;
  postId: string;
  creatorId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  isVerified?: boolean;
  imageUrl: string;
  caption: string;
  audioTitle: string;
  location: string;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
}

export interface StorySlide {
  id: string;
  imageUrl: string;
  caption: string;
  location: string;
  timestampLabel: string;
}

export interface StoryGroup {
  id: string;
  creatorId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  isVerified?: boolean;
  slides: StorySlide[];
}

export interface DirectMessageItem {
  id: string;
  threadId: string;
  sender: 'me' | 'peer';
  text: string;
  createdAtMs: number;
}

export interface SavedRecord {
  postId: string;
  imageUrl: string;
  caption: string;
  authorUsername: string;
  createdAtMs: number;
}

export interface ActivityNotification {
  id: string;
  actorUsername: string;
  actorAvatarUrl: string;
  actorId?: string;
  actionText: string;
  postThumbnail?: string;
  postId?: string;
  timestampLabel: string;
  type: 'like' | 'comment' | 'follow' | 'save';
}
