# Tequila High Club - Mobile Web Application

## Overview
Tequila High Club is a mobile-first web application for tequila enthusiasts, offering a comprehensive database, educational masterclasses, and a community platform. It enables users to discover, track, and learn about tequila through features like AI bottle scanning, personalized collections, and gamified engagement. The project aims to be the leading resource in the spirits appreciation app market by providing an authentic, interactive experience and building a $100B company with fraud-resistant, globally compliant, scalable, and revenue-generating systems exhibiting strong network effects.

## User Preferences
- **Communication style**: Simple, everyday language
- **Quality Standard**: ELON MUSK LEVEL - Every feature must achieve 100/100 in coding, architecture, strategy, and vision. No compromises. First principles thinking. Brutal self-assessment. Ship only when perfect.
- **Design Philosophy**: Build like you're creating a $100B company. Every system must be:
  - Fraud-resistant from day one
  - Legally compliant globally
  - Scalable to 100M users
  - Revenue-generating with clear unit economics
  - Self-reinforcing network effects

## System Architecture

### Frontend
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter
- **State Management**: TanStack Query
- **UI**: Tailwind CSS with shadcn/ui for components, mobile-first responsive design
- **Build**: Vite

### Backend
- **Runtime**: Node.js with Express.js (TypeScript, ES modules)
- **API**: RESTful, centralized error handling
- **Route Architecture**: Split into 10 domain-specific modules under `server/routes/`:
  - `community.routes.ts` - Posts, comments, likes, saves, reactions, trending tags
  - `stories.routes.ts` - Stories, polls, quizzes, sliders, highlights, close-friends
  - `shots.routes.ts` - Shot gift purchase, redemption, forwarding, refunds
  - `events.routes.ts` - Event listing, RSVP, activity
  - `scan.routes.ts` - Bottle scanning with Google Vision API
  - `gamification.routes.ts` - XP, achievements, challenges, leaderboard, passport
  - `admin.routes.ts` - Admin dashboard, user/venue/content management
  - `venue.routes.ts` - Venue dashboard, menu management, payouts
  - `advertiser.routes.ts` - Campaign management, metrics, sponsored content
  - Core routes in `server/routes.ts` (users, tequilas, brands, distilleries, masterclasses, profile)

### Data
- **Database**: PostgreSQL (Neon serverless compatible)
- **ORM**: Drizzle ORM for type-safe operations and migrations
- **DB Stats**: 130+ tables, 9,043 tequilas, 2,570 brands, 268 distilleries, 69 venues, 8 masterclasses, 5 events

### Auth Coverage
- `isAuthenticated` middleware on all user-mutating API routes (120+ routes across modules)
- Public read endpoints remain open (catalog, events listing, community feed)
- Admin routes require `authMiddleware` + `adminMiddleware`

## External Dependencies
- **Database Connection**: `@neondatabase/serverless`
- **ORM & Migrations**: `drizzle-orm`, `drizzle-kit`
- **State Management**: `@tanstack/react-query`
- **Router**: `wouter`
- **UI Primitives**: `@radix-ui/*`
- **Styling**: `tailwindcss`, `class-variance-authority`
- **Icons**: `lucide-react`
- **Build Tool**: `vite`
- **OCR**: `@google-cloud/vision`
- **Payment Processing**: Stripe
- **Authentication**: Replit Auth (OIDC)
- **AI Moderation**: OpenAI Moderation API

---

## FULL 18-PHASE AUDIT (Original Score: 68/100)

### Phase 1 — HOMEPAGE (72/100)
**Already done:** Club section uses real API posts, SEO meta tags added, member count from real API
**Still broken:**
- No personalized content for logged-in users
- No trending/popular section driven by engagement data

### Phase 2 — DISCOVER (78/100)
**Already done:** Server-side pagination for brands/distilleries
**Still broken:**
- No filter by tequila type (Blanco, Reposado, etc.)
- No sort options (by rating, price, popularity)
- No geographic/region filter for distilleries
- No "recently viewed" or "trending searches"

### Phase 3 — BRAND PRODUCT REVIEWS (65/100)
**Already done:** Nothing
**Still broken:**
- No text reviews — users can only rate numerically
- No review listing on tequila pages
- No photo uploads with reviews
- No verified purchase badges
- No "helpful" voting on reviews
- No sorting reviews by newest/most helpful/rating

### Phase 4 — MASTERCLASS (40/100)
**Already done:** Player fetches from real `/api/masterclasses/:id` endpoint
**Still broken:**
- No actual video files — video player has no src
- No progress tracking connected to backend
- No quiz/assessment system
- No completion certificates
- No tier-based access control (Free vs Premium gating)

### Phase 5 — EVENTS (70/100)
**Already done:** Nothing significant
**Still broken:**
- No ticket purchasing flow (Stripe checkout not connected for events)
- No calendar integration (Add to Calendar)
- No event sharing
- No map view for event locations
- No attendee list visible to users
- No event reminders/notifications

### Phase 6 — SCAN (75/100)
**Already done:** Nothing significant
**Still broken:**
- No scan history visible to users (table exists but not shown)
- No "scan to add to collection" flow
- Premium gating not connected to real subscription check

### Phase 7 — CLUB (82/100)
**Already done:** Nothing significant
**Still broken:**
- Only 3 real posts — feed feels empty
- No hashtag UI (tags exist in DB but no UI)
- No video posts
- Following feed has no differentiation logic

### Phase 8 — PROFILE (55/100)
**Already done:** Achievements now pull from real `/api/user/:userId/achievements`
**Still broken:**
- No follower/following counts
- No post grid/gallery
- No edit profile flow
- No activity history
- "Invite Friends" button does nothing
- No taste profile summary

### Phase 9 — XP REWARDS (68/100)
**Already done:** Nothing
**Still broken:**
- XP reward tiers hardcoded client-side (gamification.tsx lines 80-93)
- No reward redemption flow
- No XP transaction history
- No leaderboard visible to users (table exists)
- "Claim" buttons don't connect to backend

### Phase 10 — SEND A SHOT (73/100)
**Already done:** Nothing
**Still broken:**
- Drink menu 100% hardcoded (`allDrinkOptions` line 48 in send-shot.tsx)
- Featured carousel uses hardcoded venue images
- No real-time venue availability
- No recipient notification system
- No expiration warnings on vouchers

### Phase 11 — ADVERTISING (52/100)
**Already done:** Removed demo/simulation buttons
**Still broken:**
- Advertiser ID hardcoded to 1 (advertiser-dashboard.tsx line 12)
- No ad serving engine (ads never display in feed/pages)
- No advertiser onboarding flow
- No billing/payment for advertisers
- No ad creative upload system
- 0 active campaigns

### Phase 12 — ADMIN DASHBOARD (74/100)
**Already done:** Nothing significant
**Still broken:**
- Charts show "Chart placeholder" text (lines 2895, 2909)
- No real chart rendering
- No export functionality (CSV/PDF)
- No audit trail visible in UI
- No masterclass content management
- No story/post moderation queue

### Phase 13 — USER SIGN UP / SIGN IN (70/100)
**Already done:** Auth middleware coverage improved to ~60%
**Still broken:**
- Only Replit Auth — not production-viable for real users
- No email/password option
- No Apple Sign In / Google Sign In for mobile
- No onboarding flow after first login
- No account deletion (GDPR gap)

### Phase 14 — FRONTEND DESIGN (75/100)
**Already done:** Error states added to collection, wishlist, explore pages
**Still broken:**
- 33 pages missing isError handling
- No PWA manifest
- No service worker for offline
- No favicon/app icon
- Some pages lack dark mode support
- No image optimization/lazy loading strategy

### Phase 15 — BACKEND (76/100)
**Already done:** Routes split into 10 modules (core 3,124 lines), auth coverage ~60%
**Still broken:**
- No request validation (Zod) on many endpoints
- No API versioning
- No health check endpoint
- No structured logging
- No response compression
- No API documentation

### Phase 16 — UI/UX (70/100)
**Already done:** Nothing significant
**Still broken:**
- Empty states not uniform across features
- No onboarding tour for new users
- No consistent skeleton/shimmer patterns
- Some tap targets too small on mobile
- No gesture navigation (swipe back)

### Phase 17 — ADMIN-APP COMMUNICATION (60/100)
**Already done:** Nothing
**Still broken:**
- No real-time sync (admin changes don't push to app)
- No push notification infrastructure
- No advanced analytics (funnel, retention, cohort)
- No content scheduling
- No feature flags system

### Phase 18 — ADDITIONAL FINDINGS
**Security (65/100):** Auth improved but no CORS applied, no helmet headers active, no Stripe webhook signature verification
**Performance (60/100):** Client-side pagination still in some places, no DB indexes, no caching layer
**Database (78/100):** Only 15 users, 3 posts, 0 stories — social features underused
**Messaging (72/100):** No read receipts, no typing indicators visible

---

## BUILD STRATEGY — 18-PHASE FIX PLAN

### Priority Tier 1 — Critical (Phases that block seed funding demo)

**Phase 10 — SEND A SHOT: Replace hardcoded drink menu with real venue_menu_items API**
- Create GET /api/venues/:id/menu endpoint pulling from venue_menu_items table
- Replace `allDrinkOptions` in send-shot.tsx with real API query
- Add featured venue images from DB instead of hardcoded
- Score target: 73 → 88

**Phase 4 — MASTERCLASS: Wire real content pipeline**
- Add chapters/sections to masterclass schema or use existing fields
- Add progress tracking API (POST /api/masterclasses/:id/progress)
- Add tier-based access gating (check user membership before serving)
- Score target: 40 → 70

**Phase 3 — BRAND REVIEWS: Add text reviews system**
- Add review text field to ratings, create review listing endpoint
- Build review display component on tequila detail page
- Add sort by newest/rating, helpful voting
- Score target: 65 → 82

**Phase 9 — XP REWARDS: Wire reward tiers to backend**
- Create /api/gamification/reward-tiers endpoint from DB
- Replace hardcoded XP_REWARDS array
- Wire "Claim" buttons to real redemption endpoint
- Add XP transaction history endpoint and UI
- Score target: 68 → 85

### Priority Tier 2 — Important (Features that make app feel complete)

**Phase 12 — ADMIN: Real charts and export**
- Replace "Chart placeholder" with real chart components (recharts)
- Add CSV export for user/transaction data
- Score target: 74 → 85

**Phase 8 — PROFILE: Complete the profile page**
- Add follower/following counts from DB
- Add post grid/gallery
- Wire "Invite Friends" to share API
- Add edit profile flow
- Score target: 55 → 78

**Phase 11 — ADVERTISING: Fix hardcoded advertiser ID**
- Get advertiser ID from authenticated user
- Add basic ad serving in feed (display ads from ad_campaigns table)
- Score target: 52 → 68

**Phase 6 — SCAN: Show scan history**
- Display user's scan history from scans table
- Add "scan to add to collection" button on results page
- Score target: 75 → 85

**Phase 5 — EVENTS: Add ticket purchasing**
- Connect event tickets to Stripe checkout
- Add "Add to Calendar" button (ICS file download)
- Add attendee list display
- Score target: 70 → 82

### Priority Tier 3 — Polish (Professional quality)

**Phase 14 — FRONTEND: Error states everywhere**
- Add isError handling to all 33 pages missing it
- Add PWA manifest and favicon
- Consistent loading skeletons
- Score target: 75 → 88

**Phase 15 — BACKEND: Hardening**
- Add health check endpoint (GET /api/health)
- Add Zod validation on all POST/PATCH endpoints
- Add response compression (compression middleware)
- Add security headers (helmet)
- Score target: 76 → 88

**Phase 1 — HOMEPAGE: Personalization**
- Show personalized recommendations for logged-in users
- Add trending section driven by real engagement data
- Score target: 72 → 85

**Phase 2 — DISCOVER: Filters and sorting**
- Add tequila type filter, sort by rating/price
- Add region filter for distilleries
- Score target: 78 → 90

**Phase 16 — UI/UX: Consistency**
- Uniform empty states across all features
- Consistent skeleton patterns
- Score target: 70 → 82

### Priority Tier 4 — Advanced (Post-MVP improvements)

**Phase 7 — CLUB: Content depth** — More post types, hashtag UI, video posts
**Phase 13 — AUTH: Production auth** — Email/password, Apple/Google Sign In, GDPR deletion
**Phase 17 — ADMIN-APP: Real-time** — WebSocket sync, push notifications, feature flags
**Phase 18 — INFRASTRUCTURE** — CORS config, helmet headers, DB indexes, Stripe webhook verification

---

## WORK COMPLETION TRACKING

| Phase | Area | Original | Target | Current Status |
|-------|------|----------|--------|----------------|
| 1 | Homepage | 72 | 85 | PARTIAL - club posts fixed, SEO added |
| 2 | Discover | 78 | 90 | PARTIAL - server pagination added |
| 3 | Reviews | 65 | 82 | NOT STARTED |
| 4 | Masterclass | 40 | 70 | PARTIAL - API endpoint added |
| 5 | Events | 70 | 82 | NOT STARTED |
| 6 | Scan | 75 | 85 | NOT STARTED |
| 7 | Club | 82 | 90 | NOT STARTED |
| 8 | Profile | 55 | 78 | PARTIAL - achievements wired |
| 9 | XP Rewards | 68 | 85 | NOT STARTED |
| 10 | Send a Shot | 73 | 88 | NOT STARTED |
| 11 | Advertising | 52 | 68 | PARTIAL - demo buttons removed |
| 12 | Admin | 74 | 85 | NOT STARTED |
| 13 | Auth | 70 | 85 | PARTIAL - middleware improved |
| 14 | Frontend | 75 | 88 | PARTIAL - 3/36 pages have error states |
| 15 | Backend | 76 | 88 | PARTIAL - routes split, auth improved |
| 16 | UI/UX | 70 | 82 | NOT STARTED |
| 17 | Admin-App | 60 | 75 | NOT STARTED |
| 18 | Additional | 65 | 80 | PARTIAL - auth coverage improved |
