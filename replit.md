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
The application is a mobile-first web application with a distinct frontend and backend, designed to integrate all features and upgrades with an admin dashboard for analytics, configuration, management, and moderation.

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
- **Membership System**: 4-tier tequila-themed memberships (Blanco, Reposado, Añejo, Extra Añejo) with psychological pricing and a free tier.
- **Tequila Catalog & NOM Lookup**: Extensive database with ratings, metadata, distillery details, and production methods.
- **Masterclasses**: Tier-based educational content.
- **Club Section**: Social features including stories, real-time messaging (WebSockets), an edge-to-edge post feed with algorithmic sorting, and user profiles with gamification stats and achievements.
- **Personalization Engine**: Algorithm for content recommendations based on user interactions and preferences.
- **Content Moderation**: AI detection (OpenAI Moderation API), user reporting, keyword filters, strike system, and admin review.
- **Bottle Scanning System**: Uses Google Vision API for OCR and label detection, supported by an advanced matching algorithm.
- **XP Rewards System**: Gamifies user engagement with XP for in-app activities, leading to milestone rewards and XP-gated features.
- **Authentication & Onboarding**: OIDC-based authentication (Google, Apple, GitHub, email) and a multi-screen onboarding flow.
- **Admin Dashboard**: Comprehensive management for users, analytics, payments, content, events, and advertising.
- **Payment System**: Integrates Apple In-App Purchases, Google Play Billing, and Stripe for subscriptions and B2B payments, with server-side verification.
- **Shot Gift System**: Allows sending virtual "shots" redeemable at partner venues via QR codes, integrated with Stripe. Includes multi-item carts, dynamic venue menus, QR voucher redesigns, and a venue dashboard.
- **Events Platform**: Partiful-inspired platform for managing and displaying events with RSVP and ticketing.
- **Affiliate Marketing System**: Enterprise-grade program with multi-tier commissions, 2-tier referral networks, recurring commissions, and advanced attribution.

### Security Infrastructure
- **Authentication**: JWT-based with secure token verification.
- **Password Security**: zxcvbn, blacklist detection, breach database checks.
- **Session Management**: View/revoke active sessions, login history, device tracking.
- **Anomaly Detection**: Monitors unusual login patterns.
- **Brute Force Protection**: Account lockout.
- **Two-Factor Auth**: Optional TOTP.
- **CSRF Protection**: Global CSRF tokens.
- **Rate Limiting**: Per-endpoint with sliding windows.
- **Security Headers**: Standard headers.
- **Input Sanitization**: Prevents XSS and injection.
- **Audit Logging**: Logs security events.
- **Encryption Utilities**: AES-256-GCM for data at rest.
- **HMAC Signing**: For critical operations.

### Backend Route Architecture (Refactored)
Routes are split into domain-specific modules under `server/routes/`:
- `community.routes.ts` - Community posts, comments, likes, saves, reactions
- `stories.routes.ts` - Stories, polls, quizzes, sliders, highlights, close-friends
- `shots.routes.ts` - Shot gift purchase, redemption, forwarding, refunds
- `events.routes.ts` - Event listing, RSVP, activity
- `scan.routes.ts` - Bottle scanning with Google Vision API
- `gamification.routes.ts` - XP, achievements, challenges, leaderboard, passport
- `admin.routes.ts` - Admin dashboard, user/venue/content management
- `venue.routes.ts` - Venue dashboard, menu management, payouts
- `advertiser.routes.ts` - Campaign management, metrics, sponsored content
- Core routes remain in `server/routes.ts` (users, tequilas, brands, distilleries, masterclasses, profile)

### Auth Coverage
- `isAuthenticated` middleware applied to all user-mutating API routes (60+ routes)
- Public read endpoints remain open (catalog, events listing, community feed)
- Admin routes require `authMiddleware` + `adminMiddleware`
- Stricter rate limiting on auth routes (login: 5/min, register: 3/min)

## Recent Changes (Feb 2026)
- Replaced all mock/hardcoded data with real API endpoints across all pages
- Added server-side pagination for brands and distilleries
- Split 7,945-line routes.ts monolith into 9 domain-specific route modules
- Added isAuthenticated to 53+ previously unprotected routes
- Profile achievements now fetch real progress from /api/user/:userId/achievements
- Membership page uses real member count from /api/membership/stats
- Added error states and loading skeletons to collection, wishlist, and explore pages
- Removed demo/simulation buttons from advertiser campaign detail
- Added individual masterclass endpoint /api/masterclasses/:id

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
- **AI Moderation**: OpenAI Moderation API