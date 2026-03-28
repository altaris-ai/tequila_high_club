# Tequila High Club (THC) - Complete Application Documentation

## 1. What Is This App?

Tequila High Club is a mobile-first web application for tequila enthusiasts. Think of it as **Vivino meets TikTok Shop, but exclusively for tequila**. It combines a massive tequila database, AI-powered bottle scanning, a social community, educational masterclasses, gamification, venue partnerships, and a full live shopping commerce platform — all in one app.

The vision is to become the definitive digital platform for the $12B+ tequila industry, built to scale to 100 million users with fraud-resistant, legally compliant, and revenue-generating systems from day one.

---

## 2. Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| **React 18** | UI framework |
| **TypeScript** | Type safety across the entire codebase |
| **Vite** | Build tool and dev server |
| **Wouter** | Lightweight client-side routing |
| **TanStack Query v5** | Server state management, caching, and data fetching |
| **Tailwind CSS** | Utility-first styling |
| **shadcn/ui** | Pre-built accessible UI components (built on Radix UI) |
| **Lucide React** | Icon library |
| **React Leaflet** | Interactive maps for venue locations |
| **@stripe/react-stripe-js** | Stripe payment UI components |
| **Uppy** | File upload management (connected to object storage) |

### Backend
| Technology | Purpose |
|---|---|
| **Node.js + Express.js** | Server runtime and HTTP framework |
| **TypeScript (ES modules)** | Type-safe backend code |
| **Drizzle ORM** | Type-safe database queries and schema management |
| **PostgreSQL (Neon)** | Primary database (serverless-compatible) |
| **WebSockets (ws)** | Real-time communication (chat, live streams, notifications) |
| **Passport.js** | Session management |
| **Nodemailer** | Transactional email delivery |

### External Services & APIs
| Service | Purpose |
|---|---|
| **Stripe + Stripe Connect** | Payments, subscriptions, seller payouts, checkout |
| **Anthropic Claude (claude-sonnet-4-20250514)** | AI bottle scanning and tequila identification |
| **OpenAI (GPT-4o)** | AI content moderation, description generation |
| **Google Cloud Vision** | OCR fallback for bottle label reading |
| **Google Places / Geocoding API** | Venue search and location services |
| **Tenor API** | GIF search for social features |
| **Replit Auth (OIDC)** | User authentication |
| **Replit Object Storage (GCS)** | File storage for images, media, uploads |

### Database Schema
- **PostgreSQL** with **3,766 lines** of Drizzle ORM schema
- **130+ tables** covering users, tequilas, brands, distilleries, social, commerce, gamification, advertising, analytics, and more
- Uses Neon serverless driver for connection pooling

### Project Stats
- **55 pages** (client/src/pages/)
- **71+ components** (client/src/components/)
- **11 backend route modules** (server/routes/)
- **Brand color**: `#e05841` (warm red)

---

## 3. Architecture Overview

```
┌─────────────────────────────────────────────────┐
│                   Frontend                       │
│  React 18 + TypeScript + Vite                   │
│  TanStack Query for data fetching               │
│  Wouter for routing                             │
│  Tailwind CSS + shadcn/ui                       │
└──────────────────┬──────────────────────────────┘
                   │ REST API + WebSocket
┌──────────────────▼──────────────────────────────┐
│                   Backend                        │
│  Express.js + TypeScript                        │
│  11 route modules (domain-specific)             │
│  WebSocket server for real-time features        │
│  Middleware: auth, admin, rate limiting          │
└──────┬────────┬────────┬────────┬───────────────┘
       │        │        │        │
  PostgreSQL  Stripe  AI APIs  Object Storage
   (Neon)    Connect  (Claude,  (GCS/Replit)
                      OpenAI,
                      Vision)
```

**API Structure:**
- All routes prefixed with `/api/`
- Authentication via Replit Auth (OIDC tokens)
- `isAuthenticated` middleware protects user-mutating routes
- `adminMiddleware` for admin-only routes
- Centralized error handling across all route modules

---

## 4. Every Feature Explained

### 4.1 Tequila Encyclopedia

**The core database powering the entire app.**

- **9,000+ tequilas** cataloged with detailed technical data
- **5,700+ brands** tracked with their NOM numbers and regions
- **187+ distilleries** mapped with GPS coordinates, production methods, and brand connections
- Each tequila entry includes: name, brand, type (Blanco/Reposado/Añejo/Extra Añejo/Joven/Cristalino), panel rating, community rating, aroma profiles, flavor profiles, production details (cooking method, extraction, still type), alcohol percentage, and more
- **NOM Lookup**: Search any distillery by its official Mexican government number to see every brand and bottle produced there
- **Brand Directory**: Browse all brands with filtering and search

**Key Pages:**
- `/discover` — Search and explore tequilas, brands, distilleries
- `/tequilas` — Full tequila catalog with filters
- `/tequila/:id` — Detailed bottle page with specs, reviews, and ratings
- `/brands` — Brand directory
- `/brand/:id` — Brand detail with all products
- `/nom-lookup` — Search by NOM number
- `/nom/:nom` — Distillery detail page

---

### 4.2 AI Bottle Scanner

**Point your camera at any tequila bottle and the app identifies it.**

- Uses **Anthropic Claude** (claude-sonnet-4-20250514) as the primary AI vision model
- Falls back to **Google Cloud Vision** OCR for label text extraction
- Matches scanned bottles against the internal database of 9,000+ tequilas
- Saves every scan to the user's scan history for future reference
- Shows matched tequila details, ratings, and similar bottles

**How it works:**
1. User opens camera or uploads a photo
2. Image is sent to Claude for visual analysis
3. Claude identifies the brand, product name, type, and any label details
4. System matches against the database and returns the closest tequila entry
5. Scan is logged to `scan_history` table

**Key Pages:**
- `/scan` — Camera interface
- `/scan-results` — Results and matching

---

### 4.3 Social Community ("The Club")

**A full social network built specifically for tequila culture.**

- **Feed with tabs**: For You, Following, Live Shop
- **Posts**: Text, photos, videos, multi-image carousels
- **Post media**: Supports multiple images/videos per post with ordering
- **Comments**: Threaded comments on posts
- **Likes & Reactions**: Multiple reaction types on posts
- **Stories**: 24-hour disappearing content (like Instagram Stories)
- **GIF Integration**: Tenor API for GIF search in posts and messages
- **Hashtag system**: Inline hashtag rendering and tag-based discovery
- **Content tagging**: Tag tequilas in posts
- **Following/Followers**: Full social graph with follow/unfollow
- **User profiles**: Avatar, bio, post count, follower/following counts, tequila collection, reviews
- **Content moderation**: OpenAI Moderation API + user reporting + admin review

**Key Pages:**
- `/club` — Main social hub (4 tabs: Explore, For You, Following, Live Shop)
- `/profile` — Current user's profile
- `/user/:username` — Other user's profile
- `/explore` — Content exploration
- `/community-guidelines` — Community rules

---

### 4.4 Direct Messaging

**Private conversations between users.**

- Real-time messaging via WebSocket
- Conversation list with unread counts
- Typing indicators
- Online/offline presence tracking
- Start new conversations from any user profile

**Key Pages:**
- `/messages` — Conversation list
- `/messages/:conversationId` — Chat view
- `/messages/new` — Start new conversation

---

### 4.5 Gamification & XP System

**A 13-tier reward system that drives engagement.**

- **XP (Experience Points)**: Earned through scanning bottles, posting reviews, attending events, daily check-ins, completing challenges
- **Levels**: 13 tiers from beginner to master
- **Streaks**: Daily check-in streaks with bonus XP
- **Achievements/Badges**: Unlockable badges for specific milestones (e.g., "Scan 50 bottles", "Visit 10 venues")
- **Weekly Challenges**: Time-limited goals with bonus XP rewards
- **Leaderboards**: Global and friend-based XP rankings
- **GamificationHeader**: Persistent XP bar shown at the top of the homepage

**Key Pages:**
- `/gamification` — Full rewards, levels, achievements, and leaderboard view

---

### 4.6 Masterclasses (Education)

**Video-based tequila education courses.**

- Instructor-led video content about tequila production, tasting, culture, and history
- **Tier system**: Free and premium masterclasses
- Masterclass catalog with descriptions, instructors, and duration
- Video player with progress tracking
- Locked behind membership tiers (premium content)

**Key Pages:**
- `/my-masterclasses` — User's purchased/available masterclasses
- `/masterclass/:id` — Video player

---

### 4.7 "Send a Shot" (Gifting)

**Buy someone a drink at a partner venue.**

- Pick a friend, choose a venue, select a tequila from that venue's menu, and pay via Stripe
- Recipient gets a redemption voucher with a unique code
- Venues have managed menus with specific tequilas and prices
- Gift tracking for both sender and receiver
- Voucher redemption at the physical venue
- Email notifications for gift receipts

**Key Pages:**
- `/send-shot` — Gift creation flow
- `/my-shots` — History of sent/received shots
- `/shot-voucher/:code` — Voucher redemption page

---

### 4.8 Venue Partnerships

**Partner bars and restaurants integrated into the platform.**

- Venue profiles with name, address, GPS coordinates, photos
- Interactive map showing venue locations (React Leaflet)
- Venue menu management (what tequilas they serve and at what price)
- Stripe Connect integration for venue payouts
- Venue dashboard for owners to manage their listing
- Google Places API for venue search

**Key Pages:**
- `/venue-dashboard` — Venue owner management portal

---

### 4.9 Events

**Community events and tastings.**

- Event listing with dates, locations, descriptions
- RSVP tracking (going, interested, not going)
- Featured event section on homepage (single featured event)
- Event detail pages with attendee lists
- Upcoming events calendar

**Key Pages:**
- `/events` — Event listing
- `/events/:id` — Event detail and RSVP

---

### 4.10 Live Shopping (TikTok Shop for Tequila)

**The flagship commerce feature — a complete live selling platform.**

This is a 4-phase feature that brings TikTok Shop / WhatNot style live commerce to tequila:

#### Seller System
- **Seller Registration**: Users register as sellers with business name, type (retailer, bottleshop, distributor, affiliate), description, and logo
- **Approval Workflow**: Sellers start as `pending`, admin approves/rejects
- **Stripe Connect**: Approved sellers onboard to Stripe Connect for automated payouts
- **Seller Dashboard**: Products, orders, streams, and analytics management

#### Product Catalog
- Sellers manage their own product catalog (name, description, price, compare-at price, images, inventory stock)
- Products can be attached to specific streams with special "flash deal" pricing
- Real-time inventory tracking

#### Live Streaming
- Full-screen vertical video viewer (TikTok-style)
- Stream scheduling with title, description, thumbnail, and category
- Unique stream keys for broadcasting
- Real-time viewer count tracking via WebSocket
- Peak viewer recording
- Live chat with real-time messaging
- Emoji reactions
- Product carousel overlay during streams

#### Shopping & Checkout
- **Live Shopping Cart**: Dedicated cart system tied to specific streams
- **One seller per checkout** rule for logistics simplicity
- **Stripe Checkout** integration with automatic 10% platform fee
- **Flash deals** with countdown timers and special pricing
- **Real-time stock checks** during cart add and checkout to prevent overselling

#### Orders & Fulfillment
- Order tracking with status workflow: `pending` → `paid` → `shipped` → `delivered`
- Sellers can mark orders as shipped (with tracking number/URL) and delivered
- Buyer order history
- Seller fulfillment dashboard

#### Discovery & VOD
- **"Live Now" notifications**: When a followed seller goes live, followers get in-app + WebSocket notifications
- **Replay/VOD Library**: Ended streams with replay URLs available for viewing
- **Recommendation Engine**: Suggests streams based on followed sellers, watched categories, popularity, and recency
- **Featured Streams**: Admin-controlled featured placement for paid promotion

#### Seller Analytics
- Comprehensive analytics with 7/30/90 day periods:
  - Revenue breakdown: total, platform fees, net seller payout
  - Engagement: total viewers, peak viewers, conversion rates
  - Daily viewer and revenue trends
  - Top products by units sold and revenue
  - Per-stream performance breakdown

#### Revenue Model
- 10% platform commission on every sale
- Featured live placements ($50–$500)
- Seller subscription tiers ($29–$199/month)

**Key Pages:**
- `/club` (Live Shop tab) — Live streams, replays, recommendations
- `/live/:id` — Full-screen live stream viewer with chat and products
- `/seller-dashboard` — Seller management (Products, Orders, Streams, Analytics tabs)
- `/my-orders` — Buyer order history

---

### 4.11 Advertising Platform

**B2B advertising system for tequila brands.**

- Advertiser registration and profile management
- Campaign creation with targeting, budget, and scheduling
- Ad placement management (where ads appear in the app)
- Ad slot booking system
- Frequency capping (so users don't see the same ad too many times)
- Campaign analytics and performance tracking
- "Featured Tequilas" powered by ad system

**Key Pages:**
- `/advertiser-dashboard` — Advertiser portal
- `/advertiser/new-campaign` — Campaign creation
- `/advertiser/campaigns/:id` — Campaign analytics

---

### 4.12 Affiliate Program

**Referral system for partners who promote the app.**

- Affiliate registration with tiered commission structure (15–30%)
- Unique referral tracking
- Commission calculation on referred user sign-ups and purchases
- Payout tracking and history
- Multiple affiliate tiers

**Key Pages:**
- `/affiliate` — Affiliate dashboard with referrals and earnings

---

### 4.13 Creator Profiles

**Monetization for tequila influencers and content creators.**

- Creator profile designation
- Ability to earn tips from fans
- Exclusive content access for supporters

---

### 4.14 Personal Collection & Wishlist

**Users build their personal tequila library.**

- **Collection**: Tequilas the user has tried, with personal ratings and notes
- **Wishlist**: Tequilas they want to try
- **Taste Profile**: AI-calculated flavor preferences based on ratings (agave-forward, oak, pepper, citrus, etc.)

**Key Pages:**
- `/collection` — Personal tequila collection
- `/wishlist` — Saved bottles
- `/taste-profile` — Flavor preference analysis

---

### 4.15 Notifications

**In-app notification system.**

- Real-time notifications via WebSocket
- Types: likes, comments, follows, mentions, event reminders, "live now" alerts, order updates
- Notification center with read/unread status

**Key Pages:**
- `/notifications` — Notification center

---

### 4.16 Membership & Subscriptions

**Tiered subscription model.**

- Free tier with basic access
- Premium tier(s) with exclusive content, masterclasses, and features
- Stripe-powered subscription management
- Membership benefits page

**Key Pages:**
- `/membership` — Tiers and benefits

---

### 4.17 Admin Dashboard

**Platform management for administrators.**

- User management (view, suspend, ban)
- Content moderation queue
- Security monitoring
- Compliance tools
- Seller approval workflow
- Featured stream management
- Platform metrics and analytics

**Key Pages:**
- `/admin` — Admin control panel

---

### 4.18 Podcast

**Audio content about tequila culture.**

- Podcast episode listing
- Audio player

**Key Pages:**
- `/podcast` — Episode list and player

---

### 4.19 Analytics Dashboard

**Platform-wide metrics.**

- Daily active users (DAU)
- Revenue tracking
- Total scans
- User growth
- App metrics snapshots stored in `app_metrics` table

**Key Pages:**
- `/analytics` — Platform analytics

---

### 4.20 Investor Pitch Deck

**A 16-slide interactive investor presentation.**

- Accessible at `/decks/pitch-deck.html`
- Static HTML with CSS animations
- Covers: Executive Summary, Problem, Before/After, Solution, Product Overview, Live Shopping, Traction, Competition, Business Model, Revenue, Go-to-Market, Team, and Ask
- Designed for $2M seed round

---

## 5. Database Schema Categories

The 130+ table schema is organized into these domains:

| Category | Tables | Purpose |
|---|---|---|
| **Users & Auth** | `users`, `refresh_tokens` | User accounts, sessions, OAuth |
| **Tequila Encyclopedia** | `tequilas`, `brands`, `distilleries` | Product database (9,000+ bottles) |
| **Social** | `community_posts`, `post_comments`, `post_likes`, `post_reactions`, `community_post_media`, `user_follows`, `stories` | Full social network |
| **Messaging** | `conversations`, `messages` | Direct messaging |
| **E-Commerce (Shots)** | `venues`, `shot_gifts`, `venue_menu_items` | Gifting and venue partnerships |
| **Live Shopping** | `live_shopping_sellers`, `live_shopping_products`, `live_streams`, `live_stream_products`, `live_shopping_orders`, `live_shopping_order_items`, `live_shopping_cart`, `live_shopping_cart_items` | Full live commerce platform |
| **Gamification** | `achievements`, `user_achievements`, `weekly_challenges` | XP, levels, badges, challenges |
| **Education** | `masterclasses` | Video courses |
| **Advertising** | `advertisers`, `ad_campaigns`, `ad_placements`, `ad_slot_bookings` | B2B ad platform |
| **Affiliate** | `affiliates`, `affiliate_referrals`, `affiliate_commissions` | Referral program |
| **Creators** | `creator_profiles` | Influencer monetization |
| **Moderation** | `content_reports`, `content_violations` | Safety and compliance |
| **Analytics** | `scan_history`, `user_taste_profiles`, `app_metrics` | Tracking and AI |
| **Notifications** | `in_app_notifications` | Real-time alerts |
| **Subscriptions** | Stripe-synced tables | Membership management |

---

## 6. API Route Modules

| Module | File | Prefix | Purpose |
|---|---|---|---|
| **Auth** | `auth.routes.ts` | `/api/auth` | Login, logout, user session |
| **Community** | `community.routes.ts` | `/api/community` | Posts, comments, likes, feed |
| **Stories** | `stories.routes.ts` | `/api/stories` | Temporary stories + GIF search |
| **Shots** | `shots.routes.ts` | `/api/shots` | Gift creation, redemption, vouchers |
| **Events** | `events.routes.ts` | `/api/events` | Event CRUD, RSVP, featured events |
| **Scan** | `scan.routes.ts` | `/api/scan` | AI bottle scanning |
| **Gamification** | `gamification.routes.ts` | `/api/gamification` | XP, streaks, check-ins, leaderboards |
| **Admin** | `admin.routes.ts` | `/api/admin` | User/content management, security |
| **Venue** | `venue.routes.ts` | `/api/venues` | Venue listing, menus, management |
| **Advertiser** | `advertiser.routes.ts` | `/api/advertisers` | Campaign CRUD, ad analytics |
| **Live Shopping** | `live-shopping.routes.ts` | `/api/live-shopping` | Seller, products, streams, cart, checkout, orders, analytics |

Additional endpoints in `server/routes.ts`:
- `/api/tequilas` — Tequila CRUD, search, trending, top-rated
- `/api/brands` — Brand listing and search
- `/api/distilleries` — Distillery search and detail
- `/api/masterclasses` — Course listing
- `/api/live-streams` — Stream management, replays, recommendations, featured
- `/api/places/search` — Google Places venue search
- `/api/location/geocode` — Geocoding
- `/api/gifs/search` — Tenor GIF search
- `/api/storage` — Object storage file upload/retrieval
- `/api/moderation` — Content reporting

---

## 7. Real-Time Features (WebSocket)

The app uses a custom WebSocket server for:

| Feature | How It Works |
|---|---|
| **Live Stream Chat** | Messages broadcast to all viewers in a stream room |
| **Viewer Count** | Users join/leave stream rooms; count and peak tracked |
| **"Live Now" Notifications** | When a seller goes live, followers get instant push |
| **Direct Message Delivery** | Messages delivered in real-time to conversation participants |
| **Typing Indicators** | Shows when someone is typing in a conversation |
| **Online Presence** | Tracks which users are currently connected |
| **Emoji Reactions** | Real-time reaction animations during live streams |

Key functions:
- `broadcastToStream(streamId, data)` — Send to everyone watching a stream
- `sendToUser(userId, data)` — Send notification to a specific user

---

## 8. Authentication & Security

- **Replit Auth (OIDC)**: Primary authentication via OpenID Connect
- **Session Management**: Passport.js with refresh tokens stored in database
- **Middleware**:
  - `isAuthenticated` — Protects all user-mutating API routes
  - `adminMiddleware` — Restricts admin-only endpoints
- **Content Moderation**: OpenAI Moderation API for automated content screening
- **User Reporting**: Community-driven reporting system with admin review
- **Content Violations**: Warning and ban system for rule-breaking users

---

## 9. File Storage

- **Replit Object Storage** backed by Google Cloud Storage
- Two directories:
  - `public/` — Public assets (images, thumbnails)
  - `.private/` — User uploads (profile photos, post media)
- **Uppy** on the frontend for file upload management
- Upload endpoint: `/api/storage`

---

## 10. Payment Architecture

### Stripe Integration
- **Stripe Checkout**: Used for shot gifts, live shopping purchases, and memberships
- **Stripe Connect**: Seller onboarding with Express dashboard access, automated split payments
- **Platform Fees**: 10% commission on live shopping sales
- **Webhooks**: `server/webhookHandlers.ts` handles payment confirmations, stock decrements, and order status updates
- **Subscription Management**: Stripe-synced subscription data for membership tiers

### Revenue Streams
1. **Live Shopping Commission**: 10% take rate on every sale
2. **Advertising**: Brands pay for featured placements and campaigns
3. **Subscriptions**: Premium membership tiers
4. **Affiliate Program**: Revenue sharing with referral partners
5. **Featured Live Placements**: Paid promotion for sellers ($50–$500)
6. **Seller Subscriptions**: Tiered seller plans ($29–$199/month)

---

## 11. All Pages & Routes

| Route | Page | Description |
|---|---|---|
| `/` | Home | Main feed with GamificationHeader, featured tequilas, events |
| `/discover` | Discover | Search tequilas, brands, distilleries |
| `/explore` | Explore | Content exploration |
| `/scan` | Scanner | Camera interface for bottle AI scanning |
| `/scan-results` | Scan Results | Matched bottle results |
| `/club` | Club | Social hub (4 tabs: Explore, For You, Following, Live Shop) |
| `/profile` | Profile | Current user's profile |
| `/user/:username` | User Profile | Public profile for other users |
| `/collection` | Collection | Personal tequila collection |
| `/wishlist` | Wishlist | Saved tequilas |
| `/taste-profile` | Taste Profile | Flavor preference analysis |
| `/tequilas` | Tequilas | Full catalog |
| `/tequila/:id` | Tequila Detail | Bottle specs, reviews, ratings |
| `/brands` | Brands | Brand directory |
| `/brand/:id` | Brand Detail | Brand info and products |
| `/nom-lookup` | NOM Lookup | Search by distillery number |
| `/nom/:nom` | NOM Detail | Distillery detail |
| `/my-masterclasses` | Masterclasses | Course catalog |
| `/masterclass/:id` | Masterclass Player | Video player |
| `/membership` | Membership | Subscription tiers |
| `/gamification` | Gamification | XP, levels, badges, leaderboards |
| `/events` | Events | Event listing |
| `/events/:id` | Event Detail | Event info and RSVP |
| `/send-shot` | Send a Shot | Gift creation flow |
| `/my-shots` | My Shots | Gift history |
| `/shot-voucher/:code` | Voucher | Redemption page |
| `/messages` | Messages | Conversation list |
| `/messages/:id` | Chat | Conversation view |
| `/messages/new` | New Message | Start conversation |
| `/notifications` | Notifications | Notification center |
| `/live/:id` | Live Stream | Full-screen live viewer with chat and products |
| `/seller-dashboard` | Seller Dashboard | Products, orders, streams, analytics |
| `/my-orders` | My Orders | Buyer order history |
| `/advertiser-dashboard` | Advertiser Dashboard | Ad management |
| `/advertiser/new-campaign` | New Campaign | Campaign creation |
| `/advertiser/campaigns/:id` | Campaign Detail | Campaign analytics |
| `/affiliate` | Affiliate Dashboard | Referral tracking |
| `/venue-dashboard` | Venue Dashboard | Venue management |
| `/analytics` | Analytics | Platform metrics |
| `/admin` | Admin Dashboard | Platform administration |
| `/podcast` | Podcast | Audio content |
| `/club-news` | Club News | Platform updates |
| `/settings` | Settings | Account settings |
| `/help` | Help | Support and FAQ |
| `/about` | About | Platform info |
| `/contact` | Contact | Contact form |
| `/checkout/success` | Checkout Success | Payment confirmation |
| `/checkout/cancelled` | Checkout Cancelled | Payment cancellation |
| `/get-the-app` | Get the App | App promotion |
| `/decks/pitch-deck.html` | Pitch Deck | 16-slide investor presentation |

---

## 12. Design System

- **Brand Color**: `#e05841` (warm red)
- **Mobile-First**: All layouts designed for mobile viewport first, responsive up
- **UI Library**: shadcn/ui components (Button, Card, Dialog, Sheet, Tabs, etc.)
- **Icons**: Lucide React
- **Typography**: System font stack
- **Dark Mode**: Supported via CSS class toggle with CSS custom properties
- **Key UI Rules**:
  - GamificationHeader always visible at homepage top
  - No sign-in walls on most user-facing pages during development
  - No "See All" / "View All" buttons on Featured Tequilas or Top 10
  - Hashtags rendered inline in post content
  - Frequency capping on ads
  - Single featured event section (not multiple)

---

## 13. Key Environment Variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `ANTHROPIC_API_KEY` | Claude AI for bottle scanning |
| `OPENAI_API_KEY` | Content moderation |
| `GOOGLE_API_KEY` | Google Vision OCR, Places, Geocoding |
| `STRIPE_SECRET_KEY` | Stripe payments (server) |
| `VITE_STRIPE_PUBLIC_KEY` | Stripe payments (client) |

---

## 14. How The App Makes Money

| Revenue Stream | Description | Economics |
|---|---|---|
| **Live Shopping Commission** | 10% platform fee on every live sale | Primary revenue driver |
| **Seller Subscriptions** | Monthly plans for live shopping sellers | $29–$199/month |
| **Featured Live Placements** | Paid promotion for seller streams | $50–$500 per placement |
| **Brand Advertising** | Sponsored placements, featured tequilas, campaigns | CPM/CPC pricing |
| **Premium Memberships** | Subscriber access to exclusive masterclasses and features | Monthly/annual |
| **Affiliate Program** | Revenue sharing with referral partners | 15–30% commission |

---

## 15. What Makes This App Different

1. **Only tequila-focused platform** with AI scanning + social + live commerce
2. **Live Shopping** — no competitor in the spirits space has this (TikTok Shop model)
3. **9,000+ bottle database** with technical production details most apps lack
4. **NOM database** mapping 187+ distilleries with GPS and brand connections
5. **Gamification** driving engagement with 13 XP tiers
6. **Venue partnerships** enabling real-world "Send a Shot" gifting
7. **Full B2B advertising platform** for brand monetization
8. **Creator monetization** for tequila influencers
9. **AI-powered taste profiles** that improve recommendations over time
10. **Built for scale** — 130+ table schema, Stripe Connect, WebSocket infrastructure

---

*This document reflects the application as currently built — all features described are implemented in production code, not mockups or plans.*
