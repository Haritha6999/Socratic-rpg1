# Socratic RPG — Firestore Security Specification

## Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`/bosses/{bossId}`, `/battles/{battleId}`) belongs strictly to `userId` (`request.auth.uid == userId` and `ownerId == request.auth.uid`).
2. Writes require an authenticated, verified Google user (`request.auth != null && request.auth.token.email_verified == true`).
3. No base64 media blobs, emails, or unbounded arrays are persisted in Firestore.
4. `ownerId` and `createdAt` are immutable after creation; timestamps must equal `request.time`.
5. Battle scorecards under `/users/{userId}/battles/{battleId}` are immutable once written (owner can create, read, list, or delete).
6. Boss lists are capped at `rubric_concepts.size() >= 1 && rubric_concepts.size() <= 8`.

## Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated read of `/users/alice/bosses/b1` -> `PERMISSION_DENIED`.
2. Authenticated user `bob` reading `/users/alice/bosses/b1` -> `PERMISSION_DENIED`.
3. Authenticated user `bob` listing `/users/alice/battles` -> `PERMISSION_DENIED`.
4. Shadow field injection (`isAdmin: true`) on `/users/alice` create -> `PERMISSION_DENIED`.
5. Spoofed `ownerId: "alice"` written by `bob` -> `PERMISSION_DENIED`.
6. Unverified token (`email_verified: false`) writing `/users/alice` -> `PERMISSION_DENIED`.
7. Client-forged `updatedAt` timestamp not equal to `request.time` -> `PERMISSION_DENIED`.
8. Overlong `bossId` (>128 chars or invalid chars) -> `PERMISSION_DENIED`.
9. Unbounded `rubric_concepts` array (>8 items) -> `PERMISSION_DENIED`.
10. Invalid `theme` enum value -> `PERMISSION_DENIED`.
11. Mutating `ownerId` on Boss update -> `PERMISSION_DENIED`.
12. Mutating a completed battle scorecard -> `PERMISSION_DENIED`.
