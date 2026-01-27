import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { db } from '../db';
import { users, refreshTokens } from '@shared/schema';
import { eq, and, isNull, gt } from 'drizzle-orm';
import { SecurityService } from './security.service';
import { AuditService } from './audit.service';

const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';

interface TokenPayload {
  userId: number;
  username: string;
  role?: string;
  subscriptionTier?: string;
}

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export class AuthService {
  static async hashPassword(password: string): Promise<string> {
    return argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
    });
  }

  static async verifyPassword(hash: string, password: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, password);
    } catch {
      return false;
    }
  }

  static generateAccessToken(payload: TokenPayload): string {
    return jwt.sign(payload, SecurityService.getJwtSecret(), {
      expiresIn: ACCESS_TOKEN_EXPIRY,
      issuer: 'tequila-high-club',
      audience: 'thc-web-app',
    });
  }

  static generateRefreshToken(payload: TokenPayload): string {
    return jwt.sign({ userId: payload.userId }, SecurityService.getJwtRefreshSecret(), {
      expiresIn: REFRESH_TOKEN_EXPIRY,
      issuer: 'tequila-high-club',
    });
  }

  static generateTokens(payload: TokenPayload): AuthTokens {
    return {
      accessToken: this.generateAccessToken(payload),
      refreshToken: this.generateRefreshToken(payload),
      expiresIn: 900,
    };
  }

  static verifyAccessToken(token: string): TokenPayload | null {
    try {
      return jwt.verify(token, SecurityService.getJwtSecret(), {
        issuer: 'tequila-high-club',
        audience: 'thc-web-app',
      }) as TokenPayload;
    } catch {
      return null;
    }
  }

  static verifyRefreshToken(token: string): { userId: number } | null {
    try {
      return jwt.verify(token, SecurityService.getJwtRefreshSecret(), {
        issuer: 'tequila-high-club',
      }) as { userId: number };
    } catch {
      return null;
    }
  }

  static async register(username: string, password: string, email?: string): Promise<{ user: any; tokens: AuthTokens }> {
    const usernameValidation = SecurityService.validateUsername(username);
    if (!usernameValidation.valid) {
      throw new Error(usernameValidation.message || 'Invalid username');
    }

    const existingUser = await db.select().from(users).where(eq(users.username, username)).limit(1);
    if (existingUser.length > 0) {
      throw new Error('Username already exists');
    }

    if (email) {
      if (!SecurityService.validateEmail(email)) {
        throw new Error('Invalid email format');
      }
      const existingEmail = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (existingEmail.length > 0) {
        throw new Error('Email already registered');
      }
    }

    const passwordValidation = SecurityService.validatePasswordStrength(password, username);
    if (!passwordValidation.valid) {
      const failedReqs = passwordValidation.requirements.filter(r => !r.met).map(r => r.message);
      const allFeedback = [...failedReqs, ...passwordValidation.feedback];
      throw new Error(`Password too weak: ${allFeedback[0] || 'Increase password strength'}`);
    }

    const hashedPassword = await this.hashPassword(password);

    const [newUser] = await db.insert(users).values({
      username,
      password: hashedPassword,
      email: email || null,
    }).returning();

    const tokens = this.generateTokens({
      userId: newUser.id,
      username: newUser.username,
      subscriptionTier: newUser.subscriptionTier,
    });

    const { password: _, ...userWithoutPassword } = newUser;
    return { user: userWithoutPassword, tokens };
  }

  static async login(username: string, password: string): Promise<{ user: any; tokens: AuthTokens } | null> {
    const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1);
    
    if (!user) {
      return null;
    }

    const isValid = await this.verifyPassword(user.password, password);
    if (!isValid) {
      return null;
    }

    const tokens = this.generateTokens({
      userId: user.id,
      username: user.username,
      subscriptionTier: user.subscriptionTier,
    });

    const { password: _, ...userWithoutPassword } = user;
    return { user: userWithoutPassword, tokens };
  }

  static hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  static async storeRefreshToken(userId: number, refreshToken: string, deviceInfo?: string, ipAddress?: string): Promise<void> {
    const tokenHash = this.hashToken(refreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    
    await db.insert(refreshTokens).values({
      userId,
      tokenHash,
      deviceInfo: deviceInfo || null,
      ipAddress: ipAddress || null,
      expiresAt,
    });
  }

  static async validateStoredRefreshToken(refreshToken: string): Promise<{ userId: number } | null> {
    const tokenHash = this.hashToken(refreshToken);
    
    const [storedToken] = await db.select()
      .from(refreshTokens)
      .where(and(
        eq(refreshTokens.tokenHash, tokenHash),
        isNull(refreshTokens.revokedAt),
        gt(refreshTokens.expiresAt, new Date())
      ))
      .limit(1);
    
    if (!storedToken) {
      return null;
    }
    
    return { userId: storedToken.userId };
  }

  static async revokeRefreshToken(refreshToken: string): Promise<boolean> {
    const tokenHash = this.hashToken(refreshToken);
    
    const result = await db.update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.tokenHash, tokenHash));
    
    return true;
  }

  static async revokeAllUserTokens(userId: number): Promise<void> {
    await db.update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(
        eq(refreshTokens.userId, userId),
        isNull(refreshTokens.revokedAt)
      ));
  }

  static async refreshTokens(refreshToken: string, deviceInfo?: string, ipAddress?: string): Promise<AuthTokens | null> {
    const jwtPayload = this.verifyRefreshToken(refreshToken);
    if (!jwtPayload) {
      return null;
    }

    const storedValid = await this.validateStoredRefreshToken(refreshToken);
    if (!storedValid) {
      return null;
    }

    await this.revokeRefreshToken(refreshToken);

    const [user] = await db.select().from(users).where(eq(users.id, jwtPayload.userId)).limit(1);
    if (!user) {
      return null;
    }

    const newTokens = this.generateTokens({
      userId: user.id,
      username: user.username,
      subscriptionTier: user.subscriptionTier,
    });

    await this.storeRefreshToken(user.id, newTokens.refreshToken, deviceInfo, ipAddress);

    return newTokens;
  }

  static async changePassword(userId: number, currentPassword: string, newPassword: string): Promise<boolean> {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    
    if (!user) {
      return false;
    }

    const isValid = await this.verifyPassword(user.password, currentPassword);
    if (!isValid) {
      return false;
    }

    if (newPassword.length < 8) {
      throw new Error('Password must be at least 8 characters');
    }

    const hashedPassword = await this.hashPassword(newPassword);
    await db.update(users).set({ password: hashedPassword }).where(eq(users.id, userId));
    
    return true;
  }
}
