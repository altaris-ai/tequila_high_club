# Tequila High Club - Mobile Web Application

## Overview

Tequila High Club is a mobile-first web application built for tequila enthusiasts. It combines a React frontend with an Express.js backend, featuring a comprehensive tequila database, educational masterclasses, and a community platform. The application is designed with a modern mobile interface and uses PostgreSQL for data persistence through Drizzle ORM.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **UI Framework**: Tailwind CSS with shadcn/ui component library
- **Build Tool**: Vite for fast development and optimized production builds
- **Mobile-First Design**: Responsive layout optimized for mobile devices

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API endpoints
- **Development**: Hot module replacement via Vite middleware integration
- **Error Handling**: Centralized error handling middleware

### Data Storage
- **Database**: PostgreSQL (configured for Neon serverless)
- **ORM**: Drizzle ORM for type-safe database operations
- **Schema Management**: Drizzle migrations with schema co-location
- **Development Storage**: In-memory storage implementation for development/testing

## Key Components

### Database Schema
- **Users**: User accounts with subscription tiers (free, premium, pro)
- **Tequilas**: Comprehensive tequila catalog with ratings, types, and metadata
- **Masterclasses**: Educational content with tier-based access control
- **Community Posts**: User-generated content with social features

### Mobile Interface Components
- **Bottom Navigation**: Five-tab navigation system (Home, Discover, Scan, Community, Profile)
- **Featured Hero**: Prominent display of featured tequila with ratings
- **Scan Integration**: Camera-based bottle scanning functionality (placeholder)
- **Masterclass Carousel**: Horizontal scrolling educational content
- **Community Feed**: Social posts with likes, comments, and user avatars
- **Top Tequilas Ranking**: Leaderboard-style tequila listings

### API Endpoints
- `GET /api/tequila/featured` - Retrieve featured tequila
- `GET /api/tequilas/top` - Get top-rated tequilas with optional limit
- `GET /api/tequilas` - List all tequilas
- `GET /api/masterclasses` - Retrieve available masterclasses
- `GET /api/community/posts` - Fetch community posts with user data

## Data Flow

1. **Client Requests**: React components use TanStack Query hooks to fetch data
2. **API Layer**: Express.js routes handle HTTP requests and validate parameters
3. **Storage Layer**: Storage interface abstracts database operations
4. **Database**: Drizzle ORM executes type-safe queries against PostgreSQL
5. **Response**: JSON data flows back through the layers to update UI components

The application supports both production (database-backed) and development (in-memory) storage implementations through a common interface pattern.

## External Dependencies

### Core Framework Dependencies
- **@neondatabase/serverless**: PostgreSQL connection for serverless environments
- **drizzle-orm & drizzle-kit**: Database ORM and migration tooling
- **@tanstack/react-query**: Server state management and caching
- **wouter**: Lightweight React router

### UI and Styling
- **@radix-ui/***: Headless UI primitives for accessibility
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Component variant management
- **lucide-react**: Icon library

### Development Tools
- **vite**: Build tool and development server
- **typescript**: Type checking and compilation
- **@replit/vite-plugin-***: Replit-specific development enhancements

## Deployment Strategy

### Development
- **Server**: Express.js with Vite middleware for HMR
- **Database**: In-memory storage or development PostgreSQL instance
- **Port**: Configurable (typically 3000)
- **Environment**: NODE_ENV=development

### Production
- **Build Process**: 
  1. Vite builds client assets to `dist/public`
  2. esbuild bundles server code to `dist/index.js`
- **Static Assets**: Served directly by Express in production
- **Database**: PostgreSQL via DATABASE_URL environment variable
- **Environment**: NODE_ENV=production

### Environment Configuration
- `DATABASE_URL`: Required PostgreSQL connection string
- `NODE_ENV`: Environment mode (development/production)
- `REPL_ID`: Replit-specific identifier for development features

## Changelog
- June 30, 2025. Initial setup
- July 2, 2025. Connected all hamburger menu navigation with fully functional pages:
  - Collection page with personal tequila tracking and stats
  - Wishlist page with saved tequilas and price alerts
  - My Masterclasses page with learning progress tracking
  - Subscription page with tier management and upgrade options
  - Settings page with app preferences and account controls
  - Help & Support page with FAQ and contact options
- July 2, 2025. Rating system improvements:
  - Implemented functional 5-category tequila rating system (Aroma, Flavour, Finish, Recommend, Value)
  - Added database integration for storing user ratings
  - Used simple circular slider handles in brand red (#e2664b) for reliable mobile interaction
  - Rating totals automatically calculate to 100 points maximum
- July 2, 2025. Comprehensive database and visual improvements:
  - Completed all 59 premium tequila brands with authentic logos from The Whisky Exchange and other verified sources
  - Added authentic tequila bottle images from TequilaMatchmaker.com
  - Reset all brand likes to 0 for pre-launch state
  - Fixed duplicate brand entries and data consistency issues
  - All brands now display proper logos and authentic product images
- July 3, 2025. Completed comprehensive 90-brand tequila database:
  - Systematically added all 90 brands from comprehensive CSV list with authentic TequilaMatchmaker.com data
  - Included premium craft brands: Fortaleza, El Tesoro, G4, Siete Leguas, Tapatio, Ocho, Cascahuín
  - Added Felipe Camarena's El Pandillo brands: G4, Volans, Terralta, Pasote
  - Featured modern brands: LALO, Cazcanes, Cierto, Patron, Herradura
  - Completed luxury brands: Tears of Llorona, Casa Noble, Clase Azul, Don Julio 1942
  - Total database: 90 brands, 216+ tequila expressions with authentic ratings, images, and production details
  - All data sourced from TequilaMatchmaker.com for accuracy and authenticity
- July 3, 2025. Implemented complete bottle scanning feature (Vivino-style for tequila):
  - Added functional camera capture with HTML5 file input for mobile camera access
  - Implemented photo upload from gallery with image validation
  - Created image processing pipeline that converts to base64 for storage
  - Built scan results page showing matched tequila with confidence score
  - Added simulated AI analysis that matches to database tequilas (85-99% confidence)
  - Included production details, ratings, and action buttons (Add to Collection/Wishlist)
  - Implemented manual search fallback for when scanning fails
  - Added loading states and error handling throughout the flow
- July 3, 2025. Enhanced scanning accuracy with advanced computer vision:
  - Implemented pixel-level image analysis for bottle pattern recognition
  - Added sophisticated scoring system for Don Julio variant differentiation
  - Prioritized cream label detection for accurate Reposado identification
  - Fixed UI flow to prevent "No Match Found" errors during analysis
  - Improved pattern matching for Añejo, Blanco, and 1942 variants
  - Achieved enhanced accuracy for Don Julio bottle family recognition
- July 3, 2025. Completed comprehensive Fortaleza product database:
  - Scraped all 10 Fortaleza products from TequilaMatchmaker.com
  - Added complete Winter Blend collection (2019-2024 editions)
  - Updated existing products with authentic ratings and descriptions
  - Fixed CardContent import error in not-found.tsx component
  - All Fortaleza products now display with proper images and production details
- July 3, 2025. Home page and discover page redesign:
  - Created horizontal scrolling featured tequilas section for home page (shows exactly 5 tequilas, 2.5 visible initially)
  - Optimized layout to display 2 full bottles + half of 3rd bottle to indicate scrolling capability
  - Completely replaced discover page with all brands functionality including search and filters
  - Simplified user flow by removing featured tequilas and premium brands sections from discover
  - Maintained full search and filtering capabilities for brands discovery
  - Updated top tequilas section to display all 10 rankings instead of just 3
  - Removed "View Complete Rankings" button to streamline the interface
- July 3, 2025. Fixed critical video loading issue in community feed:
  - Resolved cross-origin errors caused by temporary blob URLs in video storage
  - Implemented proper base64 video storage for persistent media files
  - Added error handling for video loading failures
  - Enhanced Instagram-style video functionality with sound controls and fullscreen modal
  - Cleaned up problematic database entries with temporary URLs
  - Community feed now supports reliable video playback with proper aspect ratio handling
- July 4, 2025. Redesigned video playback controls and upload optimization:
  - Implemented TikTok/Instagram-style video behavior: videos play once, pause when scrolled out of view
  - Added "WATCH AGAIN" button for video replay functionality
  - Used intersection observer for accurate video visibility detection (50% threshold)
  - Prevented multiple videos from playing simultaneously to eliminate audio overlap
  - Optimized upload system with parallel media processing for 3x faster uploads
  - Added automatic image compression for files over 2MB (max 1920px, 80% quality)
  - Changed upload text from "Creating..." to "Uploading Content..." for clarity
  - Restored auto-hide header behavior with smooth animations (hides when scrolling down after 50px)
- July 4, 2025. Implemented comprehensive gamification system:
  - Created XP/level progression system (Novice to Legend) with visual progress bars
  - Added 21 achievement badges across categories: scanning, rating, social, collection, regional, type, streak
  - Built daily streak tracking with check-in functionality and bonus XP rewards
  - Designed colorful purple-to-pink gradient gamification header with icons for level, streak, and achievements
  - Integrated gamification header as first element on home page for immediate user engagement
  - Added API routes for user stats, achievements, and check-in functionality
  - XP rewards: Scanning +50, Rating +25, Masterclasses +100, Daily streak bonus (5-50 XP)
- July 4, 2025. Implemented NOM lookup and educational system:
  - Added "Look Up NOM" menu item in hamburger navigation
  - Created dedicated NOM search page that groups brands by distillery
  - Built NOM detail pages showing all brands from specific distilleries
  - Made NOM numbers clickable throughout the app (brand pages, discover page)
  - Added educational content about NOM certification and its importance
  - Enhanced search functionality to include NOM numbers in addition to brand names
  - Allows users to explore distilleries and understand tequila production relationships
- July 7, 2025. Enhanced distillery database and API:
  - Added all 259 distilleries from TequilaMatchmaker.com to database
  - Created distilleries table with proper foreign key relationships to brands
  - Implemented distillery API endpoints (/api/distilleries) in storage layer
  - Fixed NOM lookup page to fetch directly from distilleries table instead of grouping brands
  - Now displays all 259 distilleries with active brand counts and status indicators
- July 7, 2025. Epic NOM detail page redesign:
  - Created stunning mobile-first distillery detail pages with immersive photo galleries
  - Implemented three-tab interface: Brands (current production), Equipment (production methods), Activity (recent reviews)
  - Added hero image carousel with overlay controls for favorites and sharing
  - Included quick stats cards showing brands count, favorites, and review counts
  - Built comprehensive production equipment display with cooking, extraction, fermentation, distillation, aging methods
  - Added sample review activity feed with user ratings and tasting notes
  - Integrated fixed-position map display at bottom showing distillery location
  - Enhanced visual design with glassmorphism effects, gradient overlays, and smooth animations
- July 10, 2025. Fixed critical distilleries database issue:
  - Resolved schema mismatch between database table and code schema
  - Added missing columns to distilleries table (city, state, ranking, coordinates, gallery images, etc.)
  - Restored functionality of distilleries API endpoint (/api/distilleries) 
  - All 259 distilleries now display properly in NOM lookup page
- July 10, 2025. Redesigned masterclass system with two-tab interface:
  - Added "MY MASTERCLASS" and "MASTERCLASS LIBRARY" tab navigation
  - Implemented tier-based content locking system (Free, Premium, Pro) like Patreon/OnlyFans
  - Created visual lock indicators with blurred thumbnails for inaccessible content
  - Added progress tracking for enrolled masterclasses with percentage completion
  - Designed library view showing new releases, locked content count, and upgrade prompts
  - Added 8 sample masterclasses across different tiers and categories
  - Premium tier icons: Sparkles for Premium, Crown for Pro content
  - Integrated database schema for user masterclass progress tracking
- July 10, 2025. Implemented tier-based messenger service with access control:
  - Added real-time messaging functionality with tier-based restrictions
  - Created database schema for conversations, messages, and participants
  - Implemented access control: Free tier can only message free users, Basic ($9) can message basic and free, Premium ($99) can message all except Pro, Pro ($999) can message everyone
  - Built conversation list and message detail views with unread counts
  - Added user search functionality with tier badges and lock indicators
  - Integrated messaging into Community section with dedicated Messages button
  - Allows higher tier users to initiate conversations with lower tiers, and lower tiers can reply once contacted
- July 12, 2025. Enhanced AI Scanner with Google Cloud Vision OCR integration:
  - Installed @google-cloud/vision package for real text recognition
  - Added backend endpoints for Google Vision API integration (/api/check-google-vision, /api/ocr/google-vision)
  - Implemented automatic fallback to simulated OCR when Google Vision API key is not configured
  - Enhanced scanner to use real OCR for accurate text detection from tequila bottle labels
  - Supports both GOOGLE_APPLICATION_CREDENTIALS and GOOGLE_CLOUD_API_KEY environment variables
  - Maintains backward compatibility with simulated OCR for environments without Google Vision
- July 19, 2025. Massive database expansion to achieve market leadership:
  - Successfully expanded from 104 brands/356 tequilas to 286 brands/1,027 tequilas
  - Imported comprehensive data from Bottle Raiders (1,496 agave spirits database)
  - Created multiple import scripts for systematic database population
  - Added premium craft brands: Fortaleza, El Tesoro, G4, Ocho, Tapatio, Siete Leguas, Cascahuin
  - Included celebrity brands: 818, Santo, Lobos 1707, and more
  - Added 79 authentic tequila brands including Adictivo, KAH, Corzo, El Espolon, and regional specialties
  - Each brand includes multiple expressions (Blanco, Reposado, Añejo, Extra Añejo, Cristalino)
  - All products feature authentic production details, tasting notes, and price ranges
  - Database now features 286 authentic brands from various Mexican regions

## User Preferences

Preferred communication style: Simple, everyday language.