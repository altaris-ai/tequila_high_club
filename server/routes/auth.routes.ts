import { Router, Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { TwoFactorService } from '../services/twoFactor.service';
import { BruteForceService } from '../services/bruteForce.service';
import { AuditService } from '../services/audit.service';
import { SecurityService } from '../services/security.service';
import { AlertService } from '../services/alert.service';
import { authMiddleware, bruteForceCheck, generateCsrfToken } from '../middleware/auth.middleware';
import { db } from '../db';
import { users } from '@shared/schema';
import { eq } from 'drizzle-orm';

const router = Router();

router.post('/register', async (req: Request, res: Response) => {
  try {
    const { username, password, email } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        error: 'Username and password are required',
        code: 'MISSING_FIELDS',
      });
    }

    const result = await AuthService.register(username, password, email);

    AuditService.logSync({
      userId: result.user.id,
      action: 'REGISTER',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    await AuthService.storeRefreshToken(
      result.user.id, 
      result.tokens.refreshToken,
      req.headers['user-agent'],
      req.ip
    );

    const csrfToken = generateCsrfToken();

    res.cookie('accessToken', result.tokens.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000,
    });

    res.cookie('refreshToken', result.tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.cookie('csrfToken', csrfToken, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });

    res.json({
      user: result.user,
      csrfToken,
      expiresIn: result.tokens.expiresIn,
    });
  } catch (error: any) {
    res.status(400).json({
      error: error.message || 'Registration failed',
      code: 'REGISTRATION_FAILED',
    });
  }
});

router.post('/login', bruteForceCheck, async (req: Request, res: Response) => {
  try {
    const { username, password, totpCode } = req.body;
    const ip = req.ip || 'unknown';

    if (!username || !password) {
      return res.status(400).json({
        error: 'Username and password are required',
        code: 'MISSING_FIELDS',
      });
    }

    const result = await AuthService.login(username, password);

    if (!result) {
      const lockResult = BruteForceService.recordFailedAttempt(username, ip);

      AuditService.logSync({
        action: 'LOGIN_FAILED',
        details: { username, attemptsRemaining: lockResult.attemptsRemaining },
        ipAddress: ip,
        userAgent: req.headers['user-agent'],
      });

      await AlertService.onBruteForceDetected(undefined, ip, 5 - lockResult.attemptsRemaining);

      if (lockResult.accountLocked) {
        await AlertService.onAccountLockout(undefined, username, ip);
        
        AuditService.logSync({
          action: 'ACCOUNT_LOCKED',
          details: { username },
          ipAddress: ip,
          userAgent: req.headers['user-agent'],
          severity: 'critical',
        });
      }

      return res.status(401).json({
        error: 'Invalid credentials',
        code: 'INVALID_CREDENTIALS',
        attemptsRemaining: lockResult.attemptsRemaining,
      });
    }

    const is2FAEnabled = await TwoFactorService.is2FAEnabled(result.user.id);
    
    if (is2FAEnabled) {
      if (!totpCode) {
        return res.status(200).json({
          requires2FA: true,
          userId: result.user.id,
          message: 'Please provide your 2FA code',
        });
      }

      const isValid = await TwoFactorService.verify2FA(result.user.id, totpCode);
      if (!isValid) {
        AuditService.logSync({
          userId: result.user.id,
          action: '2FA_FAILED',
          ipAddress: ip,
          userAgent: req.headers['user-agent'],
        });

        return res.status(401).json({
          error: 'Invalid 2FA code',
          code: 'INVALID_2FA',
        });
      }

      AuditService.logSync({
        userId: result.user.id,
        action: '2FA_VERIFIED',
        ipAddress: ip,
        userAgent: req.headers['user-agent'],
      });
    }

    BruteForceService.recordSuccessfulLogin(username, ip);

    const previousLogins = await SecurityService.getRecentUserLogins(result.user.id, 20);
    const anomaly = SecurityService.detectLoginAnomaly(
      result.user.id,
      ip,
      req.headers['user-agent'] || '',
      previousLogins
    );

    if (anomaly.suspicious) {
      await AlertService.onSuspiciousLogin(result.user.id, ip, anomaly.reason || 'Unknown', anomaly.riskScore);
    }

    if (!previousLogins.some(l => l.deviceInfo?.includes(req.headers['user-agent']?.split('/')[0] || ''))) {
      await AlertService.onNewDevice(result.user.id, ip, req.headers['user-agent'] || 'Unknown');
    }

    await AuthService.storeRefreshToken(
      result.user.id,
      result.tokens.refreshToken,
      req.headers['user-agent'],
      ip
    );

    AuditService.logSync({
      userId: result.user.id,
      action: 'LOGIN_SUCCESS',
      ipAddress: ip,
      userAgent: req.headers['user-agent'],
      details: anomaly.suspicious ? { anomalyDetected: true, riskScore: anomaly.riskScore } : undefined,
    });

    const csrfToken = generateCsrfToken();

    res.cookie('accessToken', result.tokens.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000,
    });

    res.cookie('refreshToken', result.tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.cookie('csrfToken', csrfToken, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });

    res.json({
      user: result.user,
      csrfToken,
      expiresIn: result.tokens.expiresIn,
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Login failed',
      code: 'LOGIN_ERROR',
    });
  }
});

router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        error: 'Refresh token required',
        code: 'NO_REFRESH_TOKEN',
      });
    }

    const tokens = await AuthService.refreshTokens(refreshToken);

    if (!tokens) {
      return res.status(401).json({
        error: 'Invalid refresh token',
        code: 'INVALID_REFRESH_TOKEN',
      });
    }

    res.cookie('accessToken', tokens.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000,
    });

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      expiresIn: tokens.expiresIn,
    });
  } catch (error) {
    res.status(500).json({
      error: 'Token refresh failed',
      code: 'REFRESH_ERROR',
    });
  }
});

router.post('/logout', authMiddleware, async (req: Request, res: Response) => {
  const refreshToken = req.cookies?.refreshToken;
  
  if (refreshToken) {
    await AuthService.revokeRefreshToken(refreshToken);
  }

  AuditService.logSync({
    userId: req.user?.userId,
    action: 'LOGOUT',
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });

  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
  res.clearCookie('csrfToken');

  res.json({ message: 'Logged out successfully' });
});

router.post('/change-password', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user!.userId;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        error: 'Current and new password required',
        code: 'MISSING_FIELDS',
      });
    }

    const success = await AuthService.changePassword(userId, currentPassword, newPassword);

    if (!success) {
      return res.status(400).json({
        error: 'Current password is incorrect',
        code: 'INVALID_CURRENT_PASSWORD',
      });
    }

    AuditService.logSync({
      userId,
      action: 'PASSWORD_CHANGE',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');

    res.json({
      message: 'Password changed successfully. Please log in again.',
    });
  } catch (error: any) {
    res.status(400).json({
      error: error.message || 'Password change failed',
      code: 'PASSWORD_CHANGE_FAILED',
    });
  }
});

router.get('/2fa/setup', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const username = req.user!.username;

    const is2FAEnabled = await TwoFactorService.is2FAEnabled(userId);
    if (is2FAEnabled) {
      return res.status(400).json({
        error: '2FA is already enabled',
        code: '2FA_ALREADY_ENABLED',
      });
    }

    const setup = await TwoFactorService.generateSetup(userId, username);

    res.json({
      qrCode: setup.qrCodeDataUrl,
      secret: setup.secret,
      backupCodes: setup.backupCodes,
    });
  } catch (error) {
    res.status(500).json({
      error: '2FA setup failed',
      code: '2FA_SETUP_ERROR',
    });
  }
});

router.post('/2fa/enable', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { secret, backupCodes, token } = req.body;
    const userId = req.user!.userId;

    if (!secret || !backupCodes || !token) {
      return res.status(400).json({
        error: 'Secret, backup codes, and verification token required',
        code: 'MISSING_FIELDS',
      });
    }

    const success = await TwoFactorService.enable2FA(userId, secret, backupCodes, token);

    if (!success) {
      return res.status(400).json({
        error: 'Invalid verification code',
        code: 'INVALID_TOKEN',
      });
    }

    AuditService.logSync({
      userId,
      action: '2FA_ENABLED',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.json({
      message: '2FA enabled successfully',
    });
  } catch (error) {
    res.status(500).json({
      error: '2FA enable failed',
      code: '2FA_ENABLE_ERROR',
    });
  }
});

router.post('/2fa/disable', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { token } = req.body;
    const userId = req.user!.userId;

    if (!token) {
      return res.status(400).json({
        error: 'Verification token required',
        code: 'MISSING_TOKEN',
      });
    }

    const success = await TwoFactorService.disable2FA(userId, token);

    if (!success) {
      return res.status(400).json({
        error: 'Invalid verification code',
        code: 'INVALID_TOKEN',
      });
    }

    AuditService.logSync({
      userId,
      action: '2FA_DISABLED',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      severity: 'warning',
    });

    res.json({
      message: '2FA disabled successfully',
    });
  } catch (error) {
    res.status(500).json({
      error: '2FA disable failed',
      code: '2FA_DISABLE_ERROR',
    });
  }
});

router.get('/me', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;

    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND',
      });
    }

    const { password, twoFactorSecret, backupCodes, ...safeUser } = user;

    res.json({
      user: {
        ...safeUser,
        twoFactorEnabled: user.twoFactorEnabled,
      },
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch user',
      code: 'FETCH_ERROR',
    });
  }
});

router.get('/sessions', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const sessions = await SecurityService.getUserActiveSessions(userId);

    res.json({ sessions });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch sessions',
      code: 'SESSIONS_FETCH_ERROR',
    });
  }
});

router.delete('/sessions/:sessionId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const sessionId = parseInt(req.params.sessionId);

    if (isNaN(sessionId)) {
      return res.status(400).json({
        error: 'Invalid session ID',
        code: 'INVALID_SESSION_ID',
      });
    }

    await SecurityService.revokeSession(userId, sessionId);

    AuditService.logSync({
      userId,
      action: 'SESSION_REVOKED',
      details: { sessionId },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.json({ message: 'Session revoked successfully' });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to revoke session',
      code: 'SESSION_REVOKE_ERROR',
    });
  }
});

router.post('/sessions/revoke-all', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const currentRefreshToken = req.cookies?.refreshToken;
    
    if (currentRefreshToken) {
      const currentHash = AuthService.hashToken(currentRefreshToken);
      await SecurityService.revokeAllOtherSessions(userId, currentHash);
    } else {
      await AuthService.revokeAllUserTokens(userId);
    }

    AuditService.logSync({
      userId,
      action: 'ALL_SESSIONS_REVOKED',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.json({ message: 'All other sessions revoked successfully' });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to revoke sessions',
      code: 'SESSIONS_REVOKE_ERROR',
    });
  }
});

router.get('/login-history', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
    
    const logins = await SecurityService.getRecentUserLogins(userId, limit);

    res.json({ logins });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch login history',
      code: 'LOGIN_HISTORY_ERROR',
    });
  }
});

router.post('/validate-password', async (req: Request, res: Response) => {
  try {
    const { password, username } = req.body;

    if (!password) {
      return res.status(400).json({
        error: 'Password required',
        code: 'MISSING_PASSWORD',
      });
    }

    const validation = SecurityService.validatePasswordStrength(password, username);

    res.json(validation);
  } catch (error) {
    res.status(500).json({
      error: 'Password validation failed',
      code: 'VALIDATION_ERROR',
    });
  }
});

router.get('/security-status', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;

    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND',
      });
    }

    const activeSessions = await SecurityService.getUserActiveSessions(userId);
    const recentLogins = await SecurityService.getRecentUserLogins(userId, 5);

    res.json({
      twoFactorEnabled: user.twoFactorEnabled,
      lastPasswordChange: user.lastPasswordChange,
      activeSessions: activeSessions.length,
      recentLogins,
      securityScore: calculateSecurityScore(user, activeSessions.length),
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch security status',
      code: 'SECURITY_STATUS_ERROR',
    });
  }
});

function calculateSecurityScore(user: any, activeSessionCount: number): number {
  let score = 40;

  if (user.twoFactorEnabled) score += 30;
  if (user.lastPasswordChange && new Date(user.lastPasswordChange) > new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)) {
    score += 15;
  }
  if (activeSessionCount <= 3) score += 10;
  if (user.email) score += 5;

  return Math.min(score, 100);
}

export { router as authRoutes };
