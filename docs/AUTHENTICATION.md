# School Management Authentication & Authorization Setup

School Management uses **Better Auth** integrated directly with **Next.js App Router**, **PostgreSQL**, and **Prisma ORM**.

---

## Architecture Overview

| File | Purpose |
| :--- | :--- |
| `prisma/schema.prisma` | Authentication models (`User`, `Session`, `Account`, `Verification`) and `UserRole` enum |
| `src/lib/db/prisma.ts` | Prisma 7 client singleton using `@prisma/adapter-pg` and `pg` connection pool |
| `src/lib/auth/roles.ts` | Role definitions (`ADMIN`, `ACCOUNTANT`, `TEACHER`, `GUARDIAN`) and Better Auth access control (`ac`, `roles`) |
| `src/lib/auth/auth.ts` | Server-side Better Auth instance (`emailAndPassword`, `emailVerification`, `session`, `admin`, `nextCookies`) |
| `src/lib/auth/auth-client.ts` | Client-side Better Auth React client with `adminClient` plugin |
| `src/lib/auth/guards.ts` | Server-side session, role, permission guards and Admin-only user provisioning helpers |
| `src/app/api/auth/[...all]/route.ts` | Next.js App Router catch-all route handler for Better Auth endpoints |
| `src/lib/email/index.ts` | Resend email delivery wrapper (no-op when credentials are not configured) |
| `src/lib/email/templates.ts` | Verification and password reset email templates |

---

## Environment Variables

Copy `.env.example` to `.env` and populate the values before running migrations or starting authentication flows:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public"
BETTER_AUTH_SECRET="your-generated-32-byte-secret"
BETTER_AUTH_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
RESEND_API_KEY=""
EMAIL_FROM="School Management <no-reply@yourdomain.com>"
```

Generate a cryptographically secure `BETTER_AUTH_SECRET`:

```bash
openssl rand -base64 32
```

---

## Enabled Authentication Capabilities

1. **Email & Password Authentication**
   - Enabled via Better Auth `emailAndPassword`.
   - `requireEmailVerification: true` and `autoSignIn: false` enforce email verification before signing in.
2. **Email Verification**
   - Automatically sends a verification email on sign-up (`sendOnSignUp: true`).
   - Signs the user in once verified (`autoSignInAfterVerification: true`).
3. **Forgot Password & Password Reset**
   - Sends password reset links through `src/lib/email`.
   - Reset tokens expire after 1 hour (`resetPasswordTokenExpiresIn: 3600`).
   - All existing sessions are revoked when a password is reset (`revokeSessionsOnPasswordReset: true`).
4. **Change Password**
   - Authenticated users can change their password via `changePassword` from `src/lib/auth/auth-client.ts` (or `auth.api.changePassword` on the server), with support for `revokeOtherSessions: true`.
5. **Database-Backed Sessions**
   - Stored in PostgreSQL (`session` table).
   - `expiresIn`: 7 days (`604800` seconds).
   - `updateAge`: 24 hours (`86400` seconds) rolling renewal on active use.
   - Cookie caching is intentionally omitted so logout and admin session revocation take effect immediately against PostgreSQL.
6. **Logout & Session Revocation**
   - Users can sign out (`signOut`), revoke a specific session (`revokeSession`), or revoke other/all sessions (`revokeOtherSessions`, `revokeSessions`).
   - Administrators can revoke all active sessions for a user via `revokeAllUserSessions(userId)` in `src/lib/auth/guards.ts`.

---

## Roles & Access Control

Supported roles (enforced both in TypeScript and as a PostgreSQL `UserRole` enum):

- `ADMIN`
- `ACCOUNTANT`
- `TEACHER`
- `GUARDIAN`

*(Student accounts are not part of the authentication model.)*

### Role Assignment Security Rules

- **Public Registration -> `GUARDIAN` Only:**
  - `user.additionalFields.role` sets `input: false` and `defaultValue: "GUARDIAN"`.
  - Better Auth's `admin` plugin sets `defaultRole: "GUARDIAN"` and `adminRoles: ["ADMIN"]`.
  - `databaseHooks.user.create.before` and `databaseHooks.user.update.before` validate roles before persistence.
  - Any `role` supplied by an unauthenticated client during sign-up is ignored.
- **Privileged Account Creation (`ADMIN`, `ACCOUNTANT`, `TEACHER`):**
  - Must only be executed through an Admin-authenticated server workflow using `createPrivilegedUser(...)` in `src/lib/auth/guards.ts` (which enforces `requireAdmin()` before calling `auth.api.createUser`).
- **Initial Admin Bootstrap:**
  - Never expose a public endpoint to create an `ADMIN`.
  - For initial environment provisioning, create the first account and promote its role to `ADMIN` through a controlled database operation or a one-time, operator-run server script.

### Server-Side Guards

Always enforce authorization on the server (Server Components, Server Actions, and Route Handlers) using `src/lib/auth/guards.ts`:

```ts
import { requireAuth, requireRole, requireAdmin, requirePermission } from "@/lib/auth/guards";

// Require any signed-in user
const { user, role } = await requireAuth();

// Require specific roles
await requireRole(["ADMIN", "ACCOUNTANT"]);

// Require ADMIN role
await requireAdmin();

// Check granular access-control permissions
await requirePermission({ user: ["create"] });
```

Unauthorized or forbidden calls throw `AuthError` with HTTP status `401` or `403`.

---

## Email Integration (Resend)

- Configured in `src/lib/email/index.ts` using the `resend` SDK.
- Credentials are read strictly from `RESEND_API_KEY` and `EMAIL_FROM`.
- **Safe Unconfigured Behavior:** Until both `RESEND_API_KEY` and `EMAIL_FROM` are set in `.env`, School Management will **not** attempt to send real emails and will log a warning instead.
- To enable real email delivery, create a Resend API key, verify a sending domain in Resend, and configure `RESEND_API_KEY` and `EMAIL_FROM` in `.env`.
