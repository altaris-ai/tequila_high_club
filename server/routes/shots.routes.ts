import type { Express } from "express";
import { isAuthenticated } from "../replit_integrations/auth";
import { db } from "../db";
import { storage } from "../storage";
import { getDbUser, checkDbRateLimit } from "../routes";
import { paymentAuditLog, refundRequests, shotGiftItems, users, notifications } from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";

export function registerShotsRoutes(app: Express) {
  app.post("/api/shot-gifts", isAuthenticated, async (req, res) => {
    try {
      const gift = await storage.createShotGift(req.body);
      res.json(gift);
    } catch (error) {
      console.error("Error creating shot gift:", error);
      res.status(500).json({ error: "Failed to create shot gift" });
    }
  });

  app.get("/api/shot-gifts/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const gift = await storage.getShotGift(id);
      if (!gift) {
        return res.status(404).json({ error: "Shot gift not found" });
      }
      res.json(gift);
    } catch (error) {
      console.error("Error fetching shot gift:", error);
      res.status(500).json({ error: "Failed to fetch shot gift" });
    }
  });

  app.get("/api/users/:id/sent-gifts", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const gifts = await storage.getUserSentGifts(userId);
      res.json(gifts);
    } catch (error) {
      console.error("Error fetching sent gifts:", error);
      res.status(500).json({ error: "Failed to fetch sent gifts" });
    }
  });

  app.get("/api/users/:id/received-gifts", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const gifts = await storage.getUserReceivedGifts(userId);
      res.json(gifts);
    } catch (error) {
      console.error("Error fetching received gifts:", error);
      res.status(500).json({ error: "Failed to fetch received gifts" });
    }
  });

  app.post("/api/shot-gifts/redeem", isAuthenticated, async (req, res) => {
    try {
      const { code } = req.body;
      if (!code) {
        return res.status(400).json({ error: "Redemption code is required" });
      }
      const gift = await storage.redeemShotGift(code);
      res.json(gift);
    } catch (error) {
      console.error("Error redeeming shot gift:", error);
      res.status(500).json({ error: "Failed to redeem shot gift" });
    }
  });

  app.post("/api/shots/purchase", isAuthenticated, async (req, res) => {
    try {
      const { recipientId, venueId, message, items, occasion, tipAmount, idempotencyKey } = req.body;
      
      const dbUser = await getDbUser(req);
      if (!dbUser) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const senderId = dbUser.id;
      
      // DB-backed rate limit: max 5 purchases per minute per user
      const rateLimitOk = await checkDbRateLimit(`purchase:${senderId}`, 5, 60000);
      if (!rateLimitOk) {
        return res.status(429).json({ error: "Too many purchases. Please wait a moment." });
      }
      
      if (!recipientId || !venueId || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      
      if (items.length > 20) {
        return res.status(400).json({ error: "Maximum 20 items per order" });
      }
      
      if (senderId === recipientId) {
        return res.status(400).json({ error: "Cannot send a shot to yourself" });
      }
      
      // Validate recipient exists
      const recipient = await storage.getUser(recipientId);
      if (!recipient) {
        return res.status(400).json({ error: "Recipient not found" });
      }
      
      // Idempotency: check if this request was already processed
      if (idempotencyKey) {
        const existingResult = await db.execute(sql`
          SELECT id, redemption_code, stripe_payment_intent_id, status
          FROM shot_gifts
          WHERE idempotency_key = ${idempotencyKey} AND sender_id = ${senderId}
          LIMIT 1
        `);
        if (existingResult.rows.length > 0) {
          const existing = existingResult.rows[0];
          return res.json({
            shotGiftId: existing.id,
            redemptionCode: existing.redemption_code,
            duplicate: true,
            status: existing.status,
          });
        }
      }
      
      let subtotal = 0;
      for (const item of items) {
        if (!item.name || !item.category || !item.unitPrice || !item.quantity) {
          return res.status(400).json({ error: "Each item must have name, category, unitPrice, and quantity" });
        }
        if (item.unitPrice <= 0 || item.quantity <= 0 || item.quantity > 100) {
          return res.status(400).json({ error: "Invalid price or quantity" });
        }
        subtotal += item.unitPrice * item.quantity;
      }
      
      const validOccasions = ['birthday', 'celebration', 'congrats', 'thank-you', 'just-because'];
      const sanitizedOccasion = occasion && validOccasions.includes(occasion) ? occasion : null;
      const sanitizedTip = tipAmount && !isNaN(parseFloat(tipAmount)) && parseFloat(tipAmount) >= 0 ? parseFloat(tipAmount) : 0;
      
      let totalAmount = parseFloat((subtotal + sanitizedTip).toFixed(2));
      
      if (totalAmount > 10000) {
        return res.status(400).json({ error: "Order total cannot exceed $10,000" });
      }
      
      const venue = await storage.getVenue(venueId);
      if (!venue || !venue.isActive) {
        return res.status(400).json({ error: "Invalid or inactive venue" });
      }
      
      // Server-side price validation: fetch venue menu items from DB
      const venueMenuResult = await db.execute(sql`
        SELECT * FROM venue_menu_items WHERE venue_id = ${venueId} AND is_available = true
      `);
      const venueMenuRows = venueMenuResult.rows;
      
      if (venueMenuRows.length > 0) {
        subtotal = 0;
        for (const item of items) {
          const menuMatch = venueMenuRows.find((m: any) =>
            (m.custom_name || '').toLowerCase() === (item.name || '').toLowerCase() &&
            (m.category || '').toLowerCase() === (item.category || '').toLowerCase()
          );
          if (!menuMatch) {
            return res.status(400).json({ error: "Item not available at this venue" });
          }
          item.unitPrice = parseFloat(menuMatch.price as string);
          subtotal += item.unitPrice * item.quantity;
        }
        totalAmount = parseFloat((subtotal + sanitizedTip).toFixed(2));
      }
      
      // Check venue hours (handles overnight hours like 8pm-2am)
      if (venue.openingHours) {
        const now = new Date();
        const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const today = dayNames[now.getDay()];
        const hours = venue.openingHours as Record<string, any>;
        const todayHours = hours[today];
        if (todayHours && todayHours.closed === true) {
          return res.status(400).json({ error: "This venue is currently closed. Try again during business hours." });
        }
        if (todayHours && todayHours.open && todayHours.close) {
          const currentTime = now.getHours() * 100 + now.getMinutes();
          const openTime = parseInt(todayHours.open.replace(':', ''));
          const closeTime = parseInt(todayHours.close.replace(':', ''));
          
          let isOpen: boolean;
          if (closeTime > openTime) {
            isOpen = currentTime >= openTime && currentTime <= closeTime;
          } else {
            isOpen = currentTime >= openTime || currentTime <= closeTime;
          }
          
          if (!isOpen) {
            return res.status(400).json({ error: `This venue is open ${todayHours.open} - ${todayHours.close}. Try again during business hours.` });
          }
        }
      }
      
      // Revenue split: 70% venue, 30% platform (on subtotal, not tip)
      const platformFee = parseFloat((subtotal * 0.30).toFixed(2));
      const venuePayout = parseFloat((subtotal - platformFee + sanitizedTip).toFixed(2));
      const redemptionCode = `THC-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 90);
      
      const currency = (venue as any).currency || 'usd';
      
      const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

      if (stripeSecretKey) {
        // STRIPE MODE: Create gift in 'pending_payment' status, only activate after webhook confirms payment
        const shotGift = await storage.createShotGift({
          senderId,
          recipientId,
          venueId,
          message,
          occasion: sanitizedOccasion,
          tipAmount: sanitizedTip.toString(),
          amount: totalAmount.toString(),
          platformFee: platformFee.toString(),
          venuePayout: venuePayout.toString(),
          expiresAt,
        });
        
        await storage.updateShotGift(shotGift.id, {
          redemptionCode,
          status: 'pending_payment',
          ...(idempotencyKey ? {} : {}),
        });
        
        // Store idempotency key if provided
        if (idempotencyKey) {
          await db.execute(sql`
            UPDATE shot_gifts SET idempotency_key = ${idempotencyKey} WHERE id = ${shotGift.id}
          `);
        }
        
        const giftItems = await storage.createShotGiftItems(
          items.map((item: any) => ({
            shotGiftId: shotGift.id,
            itemName: item.name,
            itemCategory: item.category,
            quantity: item.quantity,
            unitPrice: item.unitPrice.toString(),
            totalPrice: (item.unitPrice * item.quantity).toString(),
            description: item.description || null,
          }))
        );
        
        const { getUncachableStripeClient } = await import('../stripeClient');
        const stripe = await getUncachableStripeClient();
        
        const lineItems: any[] = items.map((item: any) => ({
          price_data: {
            currency,
            product_data: {
              name: item.name,
              description: item.description || `${item.category} gift`,
            },
            unit_amount: Math.round(item.unitPrice * 100),
          },
          quantity: item.quantity,
        }));
        
        if (sanitizedTip > 0) {
          lineItems.push({
            price_data: {
              currency,
              product_data: {
                name: 'Tip',
                description: 'Gratuity for bartender',
              },
              unit_amount: Math.round(sanitizedTip * 100),
            },
            quantity: 1,
          });
        }
        
        const session = await stripe.checkout.sessions.create({
          payment_method_types: ['card'],
          line_items: lineItems,
          mode: 'payment',
          success_url: `${req.headers.origin || 'https://localhost:5000'}/checkout/success?session_id={CHECKOUT_SESSION_ID}&code=${redemptionCode}`,
          cancel_url: `${req.headers.origin || 'https://localhost:5000'}/checkout/cancelled?gift_id=${shotGift.id}`,
          metadata: {
            shotGiftId: shotGift.id.toString(),
            redemptionCode,
            senderId: senderId.toString(),
            recipientId: recipientId.toString(),
            venueId: venueId.toString(),
          },
        });
        
        await storage.updateShotGift(shotGift.id, { stripePaymentIntentId: session.id });
        
        await db.insert(paymentAuditLog).values({
          eventType: 'purchase_initiated',
          shotGiftId: shotGift.id,
          userId: senderId,
          amount: totalAmount.toString(),
          status: 'pending_payment',
          metadata: { venueId, recipientId, itemCount: items.length, sessionId: session.id },
        });
        
        if (recipientId) {
          try {
            await db.insert(notifications).values({
              userId: recipientId,
              type: 'shot_received',
              content: `You received a tequila shot gift!`,
              actorId: senderId,
              isRead: false,
            });
          } catch (e) {
            console.error("Failed to create notification:", e);
          }
        }
        
        res.json({ checkoutUrl: session.url, shotGiftId: shotGift.id, redemptionCode });
      } else {
        // NO STRIPE KEY: Demo/dev mode - create as 'pending_payment', NOT 'paid'
        const shotGift = await storage.createShotGift({
          senderId,
          recipientId,
          venueId,
          message,
          occasion: sanitizedOccasion,
          tipAmount: sanitizedTip.toString(),
          amount: totalAmount.toString(),
          platformFee: platformFee.toString(),
          venuePayout: venuePayout.toString(),
          expiresAt,
        });
        
        await storage.updateShotGift(shotGift.id, { redemptionCode, status: 'pending_payment' });
        
        if (idempotencyKey) {
          await db.execute(sql`
            UPDATE shot_gifts SET idempotency_key = ${idempotencyKey} WHERE id = ${shotGift.id}
          `);
        }
        
        const giftItems = await storage.createShotGiftItems(
          items.map((item: any) => ({
            shotGiftId: shotGift.id,
            itemName: item.name,
            itemCategory: item.category,
            quantity: item.quantity,
            unitPrice: item.unitPrice.toString(),
            totalPrice: (item.unitPrice * item.quantity).toString(),
            description: item.description || null,
          }))
        );
        
        if (recipientId) {
          try {
            await db.insert(notifications).values({
              userId: recipientId,
              type: 'shot_received',
              content: `You received a tequila shot gift!`,
              actorId: senderId,
              isRead: false,
            });
          } catch (e) {
            console.error("Failed to create notification:", e);
          }
        }
        
        res.json({
          shotGift,
          items: giftItems,
          redemptionCode,
          mode: 'demo',
          note: 'Gift created in pending_payment status. In production, Stripe webhook will activate it.',
        });
      }
    } catch (error) {
      console.error("Error purchasing shot:", error);
      res.status(500).json({ error: "Failed to process purchase" });
    }
  });
  
  // Shot gift payment confirmation via Stripe webhook (handled by main webhook in index.ts)
  // This endpoint is kept for backwards compatibility but defers to the centralized handler
  app.post("/api/webhooks/stripe", async (_req, res) => {
    res.status(200).json({ received: true, note: 'Use /api/stripe/webhook for verified webhooks' });
  });

  // Get user's sent shots (supports auth or explicit userId)
  app.get("/api/shots/sent/:userId?", isAuthenticated, async (req, res) => {
    try {
      let userId: number;
      if (req.params.userId) {
        userId = parseInt(req.params.userId);
      } else {
        const dbUser = await getDbUser(req);
        if (!dbUser) return res.status(401).json({ error: "Authentication required" });
        userId = dbUser.id;
      }
      const shots = await storage.getSentShots(userId);
      res.json(shots);
    } catch (error) {
      console.error("Error fetching sent shots:", error);
      res.status(500).json({ error: "Failed to fetch sent shots" });
    }
  });

  // Get user's received shots (supports auth or explicit userId)
  app.get("/api/shots/received/:userId?", isAuthenticated, async (req, res) => {
    try {
      let userId: number;
      if (req.params.userId) {
        userId = parseInt(req.params.userId);
      } else {
        const dbUser = await getDbUser(req);
        if (!dbUser) return res.status(401).json({ error: "Authentication required" });
        userId = dbUser.id;
      }
      const shots = await storage.getReceivedShots(userId);
      res.json(shots);
    } catch (error) {
      console.error("Error fetching received shots:", error);
      res.status(500).json({ error: "Failed to fetch received shots" });
    }
  });

  // Get shot gift status (for polling after Stripe redirect)
  app.get("/api/shots/:id/status", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const dbUser = await getDbUser(req);
      if (!dbUser) {
        return res.status(401).json({ error: "Authentication required" });
      }
      
      const shot = await storage.getShotGift(id);
      if (!shot) {
        return res.status(404).json({ error: "Shot gift not found" });
      }
      
      if (shot.senderId !== dbUser.id && shot.recipientId !== dbUser.id) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      res.json({
        status: shot.status,
        redemptionCode: shot.redemptionCode,
        updatedAt: shot.createdAt,
      });
    } catch (error) {
      console.error("Error fetching shot status:", error);
      res.status(500).json({ error: "Failed to fetch shot status" });
    }
  });

  app.get("/api/shots/by-code/:code/status", async (req, res) => {
    try {
      const code = req.params.code;
      if (!code) return res.status(400).json({ error: "Missing code" });

      const dbUser = await getDbUser(req);
      if (!dbUser) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const result = await db.execute(sql`
        SELECT id, status, redemption_code, created_at, sender_id, recipient_id
        FROM shot_gifts
        WHERE redemption_code = ${code}
        LIMIT 1
      `);
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Gift not found" });
      }
      const shot = result.rows[0] as any;

      if (shot.sender_id !== dbUser.id && shot.recipient_id !== dbUser.id) {
        return res.status(403).json({ error: "Access denied" });
      }

      res.json({
        status: shot.status,
        redemptionCode: shot.redemption_code,
        updatedAt: shot.created_at,
      });
    } catch (error) {
      console.error("Error fetching shot status by code:", error);
      res.status(500).json({ error: "Failed to fetch status" });
    }
  });

  // Get shot gift items
  app.get("/api/shots/:id/items", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const items = await storage.getShotGiftItems(id);
      res.json(items);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch items" });
    }
  });

  // Get shot by redemption code (for voucher display) - includes items and venue
  app.get("/api/shots/redeem/:code", async (req, res) => {
    try {
      const code = req.params.code;
      const shot = await storage.getShotByRedemptionCode(code);
      if (!shot) {
        return res.status(404).json({ error: "Shot not found" });
      }
      const items = await storage.getShotGiftItems(shot.id);
      const venue = await storage.getVenue(shot.venueId);
      res.json({ ...shot, items, venue });
    } catch (error) {
      console.error("Error fetching shot:", error);
      res.status(500).json({ error: "Failed to fetch shot" });
    }
  });

  // Confirm shot redemption (bartender taps button)
  app.post("/api/shots/confirm/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const shot = await storage.getShotGift(id);
      
      if (!shot) {
        return res.status(404).json({ error: "Shot not found" });
      }
      
      if (shot.status === 'redeemed') {
        return res.status(400).json({ error: "Shot already redeemed" });
      }
      
      if (shot.status === 'pending_payment') {
        return res.status(400).json({ error: "Payment has not been confirmed yet" });
      }
      
      if (shot.status === 'expired') {
        return res.status(400).json({ error: "Shot has expired" });
      }
      
      if (shot.status === 'refunded') {
        return res.status(400).json({ error: "Shot was refunded" });
      }
      
      if (new Date() > new Date(shot.expiresAt)) {
        await storage.updateShotGift(id, { status: 'expired' });
        return res.status(400).json({ error: "Shot has expired" });
      }
      
      const giftItems = await storage.getShotGiftItems(id);
      for (const item of giftItems) {
        if ((item.redeemedQuantity || 0) < item.quantity) {
          await db.update(shotGiftItems)
            .set({ redeemedQuantity: item.quantity })
            .where(eq(shotGiftItems.id, item.id));
        }
      }

      const updatedShot = await storage.updateShotGift(id, {
        status: 'redeemed',
        redeemedAt: new Date()
      });
      
      await storage.createNotification({
        userId: shot.senderId,
        type: 'shot_redeemed',
        title: 'Your gift was redeemed!',
        body: `Your $${shot.amount} shot gift has been redeemed at the venue.`,
        data: { shotGiftId: id },
      });
      
      res.json(updatedShot);
    } catch (error) {
      console.error("Error confirming shot:", error);
      res.status(500).json({ error: "Failed to confirm shot redemption" });
    }
  });

  app.post("/api/shots/partial-redeem/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { items } = req.body as { items: { itemId: number; quantity: number }[] };

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Items array is required" });
      }

      const shot = await storage.getShotGift(id);
      if (!shot) return res.status(404).json({ error: "Shot not found" });
      if (shot.status === 'redeemed') return res.status(400).json({ error: "Already fully redeemed" });
      if (shot.status === 'pending_payment') return res.status(400).json({ error: "Payment not confirmed" });
      if (shot.status === 'expired' || new Date() > new Date(shot.expiresAt)) {
        if (shot.status !== 'expired') await storage.updateShotGift(id, { status: 'expired' });
        return res.status(400).json({ error: "Shot has expired" });
      }
      if (shot.status === 'refunded') return res.status(400).json({ error: "Shot was refunded" });

      const giftItems = await storage.getShotGiftItems(id);

      for (const redeemItem of items) {
        const giftItem = giftItems.find(gi => gi.id === redeemItem.itemId);
        if (!giftItem) return res.status(400).json({ error: `Item ${redeemItem.itemId} not found` });
        if (redeemItem.quantity < 1) return res.status(400).json({ error: "Quantity must be at least 1" });
        const remaining = giftItem.quantity - (giftItem.redeemedQuantity || 0);
        if (redeemItem.quantity > remaining) {
          return res.status(400).json({ error: `Cannot redeem ${redeemItem.quantity} of "${giftItem.itemName}" — only ${remaining} remaining` });
        }
      }

      for (const redeemItem of items) {
        const giftItem = giftItems.find(gi => gi.id === redeemItem.itemId)!;
        const newRedeemed = (giftItem.redeemedQuantity || 0) + redeemItem.quantity;
        await db.update(shotGiftItems)
          .set({ redeemedQuantity: newRedeemed })
          .where(eq(shotGiftItems.id, redeemItem.itemId));
      }

      const updatedItems = await storage.getShotGiftItems(id);
      const allFullyRedeemed = updatedItems.every(item => (item.redeemedQuantity || 0) >= item.quantity);
      const someRedeemed = updatedItems.some(item => (item.redeemedQuantity || 0) > 0);

      let newStatus = shot.status;
      if (allFullyRedeemed) {
        newStatus = 'redeemed';
        await storage.updateShotGift(id, { status: 'redeemed', redeemedAt: new Date() });
      } else if (someRedeemed) {
        newStatus = 'partially_redeemed';
        await storage.updateShotGift(id, { status: 'partially_redeemed' });
      }

      const itemNames = items.map(i => {
        const gi = giftItems.find(g => g.id === i.itemId);
        return `${i.quantity}x ${gi?.itemName}`;
      }).join(', ');

      await storage.createNotification({
        userId: shot.senderId,
        type: 'shot_redeemed',
        title: allFullyRedeemed ? 'Your gift was fully redeemed!' : 'Your gift was partially redeemed',
        body: `${itemNames} redeemed at the venue.`,
        data: { shotGiftId: id, partial: !allFullyRedeemed },
      });

      res.json({ status: newStatus, items: updatedItems });
    } catch (error) {
      console.error("Error partially redeeming shot:", error);
      res.status(500).json({ error: "Failed to partially redeem" });
    }
  });

  app.post("/api/shots/:id/forward", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { newRecipientId, message } = req.body;

      if (!newRecipientId) return res.status(400).json({ error: "New recipient is required" });

      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Authentication required" });

      const shot = await storage.getShotGift(id);
      if (!shot) return res.status(404).json({ error: "Shot not found" });
      if (shot.recipientId !== dbUser.id) return res.status(403).json({ error: "Only the recipient can forward a gift" });
      if (shot.status !== 'paid' && shot.status !== 'partially_redeemed') {
        return res.status(400).json({ error: "Can only forward active gifts" });
      }
      if (new Date() > new Date(shot.expiresAt)) {
        await storage.updateShotGift(id, { status: 'expired' });
        return res.status(400).json({ error: "Shot has expired" });
      }
      if (newRecipientId === shot.senderId) return res.status(400).json({ error: "Cannot forward back to the sender" });
      if (newRecipientId === dbUser.id) return res.status(400).json({ error: "Cannot forward to yourself" });

      const newRecipient = await storage.getUser(newRecipientId);
      if (!newRecipient) return res.status(404).json({ error: "Recipient not found" });

      await storage.updateShotGift(id, { recipientId: newRecipientId });

      await storage.createNotification({
        userId: newRecipientId,
        type: 'shot_received',
        title: 'You received a forwarded gift!',
        body: `${dbUser.username} forwarded a $${shot.amount} shot gift to you${message ? `: "${message}"` : ''}`,
        data: { shotGiftId: id, forwardedBy: dbUser.id },
      });

      await storage.createNotification({
        userId: shot.senderId,
        type: 'shot_forwarded',
        title: 'Your gift was forwarded',
        body: `${dbUser.username} forwarded your gift to ${newRecipient.username || newRecipient.displayName}`,
        data: { shotGiftId: id },
      });

      res.json({ success: true, newRecipientId });
    } catch (error) {
      console.error("Error forwarding shot:", error);
      res.status(500).json({ error: "Failed to forward gift" });
    }
  });

  // ============================================
  // SHOT LEADERBOARD & RATINGS
  // ============================================

  app.get("/api/shots/leaderboard", async (_req, res) => {
    try {
      const result = await db.execute(sql`
        SELECT sg.sender_id, u.username, u.display_name, u.avatar,
               COUNT(*) as total_gifts, SUM(CAST(sg.amount AS numeric)) as total_spent
        FROM shot_gifts sg
        JOIN users u ON sg.sender_id = u.id
        WHERE sg.status IN ('paid', 'redeemed')
        GROUP BY sg.sender_id, u.username, u.display_name, u.avatar
        ORDER BY total_gifts DESC
        LIMIT 20
      `);
      res.json(result.rows);
    } catch (error) {
      console.error("Leaderboard error:", error);
      res.json([]);
    }
  });

  app.post("/api/shots/cleanup-abandoned", async (_req, res) => {
    try {
      const result = await db.execute(sql`
        DELETE FROM shot_gifts
        WHERE status = 'pending_payment'
          AND created_at < NOW() - INTERVAL '1 hour'
        RETURNING id
      `);
      // Also cleanup old rate limit entries
      await db.execute(sql`
        DELETE FROM rate_limits WHERE created_at < NOW() - INTERVAL '10 minutes'
      `);
      res.json({ cleaned: result.rows.length });
    } catch (error) {
      console.error("Cleanup error:", error);
      res.status(500).json({ error: "Failed to cleanup" });
    }
  });

  // Auto-expire pending shots and return stats
  app.post("/api/shots/expire-check", async (_req, res) => {
    try {
      const result = await db.execute(sql`
        UPDATE shot_gifts
        SET status = 'expired'
        WHERE status IN ('pending', 'paid')
          AND expires_at < NOW()
        RETURNING id, sender_id, amount
      `);
      const expiredCount = result.rows.length;
      for (const row of result.rows) {
        await storage.createNotification({
          userId: parseInt(row.sender_id as string),
          type: 'shot_expired',
          title: 'Gift expired',
          body: `Your $${row.amount} gift has expired and is eligible for refund.`,
          data: { shotGiftId: parseInt(row.id as string) },
        });
      }
      res.json({ expired: expiredCount, message: `${expiredCount} shots marked as expired` });
    } catch (error) {
      console.error("Expire check error:", error);
      res.status(500).json({ error: "Failed to check expiry" });
    }
  });

  app.post("/api/shots/:id/request-refund", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { reason } = req.body;
      
      const dbUser = await getDbUser(req);
      if (!dbUser) {
        return res.status(401).json({ error: "Authentication required" });
      }
      
      if (!reason || reason.trim().length === 0) {
        return res.status(400).json({ error: "Reason is required" });
      }
      
      const shot = await storage.getShotGift(id);
      if (!shot) return res.status(404).json({ error: "Shot gift not found" });
      if (shot.senderId !== dbUser.id) return res.status(403).json({ error: "Only the sender can request a refund" });
      if (shot.status !== 'paid') return res.status(400).json({ error: "Only paid, unredeemed gifts can be refunded" });
      
      const existingRequest = await db.select().from(refundRequests)
        .where(and(eq(refundRequests.shotGiftId, id), eq(refundRequests.status, 'pending')))
        .limit(1);
      if (existingRequest.length > 0) {
        return res.status(400).json({ error: "A refund request is already pending for this gift" });
      }
      
      const [request] = await db.insert(refundRequests).values({
        shotGiftId: id,
        userId: dbUser.id,
        reason: reason.trim(),
        status: 'pending',
      }).returning();
      
      await db.insert(paymentAuditLog).values({
        eventType: 'refund_requested',
        shotGiftId: id,
        userId: dbUser.id,
        amount: shot.amount,
        status: 'pending',
        metadata: { refundRequestId: request.id, reason: reason.trim() },
      });
      
      res.json(request);
    } catch (error) {
      console.error("Error creating refund request:", error);
      res.status(500).json({ error: "Failed to create refund request" });
    }
  });
}
