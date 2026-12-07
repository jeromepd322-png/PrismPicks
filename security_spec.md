# Firestore Security Specification

## 1. Data Invariants
1. A `users/{userId}` document belongs strictly to `request.auth.uid == userId`, contains zero PII (`email`, `phone`, `address`), and bounds `favoriteGenres` (`<= 15`) and `savedItemIds` (`<= 50`).
2. A `ratings/{ratingId}` document must have `ratingId == request.auth.uid + '_' + incoming().itemId`, `score` in `[1..5]`, and must atomically create or update `/mediaStats/{itemId}` in the same write batch (`existsAfter`).
3. A `mediaStats/{itemId}` document may only be created or incremented/updated atomically alongside the caller's own `/ratings/{uid}_{itemId}` document, keeping `ratingSum` strictly bounded within `[ratingCount, ratingCount * 5]`.
4. All `createdAt` fields must equal `request.time` on creation and remain immutable on updates. All `updatedAt` fields must equal `request.time`.

## 2. Adversarial Test Vectors ("Dirty Dozen")
1. **Unauthenticated read/write** on `/users/u1`, `/ratings/u1_m1`, `/mediaStats/m1` -> DENIED.
2. **Unverified email write** (`email_verified == false`) on any collection -> DENIED.
3. **Cross-user profile read/write** (`auth.uid = u2` reading/updating `/users/u1`) -> DENIED.
4. **User collection scraping** (`list /users`) -> DENIED.
5. **Shadow field injection** on `/users/u1` (`{ isAdmin: true }`) -> DENIED via `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.
6. **ID Poisoning** (`userId` or `itemId` > 128 chars or containing `/`, `.`) -> DENIED via `isValidId()`.
7. **Array flooding** (`savedItemIds` with 51+ entries) -> DENIED via `.size() <= 50`.
8. **Score out of range** (`score: 99` or `score: 0`) -> DENIED via `score >= 1 && score <= 5`.
9. **Rating ID spoofing** (`ratingId = 'u2_m1'` when `auth.uid = 'u1'`) -> DENIED via `ratingId == request.auth.uid + '_' + incoming().itemId`.
10. **Orphaned rating without stats sync** (writing `/ratings/u1_m1` without batching `/mediaStats/m1`) -> DENIED via `existsAfter()`.
11. **Stats inflation without rating** (updating `/mediaStats/m1` with `ratingCount + 100` or without `/ratings/u1_m1`) -> DENIED via `ratingCount <= existing().ratingCount + 1` and `existsAfter()`.
12. **Client timestamp forgery** (`createdAt` or `updatedAt` set to past/future time instead of `request.time`) -> DENIED via `== request.time`.
