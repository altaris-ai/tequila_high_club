// Stripe Service for Tequila High Club - handles all Stripe API operations
import { getUncachableStripeClient } from './stripeClient';
import { db } from './db';
import { sql } from 'drizzle-orm';

export class StripeService {
  // Create customer in Stripe
  async createCustomer(email: string, userId: number, name?: string) {
    const stripe = await getUncachableStripeClient();
    return await stripe.customers.create({
      email,
      name: name || undefined,
      metadata: { userId: String(userId), platform: 'tequila_high_club' },
    });
  }

  // Create checkout session for user subscriptions
  async createSubscriptionCheckout(
    customerId: string, 
    priceId: string, 
    successUrl: string, 
    cancelUrl: string,
    metadata?: Record<string, string>
  ) {
    const stripe = await getUncachableStripeClient();
    return await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],
      mode: 'subscription',
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: metadata,
      subscription_data: {
        metadata: metadata,
      },
    });
  }

  // Create one-time payment checkout (for shot gifts, brand payments, etc.)
  async createPaymentCheckout(
    customerId: string | null,
    priceId: string,
    successUrl: string,
    cancelUrl: string,
    metadata?: Record<string, string>
  ) {
    const stripe = await getUncachableStripeClient();
    const sessionConfig: any = {
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],
      mode: 'payment',
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: metadata,
    };
    
    if (customerId) {
      sessionConfig.customer = customerId;
    }
    
    return await stripe.checkout.sessions.create(sessionConfig);
  }

  // Create payment intent for custom amounts (brand advertising, venue onboarding)
  async createPaymentIntent(
    amount: number, // in cents
    currency: string = 'usd',
    customerId?: string,
    metadata?: Record<string, string>
  ) {
    const stripe = await getUncachableStripeClient();
    return await stripe.paymentIntents.create({
      amount,
      currency,
      customer: customerId,
      metadata: metadata,
      automatic_payment_methods: { enabled: true },
    });
  }

  // Create customer portal session for managing subscriptions
  async createCustomerPortalSession(customerId: string, returnUrl: string) {
    const stripe = await getUncachableStripeClient();
    return await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });
  }

  // Create Stripe Connect account for venues
  async createConnectAccount(email: string, venueId: number, venueName: string) {
    const stripe = await getUncachableStripeClient();
    return await stripe.accounts.create({
      type: 'express',
      email: email,
      metadata: { venueId: String(venueId), venueName, platform: 'tequila_high_club' },
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
    });
  }

  // Create account link for venue onboarding
  async createAccountLink(accountId: string, refreshUrl: string, returnUrl: string) {
    const stripe = await getUncachableStripeClient();
    return await stripe.accountLinks.create({
      account: accountId,
      refresh_url: refreshUrl,
      return_url: returnUrl,
      type: 'account_onboarding',
    });
  }

  // Transfer funds to venue (for shot gift payouts)
  async createTransfer(
    amount: number, // in cents
    destinationAccountId: string,
    metadata?: Record<string, string>
  ) {
    const stripe = await getUncachableStripeClient();
    return await stripe.transfers.create({
      amount,
      currency: 'usd',
      destination: destinationAccountId,
      metadata: metadata,
    });
  }

  // Get products from stripe schema
  async getProducts(active = true, limit = 20) {
    const result = await db.execute(
      sql`SELECT * FROM stripe.products WHERE active = ${active} LIMIT ${limit}`
    );
    return result.rows;
  }

  // Get prices from stripe schema
  async getPrices(active = true, limit = 50) {
    const result = await db.execute(
      sql`SELECT * FROM stripe.prices WHERE active = ${active} LIMIT ${limit}`
    );
    return result.rows;
  }

  // Get products with prices
  async getProductsWithPrices(active = true) {
    const result = await db.execute(sql`
      SELECT 
        p.id as product_id,
        p.name as product_name,
        p.description as product_description,
        p.metadata as product_metadata,
        pr.id as price_id,
        pr.unit_amount,
        pr.currency,
        pr.recurring,
        pr.metadata as price_metadata
      FROM stripe.products p
      LEFT JOIN stripe.prices pr ON pr.product = p.id AND pr.active = true
      WHERE p.active = ${active}
      ORDER BY p.name, pr.unit_amount
    `);
    return result.rows;
  }

  // Get subscription by ID
  async getSubscription(subscriptionId: string) {
    const result = await db.execute(
      sql`SELECT * FROM stripe.subscriptions WHERE id = ${subscriptionId}`
    );
    return result.rows[0] || null;
  }

  // Get customer by ID
  async getCustomer(customerId: string) {
    const result = await db.execute(
      sql`SELECT * FROM stripe.customers WHERE id = ${customerId}`
    );
    return result.rows[0] || null;
  }

  // Get payment intents for analytics
  async getPaymentIntents(limit = 100) {
    const result = await db.execute(sql`
      SELECT * FROM stripe.payment_intents 
      ORDER BY created DESC 
      LIMIT ${limit}
    `);
    return result.rows;
  }

  // Get revenue analytics
  async getRevenueAnalytics() {
    const result = await db.execute(sql`
      SELECT 
        COUNT(*) as total_payments,
        SUM(CASE WHEN status = 'succeeded' THEN amount ELSE 0 END) as total_revenue,
        SUM(CASE WHEN status = 'succeeded' AND created > NOW() - INTERVAL '30 days' THEN amount ELSE 0 END) as monthly_revenue,
        SUM(CASE WHEN status = 'succeeded' AND created > NOW() - INTERVAL '7 days' THEN amount ELSE 0 END) as weekly_revenue
      FROM stripe.payment_intents
    `);
    return result.rows[0];
  }

  // Get subscription analytics
  async getSubscriptionAnalytics() {
    const result = await db.execute(sql`
      SELECT 
        COUNT(*) as total_subscriptions,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_subscriptions,
        COUNT(CASE WHEN status = 'canceled' THEN 1 END) as canceled_subscriptions,
        COUNT(CASE WHEN status = 'past_due' THEN 1 END) as past_due_subscriptions
      FROM stripe.subscriptions
    `);
    return result.rows[0];
  }
}

export const stripeService = new StripeService();
