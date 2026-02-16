// Stripe Webhook Handlers for Tequila High Club
import { getStripeSync } from './stripeClient';
import { db } from './db';
import { users, stripeWebhookEvents } from '@shared/schema';
import { eq, sql } from 'drizzle-orm';

export class WebhookHandlers {
  static async processWebhook(payload: Buffer, signature: string): Promise<void> {
    if (!Buffer.isBuffer(payload)) {
      throw new Error(
        'STRIPE WEBHOOK ERROR: Payload must be a Buffer. ' +
        'Received type: ' + typeof payload + '. ' +
        'Ensure webhook route is registered BEFORE app.use(express.json()).'
      );
    }

    const sync = await getStripeSync();
    await sync.processWebhook(payload, signature);
    
    // Additional custom webhook handling for subscription updates
    try {
      const event = JSON.parse(payload.toString());
      await WebhookHandlers.handleCustomEvent(event);
    } catch (error) {
      console.error('Custom webhook handling error:', error);
    }
  }

  private static async handleCustomEvent(event: any): Promise<void> {
    try {
      const existing = await db.select().from(stripeWebhookEvents).where(eq(stripeWebhookEvents.eventId, event.id)).limit(1);
      if (existing.length > 0) {
        console.log(`Duplicate webhook event skipped: ${event.id}`);
        return;
      }

      switch (event.type) {
        case 'customer.subscription.created':
        case 'customer.subscription.updated':
          await WebhookHandlers.handleSubscriptionUpdate(event.data.object);
          break;
        case 'customer.subscription.deleted':
          await WebhookHandlers.handleSubscriptionCanceled(event.data.object);
          break;
        case 'checkout.session.completed':
          await WebhookHandlers.handleCheckoutCompleted(event.data.object);
          break;
        case 'invoice.paid':
          await WebhookHandlers.handleInvoicePaid(event.data.object);
          break;
        case 'invoice.payment_failed':
          await WebhookHandlers.handlePaymentFailed(event.data.object);
          break;
      }

      await db.insert(stripeWebhookEvents).values({
        eventId: event.id,
        eventType: event.type,
      });
    } catch (error) {
      console.error('Webhook idempotency/processing error:', error);
      throw error;
    }
  }

  private static async handleSubscriptionUpdate(subscription: any): Promise<void> {
    const customerId = subscription.customer;
    const subscriptionId = subscription.id;
    const status = subscription.status;
    
    // Map Stripe price to our subscription tier
    const priceId = subscription.items?.data?.[0]?.price?.id;
    let tier = 'free';
    
    if (priceId) {
      // Check the price metadata or product for tier info
      const productId = subscription.items?.data?.[0]?.price?.product;
      if (productId) {
        const result = await db.execute(
          sql`SELECT metadata FROM stripe.products WHERE id = ${productId}`
        );
        const metadata = result.rows[0]?.metadata as any;
        if (metadata?.tier) {
          tier = metadata.tier;
        }
      }
    }

    // Update user subscription info
    if (status === 'active' || status === 'trialing') {
      await db.execute(sql`
        UPDATE users 
        SET stripe_subscription_id = ${subscriptionId},
            subscription_tier = ${tier}
        WHERE stripe_customer_id = ${customerId}
      `);
    }
  }

  private static async handleSubscriptionCanceled(subscription: any): Promise<void> {
    const customerId = subscription.customer;
    
    await db.execute(sql`
      UPDATE users 
      SET stripe_subscription_id = NULL,
          subscription_tier = 'free'
      WHERE stripe_customer_id = ${customerId}
    `);
  }

  private static async handleCheckoutCompleted(session: any): Promise<void> {
    const customerId = session.customer;
    const subscriptionId = session.subscription;
    
    if (subscriptionId) {
      await db.execute(sql`
        UPDATE users 
        SET stripe_subscription_id = ${subscriptionId}
        WHERE stripe_customer_id = ${customerId}
      `);
    }
    
    // Handle shot gift payment confirmation
    const shotGiftId = session.metadata?.shotGiftId;
    if (shotGiftId) {
      const giftId = parseInt(shotGiftId);
      const recipientId = session.metadata?.recipientId ? parseInt(session.metadata.recipientId) : null;
      
      await db.execute(sql`
        UPDATE shot_gifts
        SET status = 'paid',
            stripe_payment_intent_id = ${session.payment_intent || session.id}
        WHERE id = ${giftId} AND status = 'pending_payment'
      `);
      
      // Send notification to recipient now that payment is confirmed
      if (recipientId) {
        const redemptionCode = session.metadata?.redemptionCode;
        await db.execute(sql`
          INSERT INTO in_app_notifications (user_id, type, title, body, data, created_at)
          VALUES (
            ${recipientId},
            'shot_received',
            'You received a gift!',
            'Someone sent you drinks to redeem at a venue!',
            ${JSON.stringify({ shotGiftId: giftId, redemptionCode })}::jsonb,
            NOW()
          )
        `);
      }
      
      console.log(`Shot gift ${giftId} payment confirmed via webhook`);
    }
  }

  private static async handleInvoicePaid(invoice: any): Promise<void> {
    console.log('Invoice paid:', invoice.id, 'Amount:', invoice.amount_paid);
  }

  private static async handlePaymentFailed(invoice: any): Promise<void> {
    console.log('Payment failed:', invoice.id);
  }
}
