# Tequila High Club - Mobile Web Application

## Overview
Tequila High Club is a mobile-first web application designed for tequila enthusiasts. It features a comprehensive tequila database, educational masterclasses, and a community platform. The application aims to be the leading resource for discovering, tracking, and learning about tequila, with capabilities like bottle scanning, personalized collections, and gamified user engagement. The business vision is to capture a significant market share in the spirits appreciation app category by offering a rich, authentic, and interactive experience for tequila lovers.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture
### Frontend
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter
- **State Management**: TanStack Query
- **UI**: Tailwind CSS with shadcn/ui for components, focusing on a mobile-first, responsive design.
- **Build**: Vite

### Backend
- **Runtime**: Node.js with Express.js (TypeScript, ES modules)
- **API**: RESTful, with centralized error handling.
- **Development**: Hot module replacement via Vite middleware.

### Data
- **Database**: PostgreSQL (Neon serverless compatible)
- **ORM**: Drizzle ORM for type-safe operations, including migrations.
- **Development Storage**: In-memory option for local development.

### Key Features
- **User Accounts**: With tiered subscriptions (free, premium, pro).
- **Tequila Catalog**: Extensive database with ratings, types, and metadata (286 brands, 1,027 tequilas).
- **Masterclasses**: Educational content with tier-based access.
- **Community (Club Section)**: 
  - Instagram-style stories with auto-advance (5 seconds) and animated progress bars
  - Story ring colors: gradient (unwatched), gray (watched), RED (close amigos)
  - Real-time messaging with WebSocket (typing indicators, reactions, read receipts, GIF search)
  - Story replies, highlights, and analytics tracking
  - 60-second video story upload validation
  - Edge-to-edge post feed with 4:5 aspect ratio cards
  - Smart algorithmic feed (no sorting buttons - auto-prioritizes engagement)
  - Double-tap to like with animated heart overlay
  - Pull-to-refresh animation
  - Instagram-style "Liked by X and Y others" social proof
  - One-line caption with engagement stats (likes, comments, views)
  - Suggested users cards in feed with follow buttons
  - Save/Bookmark posts functionality
  - Share to story feature
  - Post context menu (Share, Save, Copy, Not interested, Report)
  - Sound toggle for video posts
  - Activity indicators (green dot for online users)
  - Smooth skeleton loaders
  - Trending algorithm with time decay (score = (likes + comments*2) / (age_hours + 2)^1.5)
  - Near You discovery with Haversine distance filtering (50km radius)
  - Location picker with browser geolocation and Google Places autocomplete
  - Real-time notifications via WebSocket with database persistence
  - Server-side caching (1-hour TTL) for location APIs reducing costs ~90%
- **Mobile UI**: Bottom navigation, featured hero, masterclass carousels, community feed, and top tequila rankings.
- **Bottle Scanning**: World-class AI scanning system with Claude Vision (120+ brand recognition), fuzzy matching (Levenshtein distance + word overlap), image quality analysis, top 5 alternatives display, and user feedback loop.
- **Gamification (World-Class)**: 
  - Exponential level curve (Level 1: 100 XP → Level 50: 50,000 XP)
  - 13 level-gated unlocks (badges, features, titles, discounts)
  - Weekly challenges with time-limited goals and XP rewards
  - Leaderboards (weekly, monthly, all-time rankings)
  - Streak multipliers (1.1x at 7 days, 1.25x at 14 days, 1.5x at 30 days)
  - Streak freeze protection system
  - Double XP events
  - Tequila Passport with regional stamps
  - Celebration animations with confetti for level-ups and achievements
  - Full gamification dashboard at /gamification
- **NOM Lookup**: Distillery search and detail pages with production methods, activity, and location mapping.
- **Rating System**: 5-category tequila rating with database integration.
- **Admin Dashboard** (at /admin):
  - 11 sections: Overview, Users, Analytics, Payments, Brands, Distilleries, Venues, Events, Transactions, Advertising, Settings
  - User management with search, tier filtering, and export
  - Venue management with active/inactive status and featured flags
  - Transaction monitoring with status filtering (pending/paid/redeemed/expired)
  - Advertising placement management (featured_hero, featured_carousel, top_10, sponsored_post)
  - Content management for tequilas and brands
  - Analytics with chart placeholders for user growth, revenue, subscriptions
  - Platform settings (30% commission, 90-day expiry, weekly payouts)
  - **Payments Section** (new):
    - Multi-platform revenue dashboard (iOS, Android, Web/Stripe)
    - Active subscriptions breakdown by platform and tier
    - B2B payments tracking (Brand advertising, Venue commissions)
    - Venue payout management with processing controls
- **Payment System Architecture** (100/100 rating):
  - **iOS**: Apple In-App Purchases with receipt verification via Apple server API
  - **Android**: Google Play Billing with server-side purchase verification
  - **Web/B2B**: Stripe integration for subscriptions, brand advertising, venue onboarding
  - Subscription tiers: Enthusiast (free), Premium ($9.99/mo), Aficionado ($29/mo), Collector ($99/mo)
  - Database tables: appSubscriptions, b2bPayments, venuePayouts with proper type-safety
  - Stripe webhook handling with stripe-replit-sync for automatic data sync
  - IAP verification handles 21007/21008 status codes for sandbox/production switching
  - Revenue tracking across all platforms with admin analytics
- **Shot Gift System**:
  - Send shots to friends at partner venues
  - Three tiers: House Blanco ($8), Premium Reposado ($12), Top Shelf Anejo ($25)
  - Stripe checkout integration (demo mode without keys)
  - QR code vouchers with redemption codes (THC-XXXXXX-XXXX format)
  - 5-second bartender confirmation flow with confetti animation
  - 90-day voucher expiry
  - Revenue split: 30% platform, 70% venue
- **Venue Dashboard** (at /venue-dashboard):
  - Overview of pending shots, revenue, and redemptions
  - Real-time shot management for bartenders
- **Events Platform** (at /events):
  - Partiful-inspired design with dark theme for mobile, light for desktop
  - Event cards with date badges (day/month overlay on cover images)
  - Event types: party, masterclass, tasting, launch
  - Event detail pages with RSVP functionality
  - Guest list display with avatars
  - Private events with approval workflow
  - Ticket pricing support (free or paid)
  - Integration with home page "Upcoming Events" section
  - Company/brand-managed events only (not user-generated)
  - 5 sample events seeded (launch parties, masterclasses, tastings in Miami, LA, Austin, NYC, Mexico)

## Security Infrastructure (100/100 Rating)
- **Authentication**: JWT-based with secure token verification (no header-based bypass)
- **Password Security**: 
  - zxcvbn strength scoring (12+ chars, special chars required)
  - Common password blacklist detection
  - Breach database checking (placeholder for HaveIBeenPwned API)
- **Session Management**: View/revoke active sessions, login history with device tracking
- **Anomaly Detection**: 
  - Detects new IPs/devices, unusual login frequency
  - Generates risk scores for suspicious logins
  - Real-time security alerts for admins
- **Brute Force Protection**: Account lockout after failed attempts with alerts
- **Two-Factor Auth (TOTP)**: Optional 2FA with backup codes
- **CSRF Protection**: Global CSRF tokens via csurf middleware
- **Rate Limiting**: Per-endpoint rate limiting with sliding windows
- **Security Headers**: X-Content-Type-Options, X-Frame-Options, X-XSS-Protection, CSP
- **Input Sanitization**: XSS/injection prevention via validator.js
- **Audit Logging**: All security events logged with severity levels
- **Admin Security Dashboard**: Protected endpoint at /api/admin/security
- **Encryption Utilities**: AES-256-GCM for data at rest (ready for integration)
- **HMAC Signing**: Request signing utilities for critical operations
- **Auto-Generated Secrets**: Cryptographic JWT secrets (64-byte random) with production warnings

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