# Authentication Flow Checklist

## Sign Up / Sign In
- [x] Replit OIDC login via `/api/login` redirects to Replit's auth server
- [x] Callback at `/api/callback` exchanges code for tokens, stores session
- [x] `upsertUser` saves auth user to `auth_users` table on every login
- [x] Session stored in PostgreSQL via `connect-pg-simple` (7-day TTL)
- [x] Cookies: HttpOnly, Secure, SameSite

## Session Persistence & Refresh
- [x] `isAuthenticated` middleware checks token expiry
- [x] Automatic OIDC refresh_token grant when access_token expires
- [x] Stale sessions return 401, frontend treats as logged-out
- [x] Frontend `use-auth.ts` refetches on window focus for session state sync

## Logout
- [x] `/api/logout` destroys session and redirects to Replit end-session URL
- [x] Frontend clears auth query cache on logout

## Auth Guard Behavior
- [x] Public routes (home, discover, brands, tequilas, events, about, etc.) accessible without auth
- [x] Protected routes (profile, collection, settings, messages, etc.) show "Sign in required" prompt
- [x] RouteGuard component renders SignInPrompt for auth-required routes when not authenticated
- [x] App mode: Shows LandingPage for unauthenticated users (full auth wall)
- [x] Web mode: Shows sign-in banner at bottom for unauthenticated users on public pages
- [x] Loading state shown while auth resolves (prevents flash of wrong content)

## Profile Setup / Onboarding
- [x] `/api/profile/status` checks if auth user has an app profile (linked via `authId`)
- [x] New users see OnboardingFlow (age verification, feature carousel)
- [x] After onboarding, ProfileSetupModal for username + display name
- [x] Username validation: 3-20 chars, lowercase/numbers/underscores, real-time availability check
- [x] `/api/check-username` endpoint for availability
- [x] `/api/profile/setup` creates profile with +20 XP bonus, links to auth user via `authId`
- [x] Duplicate username handled server-side (400 error) and client-side (taken status)
- [x] Profile setup can be skipped — user still has auth session but no app profile
- [x] Skipped users prompted again on next visit if profile still missing

## Edge Cases Handled
- [x] Duplicate username: Server returns 400, client shows "taken" state
- [x] Missing user profile after auth: `getDbUser` returns null, `/api/users/me` returns 404
- [x] Invalid session state: 401 response, frontend treats as logged-out
- [x] Redirect loops: None — public routes always accessible, no forced redirects
- [x] Partial onboarding: Tracked via localStorage `thc_onboarding_complete` + server profile status
- [x] Protected pages before auth loads: AuthLoadingScreen shown until auth resolves
- [x] Session expired mid-use: `isAuthenticated` middleware tries refresh, 401 if fails

## User-Mutating Route Protection
- [x] All POST/PATCH/DELETE community routes use `isAuthenticated`
- [x] Profile update (`/api/users/me`) requires `isAuthenticated`
- [x] All admin routes use `authMiddleware` + `adminMiddleware`
- [x] Seller/venue routes check auth + role-specific DB checks
- [x] Shot gifting, messaging, following all require `isAuthenticated`

## API Endpoints
| Endpoint | Auth | Purpose |
|---|---|---|
| `GET /api/login` | No | Initiates OIDC login |
| `GET /api/callback` | No | OIDC callback |
| `GET /api/logout` | No | Destroys session |
| `GET /api/auth/user` | Yes | Returns auth_users record |
| `GET /api/profile/status` | Yes | Checks if app profile exists |
| `POST /api/profile/setup` | Yes | Creates app profile |
| `GET /api/check-username` | No | Username availability |
| `GET /api/users/me` | Yes | Returns full app profile |
| `PATCH /api/users/me` | Yes | Updates app profile |
