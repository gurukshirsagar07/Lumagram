# Lumagram Firestore Security Specification

## 1. Data Invariants
1. **No PII in Public Profiles**: `/users/{userId}` stores only public profile attributes (`username`, `displayName`, `bio`, `avatarUrl`, `website`, `isPublic`). Email addresses, phone numbers, and private credentials are never written to Firestore.
2. **Verified Identity**: Every write requires `request.auth != null` and `request.auth.token.email_verified == true`.
3. **Strict Ownership**: A user can only create or modify their own profile, likes, bookmarks, follows, direct messages, and editorial notes. A post can only be edited or deleted by its `authorId`.
4. **Master Gate Relational Integrity**: Posts require an existing `/users/{uid}` profile. Comments require an existing public `/posts/{postId}`. All user subcollections require an existing `/users/{userId}`.
5. **Atomic Counters (`existsAfter` / `getAfter`)**: Incrementing or decrementing `likesCount` on `/posts/{postId}` is only permitted within the exact same atomic batch that creates or deletes `/users/{uid}/likes/{postId}`. Incrementing `commentsCount` on `/posts/{postId}` is only permitted within the exact same atomic batch that creates `/posts/{postId}/comments/{lastCommentId}`.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`; `createdAt`, `authorId`, and `uid` are immutable after creation.
7. **Query Enforcement**: Every `allow list` rule validates `resource.data` directly (`visibility == 'public'`, `isPublic == true`, or `userId == request.auth.uid`) with zero `get()`/`exists()` reads inside `list`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Ghost Field Injection on Profile Create**: Adding `isAdmin: true` or `role: "superadmin"` to `/users/{uid}` -> MUST FAIL (`hasOnly`).
2. **Identity Spoofing on Post Create**: Setting `authorId` to another user's UID -> MUST FAIL (`authorId == request.auth.uid`).
3. **Counter Forgery on Post Create**: Creating a post with `likesCount: 9999` -> MUST FAIL (`likesCount == 0`).
4. **Detached Like Counter Inflation**: Updating `posts/{postId}` `likesCount + 1` without creating `/users/{uid}/likes/{postId}` in the same batch -> MUST FAIL (`existsAfter`).
5. **Multi-Step Like Jump**: Updating `posts/{postId}` `likesCount` by `+5` in one batch -> MUST FAIL (`likesCount == existing().likesCount + 1`).
6. **Timestamp Spoofing**: Sending a backdated client timestamp for `createdAt` or `updatedAt` -> MUST FAIL (`== request.time`).
7. **Immutable Field Mutation**: Attempting to change `authorId` or `createdAt` during a caption edit -> MUST FAIL (`affectedKeys().hasOnly(['caption', 'location', 'updatedAt'])`).
8. **Cross-User Bookmark Snooping**: Reading `/users/{otherUid}/saved/{postId}` as a different signed-in user -> MUST FAIL (`userId == request.auth.uid`).
9. **Path ID Poisoning**: Creating `/posts/../../bad!id` or a 200-char ID -> MUST FAIL (`isValidId`).
10. **Value Poisoning (Oversized Caption)**: Updating `caption` to a 600-character string -> MUST FAIL (`isValidPost` size bound `<= 500`).
11. **Unverified Email Write**: Attempting any write with `email_verified: false` -> MUST FAIL (`isVerified()`).
12. **Orphan Comment Injection**: Creating a comment under a non-existent `/posts/ghost_post/comments/c1` -> MUST FAIL (`exists()`).
