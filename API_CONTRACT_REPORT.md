# API Contract Report — Tequila High Club

## Summary
Comprehensive audit of frontend-backend API contracts. All public endpoints verified, response shape mismatches fixed, Zod validation added to mutation endpoints, and database queries hardened.

---

## Endpoints Audited (39 public routes)

### Core Data Endpoints (all GET, 200 OK)
| Endpoint | Status | Notes |
|---|---|---|
| `GET /api/tequilas` | ✅ | Returns array with brand join |
| `GET /api/tequilas/:id` | ✅ | NaN guard added |
| `GET /api/tequilas/:id/reviews` | ✅ | Returns reviews with user join |
| `GET /api/brands` | ✅ | Returns array |
| `GET /api/brands/:id` | ✅ | NaN guard added |
| `GET /api/events` | ✅ | Returns array |
| `GET /api/venues` | ✅ | Returns array |
| `GET /api/distilleries` | ✅ | Returns array |
| `GET /api/masterclasses` | ✅ | Returns array |
| `GET /api/stories` | ✅ | Returns array |
| `GET /api/podcasts` | ✅ | Returns array |
| `GET /api/search?q=` | ✅ | Returns categorized results |

### Community Endpoints
| Endpoint | Status | Notes |
|---|---|---|
| `GET /api/community/posts` | ✅ | Returns posts with user join + media |
| `POST /api/community/posts` | ✅ | Validated with `createPostSchema` |
| `POST /api/community/posts/:postId/like-toggle` | ✅ | NaN guard, returns `{liked, postId}` |
| `POST /api/community/posts/:postId/comments` | ✅ | Validated |

### User & Profile Endpoints
| Endpoint | Status | Notes |
|---|---|---|
| `PATCH /api/users/me` | ✅ FIXED | Now returns full AppUser shape with `isVerified`, `category`, `postCount`, `followerCount`, `followingCount` |
| `GET /api/users/:id/profile` | ✅ FIXED | Real follower/following counts from `user_follows` table |
| `POST /api/users/:id/follow` | ✅ FIXED | Real toggle logic using `user_follows` table |

### Notification Endpoints
| Endpoint | Status | Notes |
|---|---|---|
| `GET /api/notifications` | ✅ FIXED | Response shape now uses `fromUsername`/`fromAvatar` matching frontend `NotificationItem` type. Filter and limit query params supported. |
| `POST /api/notifications/read-all` | ✅ | Marks all as read |

### Feed & Engagement Endpoints
| Endpoint | Status | Notes |
|---|---|---|
| `GET /api/feed/personalized` | ✅ FIXED | Removed unsafe `userId` query param fallback. Limit clamped to 1-50. |
| `POST /api/engagement/track` | ✅ FIXED | Added Zod `engagementTrackSchema` validation |
| `POST /api/feedback/negative` | ✅ FIXED | Added Zod `negativeFeedbackSchema` validation |
| `POST /api/engagement/watch-time` | ✅ | Validated |

### Review Endpoints
| Endpoint | Status | Notes |
|---|---|---|
| `POST /api/tequilas/:id/reviews` | ✅ FIXED | Added Zod `reviewSchema` — was previously unsafely spreading `req.body` |

### Affiliate Endpoints (20 tables created)
| Endpoint | Status | Notes |
|---|---|---|
| `GET /api/affiliate/tiers` | ✅ | Returns tier array |
| `GET /api/affiliate/leaderboard` | ✅ | Returns leaderboard |
| All 16 affiliate CRUD routes | ✅ | NaN guards on all parametric routes |

### Live Shopping Endpoints
| Endpoint | Status | Notes |
|---|---|---|
| `GET /api/live-shopping/products` | ✅ | Returns products |
| `GET /api/live-shopping/streams` | ✅ | Returns streams |
| `GET /api/leaderboard/alltime` | ✅ | Returns leaderboard |

### Scan / OCR Endpoints
| Endpoint | Status | Notes |
|---|---|---|
| `GET /api/check-google-vision` | ✅ | Returns `{available: bool}` |
| `POST /api/ocr/google-vision` | ✅ | 503 if not configured, validated image input |

---

## Fixes Applied

### 1. Response Shape Mismatches
- **`PATCH /api/users/me`**: Was returning raw DB row missing `isVerified`, `category`, `postCount`, `followerCount`, `followingCount`. Now returns full AppUser shape.
- **`GET /api/notifications`**: Was returning `actorUsername`/`actorAvatar` but frontend expected `fromUsername`/`fromAvatar`. Fixed field names. Added filter and limit support.
- **`GET /api/users/:id/profile`**: Was returning mock deterministic follower counts. Now queries real `user_follows` table.
- **`POST /api/users/:id/follow`**: Was hardcoded `{following: true}`. Now performs real insert/delete on `user_follows` table with unique constraint.

### 2. Zod Validation Added
- `POST /api/tequilas/:id/reviews` — `reviewSchema` (rating, content, title)
- `POST /api/engagement/track` — `engagementTrackSchema` (action, targetType, targetId, metadata)
- `POST /api/feedback/negative` — `negativeFeedbackSchema` (targetType, targetId, feedbackType, reason)

### 3. NaN Guards
All 15+ parametric routes have `isNaN()` guards returning 400 for invalid IDs.

### 4. Query Parameter Sanitization
- `GET /api/feed/personalized`: limit clamped to [1, 50], offset clamped to >= 0
- `GET /api/notifications`: limit clamped to max 100

---

## Database Indexes Added (23 total)
See `ROUTE_VERIFICATION_REPORT.md` for full index list. Key indexes:
- `user_follows` (followerId, followingId)
- `community_posts` (userId, createdAt)
- `notifications` (userId, isRead)
- `post_likes` (userId, postId)
- `tequila_reviews` (tequilaId, userId)
- `analytics_events` (userId, eventType)
