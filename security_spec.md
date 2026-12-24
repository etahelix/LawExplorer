# LawExplorer Firestore Security Specification

## 1. Data Invariants
1. **Owner-Only Profile & Preferences (`/users/{userId}`):** Only the verified Firebase Auth owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may read, create, update, or delete their profile document. Listing `/users` is strictly denied (`allow list: if false`) to prevent PII scraping.
2. **Owner-Scoped Subcollections (`searchHistory`, `bookmarks`, `helperMessages`):** Every subcollection document must have `ownerId == userId` matching the authenticated caller `request.auth.uid`, valid bounded document ID (`^[a-zA-Z0-9_\-]+$`, max 128 chars), and server-enforced timestamp `createdAt == request.time`.
3. **Immutable Audit & Ownership Fields:** `uid`, `ownerId`, and `createdAt` cannot be modified after creation.
4. **No Shadow Fields or Unbounded Payloads:** Every entity uses `hasAll(...)` + `hasOnly(...)` on create, `affectedKeys().hasOnly(...)` + `isValid*(incoming(), ...)` on update, and strict `.size()` checks on every string.

## 2. Adversarial "Dirty Dozen" Payloads (All Expected `PERMISSION_DENIED`)
1. Reading or listing another user's `/users/{otherUid}` document.
2. Listing `/users` collection without owner scope.
3. Creating `/users/{uid}` when `request.auth.token.email_verified == false`.
4. Creating `/users/{uid}` with a shadow field `{ isAdmin: true }` or `{ role: "admin" }`.
5. Updating `/users/{uid}` to mutate immutable `uid` or `createdAt`.
6. Setting `preferredLang` to an unsupported code like `"xx"` or a 10KB string.
7. Setting `privateTableName` to a path-traversal string like `"../other_table"`.
8. Writing a `searchHistory` document where `ownerId` belongs to another user.
9. Injecting a >12KB `response` or >500 char `query` into `searchHistory` (Denial-of-Wallet guard).
10. Spoofing `createdAt` in `searchHistory`, `bookmarks`, or `helperMessages` with a client timestamp instead of `request.time`.
11. Writing a `helperMessages` entry with an invalid `role` such as `"system"`.
12. Deleting or listing another user's `bookmarks` or `helperMessages`.
