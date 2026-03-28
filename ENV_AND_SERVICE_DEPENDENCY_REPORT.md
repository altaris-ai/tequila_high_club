# Environment Variables & Service Dependency Report

## Startup Behavior

The server validates environment variables at startup in `server/index.ts`:

### Required (app exits if missing)
| Variable | Used By | Impact if Missing |
|---|---|---|
| `DATABASE_URL` | PostgreSQL via Neon serverless | Fatal — no data layer |

### Optional (app runs with reduced functionality)
| Variable | Service | Fallback Behavior |
|---|---|---|
| `STRIPE_SECRET_KEY` | Stripe payments, Connect | Stripe init skipped, payment endpoints return errors |
| `OPENAI_API_KEY` | OpenAI Moderation API | `moderateText()` returns `{flagged: false}` — content passes unmoderated |
| `ANTHROPIC_API_KEY` | Claude Vision bottle scanning | `analyzeBottleWithClaude()` returns `{success: false}` with descriptive message |
| `GOOGLE_API_KEY` | Google Vision OCR | OCR endpoint returns 503 with configuration message |
| `GOOGLE_APPLICATION_CREDENTIALS` | Google Vision (service account) | Falls back to `GOOGLE_API_KEY` REST API |
| `REPLIT_DOMAINS` | Stripe webhook URL setup | Webhook setup skipped, logged |
| `VITE_STRIPE_PUBLIC_KEY` | Frontend Stripe.js | Stripe checkout UI won't initialize |

### Auto-Provided by Replit
| Variable | Purpose |
|---|---|
| `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` | PostgreSQL connection (used by some direct pg queries) |
| `REPL_ID`, `REPL_SLUG`, `REPL_OWNER` | Replit environment metadata |

---

## Third-Party Service Guards

### Stripe (`server/index.ts`, `server/stripeClient.ts`)
- **Guard**: `initStripe()` wrapped in try-catch; checks `DATABASE_URL` before running migrations
- **Webhook**: Checks `REPLIT_DOMAINS` before configuring; catches webhook setup errors
- **Backfill**: Runs in background with `.catch()` handler
- **Status**: ✅ Defensive

### OpenAI Moderation (`server/moderation-routes.ts`)
- **Guard**: Client initialized only if `OPENAI_API_KEY` is set (conditional)
- **Fallback**: `moderateText()` returns `{flagged: false, categories: [], scores: {}}` if client is null
- **Status**: ✅ Defensive (content passes through unmoderated)

### Anthropic Claude Vision (`server/claude-vision-scanner.ts`)
- **Guard**: Client initialized only if `ANTHROPIC_API_KEY` is set (conditional)
- **Fallback**: Returns `{success: false, confidence: 0}` with descriptive message
- **Status**: ✅ Defensive

### Google Vision OCR (`server/routes.ts`)
- **Guard**: Checks both `GOOGLE_APPLICATION_CREDENTIALS` and `GOOGLE_API_KEY`
- **Fallback**: Returns 503 with configuration instructions
- **Check endpoint**: `GET /api/check-google-vision` returns `{available: bool}`
- **Status**: ✅ Defensive

---

## Error Handling Patterns

1. **All API routes**: Wrapped in try-catch, return `{error: string}` with appropriate HTTP status
2. **Authentication**: `isAuthenticated` middleware checks token expiry, auto-refreshes via OIDC
3. **NaN guards**: All parametric routes validate parsed integers
4. **Zod validation**: Applied to mutation endpoints (reviews, engagement tracking, feedback, post creation)
5. **Rate limiting**: 100 req/min for API, 5/min for login, 3/min for register
6. **Input sanitization**: Global middleware strips potential XSS from request bodies
7. **Request IDs**: Every API request gets a unique `X-Request-Id` header for tracing

---

## Recommendations for Production

1. **Add `VITE_STRIPE_PUBLIC_KEY`** — Currently missing; Stripe checkout UI won't work without it
2. **Monitor moderation bypass** — When `OPENAI_API_KEY` is missing, all content passes unmoderated
3. **Set up alerting** — Use the structured error logs (`console.error` with context) for monitoring
4. **Database connection pooling** — Neon serverless handles this, but monitor connection limits at scale
