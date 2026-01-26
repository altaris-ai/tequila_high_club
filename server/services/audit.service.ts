import { db } from '../db';
import { auditLogs } from '@shared/schema';
import { eq, desc, and, gte } from 'drizzle-orm';

export type AuditAction = 
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'LOGOUT'
  | 'REGISTER'
  | 'PASSWORD_CHANGE'
  | '2FA_ENABLED'
  | '2FA_DISABLED'
  | '2FA_VERIFIED'
  | '2FA_FAILED'
  | 'ACCOUNT_LOCKED'
  | 'TOKEN_REFRESH'
  | 'ADMIN_ACCESS'
  | 'ADMIN_ACTION'
  | 'USER_UPDATE'
  | 'DATA_EXPORT'
  | 'DATA_DELETE'
  | 'PERMISSION_CHANGE'
  | 'SUBSCRIPTION_CHANGE'
  | 'PAYMENT_ATTEMPT'
  | 'PAYMENT_SUCCESS'
  | 'PAYMENT_FAILED'
  | 'API_KEY_CREATED'
  | 'API_KEY_REVOKED'
  | 'SUSPICIOUS_ACTIVITY'
  | 'create'
  | 'update'
  | 'delete'
  | 'login'
  | 'export';

export type AuditSeverity = 'info' | 'warning' | 'critical';

interface AuditLogEntry {
  userId?: number;
  action: AuditAction;
  entityType?: string;
  entityId?: number;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  severity?: AuditSeverity;
}

export class AuditService {
  static async log(entry: AuditLogEntry): Promise<void> {
    try {
      const severity = entry.severity || this.getSeverityForAction(entry.action);
      
      await db.insert(auditLogs).values({
        userId: entry.userId || null,
        action: entry.action,
        entityType: entry.entityType || 'system',
        entityId: entry.entityId || null,
        metadata: { ...entry.details, severity },
        ipAddress: entry.ipAddress || null,
        userAgent: entry.userAgent || null,
        createdAt: new Date(),
      });
    } catch (error) {
      console.error('Failed to write audit log:', error);
    }
  }

  private static getSeverityForAction(action: AuditAction): AuditSeverity {
    const criticalActions: AuditAction[] = [
      'ACCOUNT_LOCKED',
      'PERMISSION_CHANGE',
      'DATA_DELETE',
      'API_KEY_REVOKED',
      'SUSPICIOUS_ACTIVITY',
      'delete',
    ];

    const warningActions: AuditAction[] = [
      'LOGIN_FAILED',
      '2FA_FAILED',
      'PAYMENT_FAILED',
      'PASSWORD_CHANGE',
      '2FA_DISABLED',
    ];

    if (criticalActions.includes(action)) {
      return 'critical';
    }
    if (warningActions.includes(action)) {
      return 'warning';
    }
    return 'info';
  }

  static async getRecentLogs(options: {
    userId?: number;
    action?: AuditAction;
    limit?: number;
    offset?: number;
  } = {}): Promise<any[]> {
    const { limit = 100, offset = 0 } = options;
    
    const logs = await db.select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit)
      .offset(offset);

    return logs;
  }

  static async getSecurityAlerts(since: Date = new Date(Date.now() - 24 * 60 * 60 * 1000)): Promise<any[]> {
    const logs = await db.select()
      .from(auditLogs)
      .where(gte(auditLogs.createdAt, since))
      .orderBy(desc(auditLogs.createdAt))
      .limit(100);

    return logs;
  }

  static logSync(entry: AuditLogEntry): void {
    this.log(entry).catch(console.error);
  }
}
