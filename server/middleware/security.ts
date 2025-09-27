import { Request, Response, NextFunction } from 'express';
import { checkRateLimit } from '../utils/validation';

// Rate limiting middleware
export function rateLimitMiddleware(
  maxRequests: number = 100,
  windowMs: number = 60000
) {
  return (req: Request, res: Response, next: NextFunction) => {
    // Use IP address or user ID as identifier
    const identifier = req.ip || 'unknown';
    
    if (!checkRateLimit(identifier, maxRequests, windowMs)) {
      return res.status(429).json({
        error: 'Too many requests',
        message: 'Please try again later'
      });
    }
    
    next();
  };
}

// Security headers middleware
export function securityHeaders(req: Request, res: Response, next: NextFunction) {
  // Prevent XSS attacks
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  
  // Content Security Policy
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: https: blob:; " +
    "font-src 'self' data:; " +
    "connect-src 'self' ws: wss:;"
  );
  
  next();
}

// Input sanitization middleware
export function sanitizeInputs(req: Request, res: Response, next: NextFunction) {
  // Sanitize common injection patterns from query params
  if (req.query) {
    for (const key in req.query) {
      if (typeof req.query[key] === 'string') {
        // Remove SQL injection attempts
        req.query[key] = (req.query[key] as string)
          .replace(/['";\\]/g, '')
          .slice(0, 100);
      }
    }
  }
  
  // Sanitize body inputs
  if (req.body && typeof req.body === 'object') {
    sanitizeObject(req.body);
  }
  
  next();
}

function sanitizeObject(obj: any): void {
  for (const key in obj) {
    if (typeof obj[key] === 'string') {
      // Remove potential XSS
      obj[key] = obj[key]
        .replace(/<script[^>]*>.*?<\/script>/gi, '')
        .replace(/<iframe[^>]*>.*?<\/iframe>/gi, '')
        .replace(/javascript:/gi, '')
        .replace(/on\w+\s*=/gi, '');
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      sanitizeObject(obj[key]);
    }
  }
}

// Authentication check middleware
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  // For now, we'll use a simple user ID check
  // In production, this should check for proper authentication tokens
  const userId = req.headers['x-user-id'] || req.body?.userId || 1;
  
  if (!userId) {
    return res.status(401).json({
      error: 'Authentication required',
      message: 'Please log in to continue'
    });
  }
  
  // Add user to request for use in routes
  (req as any).userId = userId;
  next();
}

// CORS configuration for production
export function corsConfig() {
  return {
    origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id'],
    maxAge: 86400 // 24 hours
  };
}

// Error handling middleware
export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) {
  console.error('Error:', err);
  
  // Don't leak error details in production
  const isDev = process.env.NODE_ENV === 'development';
  
  const status = err.statusCode || err.status || 500;
  const message = err.message || 'An error occurred';
  
  res.status(status).json({
    error: message,
    ...(isDev && { stack: err.stack })
  });
}