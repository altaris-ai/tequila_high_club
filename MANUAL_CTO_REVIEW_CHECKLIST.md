# Manual CTO Review Checklist — Tequila High Club

**Purpose**: Items requiring human judgment before production release. These cannot be fully validated by automated testing and need a technical leader's sign-off.

---

## MUST REVIEW BEFORE LAUNCH

### 1. Stripe Configuration
- [ ] Set `VITE_STRIPE_PUBLIC_KEY` in production environment
- [ ] Verify Stripe webhook endpoint URL is registered in Stripe Dashboard (should auto-configure via `REPLIT_DOMAINS`)
- [ ] Confirm Stripe is in **live mode** (not test mode) for production
- [ ] Verify platform fee percentages are correct for Live Shopping commissions
- [ ] Test a real Stripe checkout end-to-end with a live card
- [ ] Confirm subscription billing amounts match the displayed membership tier prices

### 2. Legal Documents
- [ ] Have legal counsel review `/terms` (Terms of Service) — currently auto-generated, covers 14 sections including eligibility (21+), purchases, live shopping, AI scanning, liability
- [ ] Have legal counsel review `/privacy` (Privacy Policy) — covers data collection, AI third-party processing (Google/Anthropic/OpenAI), Stripe payment data, GDPR rights
- [ ] Verify age gate language complies with jurisdiction requirements (currently "21 years")
- [ ] Confirm email address `hello@tequilahighclub.com` is a working inbox

### 3. Authentication & Session Security
- [ ] Set a stable `JWT_SECRET` in production (currently auto-generated — sessions reset on server restart)
- [ ] Decide whether to set `JWT_REFRESH_SECRET` and `ENCRYPTION_KEY` separately
- [ ] Review session TTL (currently 7 days) — appropriate for your use case?
- [ ] Verify OIDC redirect URLs are configured for the production domain

### 4. API Rate Limiting
- [ ] No rate limiting is currently implemented on public API endpoints
- [ ] Assess risk: `/api/tequilas`, `/api/brands`, `/api/scan/world-class` are unauthenticated
- [ ] Decide on rate limit thresholds before launch or accept the risk for initial launch

### 5. Data Payload Sizes
- [ ] `/api/tequilas` returns 100 items by default (was 9,043 — fixed). Confirm 100 is the right default for your frontend
- [ ] `/api/brands` returns 100 items by default (was 2,570 — fixed). Confirm 100 is appropriate
- [ ] `/api/venues` still returns all 69 items — acceptable at current scale but review as data grows
- [ ] The for-you recommendation engine matches by tequila ID against the first 100 tequilas — recommendations for tequilas #101+ won't show until the client paginates

### 6. AI Service Costs
- [ ] Review OpenAI API usage per scan (moderation + GPT-4o identification) — estimate cost per scan
- [ ] Review Anthropic Claude Vision API usage per scan — estimate cost per scan
- [ ] Review Google Cloud Vision API usage per scan — estimate cost per scan
- [ ] Consider setting a daily/monthly scan budget cap
- [ ] The scan endpoint (`/api/scan/world-class`) is unauthenticated — anyone can trigger AI API calls

### 7. Email Service
- [ ] SMTP is not configured (`SMTP_HOST/USER/PASS` missing) — emails log to console only
- [ ] Decide if transactional email (receipts, password resets, notifications) is needed for launch
- [ ] If needed, configure an email provider (SendGrid, Postmark, etc.)

### 8. Content Moderation
- [ ] Review the Community Guidelines content at `/api/moderation/guidelines`
- [ ] Verify the strike system thresholds are appropriate
- [ ] Confirm the zero-tolerance items list is complete
- [ ] Review OpenAI Moderation API categories — are the thresholds appropriate for a spirits community?

### 9. Database Performance
- [ ] Current pagination uses in-memory slicing (`getTequilas()` loads all, then `slice()`). This works but loads full dataset into memory. For >50K records, push LIMIT/OFFSET to SQL
- [ ] Verify indexes exist on high-traffic query columns (`tequilas.name`, `brands.name`, `community_posts.createdAt`)
- [ ] Review `pg_stat_user_tables` for sequential scan ratios on large tables
- [ ] Session table (`session`) should have TTL cleanup — verify `connect-pg-simple` pruning is active

### 10. Object Storage & Media
- [ ] Verify GCS bucket permissions are correctly scoped (public assets readable, private uploads restricted)
- [ ] Test file upload flow end-to-end: upload image → verify URL → render in browser
- [ ] Confirm presigned URL expiry is appropriate (check `requestUploadUrl` implementation)
- [ ] Review the legacy `/media/` directory — decide if it should be removed or kept as fallback

---

## SHOULD REVIEW (Post-Launch OK)

### 11. Security Hardening
- [ ] Add `Content-Security-Policy` headers
- [ ] Add `Strict-Transport-Security` (HSTS) headers
- [ ] Add `X-Content-Type-Options: nosniff` header
- [ ] Add `X-Frame-Options: DENY` header
- [ ] Consider adding `express-rate-limit` on `/api/scan/*`, `/api/auth/*`, `/api/community/posts`
- [ ] Review CORS policy if API will be used by mobile native apps in the future

### 12. Monitoring & Alerting
- [ ] Configure external error tracking (Sentry, LogRocket, or similar)
- [ ] Set up uptime monitoring for the production URL
- [ ] Configure alerting for Stripe webhook failures
- [ ] Set up database connection pool monitoring

### 13. SEO & Analytics
- [ ] Verify `<title>` and `<meta description>` tags on key public pages
- [ ] Add Open Graph tags for social sharing (tequila detail pages, brand pages)
- [ ] Configure Google Analytics or Mixpanel for user behavior tracking
- [ ] Generate and submit `sitemap.xml` (33 public routes documented in GO_LIVE_CHECKLIST.md)
- [ ] Add `robots.txt` with appropriate crawl directives

### 14. Performance
- [ ] Run Lighthouse audit on homepage (target: >80 mobile performance)
- [ ] Consider implementing CDN for static assets and images
- [ ] Review image sizes served by Unsplash URLs — add width/quality params if not present
- [ ] Consider lazy loading for below-the-fold content sections

### 15. Data Backup
- [ ] Verify PostgreSQL backup strategy (Neon handles this, but confirm retention period)
- [ ] Confirm GCS bucket versioning is enabled for uploaded media
- [ ] Document the data recovery process

### 16. Mobile App Store (Future)
- [ ] `APPLE_SHARED_SECRET` needed for iOS IAP when native app launches
- [ ] `GOOGLE_PLAY_SERVICE_ACCOUNT_KEY` needed for Android IAP
- [ ] Review `ANDROID_PACKAGE_NAME` default (`com.tequilahighclub.app`)

---

## Sign-Off

| Reviewer | Area | Date | Status |
|----------|------|------|--------|
| CTO | All above | | |
| Legal | Items 2, 8 | | |
| Finance | Items 1, 6 | | |
