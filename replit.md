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

## Current Progress (as of Feb 17, 2026)
**66/94 items complete (~93/100 estimated score)**

### Completed Phases (100%)
- Phase 3 (Reviews): Reviews wired, sort, helpful voting
- Phase 8 (Profile): Follow system, counts, post grid, edit profile, invite friends, taste profile, activity
- Phase 13 (Auth): GDPR deletion + data export
- Phase 14 (Frontend): Error states, PWA manifest, favicon, skeletons, lazy loading
- Phase 15 (Backend): Health check, compression, logging, CORS, DB indexes
- Phase 16 (UI/UX): Onboarding trigger, empty state, skeleton, 44px tap targets, swipe-back gesture

### Mostly Done Phases (75%+)
- Phase 1 (Homepage): Trending, recently viewed, skeletons. Remaining: "For You" personalization
- Phase 2 (Discover): Filters, sort, recently viewed, trending searches. Remaining: region filter
- Phase 7 (Club): Following feed, post creation FAB, sponsored ad feed. Remaining: hashtags, video
- Phase 9 (XP Rewards): Leaderboard, challenges, unlocks, reward claiming, XP history. Remaining: streak freeze
- Phase 11 (Advertising): Demo removed, ad serving endpoint, sponsored feed posts. Remaining: advertiser onboarding, creative upload, frequency capping

### Partially Done Phases (25-50%)
- Phase 4 (Masterclass): Progress tracking, chapter navigation. Need: gating, quizzes, certificates
- Phase 5 (Events): Calendar download, attendee display. Need: Stripe tickets, sharing, reminders
- Phase 6 (Scan): History, scan-to-collection, profile count. Need: premium gating
- Phase 10 (Send a Shot): Venue menu, voucher expiry. Need: featured images, notifications
- Phase 12 (Admin): Real charts, CSV export. Need: audit trail, masterclass mgmt, moderation
- Phase 17 (Admin-App): Feature flags, notifications, analytics. Need: WebSocket, scheduling
- Phase 18 (Infrastructure): CORS, indexes, webhooks, caching. Need: messaging read receipts, typing indicators

### Reusable Components Created
- `client/src/components/empty-state.tsx` - Reusable empty state with icon, title, description, action
- `client/src/components/page-error.tsx` - Error state with retry button
- `client/src/components/content-skeleton.tsx` - Skeleton loader (card/list/grid variants)

### Infrastructure Added
- CORS middleware with origin whitelist (Replit domains + localhost)
- Request logging with request IDs (X-Request-Id header)
- 9 DB indexes on hot columns
- Feature flags endpoint (/api/feature-flags)
- Response compression middleware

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