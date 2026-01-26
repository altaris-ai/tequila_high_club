// Seed Script for Tequila High Club Stripe Products
// Run this script to create subscription tiers in Stripe
// Usage: npx tsx server/scripts/seed-stripe-products.ts

import { getUncachableStripeClient } from '../stripeClient';

async function seedProducts() {
  console.log('Starting Stripe product seeding...\n');
  
  const stripe = await getUncachableStripeClient();

  // Define subscription tiers
  const subscriptionTiers = [
    {
      name: 'Premium',
      description: 'For dedicated tequila enthusiasts - Unlimited scanning, all masterclasses, personalized recommendations',
      tier: 'premium',
      prices: [
        { amount: 999, interval: 'month' as const, nickname: 'Premium Monthly' },
        { amount: 9900, interval: 'year' as const, nickname: 'Premium Annual (Save $20)' },
      ],
    },
    {
      name: 'Aficionado',
      description: 'For passionate collectors - Priority support, virtual tastings, exclusive discounts, rare bottle raffles',
      tier: 'aficionado',
      prices: [
        { amount: 2900, interval: 'month' as const, nickname: 'Aficionado Monthly' },
        { amount: 29000, interval: 'year' as const, nickname: 'Aficionado Annual (Save $58)' },
      ],
    },
    {
      name: 'Collector',
      description: 'For elite connoisseurs - First access to limited releases, VIP distillery tours, concierge service',
      tier: 'collector',
      prices: [
        { amount: 9900, interval: 'month' as const, nickname: 'Collector Monthly' },
        { amount: 99900, interval: 'year' as const, nickname: 'Collector Annual (Save $189)' },
      ],
    },
  ];

  // Define one-time products (shot gifts)
  const shotGiftProducts = [
    {
      name: 'House Blanco Shot Gift',
      description: 'Send a friend a house blanco tequila shot at any partner venue',
      type: 'shot_gift',
      shotTier: 'house',
      price: 800, // $8.00
    },
    {
      name: 'Premium Reposado Shot Gift',
      description: 'Send a friend a premium reposado tequila shot at any partner venue',
      type: 'shot_gift',
      shotTier: 'premium',
      price: 1200, // $12.00
    },
    {
      name: 'Top Shelf Añejo Shot Gift',
      description: 'Send a friend a top shelf añejo tequila shot at any partner venue',
      type: 'shot_gift',
      shotTier: 'top_shelf',
      price: 2500, // $25.00
    },
  ];

  // Brand advertising products
  const advertisingProducts = [
    {
      name: 'Featured Hero Placement',
      description: 'Premium placement in the app hero section for maximum visibility',
      type: 'advertising',
      placement: 'featured_hero',
      prices: [
        { amount: 50000, interval: 'month' as const, nickname: 'Featured Hero Monthly' },
        { amount: 500000, interval: 'year' as const, nickname: 'Featured Hero Annual' },
      ],
    },
    {
      name: 'Sponsored Post',
      description: 'Promote your brand in the community feed',
      type: 'advertising',
      placement: 'sponsored_post',
      prices: [
        { amount: 25000, interval: 'month' as const, nickname: 'Sponsored Post Monthly' },
        { amount: 250000, interval: 'year' as const, nickname: 'Sponsored Post Annual' },
      ],
    },
    {
      name: 'Top 10 Feature',
      description: 'Feature your tequila in the Top 10 rankings',
      type: 'advertising',
      placement: 'top_10',
      prices: [
        { amount: 30000, interval: 'month' as const, nickname: 'Top 10 Feature Monthly' },
        { amount: 300000, interval: 'year' as const, nickname: 'Top 10 Feature Annual' },
      ],
    },
  ];

  // Create subscription products
  console.log('Creating subscription tier products...');
  for (const tier of subscriptionTiers) {
    // Check if product already exists
    const existingProducts = await stripe.products.search({
      query: `name:'${tier.name}' AND metadata['tier']:'${tier.tier}'`,
    });

    if (existingProducts.data.length > 0) {
      console.log(`  ✓ ${tier.name} already exists, skipping...`);
      continue;
    }

    const product = await stripe.products.create({
      name: tier.name,
      description: tier.description,
      metadata: {
        tier: tier.tier,
        type: 'subscription',
        platform: 'tequila_high_club',
      },
    });

    console.log(`  Created product: ${product.name} (${product.id})`);

    // Create prices for each product
    for (const priceConfig of tier.prices) {
      const price = await stripe.prices.create({
        product: product.id,
        unit_amount: priceConfig.amount,
        currency: 'usd',
        recurring: { interval: priceConfig.interval },
        nickname: priceConfig.nickname,
        metadata: {
          tier: tier.tier,
          interval: priceConfig.interval,
        },
      });
      console.log(`    - Created price: ${priceConfig.nickname} ($${priceConfig.amount / 100}/${priceConfig.interval}) - ${price.id}`);
    }
  }

  // Create shot gift products
  console.log('\nCreating shot gift products...');
  for (const shot of shotGiftProducts) {
    const existingProducts = await stripe.products.search({
      query: `name:'${shot.name}'`,
    });

    if (existingProducts.data.length > 0) {
      console.log(`  ✓ ${shot.name} already exists, skipping...`);
      continue;
    }

    const product = await stripe.products.create({
      name: shot.name,
      description: shot.description,
      metadata: {
        type: shot.type,
        shotTier: shot.shotTier,
        platform: 'tequila_high_club',
      },
    });

    const price = await stripe.prices.create({
      product: product.id,
      unit_amount: shot.price,
      currency: 'usd',
      metadata: {
        type: shot.type,
        shotTier: shot.shotTier,
      },
    });

    console.log(`  Created: ${shot.name} ($${shot.price / 100}) - ${price.id}`);
  }

  // Create advertising products
  console.log('\nCreating advertising products...');
  for (const ad of advertisingProducts) {
    const existingProducts = await stripe.products.search({
      query: `name:'${ad.name}'`,
    });

    if (existingProducts.data.length > 0) {
      console.log(`  ✓ ${ad.name} already exists, skipping...`);
      continue;
    }

    const product = await stripe.products.create({
      name: ad.name,
      description: ad.description,
      metadata: {
        type: ad.type,
        placement: ad.placement,
        platform: 'tequila_high_club',
      },
    });

    console.log(`  Created product: ${ad.name} (${product.id})`);

    for (const priceConfig of ad.prices) {
      const price = await stripe.prices.create({
        product: product.id,
        unit_amount: priceConfig.amount,
        currency: 'usd',
        recurring: { interval: priceConfig.interval },
        nickname: priceConfig.nickname,
        metadata: {
          type: ad.type,
          placement: ad.placement,
          interval: priceConfig.interval,
        },
      });
      console.log(`    - Created price: ${priceConfig.nickname} ($${priceConfig.amount / 100}/${priceConfig.interval}) - ${price.id}`);
    }
  }

  console.log('\n✅ Stripe product seeding complete!');
  console.log('Products will sync to your database via webhooks automatically.');
}

seedProducts()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Error seeding products:', error);
    process.exit(1);
  });
