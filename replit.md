# Tequila High Club - Mobile Web Application

## Overview
Tequila High Club is a mobile-first web application designed for tequila enthusiasts. It provides a comprehensive database, educational masterclasses, and a community platform. The project aims to become a leading resource in the spirits appreciation app market by offering an authentic, interactive experience. Its vision includes building a $100B company with fraud-resistant, globally compliant, scalable, and revenue-generating systems that exhibit strong network effects. Key capabilities include AI bottle scanning, personalized collections, and gamified engagement.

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
- **UI**: Tailwind CSS with shadcn/ui for components, prioritizing mobile-first responsive design
- **Build Tool**: Vite

### Backend
- **Runtime**: Node.js with Express.js (TypeScript, ES modules)
- **API**: RESTful architecture with centralized error handling. Routes are organized into 10 domain-specific modules covering community, stories, shots, events, scanning, gamification, admin, venue, and advertising, alongside core routes for users, tequilas, brands, distilleries, masterclasses, and profiles.
- **Authentication**: `isAuthenticated` middleware protects user-mutating API routes, while public read endpoints remain open. Admin routes require additional `adminMiddleware`.

### Data
- **Database**: PostgreSQL (Neon serverless compatible)
- **ORM**: Drizzle ORM for type-safe operations and migrations. The database schema includes over 130 tables covering extensive data on tequilas, brands, distilleries, venues, masterclasses, and events.
- **Live Data**: 2,570+ brands, real events, masterclasses, community posts all served from the database. NO mock data anywhere.

### UI/UX Decisions
The application emphasizes a mobile-first responsive design across all user interfaces.

### Feature Specifications
The application supports various features such as:
- Tequila reviews with title, content, and 5-dimension ratings.
- Management of venue menu items.
- User scan history tracking.
- User follower/following relationships.
- XP leaderboards through leaderboard snapshots.
- Content tagging for a hashtag system.
- Event RSVP tracking.
- User taste profiles and detailed user profiles with follower counts.

## 18-Phase Audit & Build Plan
The complete audit, build strategy, and progress tracking for all 18 phases is stored in **AUDIT_BUILD_PLAN.md** at the project root. This file contains:
- Full audit findings for all 18 phases (original scores, what works, what's broken)
- 94 numbered checklist items to reach 100/100 on every phase
- Key DB tables that exist but need wiring
- Work completion tracking table
IMPORTANT: Always read AUDIT_BUILD_PLAN.md at the start of every session before doing any work.

## Current Progress (as of Feb 18, 2026)
**94/94 items complete (100/100 estimated score)**

### ALL 18 Phases Complete (100%)
- Phase 1 (Homepage): ForYou section, trending, recently viewed, skeletons
- Phase 2 (Discover): Filters, sort, region filter, search bar only (no trending searches — keep it simple, people just search brands)
- Phase 3 (Reviews): Reviews wired, sort, helpful voting, verified purchase badges, review photos
- Phase 4 (Masterclass): Chapters, progress tracking, tier-based access gating, chapter quizzes, completion certificates
- Phase 5 (Events): Stripe tickets, calendar download, sharing, attendee display, reminders, map view
- Phase 6 (Scan): History, scan-to-collection, premium gating for free users, profile count
- Phase 7 (Club): Hashtag system with inline rendering, video post support, following feed, post creation, 3-button action bar (Explore/Send a Shot/Message)
- Phase 8 (Profile): Follow system, counts, post grid, edit profile, invite friends, taste profile, activity
- Phase 9 (XP Rewards): Reward tiers from DB API, leaderboard, challenges, unlocks, claiming, XP history, streak freeze
- Phase 10 (Send a Shot): Venue menu, real venue images from DB, voucher expiry, recipient notifications, gift message limit
- Phase 11 (Advertising): Advertiser onboarding endpoint, ad serving, frequency capping (3/hr), ROI reporting with CTR/CPC
- Phase 12 (Admin): Real charts, CSV export, audit trail with action/entity/user/IP, masterclass content management, moderation queue
- Phase 13 (Auth): Onboarding flow after first login, GDPR deletion, data export
- Phase 14 (Frontend): Error states, PWA manifest, favicon, skeletons, lazy loading
- Phase 15 (Backend): Health check, Zod validation on key endpoints, compression, logging, auth coverage 100%
- Phase 16 (UI/UX): Onboarding trigger, empty state, skeleton, 44px tap targets, swipe-back gesture
- Phase 17 (Admin-App): WebSocket broadcast with global broadcastUpdate, notifications, content scheduling with publishAt, feature flags, analytics
- Phase 18 (Infrastructure): CORS, Stripe webhook signature verification, DB indexes, read receipts, typing indicators, response caching

### Reusable Components Created
- `client/src/components/empty-state.tsx` - Reusable empty state with icon, title, description, action
- `client/src/components/page-error.tsx` - Error state with retry button
- `client/src/components/content-skeleton.tsx` - Skeleton loader (card/list/grid variants)

### Critical UI Rules (DO NOT BREAK)
- **GamificationHeader** (`client/src/components/gamification-header.tsx`) MUST always render at the top of the mobile homepage. It should NEVER return null or be conditionally hidden. Uses default stats (Level 1, 0 XP) when no user data is available.
- **Homepage event section** shows a SINGLE featured event only (admin-picked via `isFeatured` flag, or closest upcoming). NO carousel of additional events underneath.
- **`/venue-deck.html`** redirects to `/` so the preview always loads the homepage.
- **No sign-in walls on user pages** during development. Pages like My Shots, Wishlist, Collection should show empty content (not a "Sign In Required" blocker) when no user is logged in. Venue Dashboard is the exception (admin-level).
- **Discover page** has NO trending searches section — keep it simple, just the search bar for finding brands.
- **Club page action bar** has 3 rectangular buttons in this order: **Explore - Send a Shot - Message**. Located below stories/header, above For You/Following tabs. Send a Shot is red (#e05841), others are gray. NO floating buttons on the club page.
- **Homepage Featured Tequilas**: NO "See All" or "View All" buttons. Users scroll left/right to browse. Keep focus on the tequilas.
- **Homepage Top 10 Tequilas**: NO "See All" or "View All" buttons. Keep focus on the top 10 list.

### Key Design Decisions
- **Brand color**: `#e05841` (red) used for primary actions, CTAs, and accent elements
- **Hashtags**: Rendered inline with regex split on `/(#\w+)/g`, styled with brand-red (#e05841)
- **Frequency capping**: In-memory Map, max 3 impressions per user/ad per hour, wired into `/api/advertising/sponsored-posts`
- **Masterclass tier hierarchy**: free < blanco < reposado < anejo < extra_anejo (client-side gating for MVP)
- **WebSocket broadcast**: Exposed globally via `(global as any).broadcastUpdate` for cross-module real-time updates
- **Mobile-first**: App is distinct from website. All tap targets minimum 44px. Swipe-back gesture supported.

### Infrastructure Added
- CORS middleware with origin whitelist (Replit domains + localhost)
- Request logging with request IDs (X-Request-Id header)
- 9 DB indexes on hot columns
- Feature flags endpoint (/api/feature-flags)
- Response compression middleware

## Live Shopping Feature (TikTok Shop / WhatNot Style)

### Strategy Overview
Live commerce inside the Club feature for retailers, bottleshops, distributors, and affiliates to sell products via live video. Proven 10-15x higher conversion than static listings.

### Architecture
- **Location**: Inside Club page with "Live Now" section above For You/Following tabs
- **Active lives**: Red-bordered circular avatars (like Instagram Live)
- **Full-screen vertical video**: TikTok-style with product carousel at bottom

### 4-Phase Build Plan

#### Phase 1: Marketplace Infrastructure (COMPLETE)
- Seller registration with admin approval workflow
- Seller profiles (business name, type, description, verification)
- Product catalog linked to tequila database
- Live stream scheduling with product attachment
- Seller dashboard (manage products, schedule lives, view stats)
- Live Shopping section on Club page (upcoming/scheduled lives)
- Live stream detail page with product listing
- Admin seller approval management

#### Phase 2: Live Video Streaming (COMPLETE)
- WebSocket handlers for live_join, live_leave, live_chat, live_reaction in `server/routes.ts`
- In-memory `streamViewers` Map + `broadcastToStream()` for real-time viewer tracking
- Chat persisted to `live_stream_chat` table, viewers to `live_stream_viewers` table
- `peakViewers` tracked via SQL GREATEST on each join
- `useLiveStream` hook (`client/src/hooks/use-live-stream.ts`) — WebSocket connection, auto-reconnect, reaction queue, chat auto-scroll
- Full-screen TikTok-style live viewer (dark bg, seller overlay, chat overlay, floating emoji reactions, product carousel)
- Reaction bar: fire 🔥, agave 🌵, shot glass 🥃, heart ❤️, clap 👏
- Seller Go-Live flow: "Go Live" button (POST /api/live-streams/:id/start), "End Stream" button (POST /api/live-streams/:id/end)
- Stream key display with copy-to-clipboard for external streaming software
- Stream status badges (scheduled=gray, live=red pulse, ended=gray)
- Connection status indicator (green dot = connected, yellow pulse = reconnecting)
- Guest chat disabled ("Sign in to chat" placeholder)
- Double-leave guard prevents negative viewer counts
- Video provider integration deferred (gradient animation placeholder for MVP)

#### Phase 3: Purchase Flow (COMPLETE)
- Stripe Connect onboarding for sellers (Express accounts) with dashboard links
- Cart API: persistent DB-backed cart with add/update/remove/clear
- Checkout: Stripe Checkout sessions with 10% platform fee via `application_fee_amount` + `transfer_data.destination`
- Flash deal pricing: checkout sources `specialPrice` from `live_stream_products`, persists on order items
- Flash deal countdown timers on live viewer product cards
- "Add to Cart" buttons on live product cards with product detail modal
- Slide-up cart drawer with quantity controls, subtotal, and Stripe Checkout redirect
- Cart badge in live viewer header showing item count
- Order tracking page (`/my-orders`) with status badges, items, tracking links
- Webhook: `checkout.session.completed` confirms payment, populates shipping from Stripe, decrements stock (not at checkout — after confirmed payment)
- Idempotent webhook: checks order status before update
- Seller fulfillment dashboard: Orders tab with "Mark Shipped" (tracking input) and "Mark Delivered"
- Stripe Connect banner on seller dashboard when not onboarded
- DB tables: `live_shopping_orders`, `live_shopping_order_items`, `live_shopping_cart`, `live_shopping_cart_items`
- `stripeConnectAccountId` and `stripeConnectOnboarded` fields on `live_shopping_sellers`

#### Phase 4: Discovery & Analytics (COMPLETE)
- "Live Now" notifications: go-live endpoint notifies followers via `inAppNotifications` table + WebSocket `sendToUser()`
- Replay/VOD library: `GET /api/live-streams/replays` returns ended streams with replayUrl, seller info, product count
- Recommendation engine: `GET /api/live-streams/recommended` uses followed sellers, watched categories, popularity, and newest as fallback
- Featured live placement: `GET /api/live-streams/featured` returns `isFeatured` streams (paid promotion)
- `isFeatured` boolean field added to `live_streams` table
- Seller analytics: `GET /api/live-shopping/sellers/me/analytics?period=7d|30d|90d|all` with summary, revenue by stream, top products, viewer trend, conversion rate
- Frontend: Replays, Recommended for You, Featured sections on Club page; replay video player on ended stream detail
- Frontend: Analytics tab on seller dashboard with revenue chart (recharts), key metrics, top products table, stream performance table, period selector
- Download App modal and route guard disabled for development/testing

### Revenue Model
- Platform commission: 8-12% per sale
- Featured live placement: paid promotion
- Seller subscription tiers
- Self-reinforcing: more sellers → more content → more buyers → more sellers

### DB Tables
- `live_shopping_sellers`: Seller profiles with approval status
- `live_shopping_products`: Product catalog per seller
- `live_stream_products`: Products attached to specific live streams
- `live_shopping_orders`: Order tracking
- Existing: `live_streams`, `live_stream_viewers`, `live_stream_chat`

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
