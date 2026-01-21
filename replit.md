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
- **Community**: User-generated posts, social features, and real-time, tier-based messaging.
- **Mobile UI**: Bottom navigation, featured hero, masterclass carousels, community feed, and top tequila rankings.
- **Bottle Scanning**: World-class AI scanning system with Claude Vision (120+ brand recognition), fuzzy matching (Levenshtein distance + word overlap), image quality analysis, top 5 alternatives display, and user feedback loop.
- **Gamification**: XP/level progression, 21 achievement badges, and daily streak tracking.
- **NOM Lookup**: Distillery search and detail pages with production methods, activity, and location mapping.
- **Rating System**: 5-category tequila rating with database integration.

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