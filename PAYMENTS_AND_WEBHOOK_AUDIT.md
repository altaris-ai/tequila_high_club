# Payments & Webhook Audit — Tequila High Club

## Audit Date: March 2026

---

## 1. Membership Subscriptions

**Flow**: User selects tier on `/membership` → `POST /api/stripe/create-subscription-checkout` → Stripe Checkout (mode: subscription) → webhook `checkout.session.completed` + `customer.subscription.created`

**Status**: Functional with the following notes:

| Area | Finding | Status |
|---|---|---|
| Stripe Customer Creation | Get-or-create pattern ensures no duplicates | OK |
| Tier Mapping | Webhook reads `metadata.tier` from Stripe product | OK |
| Subscription Cancellation | Resets to `free` tier, clears `stripeSubscriptionId` | OK |
| Customer Portal | Portal session creation via `/api/stripe/customer-portal` | OK |
| Past-Due Handling | `handleSubscriptionUpdate` only upgrades on `active`/`trialing` status — past_due correctly keeps current tier | OK |
| Invoice Failure | `invoice.payment_failed` logged to `paymentAuditLog` with attempt count | OK |

---

## 2. Send-a-Shot Gifting

**Flow**: User selects venue + items + recipient → `POST /api/shots/purchase` → Stripe Checkout (mode: payment) → webhook `checkout.session.completed` → gift status `pending_payment` → `paid`

| Area | Finding | Status |
|---|---|---|
| Idempotency | `idempotencyKey` checks existing gift before creating duplicate | OK |
| Rate Limiting | DB-backed rate limit: 5 purchases/min per user | OK |
| Server-Side Price Validation | Prices re-fetched from `venue_menu_items` DB — client prices ignored | OK |
| Revenue Split | 70% venue / 30% platform on subtotal (tip goes to venue) | OK |
| Max Order Limit | $10,000 cap enforced | OK |
| Venue Hours Check | Handles overnight hours (e.g., 8pm–2am) correctly | OK |
| **Premature Notification** | **FIXED**: Was sending `shot_received` notification before payment confirmed. Removed — webhook now handles it | FIXED |
| Redemption Code | Generated at purchase time, attached to Stripe metadata | OK |
| Expiration | 90-day default; `/api/shots/expire-check` marks expired gifts | OK |
| Refund Flow | `request-refund` checks sender ownership, prevents duplicate requests | OK |
| Dispute Handling | `charge.dispute.created` marks gift as `disputed`, notifies sender | OK |
| Refund Webhook | `charge.refunded` marks gift as `refunded`, notifies sender | OK |

---

## 3. Seller Stripe Connect Onboarding

**Flow**: `POST /api/stripe/venue-onboarding` → creates Express account → generates onboarding link → seller completes Stripe flow → redirect to `/venue-dashboard`

| Area | Finding | Status |
|---|---|---|
| Account Type | Express (Stripe-hosted onboarding UI) | OK |
| Capabilities | `card_payments` + `transfers` requested | OK |
| Metadata | `venueId`, `venueName`, `platform` attached | OK |
| Account Link | `account_onboarding` type with refresh + return URLs | OK |
| Seller Dashboard | Login link via `stripe.accounts.createLoginLink` | OK |

---

## 4. Live Shopping Cart / Checkout

**Flow**: User adds items to cart → `POST /api/live-shopping/checkout` → creates `pending` order → Stripe Checkout → webhook confirms → order status `paid`

| Area | Finding | Status |
|---|---|---|
| Single-Seller Constraint | Enforced at checkout — rejects multi-seller carts | OK |
| Stock Validation | Checked at add-to-cart AND at checkout | OK |
| Flash Deal Pricing | Resolves `specialPrice` from `liveStreamProducts` with expiry check | OK |
| **Checkout URL Mismatch** | **FIXED**: Live shopping used `/checkout-success` but route was `/checkout/success` → 404 post-payment | FIXED |
| **Cart Cleared Pre-Payment** | **FIXED**: Cart was emptied before Stripe redirect. Now cleared in webhook after confirmed payment | FIXED |
| **Checkout Idempotency** | **FIXED**: No guard against double-submit. Added 5-minute pending order check — returns 409 on duplicate | FIXED |
| **Stale Order Cleanup** | **FIXED**: Added `POST /api/live-shopping/cleanup-stale-orders` (admin-only) to cancel pending orders >2 hours old | FIXED |

---

## 5. Order Creation After Checkout

**Flow**: Order created with `pending` status before Stripe redirect. Webhook updates to `paid` with shipping details.

| Area | Finding | Status |
|---|---|---|
| Order Creation | Created atomically with order items before Stripe session | OK |
| Status Guard | Webhook checks `status === 'pending'` before updating to `paid` — idempotent | OK |
| Shipping Capture | Extracted from Stripe session `shipping_details` or `customer_details` | OK |
| Order Ownership | `/api/live-shopping/orders/:id` filters by `buyerId` — no cross-user access | OK |
| Seller Order Access | `/api/live-shopping/sellers/me/orders` filters by `sellerId` | OK |

---

## 6. Stock Decrements

| Area | Finding | Status |
|---|---|---|
| Decrement Timing | Happens in webhook after payment confirmation, not at checkout | OK |
| Negative Stock Guard | Uses `GREATEST(0, stock - quantity)` — cannot go below zero | OK |
| Race Condition | Stock checked at checkout but not reserved. Between checkout and payment, another buyer could oversell. This is an accepted tradeoff for simplicity — `GREATEST(0,...)` prevents negative inventory but doesn't prevent selling unavailable items | KNOWN RISK |
| No Stock Restoration on Cancel | If a pending order is cancelled/expires, stock is NOT reserved so no restoration needed | OK (by design) |

---

## 7. Platform Fee Handling

| Area | Finding | Status |
|---|---|---|
| Shot Gifts | 30% platform fee on subtotal (tip excluded) | OK |
| Live Shopping | 10% platform fee on order total | OK |
| Stripe Connect Split | `application_fee_amount` + `transfer_data.destination` on payment intent | OK |
| Fee Stored | `platformFee` and `sellerPayout` stored on every order record | OK |
| Non-Connect Fallback | If seller not onboarded to Stripe Connect, payment goes to platform (no `transfer_data`) | OK |

---

## 8. Checkout Success / Cancelled Pages

| Area | Finding | Status |
|---|---|---|
| **Success Page (Shot Gifts)** | Polls `/api/shots/by-code/:code/status` until `paid` — shows spinner, then confirmation with redemption code | OK |
| **Success Page (Live Shopping)** | **FIXED**: Now polls `/api/live-shopping/orders/:id` until `paid` — shows order confirmation with total | FIXED |
| **Cancel Page (Shot Gifts)** | Shows "Try Again" → `/send-shot` | OK |
| **Cancel Page (Live Shopping)** | **FIXED**: Now shows "Back to Shopping" → `/club` with appropriate messaging | FIXED |
| Timeout Handling | Both flows cap polling at 30 attempts (60s), then show "check your orders" fallback | OK |
| Invalid Link Guard | Missing code/orderId shows "Invalid Link" with navigation | OK |

---

## 9. Webhook Processing

| Area | Finding | Status |
|---|---|---|
| Signature Verification | Handled by `stripe-replit-sync` library via `processWebhook(payload, signature)` | OK |
| Raw Body Preservation | Webhook route registered BEFORE `express.json()` with `express.raw()` | OK |
| **Idempotency Race Condition** | **FIXED**: Was check-then-process-then-insert (TOCTOU). Now check-then-process-then-INSERT ON CONFLICT DO NOTHING — event recorded only after successful processing so Stripe retries on failure | FIXED |
| Event Types Handled | 8 event types: subscription CRUD, checkout completed, invoice paid/failed, dispute created/closed, charge refunded | OK |
| Audit Trail | All events logged to `paymentAuditLog` with Stripe event IDs | OK |
| Live Shopping Handler | Separate `handleLiveShoppingCheckout` with order status guard | OK |
| Shot Gift Handler | Updates status to `paid`, sends notifications + emails | OK |

---

## 10. Payout/Account Status Visibility in Seller Dashboard

| Area | Finding | Status |
|---|---|---|
| Stripe Status Banner | Shows `approved`/`pending`/`rejected`/`suspended` status | OK |
| Stripe Dashboard Link | `stripe.accounts.createLoginLink` provides direct access to Stripe Express dashboard for payout visibility | OK |
| Revenue Analytics | Total revenue, net seller revenue, platform fees — real data from orders | OK |
| Top Products | Aggregated from `liveShoppingOrderItems` | OK |
| Stream Performance | Revenue/orders per stream with viewer stats | OK |
| Order Fulfillment | Ship (with tracking) → Deliver workflow with status guards | OK |

---

## Access Control Fixes

| Endpoint | Issue | Fix |
|---|---|---|
| `GET /api/notifications/:userId` | No auth — anyone could read any user's notifications | Added `isAuthenticated` + ownership check |
| `GET /api/notifications/:userId/unread-count` | No auth | Added `isAuthenticated` + ownership check |
| `POST /api/shots/cleanup-abandoned` | No auth — anyone could trigger cleanup | Added `isAuthenticated` + `adminMiddleware` |
| `POST /api/shots/expire-check` | No auth — anyone could expire gifts | Added `isAuthenticated` + `adminMiddleware` |

---

## Architecture Notes

### Two Payment Systems
1. **Shot Gifts**: Venue-centric, uses Stripe Connect with venue accounts, 70/30 split
2. **Live Shopping**: Seller-centric, uses Stripe Connect with seller accounts, 90/10 split

### Stripe Integration Stack
- `stripe-replit-sync` for automated data mirroring (products, prices, customers, subscriptions → `stripe.*` schema)
- Custom `WebhookHandlers` class for business logic side effects
- `StripeService` class for all Stripe API operations
- `stripeClient` module for credential management (env var or Replit connector)

### Payment State Machines
**Shot Gift**: `pending_payment` → `paid` → `redeemed` (or `expired` / `disputed` / `refunded`)
**Live Shopping Order**: `pending` → `paid` → `shipped` → `delivered` (or `cancelled` / `refunded`)
**Subscription**: `active` / `trialing` / `past_due` / `canceled`
