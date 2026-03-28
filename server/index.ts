import express, { type Request, Response, NextFunction } from "express";
import path from "path";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import compression from "compression";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { runMigrations } from 'stripe-replit-sync';
import { getStripeSync } from './stripeClient';
import { WebhookHandlers } from './webhookHandlers';
import { securityHeaders, rateLimitMiddleware, sanitizeInputs, errorHandler } from './middleware/security';
import { authRoutes } from './routes/auth.routes';
import { csrfProtection, requireRole, authMiddleware } from './middleware/auth.middleware';

const app = express();

const requiredEnvVars = ['DATABASE_URL'];
const optionalEnvVars = [
  { name: 'STRIPE_SECRET_KEY', service: 'Stripe payments' },
  { name: 'OPENAI_API_KEY', service: 'AI bottle scanning (OpenAI)' },
  { name: 'ANTHROPIC_API_KEY', service: 'AI bottle scanning (Claude)' },
  { name: 'GOOGLE_API_KEY', service: 'Google Maps/Vision' },
];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`FATAL: Required environment variable ${envVar} is not set. Exiting.`);
    process.exit(1);
  }
}

const missingOptional = optionalEnvVars.filter(v => !process.env[v.name]);
if (missingOptional.length > 0) {
  console.warn('Optional services not configured (app will run with reduced functionality):');
  missingOptional.forEach(v => console.warn(`  - ${v.service} (${v.name} not set)`));
}

app.use(compression());

app.get('/venue-deck.html', (_req, res) => res.redirect('/'));

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      fontSrc: ["'self'", "data:"],
      connectSrc: ["'self'", "ws:", "wss:", "https:"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));
app.use(securityHeaders);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin) {
    const allowedPatterns = [
      /\.replit\.dev$/,
      /\.replit\.app$/,
      /^https?:\/\/localhost(:\d+)?$/,
      /^https?:\/\/127\.0\.0\.1(:\d+)?$/,
    ];
    const isAllowed = allowedPatterns.some(p => p.test(origin));
    if (isAllowed) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-CSRF-Token');
    }
  }
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  next();
});

let requestCounter = 0;
app.use((req, res, next) => {
  const requestId = `req_${++requestCounter}_${Date.now()}`;
  const start = Date.now();
  (req as any).requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (req.path.startsWith('/api/')) {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} ${res.statusCode} ${duration}ms rid=${requestId}`);
    }
  });
  next();
});

app.use(cookieParser());

// Initialize Stripe schema and sync data
async function initStripe() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.log('DATABASE_URL not found, skipping Stripe initialization');
    return;
  }

  try {
    console.log('Initializing Stripe schema...');
    await runMigrations({ databaseUrl, schema: 'stripe' });
    console.log('Stripe schema ready');

    const stripeSync = await getStripeSync();

    // Set up managed webhook
    console.log('Setting up managed webhook...');
    const domains = process.env.REPLIT_DOMAINS;
    if (domains) {
      const webhookBaseUrl = `https://${domains.split(',')[0]}`;
      try {
        const { webhook } = await stripeSync.findOrCreateManagedWebhook(
          `${webhookBaseUrl}/api/stripe/webhook`
        );
        console.log(`Webhook configured: ${webhook?.url || 'created'}`);
      } catch (webhookError) {
        console.log('Webhook setup deferred - will be configured on first request');
      }
    } else {
      console.log('REPLIT_DOMAINS not set, skipping webhook setup');
    }

    // Sync all existing Stripe data in background
    stripeSync.syncBackfill()
      .then(() => console.log('Stripe data synced'))
      .catch((err: any) => console.error('Error syncing Stripe data:', err));
  } catch (error) {
    console.error('Failed to initialize Stripe:', error);
  }
}

// Initialize Stripe on startup
await initStripe();

// CRITICAL: Register Stripe webhook route BEFORE express.json()
// Webhook needs raw Buffer, not parsed JSON
app.post(
  '/api/stripe/webhook',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const signature = req.headers['stripe-signature'];
    if (!signature) {
      return res.status(400).json({ error: 'Missing stripe-signature' });
    }

    try {
      const sig = Array.isArray(signature) ? signature[0] : signature;
      if (!Buffer.isBuffer(req.body)) {
        console.error('STRIPE WEBHOOK ERROR: req.body is not a Buffer');
        return res.status(500).json({ error: 'Webhook processing error' });
      }

      await WebhookHandlers.processWebhook(req.body as Buffer, sig);
      res.status(200).json({ received: true });
    } catch (error: any) {
      console.error('Webhook error:', error.message);
      res.status(400).json({ error: 'Webhook processing error' });
    }
  }
);

// Now apply JSON middleware for all other routes
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: false, limit: '50mb' }));

// Input sanitization
app.use(sanitizeInputs);

// Rate limiting for API routes
app.use('/api', rateLimitMiddleware(100, 60000));

// Stricter rate limiting for auth routes
app.use('/api/auth/login', rateLimitMiddleware(5, 60000));
app.use('/api/auth/register', rateLimitMiddleware(3, 60000));

// Auth routes
app.use('/api/auth', authRoutes);

// CSRF protection for all non-GET API routes (after auth routes which set the cookie)
app.use('/api', csrfProtection);

// Admin routes require authentication and admin role
app.use('/api/admin', authMiddleware, requireRole('super_admin', 'admin', 'moderator', 'viewer'));

// Serve static files from client/public directory
const publicPath = path.resolve(import.meta.dirname, "..", "client", "public");
app.use(express.static(publicPath));

// Serve attached assets
const attachedAssetsPath = path.resolve(import.meta.dirname, "..", "attached_assets");
app.use("/attached_assets", express.static(attachedAssetsPath));

// Serve media files
const mediaPath = path.resolve(import.meta.dirname, "..", "media");
app.use("/media", express.static(mediaPath));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  // Serve static HTML files from client/public BEFORE Vite catches them
  const clientPublicPath = path.resolve(import.meta.dirname, "..", "client", "public");
  app.get('/pitch-deck.html', (_req, res) => {
    res.sendFile(path.join(clientPublicPath, 'pitch-deck.html'));
  });
  app.get('/thc-technical-overview.html', (_req, res) => {
    res.sendFile(path.join(clientPublicPath, 'thc-technical-overview.html'));
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Centralized error handler as FINAL middleware (after all routes)
  app.use(errorHandler);

  // ALWAYS serve the app on port 5000
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = 5000;
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
