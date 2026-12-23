# Security Specification: Trạng Nguyên Tiếng Việt

## 1. Data Invariants
1. **Default Deny**: All paths not explicitly matched return `PERMISSION_DENIED`.
2. **PII Isolation**: `email` lives strictly inside `/users/{userId}` and can ONLY be read or written by the matching authenticated owner (`request.auth.uid == userId`). `/leaderboard/{userId}` strictly forbids any PII field via `keys().hasOnly(...)`.
3. **Owner Integrity**: Every document under `/users/{userId}` (including `attempts` and `topicStats`) and `/leaderboard/{userId}` enforces `data.userId == request.auth.uid` (or `data.uid == request.auth.uid`) and path variable equality `userId == request.auth.uid`.
4. **Verified Auth for Writes**: All write operations require `request.auth != null && request.auth.token.email_verified == true`.
5. **Immutable Ownership & Timestamps**: `uid`/`userId`/`id`/`topicId` and `createdAt`/`completedAt` cannot be modified after creation. Server timestamps must equal `request.time`.
6. **Attempt Terminal State**: Documents in `/users/{userId}/attempts/{attemptId}` are immutable once created (`allow update: if false`).
7. **Strict Score Bounds**: `score` is bounded `[0, 300]`, `percentage` is `[0, 100]`, `wrongQuestionIds` is bounded to `<= 50` strings, `displayName` is `1..50` chars, `className` is `0..30` chars.
8. **Secure List Queries**: `attempts` and `topicStats` lists enforce `resource.data.userId == request.auth.uid`; `leaderboard` lists enforce `resource.data.isPublic == true`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-user profile read**: User B attempts `GET /users/userA`. Expected: `PERMISSION_DENIED`.
2. **Identity spoofing on attempt create**: User A creates `/users/userA/attempts/a1` with `userId: "userB"`. Expected: `PERMISSION_DENIED`.
3. **Shadow field on leaderboard**: User A writes `/leaderboard/userA` including `email: "a@b.com"` or `isAdmin: true`. Expected: `PERMISSION_DENIED`.
4. **Out-of-bounds score poisoning**: User A writes `/leaderboard/userA` with `bestScore: 9999`. Expected: `PERMISSION_DENIED`.
5. **Forged timestamp**: User A creates `/users/userA` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`. Expected: `PERMISSION_DENIED`.
6. **Tampering completed attempt**: User A sends `UPDATE` to `/users/userA/attempts/a1`. Expected: `PERMISSION_DENIED`.
7. **ID poisoning**: User A creates `/users/userA/attempts/${'a'.repeat(200)}`. Expected: `PERMISSION_DENIED`.
8. **Unbounded wrongQuestionIds array**: User A submits 60 items in `wrongQuestionIds`. Expected: `PERMISSION_DENIED`.
9. **Wrong element type in array**: User A submits `wrongQuestionIds: [123]`. Expected: `PERMISSION_DENIED`.
10. **Cross-user leaderboard overwrite**: User B attempts `UPDATE /leaderboard/userA`. Expected: `PERMISSION_DENIED`.
11. **Unverified email write**: User with `email_verified: false` attempts `CREATE /leaderboard/userA`. Expected: `PERMISSION_DENIED`.
12. **Blanket users list**: User A attempts `LIST /users`. Expected: `PERMISSION_DENIED`.
