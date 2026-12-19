# Security Specification — MEHMET TEZ PATRONLARI

## 1. Data Invariants
1. A `PlayerProfile` at `/players/{uid}` can only be read, created, or updated by the verified user whose `request.auth.uid == uid`. Email/PII fields are never stored in `/players/{uid}` or `/leaderboard/{uid}`.
2. A `LeaderboardEntry` at `/leaderboard/{uid}` can only be created or updated by `request.auth.uid == uid` with bounded non-negative scores.
3. A `GameRoom` at `/rooms/{roomId}` always enforces `maxPlayers == 10` and `0 <= memberCount <= 10`. Only the `hostUid` can modify room metadata (`name`, `district`, `status`), and terminal state `status == 'closed'` locks further edits.
4. A `RoomMember` at `/rooms/{roomId}/members/{uid}` requires the parent room to exist and not be `'closed'`. Joining atomically increments `rooms/{roomId}.memberCount` (must be `< 10` prior to join); leaving atomically decrements `memberCount`. Only the member (`request.auth.uid == uid`) can update their own position, role, and active task.
5. A `RoomEvent` at `/rooms/{roomId}/events/{eventId}` can only be read or created by an authenticated member of `/rooms/{roomId}/members/{request.auth.uid}`.

## 2. "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Any request without `request.auth`.
2. **Unverified Email Write**: Authenticated user with `email_verified == false` attempting to create a room or profile.
3. **UID Spoofing on Profile**: User A writing `/players/userB` or setting `uid: "userB"` inside `/players/userA`.
4. **Shadow Field Injection on Profile**: Creating `/players/userA` with extra ghost field `isAdmin: true`.
5. **Unbounded Array / Invalid Vehicle**: Setting `unlockedVehicles: ["tank", "jet", "a", "b", "c"]` on `/players/userA`.
6. **Timestamp Forgery**: Providing a client-fabricated `createdAt` or `updatedAt` instead of `request.time`.
7. **ID Poisoning**: Creating `/rooms/invalid$$id_with_1500_chars...` failing `isValidId()`.
8. **Room Over-Capacity Join**: Attempting to join a room where `memberCount == 10` or setting `maxPlayers: 50`.
9. **Non-Atomic Room Join**: Creating `/rooms/{roomId}/members/{uid}` without incrementing parent `memberCount` in the same transaction.
10. **Host Hijack**: Non-host user updating `hostUid` or `status` of `/rooms/{roomId}`.
11. **Cross-Member Movement Spoof**: User A updating `/rooms/{roomId}/members/userB` coordinates `x`/`y`.
12. **Terminal State Bypass**: Modifying a room whose `status` is already `'closed'`.
