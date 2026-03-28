# Tequila High Club - Mobile Web Application

## Overview
Tequila High Club is a mobile-first web application for tequila enthusiasts, offering a comprehensive database, educational masterclasses, and a community platform. The project aims to be a leading resource in the spirits appreciation app market by providing an authentic, interactive experience. Its vision includes building a $100B company with fraud-resistant, globally compliant, scalable, and revenue-generating systems that exhibit strong network effects. Key capabilities include AI bottle scanning, personalized collections, and gamified engagement, with a focus on delivering an "ELON MUSK LEVEL" quality standard across all aspects.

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
- **API**: RESTful architecture with centralized error handling. Routes are organized into domain-specific modules.
- **Validation**: Zod schemas on mutation endpoints (reviews, engagement tracking, feedback, post creation). NaN guards on all parametric routes. Query parameter clamping on paginated endpoints.
- **Startup Guards**: Required env vars (`DATABASE_URL`) validated at startup with fatal exit. Optional services (Stripe, OpenAI, Anthropic, Google Vision) log warnings but allow graceful degradation.
- **Third-Party Service Guards**: OpenAI moderation, Anthropic Claude Vision, and Google Vision OCR clients initialized conditionally — null if API keys missing, with safe fallback returns.
- **Authentication**: Replit OIDC (OpenID Connect) via `openid-client` and Passport.js. Sessions stored in PostgreSQL via `connect-pg-simple` (7-day TTL). `isAuthenticated` middleware checks token expiry and auto-refreshes via OIDC refresh_token. `adminMiddleware` for admin routes. Two-tier user model: `auth_users` (Replit identity) and `users` (app profile, linked via `authId`).
- **Auth Flow**: Anonymous visitors can browse public pages. Protected routes show a "Sign in required" prompt via `RouteGuard`. After OIDC login, first-time users go through OnboardingFlow then ProfileSetupModal for username creation. `useAuth` hook provides auth state, `useAppUser` provides app profile state.

### Realtime / WebSocket
- **Protocol**: Single WebSocket server at `/ws` path using the `ws` library, sharing the HTTP server with Express.
- **Connection registry**: `wsClients = Map<userId, Set<WebSocket>>` — supports multi-tab sessions; only marks user offline when all sockets close.
- **Stream viewers**: `streamViewers = Map<streamId, Set<userId>>` — cleaned up on disconnect.
- **Client hooks**: `useWebSocket` (DMs, typing, presence, notifications) and `useLiveStream` (stream room events) — both use callback refs (no stale closures), exponential backoff reconnection (1s→30s), and `intentionalCloseRef` to prevent reconnect on unmount.
- **Server helpers**: `sendToUser()`, `broadcastToStream()`, `broadcastToConversation()`, `broadcastUpdate()`, `pushNotification()` (inserts notification into DB + pushes via WS).
- **Event types**: auth, message/new_message, typing, read/read_receipt, reaction, unread_count, presence_update, notification, live_join, live_leave, live_chat, live_reaction, live_viewer_count.
- **Full audit**: See `REALTIME_AUDIT.md` for complete event documentation, payload contracts, and bug fix log.

### Data
- **Database**: PostgreSQL (Neon serverless compatible)
- **ORM**: Drizzle ORM for type-safe operations and migrations. The schema includes over 130 tables.
- **Live Data**: The application uses live data for brands, events, masterclasses, and community posts; no mock data.

### UI/UX Decisions
The application emphasizes a mobile-first responsive design. Key design decisions include using `#e05841` (red) as the primary brand color, rendering hashtags inline, implementing frequency capping for ads, and supporting a masterclass tier hierarchy. Critical UI rules include the persistent `GamificationHeader` on the homepage, a single featured event section, no sign-in walls on most user pages during development, specific tab order for the Club page, and no "See All" buttons for featured tequila lists.

### Admin Dashboard
The admin dashboard (`/admin`) provides a comprehensive management portal with 25+ sections including: Overview (20+ KPI cards across 5 rows), User Management, Events, Venues, Distilleries, Payments, Transactions, Live Shopping (sellers + streams), Advertising, Brands, Profiles, Analytics, Moderation (posts, reports, bans), Affiliates, Algorithm Settings, Feed Analytics, Stories, Behavioral Data, Team & Roles, Business Intelligence, Compliance, Audit Trail, Content Management, and Settings. The backend `getAdminStats()` returns 34 real-time metrics from the database including users (total + new today/week/month), tequilas, brands, venues, transactions, revenue (total/monthly/ad/shopping), posts, comments, events, masterclasses, live streams, affiliates, pending reports, scans, distilleries, sellers (total/active/pending), subscriptions, stories, notifications, bans, and violations. All sections support dark mode. Admin endpoints include full CRUD for posts, stories, reports, sellers, streams, bans, subscriptions, scans, notifications, and featured content controls. See `ADMIN_DATA_MAP.md` and `ADMIN_ACTION_MATRIX.md` for complete documentation.

### Feature Specifications
The application supports features such as tequila reviews, venue menu management, user scan history, follower/following relationships, XP leaderboards, content tagging, event RSVP tracking, and detailed user profiles.

### Live Shopping Feature
This feature integrates live commerce into the Club section, allowing retailers and affiliates to sell products via live video.
- **Architecture**: Features a "Live Now" section with active streams, full-screen vertical video, and a product carousel.
- **Functionality**: Includes seller registration, product catalog management, live stream scheduling, real-time viewer tracking via WebSockets, persistent chat, and a full-screen TikTok-style live viewer with reactions.
- **Purchase Flow**: Integrates Stripe Connect for seller onboarding, a persistent DB-backed cart API, Stripe Checkout for payments (with platform fees), flash deal pricing, order tracking, and a seller fulfillment dashboard.
- **Discovery & Analytics**: Provides "Live Now" notifications, replay/VOD library, recommendation engine, featured live placements, and seller analytics (revenue, top products, viewer trends).
- **Revenue Model**: Based on platform commission per sale, paid featured live placements, and seller subscription tiers.

### API Pagination
- `/api/tequilas` and `/api/brands` support `limit` (default 100, max 500) and `offset` query params
- `/api/brands/paginated` provides full server-side pagination with search, sort, and region filters
- Other list endpoints (venues, events, masterclasses) return full datasets (small enough to not require pagination)

### Legal Pages
- **Terms of Service**: `/terms` — 14 sections covering eligibility (21+), purchases, live shopping, AI scanning, liability
- **Privacy Policy**: `/privacy` — 13 sections covering data collection, AI processing, Stripe, GDPR rights
- **Community Guidelines**: `/community-guidelines` — fetched from API, includes strike system

### QA Status
- **Launch Readiness**: 94/100 — All blockers and majors fixed
- **Go-Live Reports**: `GO_LIVE_CHECKLIST.md`, `MANUAL_CTO_REVIEW_CHECKLIST.md`
- **Audit Reports**: `QA_BUG_BASH_REPORT.md`, `FINAL_LAUNCH_READINESS_SCORE.md`, `STORAGE_AND_SCAN_AUDIT.md`
- **8-persona e2e tests**: All passing (visitor, social, commerce, content, events, admin, scanner, membership)
- **33 public routes**: All rendering, no broken links, no dead `#` href references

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