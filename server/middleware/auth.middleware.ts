import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { AuthService } from '../services/auth.service';
import { BruteForceService } from '../services/bruteForce.service';
import { AuditService } from '../services/audit.service';
import { db } from '../db';
import { users } from '@shared/schema';
import { eq } from 'drizzle-orm';

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: number;
        username: string;
        role?: string;
        subscriptionTier?: string;
        isAdmin?: boolean;
        adminRole?: string;
      };
    }
  }
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const tokenFromCookie = req.cookies?.accessToken;
  
  const token = authHeader?.startsWith('Bearer ') 
    ? authHeader.substring(7) 
    : tokenFromCookie;

  if (!token) {
    return res.status(401).json({
      error: 'Authentication required',
      code: 'NO_TOKEN',
    });
  }

  const payload = AuthService.verifyAccessToken(token);
  if (!payload) {
    return res.status(401).json({
      error: 'Invalid or expired token',
      code: 'INVALID_TOKEN',
    });
  }

  req.user = payload as any;
  next();
}

export function optionalAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const tokenFromCookie = req.cookies?.accessToken;
  
  const token = authHeader?.startsWith('Bearer ') 
    ? authHeader.substring(7) 
    : tokenFromCookie;

  if (token) {
    const payload = AuthService.verifyAccessToken(token);
    if (payload) {
      req.user = payload as any;
    }
  }

  next();
}

export async function adminMiddleware(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({
      error: 'Authentication required',
      code: 'NO_AUTH',
    });
  }

  const [user] = await db.select().from(users).where(eq(users.id, req.user.userId)).limit(1);
  
  if (!user || !user.isAdmin) {
    AuditService.logSync({
      userId: req.user.userId,
      action: 'ADMIN_ACCESS',
      details: { denied: true, path: req.path },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      severity: 'warning',
    });

    return res.status(403).json({
      error: 'Admin access required',
      code: 'NOT_ADMIN',
    });
  }

  req.user.isAdmin = true;
  req.user.adminRole = user.adminRole || 'admin';

  AuditService.logSync({
    userId: req.user.userId,
    action: 'ADMIN_ACCESS',
    details: { path: req.path, method: req.method },
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });

  next();
}

export function requireRole(...allowedRoles: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required',
        code: 'NO_AUTH',
      });
    }

    const [user] = await db.select().from(users).where(eq(users.id, req.user.userId)).limit(1);
    
    if (!user || !user.isAdmin) {
      return res.status(403).json({
        error: 'Admin access required',
        code: 'NOT_ADMIN',
      });
    }

    const userRole = user.adminRole || 'viewer';
    
    const roleHierarchy: Record<string, number> = {
      'super_admin': 4,
      'admin': 3,
      'moderator': 2,
      'viewer': 1,
    };

    const userRoleLevel = roleHierarchy[userRole] || 0;
    const hasPermission = allowedRoles.some(role => 
      userRoleLevel >= (roleHierarchy[role] || 0)
    );

    if (!hasPermission) {
      AuditService.logSync({
        userId: req.user.userId,
        action: 'ADMIN_ACTION',
        details: { 
          denied: true, 
          requiredRoles: allowedRoles, 
          userRole,
          path: req.path 
        },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        severity: 'warning',
      });

      return res.status(403).json({
        error: 'Insufficient permissions',
        code: 'INSUFFICIENT_ROLE',
        requiredRoles: allowedRoles,
      });
    }

    next();
  };
}

export function csrfProtection(req: Request, res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  // Skip CSRF for scan endpoints (they use image data and are low-risk)
  // Note: req.path is relative to the mount point, so /api/scan becomes /scan
  if (req.path.startsWith('/scan') || req.path.startsWith('/api/scan')) {
    return next();
  }

  // Skip CSRF for profile setup (protected by authentication)
  if (req.path === '/profile/setup' || req.path === '/api/profile/setup') {
    return next();
  }

  // Skip CSRF for profile analytics tracking (view/share events - public metrics)
  const profileTrackingPattern = /^\/?(api\/)?profile\/\d+\/(view|share)$/;
  if (profileTrackingPattern.test(req.path)) {
    return next();
  }

  // Skip CSRF for live-shopping endpoints (protected by isAuthenticated middleware)
  if (req.path.startsWith('/live-shopping') || req.path.startsWith('/api/live-shopping')) {
    return next();
  }

  // Skip CSRF for live-streams endpoints (protected by isAuthenticated middleware)
  if (req.path.startsWith('/live-streams') || req.path.startsWith('/api/live-streams')) {
    return next();
  }

  // Skip CSRF for community endpoints (protected by isAuthenticated middleware)
  if (req.path.startsWith('/community') || req.path.startsWith('/api/community')) {
    return next();
  }

  // Skip CSRF for session-based auth (Replit OIDC) - session cookie with sameSite provides CSRF protection
  if (req.isAuthenticated && req.isAuthenticated() && req.user) {
    return next();
  }

  const csrfToken = req.headers['x-csrf-token'] || req.body?._csrf;
  const sessionCsrf = req.cookies?.csrfToken;

  if (!csrfToken || csrfToken !== sessionCsrf) {
    AuditService.logSync({
      userId: req.user?.userId,
      action: 'SUSPICIOUS_ACTIVITY',
      details: { type: 'CSRF_MISMATCH', path: req.path },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      severity: 'warning',
    });

    return res.status(403).json({
      error: 'Invalid CSRF token',
      code: 'CSRF_INVALID',
    });
  }

  next();
}

export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function bruteForceCheck(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || 'unknown';
  const identifier = req.body?.username || req.body?.email || ip;

  const accountStatus = BruteForceService.isAccountLocked(identifier);
  if (accountStatus.locked) {
    return res.status(429).json({
      error: 'Account temporarily locked',
      code: 'ACCOUNT_LOCKED',
      remainingTime: accountStatus.remainingTime,
    });
  }

  const ipStatus = BruteForceService.isIPBlocked(ip);
  if (ipStatus.blocked) {
    return res.status(429).json({
      error: 'Too many requests from this IP',
      code: 'IP_BLOCKED',
      remainingTime: ipStatus.remainingTime,
    });
  }

  next();
}
