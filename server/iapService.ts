// In-App Purchase Service for Tequila High Club
// Handles Apple App Store and Google Play subscription verification
// Backend infrastructure for validating receipts from native iOS/Android apps

import { db } from './db';
import { sql } from 'drizzle-orm';

// Subscription product IDs for each platform
export const SUBSCRIPTION_PRODUCTS = {
  ios: {
    premium_monthly: 'com.tequilahighclub.premium.monthly',
    premium_annual: 'com.tequilahighclub.premium.annual',
    aficionado_monthly: 'com.tequilahighclub.aficionado.monthly',
    aficionado_annual: 'com.tequilahighclub.aficionado.annual',
    collector_monthly: 'com.tequilahighclub.collector.monthly',
    collector_annual: 'com.tequilahighclub.collector.annual',
  },
  android: {
    premium_monthly: 'premium_monthly',
    premium_annual: 'premium_annual',
    aficionado_monthly: 'aficionado_monthly',
    aficionado_annual: 'aficionado_annual',
    collector_monthly: 'collector_monthly',
    collector_annual: 'collector_annual',
  }
};

// Map product IDs to subscription tiers
export function getSubscriptionTierFromProductId(productId: string): string {
  if (productId.includes('collector')) return 'collector';
  if (productId.includes('aficionado')) return 'aficionado';
  if (productId.includes('premium')) return 'premium';
  return 'free';
}

// Apple App Store Server API configuration
interface AppleVerifyReceiptResponse {
  status: number;
  environment: 'Sandbox' | 'Production';
  receipt: any;
  latest_receipt_info?: any[];
  pending_renewal_info?: any[];
}

// Google Play Developer API configuration
interface GooglePlayPurchase {
  kind: string;
  purchaseTimeMillis: string;
  purchaseState: number;
  consumptionState: number;
  developerPayload: string;
  orderId: string;
  purchaseType: number;
  acknowledgementState: number;
  purchaseToken: string;
  productId: string;
  obfuscatedExternalAccountId?: string;
  obfuscatedExternalProfileId?: string;
}

export class IAPService {
  // Verify Apple App Store receipt
  async verifyAppleReceipt(receiptData: string, userId: number): Promise<{
    valid: boolean;
    tier: string;
    expiresAt: Date | null;
    transactionId: string | null;
  }> {
    try {
      // Apple verification endpoint
      const verifyUrl = process.env.NODE_ENV === 'production'
        ? 'https://buy.itunes.apple.com/verifyReceipt'
        : 'https://sandbox.itunes.apple.com/verifyReceipt';

      const response = await fetch(verifyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          'receipt-data': receiptData,
          'password': process.env.APPLE_SHARED_SECRET,
          'exclude-old-transactions': true
        })
      });

      const data: AppleVerifyReceiptResponse = await response.json();

      // Status 21007 = sandbox receipt on production - retry with sandbox URL
      if (data.status === 21007) {
        return this.verifyAppleReceiptWithUrl(receiptData, userId, 'https://sandbox.itunes.apple.com/verifyReceipt');
      }
      // Status 21008 = production receipt on sandbox - retry with production URL
      if (data.status === 21008) {
        return this.verifyAppleReceiptWithUrl(receiptData, userId, 'https://buy.itunes.apple.com/verifyReceipt');
      }

      if (data.status !== 0) {
        console.error('Apple receipt verification failed:', data.status);
        return { valid: false, tier: 'free', expiresAt: null, transactionId: null };
      }

      // Get the latest subscription info
      const latestReceipt = data.latest_receipt_info?.[0];
      if (!latestReceipt) {
        return { valid: false, tier: 'free', expiresAt: null, transactionId: null };
      }

      const productId = latestReceipt.product_id;
      const expiresDateMs = parseInt(latestReceipt.expires_date_ms);
      const transactionId = latestReceipt.original_transaction_id;
      const tier = getSubscriptionTierFromProductId(productId);
      const expiresAt = new Date(expiresDateMs);
      const isValid = expiresAt > new Date();

      // Store the subscription in database
      await this.storeSubscription({
        userId,
        platform: 'ios',
        productId,
        transactionId,
        tier,
        expiresAt,
        status: isValid ? 'active' : 'expired',
        rawReceipt: receiptData
      });

      return {
        valid: isValid,
        tier: isValid ? tier : 'free',
        expiresAt,
        transactionId
      };
    } catch (error) {
      console.error('Apple receipt verification error:', error);
      return { valid: false, tier: 'free', expiresAt: null, transactionId: null };
    }
  }

  // Helper method to verify Apple receipt with a specific URL (for sandbox/production retry)
  private async verifyAppleReceiptWithUrl(receiptData: string, userId: number, verifyUrl: string): Promise<{
    valid: boolean;
    tier: string;
    expiresAt: Date | null;
    transactionId: string | null;
  }> {
    try {
      const response = await fetch(verifyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          'receipt-data': receiptData,
          'password': process.env.APPLE_SHARED_SECRET,
          'exclude-old-transactions': true
        })
      });

      const data: AppleVerifyReceiptResponse = await response.json();

      if (data.status !== 0) {
        console.error('Apple receipt verification failed:', data.status);
        return { valid: false, tier: 'free', expiresAt: null, transactionId: null };
      }

      const latestReceipt = data.latest_receipt_info?.[0];
      if (!latestReceipt) {
        return { valid: false, tier: 'free', expiresAt: null, transactionId: null };
      }

      const productId = latestReceipt.product_id;
      const expiresDateMs = parseInt(latestReceipt.expires_date_ms);
      const transactionId = latestReceipt.original_transaction_id;
      const tier = getSubscriptionTierFromProductId(productId);
      const expiresAt = new Date(expiresDateMs);
      const isValid = expiresAt > new Date();

      await this.storeSubscription({
        userId,
        platform: 'ios',
        productId,
        transactionId,
        tier,
        expiresAt,
        status: isValid ? 'active' : 'expired',
        rawReceipt: receiptData
      });

      return {
        valid: isValid,
        tier: isValid ? tier : 'free',
        expiresAt,
        transactionId
      };
    } catch (error) {
      console.error('Apple receipt verification error:', error);
      return { valid: false, tier: 'free', expiresAt: null, transactionId: null };
    }
  }

  // Verify Google Play purchase
  async verifyGooglePlayPurchase(
    purchaseToken: string,
    productId: string,
    userId: number
  ): Promise<{
    valid: boolean;
    tier: string;
    expiresAt: Date | null;
    orderId: string | null;
  }> {
    try {
      // Google Play Developer API requires OAuth2 service account
      const accessToken = await this.getGoogleAccessToken();
      
      const packageName = process.env.ANDROID_PACKAGE_NAME || 'com.tequilahighclub.app';
      const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${packageName}/purchases/subscriptions/${productId}/tokens/${purchaseToken}`;

      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });

      if (!response.ok) {
        console.error('Google Play verification failed:', await response.text());
        return { valid: false, tier: 'free', expiresAt: null, orderId: null };
      }

      const purchase = await response.json();
      
      const expiresAt = new Date(parseInt(purchase.expiryTimeMillis));
      const isValid = purchase.paymentState === 1 && expiresAt > new Date();
      const tier = getSubscriptionTierFromProductId(productId);

      // Store the subscription in database
      await this.storeSubscription({
        userId,
        platform: 'android',
        productId,
        transactionId: purchase.orderId,
        tier,
        expiresAt,
        status: isValid ? 'active' : 'expired',
        purchaseToken
      });

      return {
        valid: isValid,
        tier: isValid ? tier : 'free',
        expiresAt,
        orderId: purchase.orderId
      };
    } catch (error) {
      console.error('Google Play verification error:', error);
      return { valid: false, tier: 'free', expiresAt: null, orderId: null };
    }
  }

  // Get Google OAuth2 access token using service account
  private async getGoogleAccessToken(): Promise<string> {
    // For production, use Google Auth Library with service account
    // This is a simplified version - in production use google-auth-library
    const serviceAccountKey = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_KEY;
    if (!serviceAccountKey) {
      throw new Error('Google Play service account key not configured');
    }

    // In production, use proper JWT signing with the service account
    // For now, return empty string as placeholder
    console.warn('Google Play verification requires proper service account setup');
    return '';
  }

  // Store subscription in database
  private async storeSubscription(data: {
    userId: number;
    platform: 'ios' | 'android' | 'stripe';
    productId: string;
    transactionId: string;
    tier: string;
    expiresAt: Date;
    status: string;
    rawReceipt?: string;
    purchaseToken?: string;
  }) {
    try {
      // Upsert subscription record
      await db.execute(sql`
        INSERT INTO app_subscriptions (
          user_id, platform, product_id, transaction_id, tier, 
          expires_at, status, raw_receipt, purchase_token, updated_at
        ) VALUES (
          ${data.userId}, ${data.platform}, ${data.productId}, ${data.transactionId},
          ${data.tier}, ${data.expiresAt}, ${data.status}, 
          ${data.rawReceipt || null}, ${data.purchaseToken || null}, NOW()
        )
        ON CONFLICT (user_id, platform) 
        DO UPDATE SET
          product_id = EXCLUDED.product_id,
          transaction_id = EXCLUDED.transaction_id,
          tier = EXCLUDED.tier,
          expires_at = EXCLUDED.expires_at,
          status = EXCLUDED.status,
          raw_receipt = EXCLUDED.raw_receipt,
          purchase_token = EXCLUDED.purchase_token,
          updated_at = NOW()
      `);

      // Update user's subscription tier
      await db.execute(sql`
        UPDATE users SET subscription_tier = ${data.tier}
        WHERE id = ${data.userId}
      `);
    } catch (error) {
      console.error('Error storing subscription:', error);
    }
  }

  // Check user's active subscription status across all platforms
  async getUserSubscriptionStatus(userId: number): Promise<{
    tier: string;
    platform: string | null;
    expiresAt: Date | null;
    isActive: boolean;
  }> {
    try {
      const result = await db.execute(sql`
        SELECT tier, platform, expires_at, status
        FROM app_subscriptions
        WHERE user_id = ${userId} AND status = 'active' AND expires_at > NOW()
        ORDER BY expires_at DESC
        LIMIT 1
      `);

      if (result.rows.length > 0) {
        const sub = result.rows[0] as any;
        return {
          tier: sub.tier,
          platform: sub.platform,
          expiresAt: sub.expires_at,
          isActive: true
        };
      }

      // Check Stripe subscription as fallback
      const stripeResult = await db.execute(sql`
        SELECT subscription_tier, stripe_subscription_id
        FROM users WHERE id = ${userId}
      `);

      if (stripeResult.rows.length > 0) {
        const user = stripeResult.rows[0] as any;
        if (user.stripe_subscription_id && user.subscription_tier !== 'free') {
          return {
            tier: user.subscription_tier,
            platform: 'stripe',
            expiresAt: null, // Stripe manages this
            isActive: true
          };
        }
      }

      return { tier: 'free', platform: null, expiresAt: null, isActive: false };
    } catch (error) {
      console.error('Error checking subscription status:', error);
      return { tier: 'free', platform: null, expiresAt: null, isActive: false };
    }
  }

  // Get subscription analytics for admin dashboard
  async getSubscriptionAnalytics(): Promise<{
    totalActiveSubscriptions: number;
    byPlatform: { ios: number; android: number; stripe: number };
    byTier: { premium: number; aficionado: number; collector: number };
    monthlyRevenue: number;
  }> {
    try {
      const platformStats = await db.execute(sql`
        SELECT 
          platform,
          tier,
          COUNT(*) as count
        FROM app_subscriptions
        WHERE status = 'active' AND expires_at > NOW()
        GROUP BY platform, tier
      `);

      const stats = {
        totalActiveSubscriptions: 0,
        byPlatform: { ios: 0, android: 0, stripe: 0 },
        byTier: { premium: 0, aficionado: 0, collector: 0 },
        monthlyRevenue: 0
      };

      for (const row of platformStats.rows as any[]) {
        const count = parseInt(row.count);
        stats.totalActiveSubscriptions += count;
        
        if (row.platform in stats.byPlatform) {
          stats.byPlatform[row.platform as keyof typeof stats.byPlatform] += count;
        }
        
        if (row.tier in stats.byTier) {
          stats.byTier[row.tier as keyof typeof stats.byTier] += count;
        }

        // Estimate monthly revenue (rough calculation)
        const tierPrices = { premium: 9.99, aficionado: 29, collector: 99 };
        if (row.tier in tierPrices) {
          stats.monthlyRevenue += count * tierPrices[row.tier as keyof typeof tierPrices];
        }
      }

      return stats;
    } catch (error) {
      console.error('Error getting subscription analytics:', error);
      return {
        totalActiveSubscriptions: 0,
        byPlatform: { ios: 0, android: 0, stripe: 0 },
        byTier: { premium: 0, aficionado: 0, collector: 0 },
        monthlyRevenue: 0
      };
    }
  }
}

export const iapService = new IAPService();
