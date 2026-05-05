# Security Specification for Rentit

## Data Invariants
- A listing must have an ownerId matching the authenticated user.
- A rental must have a renterId matching the authenticated user.
- A rental must point to a valid listing.
- Trust scores are managed by the server logic (though initialized on creation).
- Private PII is only accessible by the owner.

## The Dirty Dozen Payloads
1. **Identity Theft (Listing):** Attempt to create a listing with `ownerId` of another user.
2. **State Shortcut (Rental):** Attempt to create a rental with status `completed` immediately.
3. **Price Manipulation:** Attempt to update a rental's `totalPrice` after booking.
4. **PII Leak:** Attempt to read `/users/{otherUserId}/private/info`.
5. **Ghost Field Injection:** Adding `isBanned: false` to a public user profile.
6. **Immutable field update:** Trying to change `ownerId` of a listing.
7. **Unverified Listing:** Attempt to create a listing with an unverified email.
8. **Large Document Attack:** Creating a listing title with 1MB of text.
9. **Invalid ID Poisoning:** Using `../../` as a listing ID.
10. **Bypassing Trust:** Directly updating `trustScore` on public profile.
11. **Orphaned Rental:** Creating a rental for a non-existent listing.
12. **Status Lockout:** Updating a `cancelled` rental back to `active`.

## Test Runner (Conceptual)
All payloads above should return `PERMISSION_DENIED` based on the current `firestore.rules`.
- `isValidListing` checks `data.ownerId == request.auth.uid`.
- `isValidRental` checks `data.renterId == request.auth.uid` and initial status.
- `match /private/info` allows only `isOwner(userId)`.
- `affectedKeys().hasOnly(...)` prevents ghost fields.
- `isValidListing` checks title size and server timestamp.
