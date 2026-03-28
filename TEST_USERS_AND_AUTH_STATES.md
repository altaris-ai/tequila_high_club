# Test Users & Auth States

## Auth States Matrix

### 1. Anonymous Visitor (Not Signed In)
- **Session**: None
- **Auth query**: Returns `null` (401 from `/api/auth/user`)
- **Public pages**: Full access (home, discover, brands, tequilas, events, about, membership, etc.)
- **Protected pages**: Sees "Sign in required" prompt with "Sign In with Replit" button
- **Sign-in banner**: Appears at bottom of public pages ("Sign in for the full experience")
- **Expected behavior**: Can browse all tequila data, read community posts, view events — cannot post, rate, collect, or access profile

### 2. Authenticated, No App Profile (First-Time User)
- **Session**: Valid Replit OIDC session
- **Auth query**: Returns `auth_users` record (has email, name, profile image from Replit)
- **Profile status**: `/api/profile/status` returns `{ hasProfile: false }`
- **App user query**: `/api/users/me` returns 404
- **Expected behavior**:
  1. OnboardingFlow shows (if `thc_onboarding_complete` not in localStorage)
  2. After onboarding, ProfileSetupModal shows (username + display name form)
  3. User can skip profile setup — will be prompted again on next visit
  4. Cannot use features that require `getDbUser` (posting, rating, etc.)

### 3. Authenticated, Profile Complete (Returning User)
- **Session**: Valid Replit OIDC session
- **Auth query**: Returns `auth_users` record
- **Profile status**: `{ hasProfile: true, user: {...} }`
- **App user query**: Returns full profile with stats
- **Expected behavior**: Full app access — can post, rate, collect, send shots, earn XP, etc.

### 4. Authenticated, Session Expired
- **Session**: Expired OIDC access token
- **Expected behavior**:
  1. `isAuthenticated` middleware attempts refresh via `refresh_token`
  2. If refresh succeeds: User continues normally (transparent to user)
  3. If refresh fails: 401 returned, frontend treats as logged-out
  4. User sees anonymous visitor experience until they sign in again

### 5. Admin User
- **Conditions**: `users.isAdmin = true` in database
- **Access**: All standard user features + `/admin` dashboard
- **Protection**: Admin routes use `authMiddleware` + `adminMiddleware`
- **Expected behavior**: Can access admin panel, moderate content, manage users

### 6. Seller User
- **Conditions**: Has approved entry in `live_shopping_sellers` table
- **Access**: Standard user features + `/seller-dashboard`
- **Protection**: Seller routes check `getApprovedSeller(userId)` status
- **Expected behavior**: Can manage products, go live, view analytics

### 7. Venue User
- **Conditions**: `venues.owner_user_id` matches user or exists in `venue_users`
- **Access**: Standard user features + `/venue-dashboard`
- **Protection**: Venue routes verify ownership
- **Expected behavior**: Can manage venue info, menus, shot redemptions

### 8. Advertiser User
- **Access**: Standard user features + `/advertiser-dashboard`
- **Expected behavior**: Can create and manage ad campaigns

## Auth Flow Sequence

```
Browser Visit
  |
  v
[Check /api/auth/user]
  |
  +-- 401 (No Session) --> Anonymous Experience
  |                         - Public pages accessible
  |                         - Sign-in banner shown
  |                         - Protected routes show SignInPrompt
  |
  +-- 200 (Has Session) --> [Check /api/profile/status]
                              |
                              +-- hasProfile: false --> Show Onboarding -> Profile Setup
                              |
                              +-- hasProfile: true --> Full App Experience
```

## Route Classification

### Public (No Auth Required)
`/`, `/discover`, `/brands`, `/tequilas`, `/brand/:id`, `/tequila/:id`,
`/nom-lookup`, `/nom/:nom`, `/masterclass/:id`, `/club-news`, `/about`,
`/contact`, `/podcast`, `/events`, `/events/:id`, `/community-guidelines`,
`/get-the-app`, `/explore`, `/membership`, `/checkout/*`, `/shot-voucher/:code`,
`/user/:username`, `/live/:id`

### Protected (Auth Required)
`/profile`, `/collection`, `/wishlist`, `/my-masterclasses`, `/settings`,
`/messages`, `/send-shot`, `/my-shots`, `/taste-profile`, `/notifications`,
`/my-orders`, `/advertiser-dashboard`, `/advertiser/*`, `/venue-dashboard`,
`/seller-dashboard`, `/affiliate`, `/admin`, `/analytics`

## Database Tables

| Table | Purpose |
|---|---|
| `sessions` | Express session storage (PostgreSQL-backed) |
| `auth_users` | Replit OIDC identity records (id = Replit sub claim) |
| `users` | App profiles (linked via `authId` column to `auth_users.id`) |
| `user_profiles` | Extended profile data (bio, location, verification) |
