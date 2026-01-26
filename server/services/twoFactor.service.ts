import QRCode from 'qrcode';
import crypto from 'crypto';
import { db } from '../db';
import { users } from '@shared/schema';
import { eq } from 'drizzle-orm';

const APP_NAME = 'Tequila High Club';

interface TwoFactorSetup {
  secret: string;
  qrCodeDataUrl: string;
  backupCodes: string[];
}

function generateSecret(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let secret = '';
  for (let i = 0; i < 32; i++) {
    secret += chars[Math.floor(Math.random() * chars.length)];
  }
  return secret;
}

function generateTOTP(secret: string): string {
  const time = Math.floor(Date.now() / 30000);
  const key = Buffer.from(base32Decode(secret));
  const msg = Buffer.alloc(8);
  msg.writeBigInt64BE(BigInt(time));
  
  const hmac = crypto.createHmac('sha1', key);
  hmac.update(msg);
  const hash = hmac.digest();
  
  const offset = hash[hash.length - 1] & 0xf;
  const binary = ((hash[offset] & 0x7f) << 24)
    | ((hash[offset + 1] & 0xff) << 16)
    | ((hash[offset + 2] & 0xff) << 8)
    | (hash[offset + 3] & 0xff);
  
  return (binary % 1000000).toString().padStart(6, '0');
}

function base32Decode(str: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const char of str.toUpperCase()) {
    const val = alphabet.indexOf(char);
    if (val >= 0) bits += val.toString(2).padStart(5, '0');
  }
  const bytes = new Uint8Array(Math.floor(bits.length / 8));
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  }
  return bytes;
}

function verifyTOTP(secret: string, token: string, window: number = 1): boolean {
  const time = Math.floor(Date.now() / 30000);
  
  for (let i = -window; i <= window; i++) {
    const testTime = time + i;
    const key = Buffer.from(base32Decode(secret));
    const msg = Buffer.alloc(8);
    msg.writeBigInt64BE(BigInt(testTime));
    
    const hmac = crypto.createHmac('sha1', key);
    hmac.update(msg);
    const hash = hmac.digest();
    
    const offset = hash[hash.length - 1] & 0xf;
    const binary = ((hash[offset] & 0x7f) << 24)
      | ((hash[offset + 1] & 0xff) << 16)
      | ((hash[offset + 2] & 0xff) << 8)
      | (hash[offset + 3] & 0xff);
    
    const expected = (binary % 1000000).toString().padStart(6, '0');
    if (expected === token) return true;
  }
  
  return false;
}

export class TwoFactorService {
  static generateBackupCodes(count: number = 10): string[] {
    const codes: string[] = [];
    for (let i = 0; i < count; i++) {
      const code = Math.random().toString(36).substring(2, 8).toUpperCase();
      codes.push(code);
    }
    return codes;
  }

  static async generateSetup(userId: number, username: string): Promise<TwoFactorSetup> {
    const secret = generateSecret();
    const backupCodes = this.generateBackupCodes();
    
    const otpAuthUrl = `otpauth://totp/${encodeURIComponent(APP_NAME)}:${encodeURIComponent(username)}?secret=${secret}&issuer=${encodeURIComponent(APP_NAME)}&algorithm=SHA1&digits=6&period=30`;
    const qrCodeDataUrl = await QRCode.toDataURL(otpAuthUrl);

    return {
      secret,
      qrCodeDataUrl,
      backupCodes,
    };
  }

  static verifyToken(secret: string, token: string): boolean {
    try {
      return verifyTOTP(secret, token);
    } catch {
      return false;
    }
  }

  static async enable2FA(userId: number, secret: string, backupCodes: string[], token: string): Promise<boolean> {
    if (!this.verifyToken(secret, token)) {
      return false;
    }

    await db.update(users).set({
      twoFactorSecret: secret,
      twoFactorEnabled: true,
      backupCodes: backupCodes,
    }).where(eq(users.id, userId));

    return true;
  }

  static async disable2FA(userId: number, token: string): Promise<boolean> {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    
    if (!user || !user.twoFactorSecret) {
      return false;
    }

    if (!this.verifyToken(user.twoFactorSecret, token)) {
      return false;
    }

    await db.update(users).set({
      twoFactorSecret: null,
      twoFactorEnabled: false,
      backupCodes: null,
    }).where(eq(users.id, userId));

    return true;
  }

  static async verify2FA(userId: number, token: string): Promise<boolean> {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    
    if (!user || !user.twoFactorSecret) {
      return false;
    }

    if (this.verifyToken(user.twoFactorSecret, token)) {
      return true;
    }

    if (user.backupCodes && user.backupCodes.includes(token.toUpperCase())) {
      const newBackupCodes = user.backupCodes.filter((code: string) => code !== token.toUpperCase());
      await db.update(users).set({ backupCodes: newBackupCodes }).where(eq(users.id, userId));
      return true;
    }

    return false;
  }

  static async is2FAEnabled(userId: number): Promise<boolean> {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    return user?.twoFactorEnabled || false;
  }
}
