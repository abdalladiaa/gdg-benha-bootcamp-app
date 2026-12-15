# **Bootcamp Student Activity — Backend Architecture & API Documentation** 

**Target Stack:** `Node.js` · `Express.js` · `MongoDB (Mongoose)` · `JWT` · `Secure QR Tokens` **Replaced Stack:** Firebase ( `Firestore` , `Firebase Auth` , `Firebase Storage` , `FCM` ) **Roles:** `head` · `core` · `user` 

## **Contents** 

1. Executive Summary & Stack Migration 

2. Roles, Permissions (RBAC) & Core Business Workflows 

3. Recommended Node.js + Express Project Structure 

4. MongoDB Collections & Mongoose Schemas 

5. Collection Relationships & Database Indexes 

6. Authentication, Security & Secure QR Token Architecture 

7. Complete REST API Endpoints Specification 

   - 7.1 Auth Module 

   - 7.2 Users & Profile Module 

   - 7.3 HR Paid Members Module 

   - 7.4 Events Module 

   - 7.5 Students Module 

   - 7.6 Enrollments Module 

   - 7.7 Tickets & QR Module 

   - 7.8 Attendance Module 

   - 7.9 Notifications (Device Tokens) Module 

   - 7.10 System & Maintenance Module 

   - 7.11 Audit Logs Module 

8. Media & File Storage Architecture 

9. System Architecture & Workflow Diagrams (Mermaid) 

10. Firebase-to-MongoDB Migration Checklist 

## **1. Executive Summary & Stack Migration** 

This document specifies the new **Node.js + Express + MongoDB** backend replacing the previous Firebase-backed architecture identified in the Flutter client reverse-engineering report. 

### **What Changed & Why** 

|**Area**|**Legacy Firebase Behavior**|**New Node.js + Express + MongoDB Design**|
|---|---|---|
|**Authentication**|Firebase Auth + plaintext<br>`password`saved<br>inside Firestore<br>`users`docs.|`JWT`(Access + Refresh tokens) +<br>`bcrypt` /<br>`argon2`password hashing.<br>Plaintext passwords are**never**stored.|
|**Roles**|`user` ,<br>`guest` ,<br>`core` ,<br>`lead` ,<br>`head`<br>(checked only in Flutter UI).|Simplified to<br>**`head`** ,<br>**`core`** ,<br>**`user`** , enforced strictly via server-side<br>Express RBAC middleware.<br>`guest`and<br>`lead`are removed.|
|**HR Paid List &**|Manual student registration by Head; QR|Dedicated<br>`hr_paid_members`collection stores HR sheet (<br>`email` ,|
|**Auto-QR**|encoded raw student email client-side.|`name` ,<br>`track` ). On user signup/verification, backend checks email<br>eligibility and auto-generates a<br>`Student` ,<br>`Enrollment` , and<br>`Ticket`<br>with a**secure**<br>**`qrToken`** .|



|**Area**|**Legacy Firebase Behavior**|**New Node.js + Express + MongoDB Design**|
|---|---|---|
|**User & Event**<br>**Schemas**|Positional string arrays<br>(<br>`users.data[0..5]` ,<br>`events.data[0..5]` ).|Explicit, typed Mongoose schema fields (<br>`profile.bio` ,<br>`event.title` ,<br>`event.startDate` , etc.).|
|**Enrollments**|3 separate root collections (<br>`First_week26` ,<br>`Second_week26` ,<br>`Both_weeks26` ).|Unified<br>`enrollments`collection with<br>`enrollmentType`(<br>`first_week` ,<br>`second_week` ,<br>`both_weeks` ) and track fields.|
|**Tickets & QR**<br>**Security**|No ticket entity; QR payload was plaintext<br>student email.|Dedicated<br>`tickets`collection decoupled from<br>`enrollments` . QR<br>payload uses a cryptographically random/signed<br>**`qrToken`**that can be<br>revoked or regenerated.|
|**Attendance**|Nested subcollection<br>`presence/{dateId}`<br>with mixed ISO strings, Firestore<br>Timestamps, and Arabic numerals.|Unified<br>`attendances`collection indexed by<br>`(studentId, dateKey)`<br>using normalized<br>`YYYY-MM-DD`keys and UTC<br>`Date`objects.|
|**Admin**<br>**Passwords**|Client-side check against<br>`system/passwords`(<br>`attendance_mgmt` ).|Completely removed. Protected by JWT +<br>`requireRole('head')`<br>middleware.|
|**Media Storage**|Firebase Storage (<br>`users-`<br>`images/{email}.jpg` ,<br>`event-`<br>`images/{basename}` ).|`multer`upload middleware + Cloud Object Storage (Cloudinary / AWS<br>S3) keyed by<br>`userId`/<br>`eventId`+ UUID to prevent collisions.|



## **2. Roles, Permissions (RBAC) & Core Business Workflows** 

### **2.1 User Roles** 

|**Role**|**Description**|**Key Capabilities**|
|---|---|---|
|**`user`**|Default role for any registered<br>account.|Browse events, manage own profile/password/avatar.**If their email exists in**<br>**`hr_paid_members`** , they automatically receive a Bootcamp<br>`Ticket`+<br>`qrToken`and can<br>view<br>`My Enrollments` ,<br>`My Tickets` , and<br>`My Attendance` .**If unpaid**, they have no ticket<br>and only follow events.|
|**`core`**|Technical core team members.**Not**<br>tied to specific members—any<br>`core`member can scan/handle<br>any student.|All<br>`user`capabilities + scan any QR ticket (<br>`Scan Ticket`/<br>`Scan QR` ), view student details<br>& attendance, and record<br>`Check-in`/<br>`Check-out` .|
|**`head`**|Bootcamp Head (explains content<br>& leads technical core team).|Full administrative access: import/manage HR paid sheet, manage users & roles<br>(<br>`head` /<br>`core` /<br>`user` ), CRUD events, CRUD students & enrollments, manual ticket<br>generation/regeneration, attendance management/export/cleanup/stats, maintenance mode,<br>and audit logs.|



### **2.2 Paid Member Registration & Auto-QR Workflow** 

`1. HR Team sends sheet (CSV/XLSX) with: { email, name, track }` 

- `-> Head imports sheet via API -> saved in `hr_paid_members` (email normalized to lowercase).` 

`2. Student / User downloads the mobile app and signs up (`POST /api/v1/auth/signup`):` 

- `-> User creates account (`role: 'user'`), receives verification email.` 

`3. Email Verification (`POST /api/v1/auth/verify-email`) [or immediately on Signup if configured]:` 

- `-> Backend searches `hr_paid_members` by `email.toLowerCase().trim()`.` 

- `├── CASE A: Email FOUND in `hr_paid_members` (Paid Member)` 

- `│   ├── Mark `hr_paid_members.claimedByUserId = user._id`` 

- `│   ├── Create/Link `Student` record (`name`, `email`, `track` from HR sheet)` 

- `│   ├── Create default `Enrollment` record (with `track` from HR sheet)` 

- `│   ├── Generate `Ticket` with cryptographically secure `qrToken`` 

- `│   └── User sees their QR Code inside "My Tickets" in the app. │` 

- `└── CASE B: Email NOT FOUND in `hr_paid_members` (Unpaid Follower)` 

- `├── No Student / Ticket / QR is generated (`hasTicket: false`).` 

- `└── User stays a regular event follower on the Home feed.` 

##### **IMPORTANT** 

**Late Payment Edge Case:** If a user signs up _before_ HR adds their email to the sheet, once HR imports their email later, the backend can either auto-reconcile during import (matching existing `users` by email and generating their `Student` + `Enrollment` + `Ticket` ) or allow the user/Head to trigger eligibility sync ( `POST /api/v1/tickets/claim` or `POST /api/v1/hrmembers/sync` ). Supporting auto-reconciliation on HR sheet import is strongly recommended and included in this spec. 

### **2.3 Supported Bootcamp Tracks** 

All `track` values across `hr_paid_members` , `students` , `enrollments` , and `tickets` must validate against the enum: 

```
["frontend", "backend", "flutter", "UI/UX", "datascience", "cybersecurity"]
```

## **3. Recommended Node.js + Express Project Structure** 

```
src/
├── config/
│   ├── env.js                  # Validated environment variables (zod / joi)
```

```
│   ├── db.js                   # MongoDB / Mongoose connection
│   ├── storage.js              # Cloudinary / S3 / Multer config
```

```
│   ├── mailer.js               # SMTP / Nodemailer transport
```

```
│   └── firebaseAdmin.js        # Optional: firebase-admin solely for sending FCM pushes
├── middlewares/
```

```
│   ├── auth.middleware.js      # Verify JWT, check !isDisabled && !isDeleted
```

- `│   ├── rbac.middleware.js      # requireRole('head'), requireRole('head', 'core')` 

```
│   ├── maintenance.middleware.js # Block non-head requests when maintenance mode is active
```

```
│   ├── validate.middleware.js  # Request body/query/params validation (Joi/Zod)
```

```
│   ├── upload.middleware.js    # Multer file size & MIME validation
│   └── error.middleware.js     # Centralized error handler
├── modules/
```

```
│   ├── auth/                   # auth.routes.js, auth.controller.js, auth.service.js, auth.validation.js
│   ├── users/                  # users.model.js, deletedAccount.model.js, ...
```

```
│   ├── hrMembers/              # hrPaidMember.model.js, sheet parser (xlsx/csv), sync service
│   ├── events/                 # event.model.js, ...
```

```
│   ├── students/               # student.model.js, ...
```

```
│   ├── enrollments/            # enrollment.model.js, ...
```

```
│   ├── tickets/                # ticket.model.js, qrToken.util.js, ...
```

```
│   ├── attendance/             # attendance.model.js, export/cleanup/stats services
│   ├── notifications/          # deviceToken.model.js, ...
│   ├── system/                 # systemConfig.model.js, ...
│   └── auditLogs/              # auditLog.model.js, audit.helper.js
├── utils/
│   ├── ApiError.js
│   ├── ApiResponse.js
│   ├── asyncHandler.js
│   └── pagination.js
├── app.js                      # Express app setup (helmet, cors, rate-limit, routes)
└── server.js                   # Entrypoint
```

## **4. MongoDB Collections & Mongoose Schemas** 

All schemas use `{ timestamps: true }` ( `createdAt` , `updatedAt` ) unless noted otherwise. 

### **4.1** **`users` (Replaces** **`users/{uid}` )** 

|**Field**|**Type**|**Constraints / Default**|**Notes**|
|---|---|---|---|
|`_id`|`ObjectId`|Auto-generated PK|Replaces Firebase Auth<br>`uid` .|
|`name`|`String`|Required, trimmed|User full name.|
|`email`|`String`|Required, unique, lowercase,<br>trimmed|Normalized email used for login & HR sheet matching.|
|`passwordHash`|`String`|Required,<br>`select: false`|`bcrypt`(cost >= 12) or<br>`argon2id` .**Never**return in<br>API responses.|
|`role`|`String`|Enum:<br>`['head', 'core',`<br>`'user']` , default<br>`'user'`|Controlled strictly by<br>`head`role-management<br>endpoints.|
|`profile`|`Object`|Structured subdocument|Replaces legacy positional<br>`data[0..5]`array:|
|`profile.bio`|`String`|Default<br>`""`|Previously<br>`data[0]` .|
|`profile.fieldOfStudy`|`String`|Default<br>`""`|Previously<br>`data[1]` .|
|`profile.phone`|`String`|Default<br>`""`|Previously<br>`data[2]` .|
|`profile.profileImageUrl`|`String`|Default<br>`""`|Previously<br>`data[3]` .|
|`profile.profileImageKey`|`String`|Default<br>`""`|Storage public ID / key for clean deletion.|
|`profile.gender`|`String`|Enum:<br>`['male', 'female',`<br>`'']` , default<br>`""`|Previously<br>`data[4]` .|
|`isEmailVerified`|`Boolean`|Default<br>`false`|Set<br>`true`after email OTP/token verification.|
|`emailVerificationTokenHash`|`String`|`select: false`|Hashed token/OTP +<br>`emailVerificationExpires` .|
|`passwordResetTokenHash`|`String`|`select: false`|Hashed reset token/OTP +<br>`passwordResetExpires` .|
|`tokenVersion`|`Number`|Default<br>`0`|Incremented on password change / logout-all / disable<br>/ delete to invalidate JWTs.|
|`isDisabled`|`Boolean`|Default<br>`false`|Blocks login & API access if<br>`true` .|
|`disabledAt`|`Date`|`null`|Set when disabled by<br>`head` .|
|`isDeleted`|`Boolean`|Default<br>`false`|Soft-delete flag.|
|`deletedAt`|`Date`|`null`|Set when soft-deleted.|



### **4.2** **`device_tokens` (Replaces** **`users/{uid}/tokens/{uid}` )** 

Supports multiple devices per user instead of overwriting a single token document. 

|**Field**|**Type**|**Constraints / Default**|**Notes**|
|---|---|---|---|
|`_id`|`ObjectId`|Auto PK||
|`userId`|`ObjectId`|Ref<br>`'User'` , required, indexed|Owner user.|
|`token`|`String`|Required, unique|FCM registration token.|
|`platform`|`String`|Enum:<br>`['android', 'ios', 'web']` , default<br>`'android'`|Device platform.|



|**Field**|**Type**|**Constraints / Default**|**Notes**|
|---|---|---|---|
|`lastActiveAt`|`Date`|Default<br>`Date.now`|Refreshed on login / token update.|



### **4.3** **`deleted_accounts` (Replaces** **`deleted_accounts/{email}` )** 

Normalizes the 3 incompatible write shapes observed in the legacy Firebase codebase. 

|**Field**|**Type**|**Constraints / Default**|**Notes**|
|---|---|---|---|
|`_id`|`ObjectId`|Auto PK||
|`originalUserId`|`ObjectId`|Ref<br>`'User'` , required, indexed|Enables clean account restoration.|
|`email`|`String`|Required, lowercase, indexed|Original account email.|
|`name`|`String`|Default<br>`""`|User name at deletion time.|
|`role`|`String`|Enum:<br>`['head', 'core', 'user']`|Role before deletion.|
|`deletedBy`|`ObjectId`|Ref<br>`'User'`|Self-deletion or<br>`head`admin ID.|
|`deletionSource`|`String`|Enum:<br>`['self', 'admin']` , required|Replaces multiple ad-hoc variants.|
|`reason`|`String`|Default<br>`""`|Optional administrative reason.|
|`deletedAt`|`Date`|Default<br>`Date.now`|Timestamp of deletion.|



### **4.4** **`hr_paid_members` (New — Stores HR Paid Sheet)** 

Separate collection storing emails of members who registered and paid for the bootcamp. 

|**Field**|**Type**|**Constraints / Default**|**Notes**|
|---|---|---|---|
|`_id`|`ObjectId`|Auto PK||
|`email`|`String`|Required, unique, lowercase, trimmed|Primary lookup key during user<br>registration/verification.|
|`name`|`String`|Required, trimmed|Member full name from HR sheet.|
|`track`|`String`|Required, Enum:<br>`['frontend', 'backend',`<br>`'flutter', 'UI/UX', 'datascience',`<br>`'cybersecurity']`|Assigned bootcamp track from HR sheet.|
|`defaultEnrollmentType`|`String`|Enum:<br>`['first_week', 'second_week',`<br>`'both_weeks']` , default<br>`'both_weeks'`|Optional column in sheet (defaults to<br>`both_weeks`or<br>`first_week`per<br>bootcamp policy).|
|`importedBy`|`ObjectId`|Ref<br>`'User'`|`head`who imported/added the record.|
|`claimedByUserId`|`ObjectId`|Ref<br>`'User'` ,<br>`null`|Populated once the user registers/verifies<br>and gets their auto-generated Ticket.|
|`claimedAt`|`Date`|`null`|Timestamp when auto-QR eligibility was<br>claimed.|



### **4.5** **`events` (Replaces** **`events/{eventId}` )** 

|**Field**|**Type**|**Constraints /**<br>**Default**|**Notes**|
|---|---|---|---|
|`_id`|`ObjectId`|Auto PK|Replaces client-generated UUID.|
|`createdBy`|`ObjectId`|Ref<br>`'User'` ,<br>required|`head`who created the event.|



|**Field**|**Type**|**Constraints /**<br>**Default**|**Notes**|
|---|---|---|---|
|`title`|`String`|Required, trimmed|Previously<br>`data[0]` .|
|`description`|`String`|Required|Previously<br>`data[1]` .|
|`introMessage`|`String`|Default<br>`""`|Previously<br>`data[2]` .|
|`locationLink`|`String`|Default<br>`""`|Previously<br>`data[3]` .|
|`imageUrl`|`String`|Default<br>`""`|Previously<br>`data[4]` .|
|`imageKey`|`String`|Default<br>`""`|Storage key for clean replacement/deletion.|
|`startDate`|`Date`|Required|Previously<br>`data[5]`(ISO-8601 string).|
|`endDate`|`Date`|Required|Previously<br>`data[6]`(ISO-8601 string).|
|`ratings`|`Array<Object>`|Default<br>`[]`|`[{ userId: ObjectId, score: Number (1-5), comment: String,`<br>`createdAt: Date }]` .|



### **4.6** **`students` (Normalized Student Directory)** 

Separates bootcamp student records from general app `users` , allowing `head` to manage students even before or after app signup. 

|**Field**|**Type**|**Constraints / Default**|**Notes**|
|---|---|---|---|
|`_id`|`ObjectId`|Auto PK||
|`userId`|`ObjectId`|Ref<br>`'User'` ,<br>`null` , unique (sparse)|Linked app user account (when<br>registered).|
|`hrPaidMemberId`|`ObjectId`|Ref<br>`'HrPaidMember'` ,<br>`null`|Link to HR paid sheet entry if auto-<br>created from HR list.|
|`name`|`String`|Required, trimmed|Student full name.|
|`email`|`String`|Required, unique, lowercase, trimmed|Normalized student email.|
|`phone`|`String`|Default<br>`""`|Contact phone.|
|`track`|`String`|Required, Enum:<br>`['frontend', 'backend', 'flutter',`<br>`'UI/UX', 'datascience', 'cybersecurity']`|Primary track.|
|`isDeleted`|`Boolean`|Default<br>`false`|Soft-delete flag (logged in<br>`audit_logs` ).|
|`deletedAt`|`Date`|`null`||



### **4.7** **`enrollments` (Unified Replacement for** **`First_week26` ,** **`Second_week26` ,** **`Both_weeks26` )** 

|**Field**|**Type**|**Constraints / Default**|**Notes**|
|---|---|---|---|
|`_id`|`ObjectId`|Auto PK||
|`studentId`|`ObjectId`|Ref<br>`'Student'` , required, indexed|Student reference.|
|`userId`|`ObjectId`|Ref<br>`'User'` ,<br>`null` , indexed|Shortcut reference for<br>`Get My`<br>`Enrollments` .|
|`email`|`String`|Required, lowercase|Denormalized email for fast lookup/export.|
|`enrollmentType`|`String`|Required, Enum:<br>`['first_week', 'second_week',`<br>`'both_weeks']`|Replaces the 3 separate Firestore collection<br>names.|



|**Field**|**Type**|**Constraints / Default**|**Notes**|
|---|---|---|---|
|`firstTrack`|`String`|Enum:<br>`[...tracks, null]` , default<br>`null`|Required if<br>`first_week`or<br>`both_weeks` .|
|`secondTrack`|`String`|Enum:<br>`[...tracks, null]` , default<br>`null`|Required if<br>`second_week`or<br>`both_weeks` .|
|`status`|`String`|Enum:<br>`['active', 'cancelled']` , default<br>`'active'`||
|`createdBy`|`ObjectId`|Ref<br>`'User'` ,<br>`null`|`head`ID or<br>`null`if auto-enrolled from<br>HR sheet.|



### **4.8** **`tickets` (New — Decoupled from Enrollments, Secure QR Token)** 

|**Field**|**Type**|**Constraints / Default**|**Notes**|
|---|---|---|---|
|`_id`|`ObjectId`|Auto PK||
|`ticketCode`|`String`|Required, unique|Human-readable code (e.g.,<br>`BC26-8F3A19` ) for<br>support/fallback.|
|`qrToken`|`String`|Required, unique, indexed|Cryptographically secure opaque token (64-char hex or<br>signed JWT) embedded in the QR code.|
|`studentId`|`ObjectId`|Ref<br>`'Student'` , required, indexed|Owner student.|
|`enrollmentId`|`ObjectId`|Ref<br>`'Enrollment'` , required, indexed|Linked enrollment.|
|`userId`|`ObjectId`|Ref<br>`'User'` ,<br>`null` , indexed|Linked user for<br>`Get My Tickets` .|
|`email`|`String`|Required, lowercase|Student email.|
|`track`|`String`|Required, Enum:<br>`[...tracks]`|Track displayed on ticket.|
|`enrollmentType`|`String`|Enum:<br>`['first_week', 'second_week',`<br>`'both_weeks']`|Week coverage displayed on ticket.|
|`status`|`String`|Enum:<br>`['active', 'revoked',`<br>`'expired']` , default<br>`'active'`|Only<br>`active`tickets pass QR scan verification.|
|`generatedBy`|`ObjectId`|Ref<br>`'User'` ,<br>`null`|`head`ID or<br>`null`when auto-generated from HR sheet.|
|`regeneratedCount`|`Number`|Default<br>`0`|Incremented every time<br>`Regenerate QR`rotates<br>`qrToken` .|
|`issuedAt`|`Date`|Default<br>`Date.now`||



### **4.9** **`attendances` (Replaces** **`{enrollmentRoot}/{email}/presence/{dateId}` )** 

|**Field**|**Type**|**Constraints / Default**|**Notes**|
|---|---|---|---|
|`_id`|`ObjectId`|Auto PK||
|`studentId`|`ObjectId`|Ref<br>`'Student'` , required||
|`enrollmentId`|`ObjectId`|Ref<br>`'Enrollment'` , required||
|`ticketId`|`ObjectId`|Ref<br>`'Ticket'` ,<br>`null`|Ticket scanned to record attendance.|
|`dateKey`|`String`|Required, format<br>`YYYY-MM-DD`|Normalized calendar date (replaces<br>`yyyy-dd-MM`/ Arabic numeral legacy<br>IDs).|
|`checkIn`|`Object`|`{ timestamp: Date, recordedBy: ObjectId,`<br>`recordedByEmail: String }`|Nullable until check-in occurs.|



|**Field**|**Type**|**Constraints / Default**|**Notes**|
|---|---|---|---|
|`checkOut`|`Object`|`{ timestamp: Date, isExceptional: Boolean,`|Nullable until check-out occurs.|
|||`recordedBy: ObjectId, recordedByEmail: String }`||



### **4.10** **`audit_logs` (Replaces** **`audit_logs/{autoId}` )** 

Expanded beyond student deletion to track all sensitive administrative actions. 

|**Field**|**Type**|**Constraints / Default**|**Notes**|
|---|---|---|---|
|`_id`|`ObjectId`|Auto PK||
|`action`|`String`|Required, indexed|E.g.<br>`delete_student` ,<br>`import_hr_sheet` ,<br>`change_role` ,<br>`disable_user` ,<br>`generate_ticket` ,<br>`regenerate_qr` ,<br>`update_attendance` ,<br>`cleanup_attendance` ,<br>`toggle_maintenance` .|
|`targetType`|`String`|Enum:<br>`['user', 'student',`<br>`'enrollment', 'ticket',`<br>`'attendance', 'event',`<br>`'hr_member', 'system']`|Entity type affected.|
|`targetId`|`String`|Default<br>`""`|Stringified<br>`ObjectId`of target.|
|`targetEmail`|`String`|Default<br>`""`|Target email if applicable.|
|`targetName`|`String`|Default<br>`""`|Target display name if applicable.|
|`details`|`Mixed`|Default<br>`{}`|Before/after metadata or summary counts.|
|`performedBy`|`ObjectId`|Ref<br>`'User'` , required|Operator user ID.|
|`performedByEmail`|`String`|Required|Operator email snapshot.|



### **4.11** **`system_configs` (Replaces** **`system/maintenance_flag` &** **`metadata/server_time_ping` )** 

|**Field**|**Type**|**Constraints / Default**|**Notes**|
|---|---|---|---|
|`_id`|`ObjectId`|Auto PK||
|`key`|`String`|Required, unique|Fixed key<br>`'maintenance'` .|
|`isUnderMaintenance`|`Boolean`|Default<br>`false`|Controls maintenance middleware.|
|`maintenanceEndTimeUtc`|`Date`|`null`|Optional scheduled end time.|
|`message`|`String`|Default<br>`"System is under maintenance"`|Optional banner message for mobile app.|
|`updatedBy`|`ObjectId`|Ref<br>`'User'`|`head`who updated the flag.|



## **5. Collection Relationships & Database Indexes** 

### **5.1 Relationships Summary** 

1. **User ↔ HR Paid Member (** **`1:0..1` ):** Linked via normalized `email` ( `hr_paid_members.claimedByUserId -> users._id` ). 

2. **User ↔ Device Tokens (** **`1:N` ):** One user can have multiple FCM device tokens in `device_tokens` . 

3. **User ↔ Student (** **`1:0..1` ):** A paid `user` has a corresponding `students` record ( `students.userId -> users._id` ). 

4. **Student ↔ Enrollment (** **`1:N` ):** A student has one or more `enrollments` (typically one active enrollment per bootcamp cycle). 

5. **Enrollment ↔ Ticket (** **`1:N` , usually** **`1:1` active):** A `ticket` belongs to a `studentId` and `enrollmentId` and holds the active `qrToken` . 

6. **Student / Enrollment ↔ Attendance (** **`1:N` ):** One attendance document per student per day ( `dateKey` ). 

7. **Event ↔ User (** **`N:1` ):** `events.createdBy -> users._id` . 

8. **Core (** **`Technical` ) ↔ Member (** **`User` ): No ownership relationship.** Any `core` or `head` can scan and check in/out any valid student ticket. 

### **5.2 Recommended MongoDB Indexes** 

|**Collection**|**Index Definition**|**Type**|**Purpose**|
|---|---|---|---|
|`users`|`{ email: 1 }`|Unique|Fast login, signup duplicate check, HR<br>lookup.|
|`users`|`{ role: 1, isDeleted: 1 }`|Compound|Filtering users by role in Head admin panel.|
|`device_tokens`|`{ token: 1 }` ,<br>`{ userId: 1 }`|Unique / Single|Upsert token and fetch user devices for<br>push.|
|`hr_paid_members`|`{ email: 1 }`|Unique|Instant paid-status lookup on signup/verify.|
|`events`|`{ startDate: 1 }`|Single|Sorted paginated home feed (<br>`Get`<br>`Events` ).|
|`students`|`{ email: 1 }` ,<br>`{ userId: 1 }`|Unique / Sparse<br>Unique|Student search, QR/profile linkage.|
|`students`|`{ name: "text", email: "text" }`|Text|`Search Student`by name or email.|
|`enrollments`|`{ studentId: 1, enrollmentType: 1,`<br>`status: 1 }`|Compound|Prevent duplicate active enrollment per<br>type.|
|`tickets`|`{ qrToken: 1 }` ,<br>`{ ticketCode: 1 }`|Unique|Sub-millisecond<br>`Scan Ticket`/<br>`Scan`<br>`QR`lookup.|
|`tickets`|`{ userId: 1, status: 1 }`|Compound|Fast<br>`Get My Tickets`query.|
|`attendances`|`{ studentId: 1, dateKey: 1 }`|Unique Compound|Enforces max 1 attendance record per<br>student per day.|
|`attendances`|`{ dateKey: 1 }`|Single|Daily attendance reports, stats, and exports.|
|`audit_logs`|`{ createdAt: -1 }` ,<br>`{ action: 1,`<br>`createdAt: -1 }`|Compound|Paginated audit log viewer for<br>`head` .|



## **6. Authentication, Security & Secure QR Token Architecture** 

### **6.1 JWT & Session Security** 

- **Access Token:** Short-lived JWT (e.g., `15m` – `1h` ) containing `{ sub: userId, role, tokenVersion }` . 

- **Refresh Token:** Long-lived token (e.g., `7d` – `30d` ) stored hashed or rotated on `/auth/refresh` . 

- **Immediate Revocation (** **`tokenVersion` ):** Every protected route compares `decoded.tokenVersion === user.tokenVersion` and verifies `!user.isDisabled && !user.isDeleted` . Calling `Logout` , `Change Password` , `Reset Password` , `Disable Account` , or `Delete Account` increments `tokenVersion` , instantly invalidating old tokens. 

### **6.2 Secure QR Token Flow (Replacing Raw Email QR)** 

In the legacy Flutter app, the QR code only contained the student's raw email, meaning anyone who knew a student's email could generate a fake QR code. 

#### **New Secure Token Design:** 

1. **Generation:** When a ticket is created (automatically from HR sheet match or manually by `head` ), the backend generates: 

   - `qrToken` : Either a **cryptographically random 32-byte hex string** ( `crypto.randomBytes(32).toString('hex')` ) stored 

   - uniquely in `tickets.qrToken` , **or** a **signed compact JWT** ( `{ tid: ticketId, sid: studentId, jti: randomId }` ) signed with `process.env.QR_TOKEN_SECRET` (whose `jti` matches `tickets.qrToken` so it can still be revoked!). 

   - _Recommendation:_ Using a **signed compact payload or opaque random token stored in** **`tickets.qrToken`** allows both instant signature/format validation and immediate revocation via `tickets.status = 'revoked'` or `Regenerate QR` . 

2. **Client Rendering:** The API returns `qrToken` (and optionally a pre-rendered PNG Data URL via `qrcode` npm package if needed). The Flutter app renders the QR image from `qrToken` . 

3. **Scanning (** **`POST /api/v1/tickets/scan` or** **`POST /api/v1/attendance/scan` ):** 

Only `head` or `core` can call scan endpoints. 

- Backend looks up `Ticket` by `qrToken` (populating `studentId` and `enrollmentId` ). 

- Validates: ticket exists, `ticket.status === 'active'` , `enrollment.status === 'active'` , `!student.isDeleted` . 

- Returns student details, track, enrollment type, and today's `checkIn` / `checkOut` status so the scanner screen can trigger `Check-in` or `Check-out` . 

## **7. Complete REST API Endpoints Specification** 

**Base URL:** `/api/v1` 

#### **Standard Response Envelope:** 

```
{
  "success": true,
  "message": "Human-readable status message",
  "data": {},
  "meta": { "page": 1, "limit": 20, "total": 100, "totalPages": 5 }
}
```

#### **Standard Error Response:** 

```
{
  "success": false,
  "message": "Error description",
  "code": "ERROR_CODE",
  "errors": []
}
```

### **7.1 Auth Module** 

|**Operation**|**Method & Endpoint**|**Access**|**Description**|
|---|---|---|---|
|**Signup**|`POST /auth/signup`|Public|Registers<br>`user` , hashes password, sends verification email. Checks<br>`hr_paid_members`(either immediately or upon email verification—<br>recommended upon verification to prevent unverified email claiming).|
|**Login**|`POST /auth/login`|Public|Verifies email & password, checks<br>`!isDisabled && !isDeleted` , returns<br>`accessToken` ,<br>`refreshToken` ,<br>`user` , and<br>`hasTicket` .|
|**Refresh**|`POST`|Public (Refresh|Issues a new<br>`accessToken`+ rotated<br>`refreshToken` .|
|**Token**|`/auth/refresh`|Token)||
|**Logout**|`POST /auth/logout`|Authenticated|Increments<br>`tokenVersion`(or revokes current refresh token) and optionally<br>removes current<br>`deviceToken` .|
|**Verify Email**|`POST /auth/verify-`<br>`email`|Public|Validates email token/OTP -> sets<br>`isEmailVerified = true`->**runs HR**<br>**Paid Sheet check & auto-generates Student + Enrollment + QR Ticket if**<br>**matched**.|
|**Resend**<br>**Verification**|`POST /auth/resend-`<br>`verification`|Public|Rate-limited resend of email verification code/link.|
|**Forgot**<br>**Password**|`POST /auth/forgot-`<br>`password`|Public|Sends time-limited password reset OTP/link to email.|
|**Reset**|`POST /auth/reset-`|Public|Validates reset token/OTP, updates<br>`passwordHash` , increments|
|**Password**|`password`||`tokenVersion` .|
|**Change**<br>**Password**|`PATCH`<br>`/auth/change-`<br>`password`|Authenticated|Validates<br>`currentPassword` , hashes<br>`newPassword` , increments<br>`tokenVersion` .|
|**Delete My**|`DELETE`|Authenticated|Requires password confirmation (<br>`currentPassword` ). Soft-deletes user,|
|**Account**|`/auth/delete-`<br>`account`||creates<br>`deleted_accounts`record (<br>`deletionSource: 'self'` ), deletes<br>`device_tokens`& profile image.|



#### **Sample Auth Requests & Responses (Signup / Verify Email / Login)** 

##### **`POST /api/v1/auth/signup`** 

```
// Request
{
  "name": "Ahmed Ali",
  "email": "ahmed.ali@example.com",
  "password": "StrongPassword123!",
  "phone": "01012345678",
  "fieldOfStudy": "Computer Science",
  "gender": "male"
}
// Response (201 Created)
{
  "success": true,
  "message": "Account created. Please verify your email.",
  "data": {
    "userId": "675f1a2b3c4d5e6f7a8b9c01",
    "email": "ahmed.ali@example.com",
    "isEmailVerified": false
  }
}
```

```
POST /api/v1/auth/verify-email
```

```
// Request
{
  "email": "ahmed.ali@example.com",
  "otp": "482910"
}
// Response (200 OK — when email matches HR Paid Sheet)
{
  "success": true,
  "message": "Email verified successfully. Bootcamp QR ticket generated.",
  "data": {
    "isEmailVerified": true,
    "isPaidMember": true,
    "ticket": {
      "ticketId": "675f1b993c4d5e6f7a8b9c10",
      "ticketCode": "BC26-7A2F91",
      "track": "flutter",
      "qrToken": "9f8e7d6c5b4a...secure_token..."
    }
  }
}
```

### **7.2 Users & Profile Module** 

|**Operation**|**Method & Endpoint**|**Access**|**Description**|
|---|---|---|---|
|**Get My**<br>**Profile**|`GET /users/me`|Authenticated|Returns current user's profile +<br>`isPaidMember`/ active ticket summary.|
|**Update My**|`PATCH /users/me`|Authenticated|Updates allowed profile fields (<br>`name` ,<br>`bio` ,<br>`fieldOfStudy` ,<br>`phone` ,<br>`gender` ).|
|**Profile**|||Cannot modify<br>`role` ,<br>`isDisabled` , or<br>`isDeleted` .|
|**Upload**|`PUT`|Authenticated|`multipart/form-data`(<br>`image` ). Uploads to Cloud/Local storage, deletes|
|**Profile**|`/users/me/avatar`||previous image, updates<br>`profile.profileImageUrl` .|
|**Image**||||



|**Operation**|**Method & Endpoint**|**Access**|**Description**|
|---|---|---|---|
|**Delete**|`DELETE`|Authenticated|Deletes avatar from storage and clears<br>`profile.profileImageUrl` .|
|**Profile**<br>**Image**|`/users/me/avatar`|||
|**Get Users**|`GET /users`|`head`|Paginated list of users (<br>`?`<br>`page=1&limit=20&role=core&search=ahmed&isDisabled=false` ).|
|**Get User By**<br>**ID**|`GET /users/:id`|`head`|Returns full user details by<br>`ObjectId` .|
|**Update**<br>**User**<br>**(Admin)**|`PATCH /users/:id`|`head`|Updates user details administratively.|
|**Change**<br>**User Role**|`PATCH`<br>`/users/:id/role`|`head`|Changes role (<br>`head` ,<br>`core` ,<br>`user` ). Logs action in<br>`audit_logs` .|
|**Disable**<br>**Account**|`PATCH`<br>`/users/:id/disable`|`head`|Sets<br>`isDisabled = true` ,<br>`disabledAt = now` , increments<br>`tokenVersion` .<br>Logs in<br>`audit_logs` .|
|**Enable**<br>**Account**|`PATCH`<br>`/users/:id/enable`|`head`|Sets<br>`isDisabled = false` ,<br>`disabledAt = null` . Logs in<br>`audit_logs` .|
|**Delete User**<br>**(Admin)**|`DELETE /users/:id`|`head`|Soft-deletes user (<br>`isDeleted = true` ), archives to<br>`deleted_accounts`with<br>`reason` , logs in<br>`audit_logs` .|
|**Restore**|`POST`|`head`|Restores soft-deleted user from<br>`deleted_accounts`(<br>`isDeleted = false` ,|
|**Deleted**<br>**User**|`/users/:id/restore`||removes<br>`deletedAt` ), logs in<br>`audit_logs` .|



### **7.3 HR Paid Members Module** **_(Completes User Requirement)_** 

Dedicated module for managing the separate `hr_paid_members` collection populated from the HR payment sheet. 

|**Operation**|**Method &**<br>**Endpoint**|**Access**|**Description**|
|---|---|---|---|
|**Import HR**<br>**Sheet**|`POST /hr-`<br>`members/import`|`head`|`multipart/form-data`(<br>`file` :<br>`.xlsx`or<br>`.csv`with columns<br>`email` ,<br>`name` ,<br>`track` ).<br>Validates tracks (<br>`frontend` ,<br>`backend` ,<br>`flutter` ,<br>`UI/UX` ,<br>`datascience` ,<br>`cybersecurity` ), upserts into<br>`hr_paid_members` , and optionally auto-provisions tickets for<br>already-verified matching users. Logs summary in<br>`audit_logs` .|
|**Add Paid**<br>**Member**|`POST /hr-`<br>`members`|`head`|Manually add a single paid member<br>`{ email, name, track }` .|
|**Get Paid**<br>**Members**|`GET /hr-members`|`head`|Paginated list with filters (<br>`?track=flutter&claimed=true&search=` ).|
|**Update**<br>**Paid**<br>**Member**|`PATCH /hr-`<br>`members/:id`|`head`|Update<br>`name` ,<br>`email` , or<br>`track` .|
|**Delete Paid**<br>**Member**|`DELETE /hr-`<br>`members/:id`|`head`|Remove an entry from<br>`hr_paid_members` .|
|**Sync /**|`POST /hr-`|`head`|Scans unclaimed<br>`hr_paid_members`against verified<br>`users`and generates missing|
|**Reconcile**|`members/sync`||`Student`+<br>`Enrollment`+<br>`Ticket`records.|



#### **Sample HR Import Response** 

```
// POST /api/v1/hr-members/import -> 200 OK
{
  "success": true,
  "message": "HR paid members sheet imported successfully.",
  "data": {
    "totalRows": 120,
    "inserted": 115,
    "updated": 3,
    "skippedInvalid": 2,
    "autoProvisionedTickets": 18,
    "errors": [
      { "row": 14, "email": "bad-email", "reason": "Invalid email format" },
      { "row": 52, "email": "sara@mail.com", "reason": "Invalid track 'ai'" }
    ]
  }
}
```

### **7.4 Events Module** **_(Includes Missing Admin CRUD from Firebase Doc)_** 

|**Operation**|**Method & Endpoint**|**Access**|**Description**|
|---|---|---|---|
|**Get Events**|`GET /events`|Authenticated_(or_<br>_Public)_|Paginated feed sorted by<br>`startDate`(<br>`?`<br>`page=1&limit=10&upcoming=true` ).|
|**Get Event**<br>**Details**|`GET /events/:id`|Authenticated_(or_<br>_Public)_|Returns full event object including<br>`ratings` .|
|**Create Event**|`POST /events`|`head`|Creates event (<br>`title` ,<br>`description` ,<br>`introMessage` ,<br>`locationLink` ,<br>`startDate` ,<br>`endDate` , optional banner<br>`image`upload).|
|**Update**<br>**Event**|`PATCH /events/:id`|`head`|Updates event fields and/or replaces banner image.|
|**Delete Event**|`DELETE /events/:id`|`head`|Deletes event document and removes banner image from storage.|
|**Rate Event**|`POST`<br>`/events/:id/ratings`|Authenticated|Optional replacement for the unused<br>`ratings`array (<br>`{ score: 1..5,`<br>`comment }` ).|



### **7.5 Students Module** 

_(Restores missing module header & completes_ _`Head, Core` permissions from your draft.)_ 

|**Operation**|**Method & Endpoint**|**Access**|**Description**|
|---|---|---|---|
|**Create Student**|`POST /students`|`head`|Manually creates a student<br>`{ name, email, phone, track }` . Links to existing<br>`User`if email matches.|
|**Get Students**|`GET /students`|`head` ,<br>`core`|Paginated list of non-deleted students (<br>`?track=backend&page=1&limit=20` ).|
|**Get Student**<br>**Details**|`GET /students/:id`|`head` ,<br>`core`|Returns student profile + active enrollments + ticket status.|
|**Search**|`GET`|`head` ,|Searches students by<br>`name` ,<br>`email` , or<br>`ticketCode`(<br>`?q=ahmed` ).|
|**Student**|`/students/search`|`core`||
|**Update**|`PATCH`|`head`|Updates student details (<br>`name` ,<br>`phone` ,<br>`track` ).|
|**Student**|`/students/:id`|||
|**Delete Student**|`DELETE`<br>`/students/:id`|`head`|Soft-deletes student (<br>`isDeleted = true` ), revokes active tickets, and writes<br>`delete_student`entry to<br>`audit_logs` .|



### **7.6 Enrollments Module** 

_(Unified MongoDB replacement for_ _`First_week26` ,_ _`Second_week26` , and_ _`Both_weeks26` .)_ 

|**Operation**|**Method & Endpoint**|**Access**|**Description**|
|---|---|---|---|
|**Enroll First**<br>**Week**|`POST /enrollments/first-week`|`head`|Body:<br>`{ studentId (or email & name), firstTrack }` .<br>Creates<br>`enrollmentType: 'first_week'` .|
|**Enroll**<br>**Second**<br>**Week**|`POST /enrollments/second-week`|`head`|Body:<br>`{ studentId (or email & name), secondTrack }` .<br>Creates<br>`enrollmentType: 'second_week'` .|
|**Enroll Both**<br>**Weeks**|`POST /enrollments/both-weeks`|`head`|Body:<br>`{ studentId (or email & name), firstTrack,`<br>`secondTrack }` . Creates<br>`enrollmentType: 'both_weeks'` .|
|**Get**<br>**Enrollments**|`GET /enrollments`|`head`|Paginated list (<br>`?`<br>`enrollmentType=both_weeks&track=flutter&status=active` ).|
|**Get Student**|`GET`|`head` ,|Lists all enrollments for a specific student.|
|**Enrollments**|`/enrollments/student/:studentId`|`core`||
|**Get My**<br>**Enrollments**|`GET /enrollments/me`|Authenticated<br>(<br>`user` )|Returns enrollments linked to<br>`req.user._id` .|
|**Update**<br>**Enrollment**|`PATCH /enrollments/:id`|`head`|Updates<br>`enrollmentType` ,<br>`firstTrack` ,<br>`secondTrack` , or<br>`status` .|
|**Delete**<br>**Enrollment**|`DELETE /enrollments/:id`|`head`|Cancels/deletes enrollment and revokes linked ticket if active.|



### **7.7 Tickets & QR Module** 

_(Separated from Enrollments; uses secure_ _`qrToken` instead of raw email.)_ 

|**Operation**|**Method & Endpoint**|**Access**|**Description**|
|---|---|---|---|
|**Generate**<br>**Ticket**|`POST /tickets`|`head`|Manually generates a ticket + secure<br>`qrToken`for<br>`{`<br>`studentId, enrollmentId }` . Returns conflict if an active<br>ticket already exists unless forced.|
|**Get My**<br>**Tickets**|`GET /tickets/me`|Authenticated<br>(<br>`user` )|Returns the current user's active/past tickets with<br>`qrToken`(for<br>rendering QR in Flutter) and<br>`ticketCode` . Empty list if user has<br>not paid.|
|**Get Ticket**<br>**Details**|`GET /tickets/:id`|`head` ,<br>`core` , or<br>Owner (<br>`user` )|Returns ticket details.<br>`user`can only view their own ticket;<br>`head` /<br>`core`can view any.|
|**Regenerate**<br>**QR**|`POST`<br>`/tickets/:id/regenerate-qr`|`head`|Rotates<br>`qrToken`(invalidating the old QR code immediately)<br>and increments<br>`regeneratedCount` . Logs in<br>`audit_logs` .|
|**Scan / Verify**<br>**Ticket**|`POST /tickets/scan`|`head` ,<br>`core`|Body:<br>`{ qrToken }`(or<br>`{ ticketCode }` ). Verifies active<br>ticket & returns Student + Enrollment + Today's Attendance state<br>without mutating attendance yet.|



#### **Sample Scan Ticket Request & Response** 

```
// POST /api/v1/tickets/scan
{
  "qrToken": "9f8e7d6c5b4a...secure_token..."
}
// Response (200 OK)
{
  "success": true,
  "message": "Valid ticket verified.",
  "data": {
    "ticket": {
      "id": "675f1b993c4d5e6f7a8b9c10",
      "ticketCode": "BC26-7A2F91",
      "status": "active"
    },
    "student": {
      "id": "675f1b883c4d5e6f7a8b9c05",
      "name": "Ahmed Ali",
      "email": "ahmed.ali@example.com",
      "track": "flutter"
    },
    "enrollment": {
      "id": "675f1b903c4d5e6f7a8b9c08",
      "enrollmentType": "both_weeks",
      "firstTrack": "flutter",
      "secondTrack": "flutter"
    },
    "todayAttendance": {
      "dateKey": "2026-12-14",
      "checkedIn": false,
      "checkedOut": false
    }
  }
}
```

### **7.8 Attendance Module** 

|**Operation**|**Method & Endpoint**|**Access**|**Description**|
|---|---|---|---|
|**Scan QR**<br>**(Resolve &**<br>**Preview)**|`POST /attendance/scan`|`head` ,<br>`core`|Body:<br>`{ qrToken }` . Resolves ticket -> student -> enrollment -><br>today's attendance state (can alias/share logic with<br>`/tickets/scan` ).|
|**Check-in**|`POST /attendance/check-in`|`head` ,<br>`core`|Body:<br>`{ qrToken }`or<br>`{ studentId, enrollmentId }` , optional<br>`{`<br>`dateKey }` . Creates/updates today's<br>`Attendance`with<br>`checkIn`<br>(<br>`timestamp: now` ,<br>`recordedBy: req.user._id` ). Prevents<br>duplicate active check-in unless restarted.|
|**Check-out**|`POST /attendance/check-out`|`head` ,<br>`core`|Body:<br>`{ qrToken }`or<br>`{ studentId, dateKey, isExceptional`<br>`}` . Records<br>`checkOut`on the day's attendance record.|
|**Get Student**<br>**Attendance**|`GET`<br>`/attendance/student/:studentId`|`head` ,<br>`core` , or<br>Owner<br>(<br>`user` )|Returns all attendance days for a student (<br>`user`can only view their<br>own).|
|**Get**<br>**Attendance**<br>**Records**|`GET /attendance`|`head`|Paginated attendance log (<br>`?dateKey=2026-12-`<br>`14&track=backend&page=1&limit=50` ).|



|**Operation**|**Method & Endpoint**|**Access**|**Description**|
|---|---|---|---|
|**Update**|`PATCH /attendance/:id`|`head`|Admin override to edit<br>`checkIn` ,<br>`checkOut` ,<br>`isExceptional` , or|
|**Attendance**|||`dateKey` . Logged in<br>`audit_logs` .|
|**Delete**<br>**Attendance**|`DELETE /attendance/:id`|`head`|Deletes an attendance record. Logged in<br>`audit_logs` .|
|**Export**|`GET /attendance/export`|`head`|Streams<br>`.xlsx`or<br>`.csv`attendance spreadsheet (<br>`?`|
|**Attendance**|||`format=xlsx&dateFrom=...&dateTo=...&track=...` ).|
|**Cleanup**|`POST /attendance/cleanup`|`head`|Normalizes/merges duplicate date records or repairs missing check-|
|**Attendance**|||in/check-out metadata (replaces Flutter client-side cleanup script).<br>Logged in<br>`audit_logs` .|
|**Attendance**<br>**Statistics**|`GET /attendance/stats`|`head`|Aggregated counts by day, track,<br>`enrollmentType` , check-in vs check-<br>out completion, and exceptional check-outs.|



### **7.9 Notifications (Device Tokens) Module** **_(From Firebase Doc)_** 

|**Operation**|**Method & Endpoint**|**Access**|**Description**|
|---|---|---|---|
|**Register / Update**|`PUT /notifications/tokens`|Authenticated|Body:<br>`{ token, platform }` . Upserts FCM token for|
|**Token**|||`req.user._id` .|
|**Remove Token**|`DELETE`|Authenticated|Body:<br>`{ token }` . Removes device token (useful on logout|
||`/notifications/tokens`||or opt-out).|



### **7.10 System & Maintenance Module** **_(From Firebase Doc)_** 

|**Operation**|**Method & Endpoint**|**Access**|**Description**|
|---|---|---|---|
|**Health / Server Time**|`GET /system/health`|Public|Returns<br>`{ status: 'ok', serverTimeUtc }`(replaces|
||||`metadata/server_time_ping` ).|
|**Get Maintenance**|`GET`|Public|Returns<br>`{ isUnderMaintenance, maintenanceEndTimeUtc, message`|
|**Status**|`/system/maintenance`||`}`for app splash screen.|
|**Update Maintenance**|`PUT`|`head`|Body:<br>`{ isUnderMaintenance, maintenanceEndTimeUtc, message }` .|
|**Mode**|`/system/maintenance`||Logged in<br>`audit_logs` .|



### **7.11 Audit Logs Module** 

|**Operation**|**Method & Endpoint**|**Access**|**Description**|
|---|---|---|---|
|**Create**|Internal Service|`head`(if|**Primary path:**Automatically invoked inside backend services on sensitive|
|**Audit Log**|(<br>`auditService.log(...)` ) +|HTTP|actions. Optional<br>`POST`for client-reported diagnostic audit events if|
||optional<br>`POST /audit-logs`|exposed)|needed.|
|**Get Audit**|`GET /audit-logs`|`head`|Paginated audit trail (<br>`?`|
|**Logs**|||`action=delete_student&performedBy=...&dateFrom=...` ).|



## **8. Media & File Storage Architecture** 

Replacing Firebase Storage ( `users-images/{email}.jpg` and `event-images/{basename}` ): 

1. **Upload Pipeline:** `multer` (memory storage with file size limit e.g. `5 MB` and MIME check `image/jpeg | image/png | image/webp` ) -> upload stream to **Cloudinary** or **AWS S3** (or local `/uploads` volume behind Nginx in early dev). 

2. **Collision-Free Key Naming:** 

   - Profile avatars: `bootcamp/users/{userId}/avatar-{uuid}.webp` (never keyed by mutable `email` so email updates don't orphan files). 

   - Event banners: `bootcamp/events/{eventId}/banner-{uuid}.webp` (never keyed by local filename `basename` , avoiding overwrites). 

3. **Cleanup on Replace/Delete:** When a user updates/deletes their avatar, deletes their account, or a `head` deletes an event, the backend deletes the previous `imageKey` from storage. 

## **9. System Architecture & Workflow Diagrams (Mermaid)** 

### **A. MongoDB Entity-Relationship Diagram** 



<!-- Start of picture text -->
users hr_paid_members<br>_id  : ObjectId (PK) _id  : ObjectId (PK)<br>name, email (UK) email (UK), name<br>passwordHash track : 6-track enum<br>role : head | core | user claimedByUserId (FK)<br>enrollments (Unified)<br>profile : { bio, phone, ... } Separate HR Sheet Collection<br>isEmailVerified : bool _id  : ObjectId (PK)<br>isDisabled, isDeleted studentId (FK), userId (FK)<br>enrollmentType : 1st|2nd|both<br>students firstTrack, secondTrack attendances<br>_id  : ObjectId (PK) status : active | cancelled studentId (FK)<br>device_tokens userId (FK), hrPaidMemberId (FK) enrollmentId (FK)<br>userId (FK) -> users._id name, email (UK), phone ticketId (FK)<br>token (UK), platform track, isDeleted tickets (Secure QR) dateKey (YYYY-MM-DD)<br>checkIn {ts, by}<br>_id  : ObjectId (PK) checkOut {ts, exc, by}<br>ticketCode (UK)<br>deleted_accounts<br>qrToken (UK, Secure)<br>originalUserId (FK) events studentId (FK), enrollmentId (FK)<br>email, role, deletedBy createdBy (FK) -> users userId (FK), track<br>deletionSource, reason title, description, imageUrl status : active | revoked | expired<br>startDate, endDate, ratings[]<br>audit_logs<br>action, targetType, targetId system_configs (maintenance)<br>performedBy (FK), details<br>isUnderMaintenance, endTimeUtc<br><!-- End of picture text -->

### **B. Backend Architecture Diagram** 



<!-- Start of picture text -->
MongoDB (Mongoose)<br>Feature Modules<br>Express API Gateway Auth · Users · HR Paid Sheet<br>Cloudinary / S3 Media<br>Flutter Mobile App Helmet · CORS · Rate Limit Events · Students · Enrollments<br>Head / Core / User JWT Auth + RBAC Tickets (Secure QR)<br>Maintenance Middleware Attendance · Audit · System<br>SMTP / Email Service<br>FCM Push (Admin SDK)<br><!-- End of picture text -->

### **C. Paid Member Signup & Auto-QR Sequence Diagram** 



<!-- Start of picture text -->
User (App) Express Backend MongoDB<br>1. POST /auth/signup (name, email, password)<br>2. Save User (role='user', hashed password)<br>3. POST /auth/verify-email (email, otp)<br>4. Search hr_paid_members by normalized email<br>ALT: Email FOUND in hr_paid_members (Paid Member)<br>Create Student + Enrollment + Ticket (secure qrToken)<br>200 OK (isPaidMember: true, qrToken) -> Show QR<br>ELSE: Email NOT FOUND (Unpaid Follower)<br>200 OK (isPaidMember: false, ticket: null) -> Events Only<br><!-- End of picture text -->

### **D. QR Scan & Attendance Sequence Diagram** 



<!-- Start of picture text -->
Head / Core Scanner Express Backend MongoDB<br>1. POST /tickets/scan { qrToken } (JWT: head | core)<br>2. Verify active Ticket + Student + Enrollment + Today Attendance<br>3. Return Student Info, Track & Check-in/out State<br>4. POST /attendance/check-in (or check-out) { qrToken }<br>5. Upsert Attendance (studentId, dateKey, recordedBy)<br><!-- End of picture text -->

## **10. Firebase-to-MongoDB Migration Checklist** 

- ☐ **Users & Passwords:** Export Firestore `users` without the legacy plaintext `password` field. Map legacy `role: 'lead'` -> `'head'` (or `'core'` per team decision) and drop `'guest'` accounts. Trigger forced password reset on first login in the new 

- system (unless Firebase Auth password hashes are exported via Firebase CLI with `scrypt` parameters and verified in Node.js during a transition login flow). 

- ☐ **Normalize** **`users.data` &** **`events.data` :** Convert positional string arrays ( `[0]..[5/6]` ) into structured `profile` and `events` object properties. 

- ☐ **Merge Enrollment Collections:** Migrate `First_week26` , `Second_week26` , and `Both_weeks26` into `students` + unified `enrollments` , normalizing all emails to lowercase and mapping track names to the 6 valid enum values. 

- ☐ **Issue Secure Tickets:** Generate a `tickets` document with a fresh `qrToken` for every active migrated enrollment so existing students receive new secure QR codes in `My Tickets` . 

- ☐ **Normalize Attendance Records:** Migrate `presence/{dateId}` subcollections into `attendances` , converting legacy `yyyydd-MM` , Arabic numeral dates, and Firestore `Timestamp` values into `YYYY-MM-DD dateKey` strings and UTC `Date` objects. 

- ☐ **Remove Legacy Security Anti-Patterns:** Do **not** migrate `system/passwords` ( `attendance_mgmt` ). Ensure Flutter removes the client-side password dialog and relies on JWT `head` role checks. 

- ☐ **Migrate Media:** Re-upload `users-images` and `event-images` from Firebase Storage to the new storage provider and update `profileImageUrl` / `imageUrl` fields. 

- ☐ **Update Flutter Client:** Replace `FirebaseFirestore` , `FirebaseAuth` , and `FirebaseStorage` calls with HTTP client ( `Dio` / `http` ) + `JWT` interceptor targeting `/api/v1/...` , and switch QR generation to render `ticket.qrToken` instead of raw email. 

