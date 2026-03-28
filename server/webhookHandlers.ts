// Stripe Webhook Handlers for Tequila High Club
import { getStripeSync } from './stripeClient';
import { db } from './db';
import { users, stripeWebhookEvents, paymentAuditLog, shotGifts, liveShoppingOrders, liveShoppingOrderItems, liveShoppingProducts, liveShoppingCart, liveShoppingCartItems } from '@shared/schema';
import { eq, and, sql, inArray } from 'drizzle-orm';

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
    const existing = await db.select({ eventId: stripeWebhookEvents.eventId })
      .from(stripeWebhookEvents)
      .where(eq(stripeWebhookEvents.eventId, event.id))
      .limit(1);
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
        await WebhookHandlers.handleCheckoutCompleted(event.data.object, event.id);
        break;
      case 'invoice.paid':
        await WebhookHandlers.handleInvoicePaid(event.data.object);
        break;
      case 'invoice.payment_failed':
        await WebhookHandlers.handlePaymentFailed(event.data.object, event.id);
        break;
      case 'charge.dispute.created':
        await WebhookHandlers.handleDisputeCreated(event.data.object, event.id);
        break;
      case 'charge.dispute.closed':
        await WebhookHandlers.handleDisputeClosed(event.data.object, event.id);
        break;
      case 'charge.refunded':
        await WebhookHandlers.handleChargeRefunded(event.data.object, event.id);
        break;
    }

    await db.execute(
      sql`INSERT INTO stripe_webhook_events (event_id, event_type)
          VALUES (${event.id}, ${event.type})
          ON CONFLICT (event_id) DO NOTHING`
    );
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

  private static async handleCheckoutCompleted(session: any, stripeEventId: string): Promise<void> {
    const customerId = session.customer;
    const subscriptionId = session.subscription;
    
    if (subscriptionId) {
      await db.execute(sql`
        UPDATE users 
        SET stripe_subscription_id = ${subscriptionId}
        WHERE stripe_customer_id = ${customerId}
      `);
    }
    
    // Handle live shopping order payment confirmation
    if (session.metadata?.type === 'live_shopping') {
      await WebhookHandlers.handleLiveShoppingCheckout(session, stripeEventId);
      return;
    }

    // Handle shot gift payment confirmation
    const shotGiftId = session.metadata?.shotGiftId;
    if (shotGiftId) {
      const giftId = parseInt(shotGiftId);
      const recipientId = session.metadata?.recipientId ? parseInt(session.metadata.recipientId) : null;
      const senderId = session.metadata?.senderId ? parseInt(session.metadata.senderId) : null;
      
      await db.execute(sql`
        UPDATE shot_gifts
        SET status = 'paid',
            stripe_payment_intent_id = ${session.payment_intent || session.id}
        WHERE id = ${giftId} AND status = 'pending_payment'
      `);
      
      // Audit log: successful payment
      await db.insert(paymentAuditLog).values({
        eventType: 'payment_confirmed',
        shotGiftId: giftId,
        userId: senderId,
        stripeEventId,
        amount: session.amount_total ? (session.amount_total / 100).toFixed(2) : null,
        status: 'success',
        metadata: { sessionId: session.id, paymentIntent: session.payment_intent },
      });
      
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
      
      // Send email receipts
      try {
        const { emailService } = await import('./emailService');
        const giftResult = await db.execute(sql`
          SELECT sg.*, v.name as venue_name, v.id as venue_id,
                 s.username as sender_username, s.email as sender_email,
                 r.username as recipient_username, r.email as recipient_email
          FROM shot_gifts sg
          LEFT JOIN venues v ON sg.venue_id = v.id
          LEFT JOIN users s ON sg.sender_id = s.id
          LEFT JOIN users r ON sg.recipient_id = r.id
          WHERE sg.id = ${giftId}
        `);
        const itemsResult = await db.execute(sql`
          SELECT item_name, quantity, unit_price FROM shot_gift_items WHERE shot_gift_id = ${giftId}
        `);
        if (giftResult.rows.length > 0) {
          const gift = giftResult.rows[0] as any;
          const emailData = {
            senderName: gift.sender_username || 'A friend',
            recipientName: gift.recipient_username || 'You',
            senderEmail: gift.sender_email,
            recipientEmail: gift.recipient_email,
            venueName: gift.venue_name || 'Partner Venue',
            items: (itemsResult.rows as any[]).map(i => ({ name: i.item_name, quantity: i.quantity, unitPrice: i.unit_price })),
            subtotal: (parseFloat(gift.amount || '0') - parseFloat(gift.tip_amount || '0')).toFixed(2),
            tipAmount: gift.tip_amount || '0',
            total: gift.amount || '0',
            redemptionCode: gift.redemption_code || '',
            expiresAt: gift.expires_at || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
            occasion: gift.occasion,
            message: gift.message,
          };
          await emailService.sendGiftSentReceipt(emailData);
          await emailService.sendGiftReceivedNotification(emailData);
        }
      } catch (emailErr) {
        console.error('Email sending error (non-blocking):', emailErr);
      }
    }
  }

  private static async handleLiveShoppingCheckout(session: any, stripeEventId: string): Promise<void> {
    const orderId = session.metadata?.orderId ? parseInt(session.metadata.orderId) : null;
    const buyerId = session.metadata?.buyerId ? parseInt(session.metadata.buyerId) : null;

    if (!orderId) {
      console.error('Live shopping checkout webhook missing orderId in metadata');
      return;
    }

    const [existingOrder] = await db.select({ status: liveShoppingOrders.status })
      .from(liveShoppingOrders).where(eq(liveShoppingOrders.id, orderId)).limit(1);
    if (!existingOrder || existingOrder.status !== 'pending') {
      console.log(`Live shopping order ${orderId} already processed (status: ${existingOrder?.status})`);
      return;
    }

    const shippingDetails = session.shipping_details || session.customer_details;
    const shippingAddress = shippingDetails?.address;

    await db.update(liveShoppingOrders)
      .set({
        status: 'paid',
        stripePaymentIntentId: session.payment_intent || null,
        paidAt: new Date(),
        updatedAt: new Date(),
        ...(shippingDetails?.name ? { shippingName: shippingDetails.name } : {}),
        ...(shippingAddress?.line1 ? { shippingAddress: [shippingAddress.line1, shippingAddress.line2].filter(Boolean).join(', ') } : {}),
        ...(shippingAddress?.city ? { shippingCity: shippingAddress.city } : {}),
        ...(shippingAddress?.state ? { shippingState: shippingAddress.state } : {}),
        ...(shippingAddress?.postal_code ? { shippingZip: shippingAddress.postal_code } : {}),
        ...(shippingAddress?.country ? { shippingCountry: shippingAddress.country } : {}),
      })
      .where(and(eq(liveShoppingOrders.id, orderId), eq(liveShoppingOrders.status, 'pending')));

    const orderItems = await db.select().from(liveShoppingOrderItems)
      .where(eq(liveShoppingOrderItems.orderId, orderId));

    for (const item of orderItems) {
      await db.update(liveShoppingProducts)
        .set({ stock: sql`GREATEST(0, ${liveShoppingProducts.stock} - ${item.quantity})` })
        .where(eq(liveShoppingProducts.id, item.productId));
    }

    await db.insert(paymentAuditLog).values({
      eventType: 'live_shopping_payment_confirmed',
      userId: buyerId,
      stripeEventId,
      amount: session.amount_total ? (session.amount_total / 100).toFixed(2) : null,
      status: 'success',
      metadata: {
        sessionId: session.id,
        paymentIntent: session.payment_intent,
        orderId,
        type: 'live_shopping',
      },
    });

    if (buyerId) {
      try {
        const [cart] = await db.select().from(liveShoppingCart)
          .where(eq(liveShoppingCart.userId, buyerId)).limit(1);
        if (cart) {
          await db.delete(liveShoppingCartItems).where(eq(liveShoppingCartItems.cartId, cart.id));
        }
      } catch (cartErr) {
        console.error('Cart cleanup after payment (non-blocking):', cartErr);
      }
    }

    console.log(`Live shopping order ${orderId} payment confirmed via webhook`);
  }

  private static async handleInvoicePaid(invoice: any): Promise<void> {
    console.log('Invoice paid:', invoice.id, 'Amount:', invoice.amount_paid);
  }

  private static async handlePaymentFailed(invoice: any, stripeEventId: string): Promise<void> {
    console.log('Payment failed:', invoice.id);
    
    await db.insert(paymentAuditLog).values({
      eventType: 'payment_failed',
      stripeEventId,
      amount: invoice.amount_due ? (invoice.amount_due / 100).toFixed(2) : null,
      status: 'failed',
      errorMessage: invoice.last_finalization_error?.message || 'Payment failed',
      metadata: {
        invoiceId: invoice.id,
        customerId: invoice.customer,
        subscriptionId: invoice.subscription,
        attemptCount: invoice.attempt_count,
      },
    });
  }

  private static async handleDisputeCreated(dispute: any, stripeEventId: string): Promise<void> {
    console.log('Dispute created:', dispute.id);
    
    const paymentIntent = dispute.payment_intent;
    let shotGiftId: number | null = null;
    let senderId: number | null = null;
    
    if (paymentIntent) {
      const giftResult = await db.execute(sql`
        SELECT id, sender_id FROM shot_gifts
        WHERE stripe_payment_intent_id = ${paymentIntent}
        LIMIT 1
      `);
      if (giftResult.rows.length > 0) {
        shotGiftId = giftResult.rows[0].id as number;
        senderId = giftResult.rows[0].sender_id as number;
        
        await db.execute(sql`
          UPDATE shot_gifts SET status = 'disputed' WHERE id = ${shotGiftId}
        `);
        
        if (senderId) {
          await db.execute(sql`
            INSERT INTO in_app_notifications (user_id, type, title, body, data, created_at)
            VALUES (
              ${senderId},
              'dispute',
              'Payment Dispute',
              'A dispute has been opened for one of your gift payments.',
              ${JSON.stringify({ shotGiftId, disputeId: dispute.id })}::jsonb,
              NOW()
            )
          `);
        }
      }
    }
    
    await db.insert(paymentAuditLog).values({
      eventType: 'dispute_created',
      shotGiftId,
      userId: senderId,
      stripeEventId,
      amount: dispute.amount ? (dispute.amount / 100).toFixed(2) : null,
      status: 'disputed',
      metadata: {
        disputeId: dispute.id,
        reason: dispute.reason,
        paymentIntent,
      },
    });
  }

  private static async handleDisputeClosed(dispute: any, stripeEventId: string): Promise<void> {
    console.log('Dispute closed:', dispute.id, 'Status:', dispute.status);
    
    const paymentIntent = dispute.payment_intent;
    let shotGiftId: number | null = null;
    
    if (paymentIntent) {
      const giftResult = await db.execute(sql`
        SELECT id FROM shot_gifts
        WHERE stripe_payment_intent_id = ${paymentIntent}
        LIMIT 1
      `);
      if (giftResult.rows.length > 0) {
        shotGiftId = giftResult.rows[0].id as number;
        
        const newStatus = dispute.status === 'won' ? 'paid' : 'refunded';
        await db.execute(sql`
          UPDATE shot_gifts SET status = ${newStatus} WHERE id = ${shotGiftId}
        `);
      }
    }
    
    await db.insert(paymentAuditLog).values({
      eventType: 'dispute_closed',
      shotGiftId,
      stripeEventId,
      amount: dispute.amount ? (dispute.amount / 100).toFixed(2) : null,
      status: dispute.status,
      metadata: {
        disputeId: dispute.id,
        reason: dispute.reason,
        paymentIntent,
      },
    });
  }

  private static async handleChargeRefunded(charge: any, stripeEventId: string): Promise<void> {
    console.log('Charge refunded:', charge.id);
    
    const paymentIntent = charge.payment_intent;
    let shotGiftId: number | null = null;
    let senderId: number | null = null;
    
    if (paymentIntent) {
      const giftResult = await db.execute(sql`
        SELECT id, sender_id, amount FROM shot_gifts
        WHERE stripe_payment_intent_id = ${paymentIntent}
        LIMIT 1
      `);
      if (giftResult.rows.length > 0) {
        shotGiftId = giftResult.rows[0].id as number;
        senderId = giftResult.rows[0].sender_id as number;
        const giftAmount = giftResult.rows[0].amount;
        
        await db.execute(sql`
          UPDATE shot_gifts SET status = 'refunded' WHERE id = ${shotGiftId}
        `);
        
        if (senderId) {
          await db.execute(sql`
            INSERT INTO in_app_notifications (user_id, type, title, body, data, created_at)
            VALUES (
              ${senderId},
              'refund',
              'Payment Refunded',
              ${`Your $${giftAmount} gift payment has been refunded.`},
              ${JSON.stringify({ shotGiftId, chargeId: charge.id })}::jsonb,
              NOW()
            )
          `);
        }
      }
    }
    
    await db.insert(paymentAuditLog).values({
      eventType: 'charge_refunded',
      shotGiftId,
      userId: senderId,
      stripeEventId,
      amount: charge.amount_refunded ? (charge.amount_refunded / 100).toFixed(2) : null,
      status: 'refunded',
      metadata: {
        chargeId: charge.id,
        paymentIntent,
        refundAmount: charge.amount_refunded,
      },
    });
  }
}
