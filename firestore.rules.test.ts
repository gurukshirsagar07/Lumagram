/**
 * Phase 0 Payload-First Security Test Suite for Lumagram Firestore Rules.
 * Verifies all 12 Dirty Dozen adversarial payloads are rejected with PERMISSION_DENIED.
 */

export interface AdversarialCase {
  id: number;
  name: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 1,
    name: 'Ghost field injection on profile create',
    operation: 'create',
    path: '/users/user_a',
    auth: { uid: 'user_a', email_verified: true },
    payload: {
      uid: 'user_a',
      username: 'user_a',
      displayName: 'User A',
      bio: '',
      avatarUrl: '',
      website: '',
      isPublic: true,
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Identity spoofing on post create',
    operation: 'create',
    path: '/posts/post_1',
    auth: { uid: 'user_a', email_verified: true },
    payload: {
      authorId: 'user_b',
      authorUsername: 'user_b',
      authorDisplayName: 'User B',
      authorAvatarUrl: '',
      imageUrl: '/src/assets/images/post_kyoto_morning_1795145862274.jpg',
      aspectRatio: '3:4',
      caption: 'Spoofed',
      location: 'Kyoto',
      filterName: 'Original',
      likesCount: 0,
      commentsCount: 0,
      lastCommentId: '',
      visibility: 'public',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Counter forgery on post create',
    operation: 'create',
    path: '/posts/post_2',
    auth: { uid: 'user_a', email_verified: true },
    payload: {
      authorId: 'user_a',
      authorUsername: 'user_a',
      authorDisplayName: 'User A',
      authorAvatarUrl: '',
      imageUrl: '/src/assets/images/post_espresso_bar_1795145862640.jpg',
      aspectRatio: '1:1',
      caption: 'Fake likes',
      location: '',
      filterName: 'Original',
      likesCount: 9999,
      commentsCount: 0,
      lastCommentId: '',
      visibility: 'public',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Detached like counter inflation without atomic like document',
    operation: 'update',
    path: '/posts/post_1',
    auth: { uid: 'user_b', email_verified: true },
    payload: { likesCount: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Multi-step like count jump (+5)',
    operation: 'update',
    path: '/posts/post_1',
    auth: { uid: 'user_b', email_verified: true },
    payload: { likesCount: 5 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Backdated client timestamp spoofing',
    operation: 'create',
    path: '/posts/post_3',
    auth: { uid: 'user_a', email_verified: true },
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Immutable authorId mutation during caption update',
    operation: 'update',
    path: '/posts/post_1',
    auth: { uid: 'user_a', email_verified: true },
    payload: { authorId: 'user_c', caption: 'Hijacked' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Cross-user saved bookmark read',
    operation: 'get',
    path: '/users/user_b/saved/post_1',
    auth: { uid: 'user_a', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Path ID poisoning with invalid characters',
    operation: 'create',
    path: '/posts/bad!id$poison',
    auth: { uid: 'user_a', email_verified: true },
    payload: {},
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Value poisoning with oversized caption (>500 chars)',
    operation: 'update',
    path: '/posts/post_1',
    auth: { uid: 'user_a', email_verified: true },
    payload: { caption: 'x'.repeat(600) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Unverified email user write attempt',
    operation: 'create',
    path: '/users/user_unverified',
    auth: { uid: 'user_unverified', email_verified: false },
    payload: {},
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Orphan comment creation on nonexistent parent post',
    operation: 'create',
    path: '/posts/nonexistent_post/comments/c1',
    auth: { uid: 'user_a', email_verified: true },
    payload: {
      postId: 'nonexistent_post',
      authorId: 'user_a',
      authorUsername: 'user_a',
      authorAvatarUrl: '',
      text: 'Orphan comment',
      visibility: 'public',
    },
    expected: 'PERMISSION_DENIED',
  },
];
