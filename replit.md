# Tequila High Club - Mobile Web Application

## Overview
Tequila High Club is a mobile-first web application for tequila enthusiasts, offering a comprehensive database, educational masterclasses, and a community platform. It aims to be the leading resource for discovering, tracking, and learning about tequila, featuring capabilities like bottle scanning, personalized collections, and gamified user engagement. The project seeks to capture a significant market share in the spirits appreciation app category by providing a rich, authentic, and interactive experience for tequila lovers.

## User Preferences
- **Communication style**: Simple, everyday language
- **Quality Standard**: ELON MUSK LEVEL - Every feature must achieve 100/100 in coding, architecture, strategy, and vision. No compromises. First principles thinking. Brutal self-assessment. Ship only when perfect.
- **Design Philosophy**: Build like you're creating a $100B company. Every system must be:
  - Fraud-resistant from day one
  - Legally compliant globally
  - Scalable to 100M users
  - Revenue-generating with clear unit economics
  - Self-reinforcing network effects

## CRITICAL BUILD RULES (NON-NEGOTIABLE)
1. **Admin Dashboard Integration**: Every new feature or upgrade MUST be connected to the admin dashboard. This includes:
   - Analytics dashboards for tracking feature performance
   - Settings panels for configuring feature behavior
   - Management interfaces for team operations
   - Moderation tools when user content is involved
   - Metrics and KPIs for business intelligence
   
2. **100/100 Execution Standard**: Every build must achieve perfect execution:
   - Backend: Complete API + Database + Storage implementation
   - Frontend: Full UI/UX with all user interactions
   - Admin: Dashboard section with controls, analytics, and management
   - Testing: Verified working before delivery
   - Documentation: Updated replit.md with new features

## System Architecture
The application is built as a mobile-first web application with a clear separation between frontend and backend.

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
- **ORM**: Drizzle ORM for type-safe operations, including migrations.

### Core Features
- **User Accounts**: Includes tiered subscriptions (free, premium, pro).
- **Tequila Catalog**: An extensive database with ratings, types, and metadata.
- **Masterclasses**: Educational content with tier-based access.
- **Club Section**: Features Instagram-style stories with music and GIF integration, real-time messaging via WebSockets, an edge-to-edge post feed with algorithmic sorting, double-tap to like, and activity indicators. Includes advanced story creation tools (AR effects, layouts, scheduling).
- **Club Profile 100/100**: Instagram-style user profiles with complete feature set:
  - **Story Ring**: Gradient border around avatar when user has active story (brand colors)
  - **Crown Badge**: Gold crown badge for Pro users (positioned bottom-right of avatar)
  - **Verified Badge**: BadgeCheck icon next to display name for verified users
  - **Category Label**: User category (e.g., "Tequila Enthusiast") below username
  - **Enhanced Gamification Stats**: 4-column grid showing Level, XP, Streak, Bottles with icons
  - **Collection Stats Bar**: Quick view of bottles scanned, reviews written, favorites
  - **Mutual Followers Indicator**: Shows mutual connections when viewing other profiles
  - **Share Button**: Opens modal with QR code and social sharing (WhatsApp, Twitter, SMS, Email)
  - **Story Highlights**: Horizontal scrollable section for highlight collections
  - **Achievements Showcase**: Badge display with locked/unlocked states
  - **Tab Labels**: Posts/Saved/Liked tabs with icons and text labels
  - Admin analytics: Profiles section in admin dashboard with views, shares, feature usage metrics
- **Algorithm 100/100 - Personalization Engine**: Complete recommendation infrastructure including:
  - **For You / Following Tabs**: Instagram-style feed tabs with animated underline indicator
  - **Interest Scoring**: User interest tracking per category (tequila_type, brand, region, content_type, user_id)
  - **Negative Feedback System**: "Not Interested" tracking to filter unwanted content
  - **Watch Time Events**: Video engagement tracking for ranking signals
  - **Post Impressions**: Seen content tracking for diversity injection
  - **Onboarding Preferences**: Cold start handling with favorite types, experience level, interests
  - Database tables: user_interest_scores, content_tags, negative_feedback, watch_time_events, post_impressions, onboarding_preferences
  - API endpoints: /api/feed/personalized, /api/engagement/track, /api/feedback/negative, /api/engagement/watch-time, /api/engagement/impression, /api/onboarding/preferences
- **Content Moderation System**: Comprehensive moderation with X/Instagram-inspired balanced guidelines:
  - **AI Detection**: OpenAI Moderation API integration for automatic content scanning
  - **User Reporting**: Anonymous report system for posts, comments, stories, and users
  - **Banned Keywords**: Configurable keyword filters with exact/contains/regex matching
  - **Strike System**: 4-level progressive enforcement (warning → 24hr restriction → 7-day suspension → permanent ban)
  - **Zero Tolerance**: Immediate permanent bans for CSAM, violence threats, doxxing
  - **Appeals Process**: 30-day appeal window with different moderator review
  - **Admin Queue**: Priority-based review queue with resolution workflow
  - **Strike Expiration**: Strikes expire after 90 days of good behavior
  - Community Guidelines page: `/community-guidelines`, Admin moderation: Moderation section in admin dashboard
- **Bottle Scanning System**: Utilizes Google Vision API for OCR and label detection to identify tequila brands and types from bottle images, incorporating an advanced matching algorithm and iconic bottle pattern recognition.
- **XP Rewards System**: A comprehensive gamification system rewarding users for various in-app activities (community engagement, reviews, collection building, education, events, subscriptions) with tiered milestone rewards and XP-gated features.
- **Authentication & Onboarding**: OIDC-based authentication (Google, Apple, GitHub, email) with a custom landing page and a multi-screen onboarding flow introducing all app features.
- **NOM Lookup**: Provides distillery details, production methods, and location mapping.
- **Rating System**: A 5-category tequila rating system.
- **Admin Dashboard**: A comprehensive dashboard for managing users, analytics, payments, content (brands, distilleries), events, and advertising.
- **Payment System**: Integrates Apple In-App Purchases, Google Play Billing, and Stripe for subscriptions and B2B payments, with server-side verification and revenue tracking.
- **Shot Gift System**: Allows users to send virtual "shots" to friends redeemable at partner venues via QR codes, with Stripe integration and a revenue-sharing model.
- **Venue Dashboard**: Provides venues with tools to manage pending shots and track revenue.
- **Events Platform**: Features a Partiful-inspired design for displaying and managing company/brand-managed events with RSVP functionality, guest lists, and ticketing.
- **Affiliate Marketing System (World-Class)**: Enterprise-grade affiliate program with:
  - **Commission Structure**: Multi-tier (15%-30% based on tier), 2-tier referral network, recurring commissions on subscription renewals
  - **Attribution Tracking**: Cookie-based tracking (30-120 days), unique referral links with click analytics
  - **Custom Promo Codes**: Affiliates create discount codes (percentage or fixed) with usage limits
  - **Gamified Achievements**: Badges and XP rewards for milestones (first referral, 100 referrals, etc.)
  - **Leaderboards**: Monthly rankings with top performer recognition (gold/silver/bronze)
  - **Network Visualization**: 2-tier referral tree showing sub-affiliates and their performance
  - **Multi-Currency Support**: USD, EUR, GBP, MXN with auto-conversion for payouts
  - **Developer API**: Programmatic access with API keys (thc_aff_* format) and webhook integrations
  - **Webhooks**: Real-time notifications for clicks, conversions, commissions, payouts
  - **Commission Disputes**: Formal resolution process with admin management
  - **Daily Analytics**: Snapshots tracking clicks, conversions, revenue, avg order value
  - Dashboard: `/affiliate`, Admin management: Affiliates section in admin dashboard

### Security Infrastructure
- **Authentication**: JWT-based with secure token verification.
- **Password Security**: Implements zxcvbn strength scoring, common password blacklist detection, and breach database checking.
- **Session Management**: Allows viewing and revoking active sessions, with login history and device tracking.
- **Anomaly Detection**: Monitors for unusual login patterns and generates risk scores.
- **Brute Force Protection**: Account lockout after failed attempts.
- **Two-Factor Auth**: Optional TOTP with backup codes.
- **CSRF Protection**: Global CSRF tokens.
- **Rate Limiting**: Per-endpoint rate limiting with sliding windows.
- **Security Headers**: Utilizes standard security headers.
- **Input Sanitization**: Prevents XSS and injection attacks via validator.js.
- **Audit Logging**: Logs all security events.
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

## Current B2B Advertising (ALREADY BUILT)
The following B2B revenue features are already implemented:
- **Sponsored Tequilas**: Brands pay to feature in "Top 10 Weekly" and homepage placements
- **Sponsored Posts**: Brands pay for promoted posts in the Club feed
- **Ad Campaigns**: Full campaign management with metrics tracking
- **Ad Slot Bookings**: Venues/brands book specific ad placements
- **B2B Payments**: Payment processing for advertisers
- **Campaign Analytics**: Impressions, clicks, engagement tracking

## Future Roadmap: Creator Economy Platform (Aggressive Timeline)

### Overview
A self-sustaining creator economy where users become stakeholders in platform revenue. This builds ON TOP of existing B2B advertising - adding user-to-user promotion and revenue sharing.

### Aggressive Rollout Phases

**Phase 1 (50K users): User Boost + Fraud Protection**
- Users pay $5-$5000 to promote their own posts (C2C advertising)
- Auction-based CPM pricing
- Fraud detection + device fingerprinting ships WITH launch (non-negotiable)
- Ad review queue for content moderation

**Phase 2 (100K users): Creator + XP Payouts + Tax Compliance**
- Revenue Distribution: 50% Company / 30% Creator Pool / 20% XP Pool
- Creator Earnings: Proportional to engagement share
- XP Contributor Earnings: Proportional to XP contribution
- Global tax compliance (W-9 for US, W-8BEN for international)
- Stripe Connect payouts, minimum $50 threshold

**Phase 3 (150K users): Creator Tiers + Analytics**
- Verified Ambassadors: 40% rev share
- Top Creators (10K+ followers): 35%
- Rising Stars (1K+): 30%
- Standard: 25%
- Real-time analytics dashboard

**Phase 4 (200K users): Brand Marketplace**
- Brands discover and pay creators directly
- Sponsored content marketplace
- Creator API for power users

### Required Infrastructure (100/100 Standard)
- Fraud Prevention: Device fingerprinting, behavioral ML, velocity limits, payout holds
- Tax Compliance: W-9/1099 (US), W-8BEN/1042-S (international), treaty rate handling
- Smart Targeting: Geographic, interest-based, demographic, retargeting
- Ad Review Queue: Pre-flight moderation, refund policies, strike integration
- Real-time Analytics: Attribution, conversion tracking, ROI dashboards

### Payout System
- Stripe Connect for transfers
- Minimum $50 threshold
- Monthly payout cycles
- Multi-currency (USD, EUR, GBP, MXN)
- Withholding for non-US creators per tax treaties

### Build Strategy: Feature Flags (Dark Launch)
**IMPORTANT**: When building this system, implement EVERYTHING behind feature flags:
- Build complete system now, hide until launch ready
- Feature flag table controls visibility globally
- Admins can test full system while hidden from users
- Beta creators can be enabled selectively
- One-click launch when marketing is ready
- Kill switch for instant disable if issues arise

**Development Order**:
1. Feature flag system first (foundation)
2. All C2C/Creator features behind flags
3. Admin toggle in dashboard
4. "Coming Soon" placeholder pages for disabled state
5. Full internal testing before public launch