# Security Specification — Armoni Müzik Öğretmeni Portalı

## 1. Data Invariants
1. **Identity & Privilege Isolation**: Only the bootstrapped verified administrator (`kvancbuyumez@gmail.com` with `email_verified == true`) or users explicitly listed in `/admins/{uid}` with `role == 'admin'` may grant/revoke roles, manage `/admins`, or alter global portal settings (`/portal_meta/config`).
2. **Self-Assigned Role Prevention**: Regular users creating `/users/{uid}` are strictly restricted to `role == 'viewer'` and cannot escalate their `role` on update.
3. **PII Protection**: Student personal data (`/students`), attendance records (`/class_attendance`), and private user profiles (`/users`) are strictly inaccessible to unauthenticated users and unauthorized viewers.
4. **Non-PII Public Showcase**: `/public_showcase/summary` stores strictly non-PII public summary fields (school name, portal title, notice, ensemble titles, and upcoming event summaries) and can only be written by verified admins/teachers.
5. **Immutable Ownership & Temporal Integrity**: Every synced record enforces `ownerUid == request.auth.uid` on create, `createdAt == request.time` on create, immutable `ownerUid`/`createdAt`/`workspaceId`/`id` on update, and `updatedAt == request.time` on update.
6. **Strict Schema & Size Guards**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (1-128 chars), every key set is bounded by `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update, and every string/list enforces bounded `.size()`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Student Create**: `{ ..., "isAdmin": true }` -> Must fail `keys().hasOnly(...)`.
2. **Unverified Admin Email Spoof**: Request with `email == 'kvancbuyumez@gmail.com'` and `email_verified == false` -> Must fail `isVerifiedUser()`.
3. **Self-Role Escalation on User Profile Create**: Non-admin creates `/users/{uid}` with `role: 'admin'` -> Must fail `incoming().role == 'viewer'`.
4. **Self-Role Escalation on User Profile Update**: Non-admin updates `/users/{uid}` changing `role` from `'viewer'` to `'admin'` -> Must fail `affectedKeys().hasOnly(...)` & `incoming().role == existing().role`.
5. **Unauthorized PII Read on Students**: Unauthenticated or `'viewer'` user calls `get(/students/std-1)` or `list(/students)` -> Must fail `isAuthorizedTeacher()`.
6. **ID Poisoning**: Document ID with `../` or 1,500-char payload (`id.size() > 128`) -> Must fail `isValidId()`.
7. **Owner Spoofing on Create**: Authorized teacher creates `/ensembles/e1` with `ownerUid: 'other-uid'` -> Must fail `d.ownerUid == request.auth.uid`.
8. **Client Timestamp Forgery**: Create or update payload with a client-supplied `createdAt` or `updatedAt` instead of `request.time` -> Must fail `createdAt == request.time` / `updatedAt == request.time`.
9. **Immutable Field Mutation**: Update on `/students/std-1` attempting to modify `createdAt` or `ownerUid` or `workspaceId` -> Must fail immutability checks.
10. **Oversized String Exhaustion (DoS / Denial of Wallet)**: Create `/archive_items/a1` with a 2MB `title` string -> Must fail `d.title.size() <= 240`.
11. **Direct Audit Log Tampering**: Non-admin or user trying to `update` or `delete` `/audit_logs/{logId}` -> Must fail (`allow update, delete: if false;`).
12. **Public Showcase Poisoning**: Unauthenticated or non-staff user trying to write `/public_showcase/summary` -> Must fail `isAuthorizedTeacher()`.
