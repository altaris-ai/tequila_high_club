# Storage & Scan Audit — Tequila High Club

## Audit Date: March 2026

---

## 1. Upload Infrastructure

### Architecture
Two storage systems coexist:

| System | Backend | Serving Route | Use Case |
|---|---|---|---|
| **Object Storage** (Primary) | Google Cloud Storage via Replit sidecar | `GET /objects/:objectPath(*)` | Profile images, post media, story media, product images |
| **Local Filesystem** (Legacy) | `media/` directory on disk | `GET /media/:filename` via `express.static` | Legacy community post base64 uploads |

### Presigned URL Flow (Primary)
1. Client sends metadata (name, size, contentType) to `POST /api/uploads/request-url`
2. Server generates presigned PUT URL via Replit sidecar (15-min TTL)
3. Client uploads directly to Google Cloud Storage
4. Server returns normalized `objectPath` (e.g., `/objects/uploads/<uuid>`)
5. Client stores `objectPath` in DB via relevant API endpoint

### Upload Validation

| Check | Location | Value |
|---|---|---|
| File type whitelist | Server (`/api/uploads/request-url`) | JPEG, PNG, GIF, WebP, HEIC (images); MP4, WebM, MOV, AVI (video) |
| Image size limit | Server | 10MB |
| Video size limit | Server | 100MB |
| Profile image size | Frontend (`profile-editor.tsx`) | 5MB, image/* only |
| Post media optimization | Frontend (`create-post-modal.tsx`) | Auto-compress images >2MB to 1920px max, JPEG 0.8 quality |
| Object Uploader (Uppy) | Frontend (`ObjectUploader.tsx`) | 10MB default, configurable per instance |
| JSON body limit | Express middleware | 50MB (accommodates base64 scan images) |

---

## 2. Upload Flows by Feature

### Profile Image Uploads
- **Component**: `client/src/components/profile-editor.tsx`
- **Hook**: `useUpload` from `client/src/hooks/use-upload.ts`
- **Flow**: File input → type check (image/*) → size check (5MB) → presigned URL upload → `objectPath` saved to user profile
- **Loading State**: Spinner overlay on avatar during upload
- **Error Handling**: Toast notification on failure
- **Status**: Working

### Post Image/Video Uploads
- **Component**: `client/src/components/create-post-modal.tsx`
- **Flow**: Multi-step wizard (Select → Edit → Caption) → optimize images >2MB → presigned URL upload for each media item → create post with first media's `objectPath` as `imageUrl` → register all media items via `/api/community/posts/media`
- **FIXED**: Was sending `blob://` URL as `imageUrl` to initial post creation — broke image rendering for all viewers. Now uploads media first, then creates post with the real object storage path
- **Max Items**: 10 media items per post
- **Loading State**: Upload progress in mutation
- **Status**: Fixed

### Story Uploads
- **Route**: `POST /api/stories`
- **Flow**: Client uploads media via presigned URL, then creates story with `mediaUrl` = object path
- **FIXED**: Added guard rejecting `blob:` URLs — prevents broken references
- **Expiry**: 24 hours automatic
- **Status**: Fixed

### Seller Product Images
- **Route**: Admin/venue routes accept image URL or object path
- **Flow**: Same presigned URL flow as other uploads
- **Status**: Working

### Stream Thumbnails
- **Route**: Live shopping stream creation accepts thumbnail URL
- **Flow**: Presigned URL upload, stored as object path
- **Status**: Working

### Venue Media
- **Route**: `/api/venues/:id` update endpoints
- **Flow**: Admin uploads via presigned URL, stores object path
- **Status**: Working

---

## 3. Blob URL Protection

Blob URLs (`blob:https://...`) are browser-local temporary references that are meaningless on the server and cannot be served to other users.

| Endpoint | Guard |
|---|---|
| `POST /api/community/posts` | Strips `blob:` URLs → `null` before saving |
| `POST /api/community/posts/media` | Rejects `blob:` URLs with 400 error |
| `POST /api/stories` | Rejects `blob:` URLs with 400 error |
| `POST /api/uploads/request-url` | N/A (receives File object, not URL) |

---

## 4. Storage Retrieval & Permissions

### Object Storage Serving
- **Route**: `GET /objects/:objectPath(*)`
- **Implementation**: `ObjectStorageService.getObjectEntityFile()` resolves path → streams from GCS
- **ACL**: Custom metadata-based ACL via `objectAcl.ts` (public/private visibility)
- **Caching**: `Cache-Control: public/private, max-age=3600`
- **Error Handling**: 404 for missing objects, 500 for stream errors (checked before headers sent)

### Local Media Serving
- **Route**: `/media` served via `express.static(mediaPath)`
- **Path**: `media/` directory at project root
- **Note**: Local filesystem is ephemeral on Replit deployments — existing files persist but new uploads should use object storage

### Image Fallback Strategy
- `client/src/lib/image-utils.ts` provides `getBrandImageUrl()`, `getTequilaImageUrl()`, `getDistilleryImageUrl()`
- Replaces missing/empty/placeholder URLs with Unsplash fallback images
- `handleImageError()` utility swaps broken `<img>` src to fallback
- **FIXED**: Scan results page was using `/api/placeholder/200/200` (non-existent route) — replaced with Unsplash fallback

---

## 5. Uppy Integration

- **Component**: `client/src/components/ObjectUploader.tsx`
- **Library**: Uppy v5 with `@uppy/aws-s3` plugin (PUT mode, no multipart)
- **Dashboard**: Modal UI via `@uppy/react/dashboard-modal`
- **Configuration**: Configurable `maxNumberOfFiles` (default 1) and `maxFileSize` (default 10MB)
- **Upload Params**: `getUploadParameters` from `useUpload` hook provides per-file presigned URLs
- **Auto-proceed**: Disabled (user manually triggers upload)
- **Status**: Working

---

## 6. AI Bottle Scanner — End-to-End Flow

### Image Capture (`/scan`)
1. Camera access with multi-constraint fallback (rear → any camera)
2. iOS compatibility: `playsinline`, muted, multi-attempt play
3. Capture: `<video>` → `<canvas>` → JPEG base64 (0.92 quality)
4. Gallery upload: File → compress to 1600px max, 0.9 quality JPEG
5. Validation: Minimum 50KB base64 data required
6. Storage: `localStorage.setItem('scannedImage', base64)`
7. Truncation check: Verifies stored length matches original
8. HEIC/HEIF support via file type detection

### Request Transport (`/scan-results` → `/api/scan/world-class`)
- Base64 content stripped of `data:image/...;base64,` prefix
- Sent as JSON body: `{ image: base64Content }`
- Express body limit: 50MB (sufficient for high-res photos)
- No auth required (public endpoint for conversion)

### Analysis Pipeline (`/api/scan/world-class`)

**Priority 1: Google Vision OCR Brand Matcher** (`server/ocr-brand-matcher.ts`)
- Uses `TEXT_DETECTION`, `LOGO_DETECTION`, `LABEL_DETECTION`
- Matches against all 2,570+ brands in database
- Iconic bottle detection (Clase Azul, Don Julio 1942, etc.)
- 30-second timeout per scan
- Requires `GOOGLE_API_KEY` environment variable

**Fallback Pipeline** (if primary fails):
- GPT-4o Vision (`/api/scan/intelligent`) — extracts brand, type, NOM from image
- Claude 3.5 Sonnet Hybrid (`/api/scan/hybrid`) — combines Claude vision with OCR text
- Both require respective API keys (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`)

### DB Matching Logic (`server/intelligent-scanner.ts`, `server/brand-matcher.ts`)
- Text normalization: uppercase, accent removal, special character stripping
- Fuzzy matching: Levenshtein distance + similarity scoring
- Alias system: Common misspellings mapped to correct brands
- NOM matching: 4-digit Mexican distillery registration numbers
- Weighted scoring: perfect name ~95-100%, NOM boost significant
- Generic word filtering: "TEQUILA", "REPOSADO", etc. excluded from scoring

### Result Rendering (`/scan-results`)
- **Loading State**: 5-step animated progress ("Detecting label..." → "Verifying results...")
- **Strong Match** (confidence ≥ 70%): Brand card with image, type badge, rating, region, NOM. Confetti animation. "Add to Collection" + "Add to Wishlist" buttons.
- **No Match**: Yellow "Unable to Identify" panel with detected text shown, manual brand search input, "New Photo" + "Browse Brands" buttons
- **Error State**: Red panel with error message, "Retry" button (re-runs `performScan()`), "New Scan" button (returns to camera)
- **Low Confidence** (50-69%): Orange "Possible Match" label, same result UI

### Feedback Loop
- Thumbs up/down buttons on results
- "Wrong Match?" flow: user types correct brand → `learnBrandAlias()` maps detected text to correct brand ID
- Manual search: falls back to `/api/scan/hybrid` with manual text, or redirects to `/discover?search=...`

### Scan History
- Logged via `storage.logScanHistory()` for authenticated users
- Records: userId, matchedTequilaId, matchedBrandId, confidence, imageQuality, detectedBrand, detectedType
- Analytics event logged via `storage.logAnalyticsEvent()`
- Taste profile updated via `storage.updateTasteProfileFromScan()` on successful match

### Error Handling Summary

| Scenario | Handling |
|---|---|
| Camera permission denied | Clear error message with browser settings guidance |
| Camera not found | Suggests gallery upload instead |
| Image too small (<50KB) | Toast with size info, suggests gallery upload |
| localStorage truncation | Detected via length comparison, shows error |
| Google Vision unavailable | Falls back to GPT-4o or Claude |
| All AI services down | Returns `success: false` with "No scan services available" |
| Scan timeout (30s) | `withTimeout` wrapper catches, falls through to next scanner |
| Network error | Caught in `performScan()`, shown in error panel with retry |
| No match in DB | Shows manual search UI with what was detected |
| User disagrees with match | Feedback loop with brand alias learning |
| Scan history save fails | Logged but doesn't block result return |

---

## 7. Fixes Applied

| Issue | Impact | Fix |
|---|---|---|
| **Broken blob:// URL in post imageUrl** | Posts created with media showed broken images for all users | Upload media first via presigned URL, then create post with real object path |
| **Profile avatar redundant check** | Dead code (`a ? a : a`) | Simplified src, added `onError` fallback to hide broken images |
| **No server-side file type validation** | Any file type could be uploaded | Added whitelist: images (JPEG, PNG, GIF, WebP, HEIC) + videos (MP4, WebM, MOV, AVI) |
| **No server-side file size validation** | Unbounded uploads could abuse storage | Added limits: 10MB images, 100MB videos |
| **Blob URLs accepted by stories API** | Broken media references in stories | Added `blob:` guard with 400 rejection |
| **Blob URLs accepted by post media API** | Broken media references | Added `blob:` guard with 400 rejection |
| **Blob URLs in post creation** | Broken image fallback | Server strips `blob:` to `null` |
| **Scan results used `/api/placeholder`** | Broken image fallback (route doesn't exist) | Replaced with Unsplash placeholder |

---

## 8. Production Considerations

### Ephemeral Filesystem Warning
The `media/` directory on local disk is ephemeral on Replit deployments. Existing files persist across restarts but are not durable across redeployments. All new uploads use Object Storage (GCS) which is durable. Legacy local files (4 existing files totaling ~40MB) should be migrated to Object Storage for full durability.

### Environment Variable Dependencies
| Variable | Required For | Fallback |
|---|---|---|
| `PUBLIC_OBJECT_SEARCH_PATHS` | Public asset serving | Throws error if missing |
| `PRIVATE_OBJECT_DIR` | Upload storage | Throws error if missing |
| `DEFAULT_OBJECT_STORAGE_BUCKET_ID` | Bucket identification | - |
| `GOOGLE_API_KEY` | Primary scanner (Google Vision) | Falls through to other scanners |
| `OPENAI_API_KEY` | GPT-4o Vision scanner | Falls through to manual input |
| `ANTHROPIC_API_KEY` | Claude hybrid scanner | Falls through to manual input |

### Scanner Service Degradation
The scanner gracefully degrades: Google Vision → GPT-4o → Claude → Manual Input. If all AI services are unavailable, users can still manually search for brands.
