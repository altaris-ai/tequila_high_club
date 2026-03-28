# Revenue-Critical Test Plan — Tequila High Club

## Pre-Launch Manual Testing Checklist

All tests should be performed on the deployed app with live Stripe keys in test mode.

---

## 1. Membership Subscription Flow

### TC-1.1: New Subscription Purchase
1. Log in as a user with no active subscription
2. Navigate to `/membership`
3. Select a Premium tier, toggle monthly/annual
4. Click subscribe → redirected to Stripe Checkout
5. Complete payment with test card `4242424242424242`
6. **Verify**: Redirected to success page
7. **Verify**: User's `subscription_tier` updated in DB
8. **Verify**: `stripe_subscription_id` set on user record
9. **Verify**: Entry in `stripe_webhook_events` table for `checkout.session.completed`

### TC-1.2: Subscription Cancellation
1. Go to customer portal (from membership page or settings)
2. Cancel subscription
3. **Verify**: User tier reverts to `free`
4. **Verify**: `stripe_subscription_id` cleared
5. **Verify**: `customer.subscription.deleted` event in webhook events

### TC-1.3: Failed Payment Recovery
1. Create subscription with card `4000000000000341` (attach succeeds, payment fails)
2. **Verify**: `invoice.payment_failed` logged in `paymentAuditLog`
3. **Verify**: User remains on current tier (not upgraded)

---

## 2. Send-a-Shot Gifting Flow

### TC-2.1: Happy Path Purchase
1. Log in, go to `/send-shot`
2. Select venue, add items from menu, choose recipient
3. Submit → redirected to Stripe Checkout
4. Complete payment
5. **Verify**: Redirected to `/checkout/success?code=THC-XXXX`
6. **Verify**: Success page polls and shows "Payment Confirmed" with redemption code
7. **Verify**: Gift status is `paid` in `shot_gifts` table
8. **Verify**: Recipient received in-app notification (from webhook, not premature)
9. **Verify**: Entry in `paymentAuditLog` with `purchase_initiated` + `payment_confirmed`

### TC-2.2: Cancelled Purchase
1. Start a shot gift purchase
2. On Stripe Checkout, click "Back" or close
3. **Verify**: Redirected to `/checkout/cancelled`
4. **Verify**: Cancel page shows "Try Again" button
5. **Verify**: Gift remains in `pending_payment` status
6. **Verify**: No notification sent to recipient

### TC-2.3: Idempotency
1. Send the same request twice with the same `idempotencyKey`
2. **Verify**: Second request returns `{ duplicate: true }` with the original `shotGiftId`
3. **Verify**: Only one `shot_gifts` record exists

### TC-2.4: Rate Limiting
1. Rapidly fire 6+ purchase requests within 60 seconds
2. **Verify**: 6th request returns 429 with rate limit message

### TC-2.5: Redemption
1. Use the redemption code from TC-2.1
2. Navigate to `/shot-voucher/:code`
3. **Verify**: Voucher shows correct items and venue
4. Confirm redemption
5. **Verify**: Status changes to `redeemed`, `redeemedAt` set

### TC-2.6: Expiration
1. (Admin) Call `POST /api/shots/expire-check`
2. **Verify**: Only paid gifts past their `expiresAt` are marked as `expired`
3. **Verify**: Sender receives expiration notification

---

## 3. Seller Stripe Connect Onboarding

### TC-3.1: Venue Onboarding
1. (Admin) Call `POST /api/stripe/venue-onboarding` for a venue
2. **Verify**: Stripe Express account created
3. **Verify**: Onboarding link returned
4. Follow link → complete Stripe onboarding
5. **Verify**: `stripeAccountId` stored on venue record

### TC-3.2: Seller Dashboard Access
1. Log in as seller → go to `/seller-dashboard`
2. **Verify**: Status banner shows correct account status
3. **Verify**: If Stripe onboarded, "Stripe Dashboard" button works (opens Stripe Express)
4. **Verify**: If NOT onboarded, orange banner prompts to connect

---

## 4. Live Shopping Cart & Checkout

### TC-4.1: Add to Cart
1. Go to a live stream with products
2. Add an item to cart
3. **Verify**: Cart drawer shows item with correct price
4. Add same item again → quantity increases
5. **Verify**: Stock validation prevents adding more than available

### TC-4.2: Happy Path Checkout
1. Open cart with items from one seller
2. Click "Checkout" → redirected to Stripe Checkout
3. Complete payment
4. **Verify**: Redirected to `/checkout/success?type=live_shopping&order_id=...`
5. **Verify**: Success page polls and shows "Order Confirmed" with total
6. **Verify**: Order status is `paid` in DB
7. **Verify**: Cart is cleared (after webhook, not before)
8. **Verify**: Stock decremented for purchased items
9. **Verify**: `paymentAuditLog` has `live_shopping_payment_confirmed` entry

### TC-4.3: Cancelled Checkout
1. Start checkout, then cancel on Stripe page
2. **Verify**: Redirected to `/checkout/cancelled?type=live_shopping`
3. **Verify**: Cancel page shows "Back to Shopping" button
4. **Verify**: Cart items are STILL in cart (not cleared)
5. **Verify**: Order stays in `pending` status

### TC-4.4: Double-Submit Prevention
1. Try to submit checkout twice rapidly
2. **Verify**: Second request returns 409 "checkout already in progress"

### TC-4.5: Multi-Seller Cart Rejection
1. Add items from two different sellers to cart
2. Click checkout
3. **Verify**: Returns error "items from multiple sellers"

### TC-4.6: Out-of-Stock at Checkout
1. Add item to cart
2. Have another user buy the last unit
3. Try to checkout
4. **Verify**: Returns "Insufficient stock" error

---

## 5. Order Lifecycle

### TC-5.1: Seller Ships Order
1. (Seller) Go to dashboard → Orders tab
2. Find a paid order
3. Enter tracking number, click "Ship"
4. **Verify**: Order status changes to `shipped`, `shippedAt` set
5. **Verify**: Cannot ship an order that isn't `paid`

### TC-5.2: Seller Delivers Order
1. (Seller) Find a shipped order
2. Click "Mark as Delivered"
3. **Verify**: Order status changes to `delivered`, `deliveredAt` set
4. **Verify**: Cannot deliver an order that isn't `shipped`

### TC-5.3: Buyer Views Orders
1. (Buyer) Navigate to orders page
2. **Verify**: Only own orders visible (not other users')
3. **Verify**: Order details include items, shipping info, tracking

---

## 6. Webhook Processing

### TC-6.1: Duplicate Webhook Delivery
1. Send the same webhook event ID twice
2. **Verify**: Second delivery is skipped (logged as "Duplicate webhook event skipped")
3. **Verify**: Only one record in `stripeWebhookEvents`
4. **Verify**: Business logic executed only once

### TC-6.2: Dispute Flow
1. Create a test dispute in Stripe dashboard
2. **Verify**: `charge.dispute.created` marks gift as `disputed`
3. **Verify**: Sender receives dispute notification
4. **Verify**: `paymentAuditLog` entry created

### TC-6.3: Refund Flow
1. Issue a refund in Stripe dashboard
2. **Verify**: `charge.refunded` marks gift as `refunded`
3. **Verify**: Sender receives refund notification with amount

---

## 7. Platform Fee Verification

### TC-7.1: Shot Gift Fee Split
1. Purchase a $100 shot gift (no tip)
2. **Verify**: `platformFee` = $30.00 (30%)
3. **Verify**: `venuePayout` = $70.00 (70%)

### TC-7.2: Shot Gift with Tip
1. Purchase $100 gift with $10 tip
2. **Verify**: `platformFee` = $30.00 (30% of $100 subtotal)
3. **Verify**: `venuePayout` = $80.00 ($70 + $10 tip)

### TC-7.3: Live Shopping Fee Split
1. Purchase a $50 live shopping order from a Stripe-connected seller
2. **Verify**: `platformFee` = $5.00 (10%)
3. **Verify**: `sellerPayout` = $45.00 (90%)
4. **Verify**: Stripe `application_fee_amount` = 500 cents
5. **Verify**: `transfer_data.destination` = seller's Connect account ID

---

## 8. Access Control

### TC-8.1: Notification Endpoint Protection
1. Try `GET /api/notifications/999` without auth
2. **Verify**: Returns 401
3. Try authenticated but with a different userId
4. **Verify**: Returns 403

### TC-8.2: Admin-Only Endpoints
1. Try `POST /api/shots/cleanup-abandoned` as regular user
2. **Verify**: Returns 403 (admin required)
3. Try `POST /api/shots/expire-check` as regular user
4. **Verify**: Returns 403
5. Try `POST /api/live-shopping/cleanup-stale-orders` as regular user
6. **Verify**: Returns 403

### TC-8.3: Order Isolation
1. As buyer A, view orders
2. **Verify**: Cannot see buyer B's orders
3. As seller A, view orders
4. **Verify**: Cannot see seller B's orders

---

## 9. Edge Cases

### TC-9.1: Stale Pending Order Cleanup
1. (Admin) Call `POST /api/live-shopping/cleanup-stale-orders`
2. **Verify**: Pending orders >2 hours old are marked `cancelled`
3. **Verify**: Recent pending orders are NOT affected

### TC-9.2: Shot Gift Abandoned Cleanup
1. (Admin) Call `POST /api/shots/cleanup-abandoned`
2. **Verify**: `pending_payment` gifts >1 hour old are deleted
3. **Verify**: Paid/redeemed gifts are NOT affected

### TC-9.3: Self-Purchase Prevention
1. Try to send a shot to yourself
2. **Verify**: Returns 400 "Cannot send a shot to yourself"

### TC-9.4: Closed Venue Rejection
1. Try to purchase at a venue during closed hours
2. **Verify**: Returns 400 with closing time info

---

## Test Cards Reference (Stripe Test Mode)

| Card | Behavior |
|---|---|
| `4242424242424242` | Succeeds |
| `4000000000000002` | Declined |
| `4000000000000341` | Attach succeeds, payment fails |
| `4000000000009995` | Insufficient funds |
| `4000000000000077` | Charge succeeds, dispute created |
