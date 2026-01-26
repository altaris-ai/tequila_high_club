interface LoginAttempt {
  count: number;
  firstAttempt: number;
  lockedUntil?: number;
}

const loginAttempts = new Map<string, LoginAttempt>();

const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000;
const ATTEMPT_WINDOW = 15 * 60 * 1000;

const IP_MAX_ATTEMPTS = 20;
const IP_LOCKOUT_DURATION = 30 * 60 * 1000;

const ipAttempts = new Map<string, LoginAttempt>();

export class BruteForceService {
  static isAccountLocked(identifier: string): { locked: boolean; remainingTime?: number } {
    const attempt = loginAttempts.get(identifier);
    
    if (!attempt) {
      return { locked: false };
    }

    if (attempt.lockedUntil && Date.now() < attempt.lockedUntil) {
      return { 
        locked: true, 
        remainingTime: Math.ceil((attempt.lockedUntil - Date.now()) / 1000)
      };
    }

    if (attempt.lockedUntil && Date.now() >= attempt.lockedUntil) {
      loginAttempts.delete(identifier);
      return { locked: false };
    }

    return { locked: false };
  }

  static isIPBlocked(ip: string): { blocked: boolean; remainingTime?: number } {
    const attempt = ipAttempts.get(ip);
    
    if (!attempt) {
      return { blocked: false };
    }

    if (attempt.lockedUntil && Date.now() < attempt.lockedUntil) {
      return { 
        blocked: true, 
        remainingTime: Math.ceil((attempt.lockedUntil - Date.now()) / 1000)
      };
    }

    if (attempt.lockedUntil && Date.now() >= attempt.lockedUntil) {
      ipAttempts.delete(ip);
      return { blocked: false };
    }

    return { blocked: false };
  }

  static recordFailedAttempt(identifier: string, ip: string): { 
    accountLocked: boolean; 
    ipBlocked: boolean;
    attemptsRemaining: number;
  } {
    const now = Date.now();

    let attempt = loginAttempts.get(identifier);
    if (!attempt || (now - attempt.firstAttempt) > ATTEMPT_WINDOW) {
      attempt = { count: 0, firstAttempt: now };
    }

    attempt.count++;

    let accountLocked = false;
    if (attempt.count >= MAX_ATTEMPTS) {
      attempt.lockedUntil = now + LOCKOUT_DURATION;
      accountLocked = true;
    }

    loginAttempts.set(identifier, attempt);

    let ipAttempt = ipAttempts.get(ip);
    if (!ipAttempt || (now - ipAttempt.firstAttempt) > ATTEMPT_WINDOW) {
      ipAttempt = { count: 0, firstAttempt: now };
    }

    ipAttempt.count++;

    let ipBlocked = false;
    if (ipAttempt.count >= IP_MAX_ATTEMPTS) {
      ipAttempt.lockedUntil = now + IP_LOCKOUT_DURATION;
      ipBlocked = true;
    }

    ipAttempts.set(ip, ipAttempt);

    return {
      accountLocked,
      ipBlocked,
      attemptsRemaining: Math.max(0, MAX_ATTEMPTS - attempt.count),
    };
  }

  static recordSuccessfulLogin(identifier: string, ip: string): void {
    loginAttempts.delete(identifier);
  }

  static getFailedAttemptCount(identifier: string): number {
    const attempt = loginAttempts.get(identifier);
    return attempt?.count || 0;
  }

  static cleanup(): void {
    const now = Date.now();
    
    for (const [key, attempt] of loginAttempts.entries()) {
      if (attempt.lockedUntil && now >= attempt.lockedUntil) {
        loginAttempts.delete(key);
      } else if ((now - attempt.firstAttempt) > ATTEMPT_WINDOW && !attempt.lockedUntil) {
        loginAttempts.delete(key);
      }
    }

    for (const [key, attempt] of ipAttempts.entries()) {
      if (attempt.lockedUntil && now >= attempt.lockedUntil) {
        ipAttempts.delete(key);
      } else if ((now - attempt.firstAttempt) > ATTEMPT_WINDOW && !attempt.lockedUntil) {
        ipAttempts.delete(key);
      }
    }
  }
}

setInterval(() => BruteForceService.cleanup(), 60000);
