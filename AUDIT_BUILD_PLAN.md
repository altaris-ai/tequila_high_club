# TEQUILA HIGH CLUB — 18-PHASE AUDIT & BUILD PLAN
# TARGET: 100/100 ON EVERY PHASE
# Original Score: 68/100
# Total Checklist Items: 94

---

## KEY DB TABLES AVAILABLE (already exist, just need wiring)
- `tequilaReviews` — title, content, 5-dimension ratings (schema line 349)
- `venueMenuItems` — real venue drink menus (schema line 1220)
- `scanHistory` — user scan records (schema line 427)
- `userFollows` — follower/following relationships (schema line 2199)
- `leaderboardSnapshots` — XP leaderboards (schema line 2634)
- `contentTags` — post tags for hashtag system (schema line 2010)
- `eventRsvps` — event attendee tracking
- `tasteProfiles` — user taste preferences
- `userProfiles` — profile data with followerCount (schema line 2134)

---

## PHASE 1 — HOMEPAGE (Original: 72/100 → Target: 100/100)

### Already Done
- Club section uses real API posts (not hardcoded fake usernames)
- SEO meta tags added (og:title, description)
- Member count from real /api/membership/stats

### Remaining Work
- [ ] 1.1 Add personalized "For You" section for logged-in users (based on collection/ratings history)
- [ ] 1.2 Add trending tequilas driven by real engagement data (most rated/viewed last 7 days)
- [ ] 1.3 Add "Recently Viewed" carousel from user browsing history
- [ ] 1.4 Ensure all homepage sections have loading skeletons + error states

---

## PHASE 2 — DISCOVER (Original: 78/100 → Target: 100/100)

### Already Done
- Server-side pagination for brands/distilleries

### Remaining Work
- [ ] 2.1 Add tequila type filter (Blanco, Reposado, Anejo, Extra Anejo, Joven, Mezcal, Cristalino)
- [ ] 2.2 Add sort options (by rating, price, popularity, name)
- [ ] 2.3 Add geographic/region filter for distilleries (Jalisco, Oaxaca, etc.)
- [ ] 2.4 Add "recently viewed" section (localStorage)
- [ ] 2.5 Add "trending searches" from real search analytics

---

## PHASE 3 — BRAND PRODUCT REVIEWS (Original: 65/100 → Target: 100/100)

### Already Done
- Schema has title/content fields on tequilaReviews table
- GET /api/tequilas/:id/reviews and POST /api/tequilas/:id/reviews endpoints exist

### Remaining Work
- [ ] 3.1 Wire tequila-detail.tsx to display review listing from GET /api/tequilas/:id/reviews
- [ ] 3.2 Build review submission form with title + text + 5-dimension ratings
- [ ] 3.3 Add sort reviews by newest/highest rated/most helpful
- [ ] 3.4 Add "helpful" voting on reviews (upvote/downvote)
- [ ] 3.5 Add verified purchase badges (check if user has tequila in collection)
- [ ] 3.6 Add review photo uploads via object storage

---

## PHASE 4 — MASTERCLASS (Original: 40/100 → Target: 100/100)

### Already Done
- Player fetches from real /api/masterclasses/:id endpoint
- 8 real masterclasses in DB

### Remaining Work
- [ ] 4.1 Add chapters/sections to masterclass schema and seed chapter data
- [ ] 4.2 Wire player to show chapter list from API (not hardcoded)
- [ ] 4.3 Add progress tracking API (POST /api/masterclasses/:id/progress) with DB persist
- [ ] 4.4 Show progress bar on masterclass listing cards (% complete)
- [ ] 4.5 Add tier-based access gating (check membership tier before serving)
- [ ] 4.6 Add quiz/assessment after each chapter
- [ ] 4.7 Add completion certificates (generate shareable image/PDF)

---

## PHASE 5 — EVENTS (Original: 70/100 → Target: 100/100)

### Already Done
- 5 real events in DB with full metadata
- Event detail page with RSVP
- Admin can create events

### Remaining Work
- [ ] 5.1 Connect ticket purchasing to Stripe checkout
- [ ] 5.2 Add "Add to Calendar" button (ICS file download)
- [ ] 5.3 Add event sharing (Web Share API / copy link)
- [ ] 5.4 Add attendee list visible to users (from eventRsvps table)
- [ ] 5.5 Add event reminder notification system
- [ ] 5.6 Add map view for event location (static map image or embed)

---

## PHASE 6 — SCAN (Original: 75/100 → Target: 100/100)

### Already Done
- Real camera access with multiple fallback constraints
- Google Vision API integration on backend
- Scan results page with matching algorithm

### Remaining Work
- [ ] 6.1 Show scan history UI on scan page from scanHistory table
- [ ] 6.2 Add "scan to add to collection" button on scan results page
- [ ] 6.3 Wire premium gating to real subscription/membership check
- [ ] 6.4 Show scan count on profile page

---

## PHASE 7 — CLUB (Original: 82/100 → Target: 100/100)

### Already Done
- Real posts from DB, optimistic updates, emoji reactions
- Stories bar, suggested users, infinite scroll

### Remaining Work
- [ ] 7.1 Add hashtag UI — clickable tags on posts, tag search, trending tags in feed
- [ ] 7.2 Add video post support (upload + playback in feed)
- [ ] 7.3 Add following feed differentiation (only show posts from followed users)
- [ ] 7.4 Add post creation flow from web (new post button -> create form with text/image)
- [ ] 7.5 Seed more community content or add content creation prompts for empty state

---

## PHASE 8 — PROFILE (Original: 55/100 → Target: 100/100)

### Already Done
- Achievements pull from real /api/user/:userId/achievements

### Remaining Work
- [ ] 8.1 Add follower/following counts from userFollows table
- [ ] 8.2 Add follow/unfollow buttons on user profiles
- [ ] 8.3 Add post grid/gallery showing user's community posts
- [ ] 8.4 Add edit profile flow (avatar, bio, display name)
- [ ] 8.5 Wire "Invite Friends" button to Web Share API
- [ ] 8.6 Add activity history section (recent ratings, scans, posts)
- [ ] 8.7 Add taste profile summary from tasteProfiles table

---

## PHASE 9 — XP REWARDS (Original: 68/100 → Target: 100/100)

### Already Done
- Gamification stats from real API (XP, level, streak)
- Challenge system with real DB (5 weekly challenges)

### Remaining Work
- [ ] 9.1 Create /api/gamification/reward-tiers endpoint from DB
- [ ] 9.2 Replace hardcoded XP_REWARDS array in gamification.tsx with real API data
- [ ] 9.3 Wire "Claim" buttons to POST /api/gamification/claim-reward
- [ ] 9.4 Add XP transaction history endpoint and UI
- [ ] 9.5 Add leaderboard UI from leaderboardSnapshots table
- [ ] 9.6 Show streak freeze availability and usage

---

## PHASE 10 — SEND A SHOT (Original: 73/100 → Target: 100/100)

### Already Done
- Multi-step flow works (Venue > Menu > Recipient > Review > Payment)
- Stripe checkout integration
- QR voucher generation

### Remaining Work
- [ ] 10.1 Create GET /api/venues/:id/menu from venueMenuItems table
- [ ] 10.2 Replace hardcoded allDrinkOptions with real venue menu API query
- [ ] 10.3 Replace hardcoded featured carousel with real venue images from DB
- [ ] 10.4 Add expiration warnings on vouchers
- [ ] 10.5 Add recipient notification (in-app notification when shot received)
- [ ] 10.6 Add gift message character limit enforcement

---

## PHASE 11 — ADVERTISING (Original: 52/100 → Target: 100/100)

### Already Done
- Removed demo/simulation buttons
- Ad placements table has 8 placements configured

### Remaining Work
- [ ] 11.1 Get advertiser ID from authenticated user (not hardcoded 1)
- [ ] 11.2 Build ad serving engine — display ads in feed/pages from ad_campaigns
- [ ] 11.3 Add advertiser onboarding flow (register as advertiser)
- [ ] 11.4 Add ad creative upload via object storage
- [ ] 11.5 Add frequency capping logic
- [ ] 11.6 Add basic ROI reporting for advertisers

---

## PHASE 12 — ADMIN DASHBOARD (Original: 74/100 → Target: 100/100)

### Already Done
- 4,314 lines of comprehensive admin features
- User/venue/event/tequila/brand management all work

### Remaining Work
- [ ] 12.1 Replace "Chart placeholder" text with real recharts components (user growth, tier breakdown)
- [ ] 12.2 Add CSV export for user data, transactions, analytics
- [ ] 12.3 Add audit trail UI (show recent admin actions)
- [ ] 12.4 Add masterclass content management (add/edit chapters)
- [ ] 12.5 Add story/post moderation queue with approve/reject

---

## PHASE 13 — USER AUTH (Original: 70/100 → Target: 100/100)

### Already Done
- Auth middleware coverage improved to ~60%+
- Replit Auth (OIDC) properly integrated

### Remaining Work
- [ ] 13.1 Wire onboarding flow after first login (taste preferences, favorite types)
- [ ] 13.2 Add account deletion endpoint (DELETE /api/user/account) for GDPR
- [ ] 13.3 Add account data export (GET /api/user/data-export) for GDPR
NOTE: Email/password and Apple/Google Sign In are mobile-native features. Replit Auth covers web.

---

## PHASE 14 — FRONTEND (Original: 75/100 → Target: 100/100)

### Already Done
- Error states on collection, wishlist, explore pages (3 of 36)

### Remaining Work
- [ ] 14.1 Add isError handling to all 33 remaining pages with useQuery
- [ ] 14.2 Add PWA manifest (manifest.json with app name, icons, theme)
- [ ] 14.3 Add favicon and app icons
- [ ] 14.4 Add consistent loading skeleton patterns across all pages
- [ ] 14.5 Add image lazy loading (loading="lazy" on img tags)

---

## PHASE 15 — BACKEND (Original: 76/100 → Target: 100/100)

### Already Done
- Routes split into 10 modules (core 3,124 lines)
- Auth coverage ~60%
- Helmet security headers active

### Remaining Work
- [ ] 15.1 Add health check endpoint (GET /api/health with DB ping)
- [ ] 15.2 Add Zod validation on all POST/PATCH endpoints
- [ ] 15.3 Add response compression middleware
- [ ] 15.4 Add structured logging (request ID, timestamps)
- [ ] 15.5 Increase auth coverage to 100% on all mutation endpoints

---

## PHASE 16 — UI/UX (Original: 70/100 → Target: 100/100)

### Already Done
- Feature tour component exists (client/src/components/feature-tour.tsx)
- Onboarding carousel exists (client/src/components/onboarding-carousel.tsx)

### Remaining Work
- [ ] 16.1 Wire onboarding tour to trigger on first login
- [ ] 16.2 Add uniform empty state component used across all features
- [ ] 16.3 Create reusable skeleton/shimmer components
- [ ] 16.4 Ensure all tap targets are 44px minimum on mobile
- [ ] 16.5 Add swipe-back gesture navigation

---

## PHASE 17 — ADMIN-APP COMMUNICATION (Original: 60/100 → Target: 100/100)

### Already Done
- Nothing

### Remaining Work
- [ ] 17.1 Add WebSocket broadcast for admin changes (venue/event updates push to app)
- [ ] 17.2 Add in-app notification system (store notifications, badge count)
- [ ] 17.3 Add content scheduling (publishAt field for events/posts)
- [ ] 17.4 Add feature flags system (key-value in DB, check before rendering)
- [ ] 17.5 Add basic funnel analytics (track user journey steps)

---

## PHASE 18 — INFRASTRUCTURE (Original: 65/100 → Target: 100/100)

### Already Done
- Auth coverage improved
- Helmet security headers active in server/index.ts

### Remaining Work
- [ ] 18.1 Add CORS configuration in Express
- [ ] 18.2 Add Stripe webhook signature verification
- [ ] 18.3 Add DB indexes on frequently queried columns
- [ ] 18.4 Add read receipts to messaging
- [ ] 18.5 Add typing indicators to messaging WebSocket
- [ ] 18.6 Add response caching for expensive queries

---

## WORK COMPLETION TRACKING

| Phase | Area | From | To | Items | Done | Status |
|-------|------|------|----|-------|------|--------|
| 1 | Homepage | 72 | 100 | 4 | 4 | DONE (1.1 ForYou section, 1.2 trending, 1.3 recently viewed, 1.4 skeletons) |
| 2 | Discover | 78 | 100 | 5 | 5 | DONE (2.1-2.5 all: filters, sort, region, recently viewed, trending searches) |
| 3 | Reviews | 65 | 100 | 6 | 6 | DONE (3.1-3.6 all: reviews wired, sort, helpful voting, verified badges, photos) |
| 4 | Masterclass | 40 | 100 | 7 | 7 | DONE (4.1-4.7 all: chapters, progress, gating, quizzes, certificates) |
| 5 | Events | 70 | 100 | 6 | 6 | DONE (5.1-5.6 all: Stripe tickets, calendar, sharing, attendees, reminders, map) |
| 6 | Scan | 75 | 100 | 4 | 4 | DONE (6.1-6.4 all: scan history, scan-to-collection, premium gating, profile count) |
| 7 | Club | 82 | 100 | 5 | 5 | DONE (7.1-7.5 all: hashtags, video posts, following feed, post creation, content) |
| 8 | Profile | 55 | 100 | 7 | 7 | DONE (8.1-8.7 all: follower counts, follow, post grid, edit profile, invite, activity, taste profile) |
| 9 | XP Rewards | 68 | 100 | 6 | 6 | DONE (9.1-9.6 all: reward tiers from DB, claim, XP history, leaderboard, streak freeze) |
| 10 | Send a Shot | 73 | 100 | 6 | 6 | DONE (10.1-10.6 all: venue menu, real images, voucher expiry, notifications, gift limit) |
| 11 | Advertising | 52 | 100 | 6 | 6 | DONE (11.1-11.6 all: advertiser ID, ad serving, onboarding, creative upload, frequency capping, ROI) |
| 12 | Admin | 74 | 100 | 5 | 5 | DONE (12.1-12.5 all: real charts, CSV export, audit trail, masterclass mgmt, moderation) |
| 13 | Auth | 70 | 100 | 3 | 3 | DONE (13.1-13.3 all: onboarding flow, GDPR deletion, data export) |
| 14 | Frontend | 75 | 100 | 5 | 5 | DONE (14.1-14.5 all: error states, PWA manifest, favicon, skeletons, lazy loading) |
| 15 | Backend | 76 | 100 | 5 | 5 | DONE (15.1-15.5 all: health check, Zod validation, compression, logging, auth coverage 100%) |
| 16 | UI/UX | 70 | 100 | 5 | 5 | DONE (16.1-16.5 all: onboarding, empty state, skeleton, tap targets, swipe-back) |
| 17 | Admin-App | 60 | 100 | 5 | 5 | DONE (17.1-17.5 all: WebSocket broadcast, notifications, content scheduling, feature flags, analytics) |
| 18 | Infrastructure | 65 | 100 | 6 | 6 | DONE (18.1-18.6 all: CORS, Stripe webhook, DB indexes, read receipts, typing indicators, caching) |
| **TOTAL** | | **68** | **100** | **94** | **94** | **COMPLETE** |
