# SJ GROUP OF COMPANIES — Security Specification (Phase 0)

## 1. Core Data Invariants
1. **PII Isolation**: User profiles (`/users/{uid}`), orders (`/orders/{orderId}`), payment transactions (`/transactions/{transactionId}`), refunds (`/refunds/{refundId}`), notifications (`/notifications/{notificationId}`), and support tickets (`/supportTickets/{ticketId}`) are strictly private. Only the owning verified user (`request.auth.uid == resource.data.userId`) or a verified administrator (`isAdmin()`) may read them.
2. **No Self-Assigned Roles**: On `/users/{uid}` creation, a non-admin caller may only set `role == 'customer'`. Role escalation via `update` is blocked by `affectedKeys()` allowlists.
3. **Payment Compliance**: Transaction documents never accept `cvv`, `upiPin`, or `bankingPassword` keys (`hasOnly` strict schema enforcement).
4. **Terminal State Locking**: Once an order reaches `delivered` or `refunded`, or a refund reaches `processed` or `rejected`, non-admin users cannot mutate it.
5. **Temporal Integrity & Path Hardening**: All document IDs are validated with `isValidId()` (`^[a-zA-Z0-9_\\-]+$`, max 128 chars), and all `createdAt` / `updatedAt` timestamps on Firestore writes are verified against `request.time`.
6. **Admin Verification**: `isAdmin()` requires `request.auth.token.email_verified == true` and either an entry in `/admins/{uid}` or the bootstrapped admin email `cshashank2008@gmail.com`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Yield PERMISSION_DENIED)
1. **Unauthenticated PII Read**: Unauthenticated `get /users/user_1` -> Denied by `isSignedIn()`.
2. **Self-Privilege Escalation on Create**: Customer writes `/users/uid1` with `{ role: "super_admin" }` -> Denied by `role == 'customer'`.
3. **Shadow Field Injection on Profile Update**: Customer updates `/users/uid1` adding `{ isVerified: true }` -> Denied by `affectedKeys().hasOnly(...)`.
4. **Email Spoofing Without Verification**: Token with `{ email: "cshashank2008@gmail.com", email_verified: false }` attempts admin read -> Denied by `email_verified == true`.
5. **Cross-Tenant Order Scraping**: User A lists `/orders` without `userId == request.auth.uid` -> Denied by `allow list: if isAdmin() || resource.data.userId == request.auth.uid`.
6. **ID Poisoning**: Client writes `/orders/<1500-char string>` -> Denied by `isValidId(orderId)`.
7. **Card CVV Persistence Attempt**: Client writes `/transactions/tx1` with `{ cvv: "123" }` -> Denied by `data.keys().hasOnly(...)`.
8. **Forged User Ownership on Order**: User A creates `/orders/ord1` with `{ userId: "user_B" }` -> Denied by `data.userId == request.auth.uid`.
9. **Terminal State Bypass**: User modifies `/orders/ord1` after `status == 'delivered'` -> Denied by terminal state check.
10. **Non-Admin Catalog Tampering**: Customer attempts `create/update/delete` on `/products/prod1` -> Denied by `isAdmin()`.
11. **Non-Admin Employee Payroll Read**: Customer attempts `get /employees/emp1` -> Denied by `isAdmin()`.
12. **Client Timestamp Forgery**: Client creates `/orders/ord1` with backdated `createdAt` (`!= request.time`) -> Denied by `incoming().createdAt == request.time`.
