import { Request, Response, NextFunction } from 'express';
import { checkRateLimit } from '../utils/validation';
import validator from 'validator';

// Rate limiting middleware with alert integration
export function rateLimitMiddleware(
  maxRequests: number = 100,
  windowMs: number = 60000
) {
  return (req: Request, res: Response, next: NextFunction) => {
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

// Enhanced input sanitization middleware with proper escaping
export function sanitizeInputs(req: Request, res: Response, next: NextFunction) {
  if (req.query) {
    for (const key in req.query) {
      if (typeof req.query[key] === 'string') {
        req.query[key] = sanitizeString(req.query[key] as string, 500);
      }
    }
  }
  
  if (req.body && typeof req.body === 'object') {
    sanitizeObject(req.body);
  }
  
  next();
}

function sanitizeString(input: string, maxLength: number = 10000, fieldName?: string): string {
  if (typeof input !== 'string') return input;
  
  // Skip sanitization for base64 image data fields
  // These are binary data that shouldn't be modified
  const imageFieldNames = ['image', 'images', 'imageBase64', 'base64', 'photo', 'thumbnail', 'mediaUrl'];
  if (fieldName && imageFieldNames.includes(fieldName.toLowerCase())) {
    // Only do minimal sanitization for images - remove null bytes
    return input.replace(/\0/g, '');
  }
  
  // Check if this looks like base64 image data (starts with common patterns)
  if (input.length > 1000 && /^[A-Za-z0-9+/=]{1000,}$/.test(input.slice(0, 1000))) {
    // Looks like base64 - skip truncation but remove null bytes
    return input.replace(/\0/g, '');
  }
  
  let sanitized = input;
  
  sanitized = sanitized.replace(/\0/g, '').replace(/\x1a/g, '');
  
  sanitized = sanitized
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/on\w+\s*=/gi, 'data-blocked=');
  
  if (sanitized.length > maxLength) {
    sanitized = sanitized.slice(0, maxLength);
  }
  
  return sanitized;
}

function sanitizeObject(obj: any, depth: number = 0): void {
  if (depth > 10) return;
  
  for (const key in obj) {
    if (!Object.prototype.hasOwnProperty.call(obj, key)) continue;
    
    const sanitizedKey = validator.escape(key);
    if (sanitizedKey !== key) {
      delete obj[key];
      continue;
    }
    
    if (typeof obj[key] === 'string') {
      obj[key] = sanitizeString(obj[key], 10000, key);
    } else if (Array.isArray(obj[key])) {
      for (let i = 0; i < obj[key].length; i++) {
        if (typeof obj[key][i] === 'string') {
          obj[key][i] = sanitizeString(obj[key][i], 10000, key);
        } else if (typeof obj[key][i] === 'object' && obj[key][i] !== null) {
          sanitizeObject(obj[key][i], depth + 1);
        }
      }
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      sanitizeObject(obj[key], depth + 1);
    }
  }
}

// Authentication check middleware - SECURE JWT VERIFICATION
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const { AuthService } = await import('../services/auth.service');
    
    const authHeader = req.headers.authorization;
    const tokenFromCookie = req.cookies?.token;
    
    const token = authHeader?.startsWith('Bearer ') 
      ? authHeader.substring(7) 
      : tokenFromCookie;
    
    if (!token) {
      return res.status(401).json({
        error: 'Authentication required',
        code: 'NO_TOKEN'
      });
    }
    
    const decoded = AuthService.verifyAccessToken(token);
    if (!decoded || !decoded.userId) {
      return res.status(401).json({
        error: 'Invalid or expired token',
        code: 'INVALID_TOKEN'
      });
    }
    
    (req as any).userId = decoded.userId;
    (req as any).user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      error: 'Authentication failed',
      code: 'AUTH_ERROR'
    });
  }
}

// CORS configuration for production
export function corsConfig() {
  return {
    origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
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