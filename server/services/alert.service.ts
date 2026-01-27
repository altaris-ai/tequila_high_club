import { AuditService } from './audit.service';

interface SecurityAlert {
  type: 'BRUTE_FORCE' | 'SUSPICIOUS_LOGIN' | 'ACCOUNT_LOCKOUT' | 'PASSWORD_RESET' | 'MULTIPLE_FAILURES' | 'NEW_DEVICE' | 'RATE_LIMIT_EXCEEDED';
  severity: 'low' | 'medium' | 'high' | 'critical';
  userId?: number;
  ipAddress?: string;
  details: Record<string, any>;
  timestamp: Date;
}

interface AlertThreshold {
  count: number;
  windowMs: number;
}

const alertQueue: SecurityAlert[] = [];
const alertCounts = new Map<string, { count: number; firstSeen: Date }>();

const ALERT_THRESHOLDS: Record<string, AlertThreshold> = {
  BRUTE_FORCE: { count: 3, windowMs: 5 * 60 * 1000 },
  SUSPICIOUS_LOGIN: { count: 1, windowMs: 60 * 1000 },
  ACCOUNT_LOCKOUT: { count: 1, windowMs: 60 * 1000 },
  MULTIPLE_FAILURES: { count: 5, windowMs: 10 * 60 * 1000 },
  RATE_LIMIT_EXCEEDED: { count: 10, windowMs: 60 * 1000 },
};

export class AlertService {
  static async triggerAlert(alert: Omit<SecurityAlert, 'timestamp'>): Promise<void> {
    const fullAlert: SecurityAlert = {
      ...alert,
      timestamp: new Date(),
    };

    alertQueue.push(fullAlert);

    if (alertQueue.length > 1000) {
      alertQueue.shift();
    }

    AuditService.logSync({
      userId: alert.userId,
      action: `SECURITY_ALERT_${alert.type}`,
      details: alert.details,
      ipAddress: alert.ipAddress,
      severity: alert.severity,
    });

    if (alert.severity === 'critical') {
      await this.handleCriticalAlert(fullAlert);
    }

    console.log(`[SECURITY ALERT] ${alert.severity.toUpperCase()}: ${alert.type}`, {
      userId: alert.userId,
      ip: alert.ipAddress,
      details: alert.details,
    });
  }

  static async handleCriticalAlert(alert: SecurityAlert): Promise<void> {
    console.error(`🚨 CRITICAL SECURITY ALERT: ${alert.type}`, alert);
  }

  static checkThreshold(alertType: string, identifier: string): boolean {
    const key = `${alertType}:${identifier}`;
    const threshold = ALERT_THRESHOLDS[alertType];
    
    if (!threshold) return true;

    const existing = alertCounts.get(key);
    const now = new Date();

    if (!existing || (now.getTime() - existing.firstSeen.getTime()) > threshold.windowMs) {
      alertCounts.set(key, { count: 1, firstSeen: now });
      return true;
    }

    existing.count++;
    
    if (existing.count >= threshold.count) {
      alertCounts.delete(key);
      return true;
    }

    return false;
  }

  static getRecentAlerts(limit: number = 50): SecurityAlert[] {
    return alertQueue.slice(-limit).reverse();
  }

  static getAlertsByType(type: SecurityAlert['type'], limit: number = 20): SecurityAlert[] {
    return alertQueue
      .filter(a => a.type === type)
      .slice(-limit)
      .reverse();
  }

  static getAlertsByUser(userId: number, limit: number = 20): SecurityAlert[] {
    return alertQueue
      .filter(a => a.userId === userId)
      .slice(-limit)
      .reverse();
  }

  static getAlertsBySeverity(severity: SecurityAlert['severity'], limit: number = 20): SecurityAlert[] {
    return alertQueue
      .filter(a => a.severity === severity)
      .slice(-limit)
      .reverse();
  }

  static getSecurityDashboardStats(): {
    totalAlerts: number;
    criticalAlerts: number;
    highAlerts: number;
    alertsByType: Record<string, number>;
    recentActivity: SecurityAlert[];
  } {
    const last24h = alertQueue.filter(
      a => a.timestamp > new Date(Date.now() - 24 * 60 * 60 * 1000)
    );

    const alertsByType: Record<string, number> = {};
    for (const alert of last24h) {
      alertsByType[alert.type] = (alertsByType[alert.type] || 0) + 1;
    }

    return {
      totalAlerts: last24h.length,
      criticalAlerts: last24h.filter(a => a.severity === 'critical').length,
      highAlerts: last24h.filter(a => a.severity === 'high').length,
      alertsByType,
      recentActivity: last24h.slice(-10).reverse(),
    };
  }

  static async onBruteForceDetected(userId: number | undefined, ipAddress: string, attemptsCount: number): Promise<void> {
    if (this.checkThreshold('BRUTE_FORCE', ipAddress)) {
      await this.triggerAlert({
        type: 'BRUTE_FORCE',
        severity: attemptsCount >= 10 ? 'critical' : 'high',
        userId,
        ipAddress,
        details: { attemptsCount, blocked: attemptsCount >= 5 },
      });
    }
  }

  static async onSuspiciousLogin(userId: number, ipAddress: string, reason: string, riskScore: number): Promise<void> {
    await this.triggerAlert({
      type: 'SUSPICIOUS_LOGIN',
      severity: riskScore >= 70 ? 'high' : 'medium',
      userId,
      ipAddress,
      details: { reason, riskScore },
    });
  }

  static async onAccountLockout(userId: number | undefined, username: string, ipAddress: string): Promise<void> {
    await this.triggerAlert({
      type: 'ACCOUNT_LOCKOUT',
      severity: 'high',
      userId,
      ipAddress,
      details: { username, lockedAt: new Date().toISOString() },
    });
  }

  static async onNewDevice(userId: number, ipAddress: string, deviceInfo: string): Promise<void> {
    await this.triggerAlert({
      type: 'NEW_DEVICE',
      severity: 'low',
      userId,
      ipAddress,
      details: { deviceInfo },
    });
  }

  static async onPasswordReset(userId: number, ipAddress: string, success: boolean): Promise<void> {
    await this.triggerAlert({
      type: 'PASSWORD_RESET',
      severity: success ? 'low' : 'medium',
      userId,
      ipAddress,
      details: { success, requestedAt: new Date().toISOString() },
    });
  }

  static async onRateLimitExceeded(ipAddress: string, endpoint: string, requestCount: number): Promise<void> {
    if (this.checkThreshold('RATE_LIMIT_EXCEEDED', ipAddress)) {
      await this.triggerAlert({
        type: 'RATE_LIMIT_EXCEEDED',
        severity: requestCount >= 100 ? 'high' : 'medium',
        ipAddress,
        details: { endpoint, requestCount },
      });
    }
  }
}
