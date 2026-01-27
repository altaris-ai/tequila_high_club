import crypto from 'crypto';
import zxcvbn from 'zxcvbn';
import validator from 'validator';
import { JSDOM } from 'jsdom';
import DOMPurify from 'dompurify';
import { db } from '../db';
import { users, refreshTokens } from '@shared/schema';
import { eq, and, desc, gte, isNull, sql } from 'drizzle-orm';

const window = new JSDOM('').window;
const purify = DOMPurify(window as unknown as Window);

const COMMON_PASSWORDS = new Set([
  'password', '123456', '12345678', 'qwerty', 'abc123', 'monkey', '1234567',
  'letmein', 'trustno1', 'dragon', 'baseball', 'iloveyou', 'master', 'sunshine',
  'ashley', 'football', 'shadow', 'passw0rd', 'password1', 'welcome', 'welcome1',
]);

export class SecurityService {
  private static jwtSecret: string | null = null;
  private static jwtRefreshSecret: string | null = null;

  static getJwtSecret(): string {
    if (process.env.JWT_SECRET && process.env.JWT_SECRET !== 'thc-secure-jwt-secret-change-in-production') {
      return process.env.JWT_SECRET;
    }
    
    if (!this.jwtSecret) {
      this.jwtSecret = crypto.randomBytes(64).toString('hex');
      console.warn('⚠️ JWT_SECRET not set - using auto-generated secret (tokens will invalidate on restart)');
    }
    return this.jwtSecret;
  }

  static getJwtRefreshSecret(): string {
    if (process.env.JWT_REFRESH_SECRET && process.env.JWT_REFRESH_SECRET !== 'thc-refresh-secret-change-in-production') {
      return process.env.JWT_REFRESH_SECRET;
    }
    
    if (!this.jwtRefreshSecret) {
      this.jwtRefreshSecret = crypto.randomBytes(64).toString('hex');
      console.warn('⚠️ JWT_REFRESH_SECRET not set - using auto-generated secret');
    }
    return this.jwtRefreshSecret;
  }

  static validatePasswordStrength(password: string, username?: string): {
    valid: boolean;
    score: number;
    feedback: string[];
    requirements: { met: boolean; message: string }[];
  } {
    const requirements: { met: boolean; message: string }[] = [];
    const feedback: string[] = [];

    requirements.push({
      met: password.length >= 12,
      message: 'At least 12 characters',
    });

    requirements.push({
      met: /[a-z]/.test(password),
      message: 'At least one lowercase letter',
    });

    requirements.push({
      met: /[A-Z]/.test(password),
      message: 'At least one uppercase letter',
    });

    requirements.push({
      met: /\d/.test(password),
      message: 'At least one number',
    });

    requirements.push({
      met: /[!@#$%^&*(),.?":{}|<>]/.test(password),
      message: 'At least one special character',
    });

    if (username && password.toLowerCase().includes(username.toLowerCase())) {
      requirements.push({
        met: false,
        message: 'Password must not contain username',
      });
    }

    if (COMMON_PASSWORDS.has(password.toLowerCase())) {
      requirements.push({
        met: false,
        message: 'Password is too common',
      });
      feedback.push('This password appears in common password lists');
    }

    const result = zxcvbn(password, username ? [username] : []);
    
    if (result.score < 3) {
      if (result.feedback.warning) {
        feedback.push(result.feedback.warning);
      }
      feedback.push(...result.feedback.suggestions);
    }

    const allMet = requirements.every(r => r.met);
    const strongEnough = result.score >= 3;

    return {
      valid: allMet && strongEnough,
      score: result.score,
      feedback,
      requirements,
    };
  }

  static async checkPasswordHistory(userId: number, newPasswordHash: string): Promise<boolean> {
    return true;
  }

  static sanitizeInput(input: string): string {
    if (typeof input !== 'string') return input;
    
    let sanitized = purify.sanitize(input, {
      ALLOWED_TAGS: [],
      ALLOWED_ATTR: [],
    });

    sanitized = validator.escape(sanitized);

    sanitized = sanitized
      .replace(/\0/g, '')
      .replace(/\x1a/g, '');

    return sanitized;
  }

  static validateEmail(email: string): boolean {
    return validator.isEmail(email, {
      allow_display_name: false,
      require_display_name: false,
      allow_utf8_local_part: false,
      require_tld: true,
      allow_ip_domain: false,
    });
  }

  static validateUsername(username: string): { valid: boolean; message?: string } {
    if (username.length < 3 || username.length > 30) {
      return { valid: false, message: 'Username must be 3-30 characters' };
    }

    if (!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(username)) {
      return { valid: false, message: 'Username must start with a letter and contain only letters, numbers, underscores, and hyphens' };
    }

    const reserved = ['admin', 'root', 'system', 'api', 'www', 'mail', 'support', 'help'];
    if (reserved.includes(username.toLowerCase())) {
      return { valid: false, message: 'This username is reserved' };
    }

    return { valid: true };
  }

  static generateSecureToken(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  static generatePasswordResetToken(): { token: string; hash: string; expiresAt: Date } {
    const token = this.generateSecureToken(32);
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    return { token, hash, expiresAt };
  }

  static hashResetToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  static detectLoginAnomaly(
    userId: number,
    currentIp: string,
    currentUserAgent: string,
    previousLogins: { ipAddress: string; deviceInfo: string; createdAt: Date }[]
  ): { suspicious: boolean; reason?: string; riskScore: number } {
    if (previousLogins.length === 0) {
      return { suspicious: false, riskScore: 0 };
    }

    let riskScore = 0;
    const reasons: string[] = [];

    const knownIps = new Set(previousLogins.map(l => l.ipAddress));
    if (!knownIps.has(currentIp)) {
      riskScore += 30;
      reasons.push('New IP address');
    }

    const knownDevices = new Set(previousLogins.map(l => l.deviceInfo?.split('/')[0]));
    const currentDevice = currentUserAgent?.split('/')[0];
    if (!knownDevices.has(currentDevice)) {
      riskScore += 20;
      reasons.push('New device');
    }

    const recentLogins = previousLogins.filter(
      l => l.createdAt > new Date(Date.now() - 60 * 60 * 1000)
    );
    if (recentLogins.length > 10) {
      riskScore += 40;
      reasons.push('Unusual login frequency');
    }

    return {
      suspicious: riskScore >= 50,
      reason: reasons.join(', '),
      riskScore,
    };
  }

  static async getRecentUserLogins(userId: number, limit: number = 10): Promise<any[]> {
    const logins = await db.select()
      .from(refreshTokens)
      .where(eq(refreshTokens.userId, userId))
      .orderBy(desc(refreshTokens.createdAt))
      .limit(limit);

    return logins.map(l => ({
      ipAddress: l.ipAddress,
      deviceInfo: l.deviceInfo,
      createdAt: l.createdAt,
    }));
  }

  static async getUserActiveSessions(userId: number): Promise<any[]> {
    const sessions = await db.select()
      .from(refreshTokens)
      .where(and(
        eq(refreshTokens.userId, userId),
        isNull(refreshTokens.revokedAt),
        gte(refreshTokens.expiresAt, new Date())
      ))
      .orderBy(desc(refreshTokens.createdAt));

    return sessions.map(s => ({
      id: s.id,
      deviceInfo: s.deviceInfo,
      ipAddress: s.ipAddress,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
    }));
  }

  static async revokeSession(userId: number, sessionId: number): Promise<boolean> {
    const result = await db.update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(
        eq(refreshTokens.id, sessionId),
        eq(refreshTokens.userId, userId)
      ));

    return true;
  }

  static async revokeAllOtherSessions(userId: number, currentTokenHash: string): Promise<number> {
    const result = await db.update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(
        eq(refreshTokens.userId, userId),
        isNull(refreshTokens.revokedAt),
        sql`token_hash != ${currentTokenHash}`
      ));

    return 0;
  }

  static generateHmacSignature(payload: string, secret: string): string {
    return crypto.createHmac('sha256', secret).update(payload).digest('hex');
  }

  static verifyHmacSignature(payload: string, signature: string, secret: string): boolean {
    const expectedSignature = this.generateHmacSignature(payload, secret);
    return crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    );
  }

  static encryptSensitiveData(data: string, key?: string): string {
    const encryptionKey = key || process.env.ENCRYPTION_KEY || this.getJwtSecret().slice(0, 32);
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(encryptionKey, 'utf8').slice(0, 32), iv);
    
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
  }

  static decryptSensitiveData(encryptedData: string, key?: string): string | null {
    try {
      const encryptionKey = key || process.env.ENCRYPTION_KEY || this.getJwtSecret().slice(0, 32);
      const [ivHex, authTagHex, encrypted] = encryptedData.split(':');
      
      const iv = Buffer.from(ivHex, 'hex');
      const authTag = Buffer.from(authTagHex, 'hex');
      const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(encryptionKey, 'utf8').slice(0, 32), iv);
      decipher.setAuthTag(authTag);
      
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch {
      return null;
    }
  }
}
