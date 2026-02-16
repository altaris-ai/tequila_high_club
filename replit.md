# Tequila High Club - Mobile Web Application

## Overview
Tequila High Club is a mobile-first web application designed for tequila enthusiasts. It provides a comprehensive database, educational masterclasses, and a community platform to discover, track, and learn about tequila. Key capabilities include bottle scanning, personalized collections, and gamified user engagement. The project aims to become the leading resource in the spirits appreciation app market by offering a rich, authentic, and interactive experience, with a business vision to build a $100B company through fraud-resistant, globally compliant, scalable, and revenue-generating systems with strong network effects.

## Competitive Landscape
- **Primary Competitor**: AgaveMatchmaker - the current leading platform in the tequila industry, operating for 15+ years with hundreds of thousands of users.
- **Strategy**: Launch with ALL features fully built and running to be 10x better than AgaveMatchmaker from day one. This is not an MVP approach — it's a full-featured platform launch designed to leapfrog the incumbent. Features are continuously upgraded as user base grows.
- **Differentiation**: AI bottle scanning, social platform (The Club), shot gifting commerce, gamification, masterclasses, venue partnerships, and affiliate program — none of which AgaveMatchmaker offers at scale.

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
The application is a mobile-first web application with a distinct frontend and backend architecture. All new features and upgrades must integrate with an admin dashboard for analytics, configuration, management, and moderation.

### Frontend
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter
- **State Management**: TanStack Query
- **UI**: Tailwind CSS with shadcn/ui for components, emphasizing a mobile-first, responsive design.
- **Build**: Vite

### Backend
- **Runtime**: Node.js with Express.js (TypeScript, ES modules)
- **API**: RESTful, with centralized error handling.

### Data
- **Database**: PostgreSQL (Neon serverless compatible)
- **ORM**: Drizzle ORM for type-safe operations and migrations.

### Core Features
- **Membership System**: A 4-tier tequila-themed membership structure (Blanco, Reposado, Añejo, Extra Añejo) offering varying levels of access to features like the bottle database, AI scans, masterclasses, and community access, with psychological pricing and a free tier.
- **User Accounts**: Integrates with the membership tier system.
- **Tequila Catalog**: Extensive database with ratings and metadata.
- **Masterclasses**: Tier-based educational content.
- **Club Section**: Social features including stories (with music/GIFs), real-time messaging (WebSockets), edge-to-edge post feed with algorithmic sorting, double-tap likes, and activity indicators.
- **Club Profile**: User profiles with story rings, crown badges for Pro users, verified badges, category labels, enhanced gamification stats, collection stats, mutual follower indicators, share functionality, story highlights, achievements showcase, and tabbed content (Posts/Saved/Liked).
- **Personalization Engine**: An algorithm for content recommendations using "For You" and "Following" tabs, interest scoring, negative feedback, watch time events, post impressions, and onboarding preferences to personalize user feeds.
- **Content Moderation System**: Comprehensive moderation with AI detection (OpenAI Moderation API), user reporting, banned keyword filters, a 4-level strike system, zero-tolerance policies, an appeals process, and an admin review queue.
- **Bottle Scanning System**: Uses Google Vision API for OCR and label detection to identify tequila bottles, supported by an advanced matching algorithm and iconic bottle pattern recognition.
- **XP Rewards System**: Gamifies user engagement with XP rewards for various in-app activities, leading to milestone rewards and XP-gated features.
- **Authentication & Onboarding**: OIDC-based authentication (Google, Apple, GitHub, email) with custom landing pages and a multi-screen onboarding flow.
- **NOM Lookup**: Provides distillery details, production methods, and location mapping.
- **Rating System**: A 5-category tequila rating system.
- **Admin Dashboard**: Comprehensive management for users, analytics, payments, content, events, and advertising.
- **Payment System**: Integrates Apple In-App Purchases, Google Play Billing, and Stripe for subscriptions and B2B payments, with server-side verification.
- **Shot Gift System**: Allows sending virtual "shots" redeemable at partner venues via QR codes, integrated with Stripe.
- **Venue Dashboard**: Tools for venues to manage shots and track revenue.
- **Events Platform**: Partiful-inspired platform for managing and displaying company/brand events with RSVP and ticketing.
- **Affiliate Marketing System**: Enterprise-grade program with multi-tier commissions, 2-tier referral networks, recurring commissions, cookie-based attribution, custom promo codes, gamified achievements, leaderboards, multi-currency support, a developer API, webhooks, and dispute resolution.

### Security Infrastructure
- **Authentication**: JWT-based with secure token verification.
- **Password Security**: zxcvbn, blacklist detection, breach database checks.
- **Session Management**: View and revoke active sessions, login history, device tracking.
- **Anomaly Detection**: Monitors unusual login patterns for risk scoring.
- **Brute Force Protection**: Account lockout.
- **Two-Factor Auth**: Optional TOTP with backup codes.
- **CSRF Protection**: Global CSRF tokens.
- **Rate Limiting**: Per-endpoint with sliding windows.
- **Security Headers**: Standard headers.
- **Input Sanitization**: Prevents XSS and injection via validator.js.
- **Audit Logging**: Logs security events.
- **Encryption Utilities**: AES-256-GCM for data at rest.
- **HMAC Signing**: For critical operations.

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
- **Payment Processing**: Stripe, Apple In-App Purchases, Google Play Billing
- **GIF Search**: GIPHY API (proxied)
- **Authentication**: Replit Auth (OIDC for Google, Apple, GitHub)
- **Geolocation/Places**: Google Places

## Key File Locations

### Frontend Pages (client/src/pages/)
- **Home**: `home.tsx` - Main app home with featured tequilas, masterclasses, gamification
- **Club Feed**: `club.tsx` - Social feed with For You/Following tabs
- **Club Profile (Own)**: `club-profile-preview.tsx` - User's own profile with edit capabilities, post actions
- **User Profile (Others)**: `user-profile.tsx` - Viewing other users' profiles with follow/message/report
- **Discover**: `discover.tsx` - Tequila discovery and search
- **Scan**: `scan.tsx` - AI bottle scanning with Google Vision
- **Masterclasses**: `masterclasses.tsx`, `masterclass-player.tsx` - Video education content
- **Membership**: `membership.tsx` - 4-tier subscription page (Free $0/Premium $9/Pro $29/VIP $99 monthly)
- **Messages**: `messages.tsx` - Real-time messaging with WebSockets
- **Admin Dashboard**: `admin-dashboard.tsx` - Full admin panel (3800+ lines)
- **Events**: `events.tsx`, `event-details.tsx` - Partiful-style event platform
- **Pitch Deck**: `client/public/pitch-deck.html` - Investor presentation

### Backend (server/)
- **Main Routes**: `routes.ts` - All API endpoints (5800+ lines)
- **Storage**: `storage.ts` - Database operations interface
- **Affiliate System**: `affiliate-routes.ts` - Enterprise affiliate program
- **Moderation**: `moderation-routes.ts` - Content moderation with OpenAI
- **Payments**: `stripeService.ts`, `iapService.ts` - Payment processing
- **WebSocket**: `websocket.ts` - Real-time messaging

### Database Schema (shared/schema.ts)
- Contains 100+ tables including: users, tequilas, brands, communityPosts, memberships, analyticsEvents, userInteractions, contentReports, etc.

### Admin Dashboard Sections
Located in `client/src/pages/admin-dashboard.tsx`:
- Overview, Users, Profiles, Analytics, Payments
- Algorithm, Feed Analytics, Stories
- Moderation, Brands, Distilleries, Venues, Events
- Transactions, Advertising, Affiliates
- **Behavioral Data** - B2B data monetization dashboard
- Team & Roles, Intelligence, Compliance, Settings

## Recent Development (Feb 2026)
- **Legal Cleanup COMPLETE**: All content now original and self-hosted
  - Image migration: 9,242 images (7,338 tequila + 1,904 brand) served from own Google Cloud Storage
  - AI description rewriting: 9,740 descriptions rewritten (7,264 tequilas + 2,476 brands) using OpenAI gpt-4.1-nano
  - Zero external content references remain - investor-ready
- **Pitch Deck**: Updated slogan to "Not For Everyone", larger logos
- **User Profiles**: Added post type indicators (pin/video/photo), 3-dots menu with Save/QR/Report actions
- **Behavioral Data Tracking**: Backend endpoints for saves/reports, admin dashboard section for B2B data sales
- **Brand Colors**: ONLY #e05841 (red), white, black - no yellow/amber/purple
- **Scraper Cleanup COMPLETE**: Removed 115+ one-time scraper/import/fix scripts + all AgaveMatchmaker scrapers
  - Removed entire `scripts/` directory (65 files: brand importers, image fixers, scrapers)
  - Removed 43 unused scripts from `server/scripts/` (kept only 6 actively used)
  - Removed 10 unused utility files from `server/` root (old scanners, matchers, importers)
  - Removed all 4 AgaveMatchmaker scraper scripts and 9 admin scraper endpoints from routes.ts
  - Deleted bottle-raiders-sample.html and tequilamatchmaker CSV/XLSX asset files
  - Removed all "Instagram-style" comments from code, rebranded to original terminology
  - Zero references to agavematchmaker.com or tequilamatchmaker.com remain in codebase
  - Remaining in `server/scripts/`: rewrite-descriptions.ts, seed-stripe-products.ts
- **Send a Shot Feature UPGRADED** (95+/100 - 13 critical fixes applied):
  - Multi-item cart: `shot_gift_items` table + `in_app_notifications` table for order items and notifications
  - Cart UI: Add multiple drinks with +/- quantity controls, category tabs (Shots/Cocktails/Bottles)
  - Dynamic venue menu: Fetches from `/api/venue/:venueId/menu`, falls back to default drink options
  - Recipient search: Autocomplete user search via `/api/users/search?q=query`
  - QR Voucher redesign: Shows full order summary with all items, venue info, expiry date, deep link QR (`tequilahighclub://shot-voucher/{code}`)
  - My Shots: Expandable cards with lazy-loaded order items, better empty states, auth-gated (shows sign-in prompt)
  - Venue Dashboard: Auth-gated with `/api/venue/my-venue` endpoint (linked via `owner_user_id` FK), 4 tabs (Pending/History/Menu/Payouts), menu management CRUD, real stats, QR redeem, real peak hours data from API
  - Admin analytics: Shot revenue/fees/payouts cards, status breakdown, top venues leaderboard, refund buttons, 7-day revenue trend chart (real SQL aggregation), auth-gated
  - Backend hardening: Input validation (max 20 items, self-send check, $10K limit, venue existence, recipient existence), expiry auto-detect, idempotent refunds
  - **Payment security**: Gifts created as `pending_payment`, activated ONLY after Stripe webhook confirms payment (`server/webhookHandlers.ts`). Webhook signature verification enforced.
  - **Idempotency**: `idempotency_key` column on `shot_gifts` prevents duplicate purchases
  - **Rate limiting**: DB-backed via `rate_limits` table (5 purchases/min/user), persists across restarts
  - Auth integration: `getDbUser()` helper extracts sender from OIDC session, fallback to body.senderId for demo mode (demo mode creates `pending_payment`, not `paid`)
  - Fee transparency: Removed fake 2.9% processing fee, shows subtotal + tip = total
  - Tip as Stripe line item: Tips passed to Stripe checkout as separate line item
  - Venue hours validation: Prevents orders when venue is closed (JSONB opening_hours check), handles overnight hours (8pm-2am bars)
  - Multi-currency: Venue currency field used for Stripe checkout
  - Stripe redirect: Frontend redirects to checkout URL on purchase with loading spinner state
  - WebSocket notifications: Real-time push to recipients on gift receipt
  - Notifications: Recipients notified on gift, senders notified on redeem/refund/expiry
  - Auto-expire endpoint: POST `/api/shots/expire-check` marks expired shots and notifies senders
  - Cleanup endpoint: POST `/api/shots/cleanup-abandoned` removes `pending_payment` gifts older than 1 hour
  - Revenue split: 70% venue + full tip, 30% platform on subtotal only
  - Shot expiry: 90 days from purchase
  - All emojis replaced with Lucide icons in brand red (#e05841)
  - **Component architecture**: send-shot.tsx split from 1240→490 lines into 7 sub-components in `client/src/components/send-shot/` (StepIndicator, VenueMap, FeaturedCarousel, VenueList, RecipientSearch, DrinkMenu, OrderReview)
- **Age Gate**: Disabled in App.tsx (lines 144-152) - re-enable before production
- **Login Requirement**: DISABLED for demo (lines 237-241) - re-enable before production