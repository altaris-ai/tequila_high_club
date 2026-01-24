import { db } from '../db';
import { tequilas } from '../../shared/schema';
import { sql } from 'drizzle-orm';

async function main() {
  // Add Superbird products
  const brandId = 7213;
  const products = [
    { name: 'Superbird Blanco Tequila', type: 'Blanco' },
    { name: 'Superbird Reposado Tequila', type: 'Reposado' }
  ];
  
  for (const p of products) {
    const existing = await db.execute(sql`
      SELECT id FROM tequilas WHERE brand_id = ${brandId} AND LOWER(name) = LOWER(${p.name}) LIMIT 1
    `);
    
    if (existing.rows.length === 0) {
      await db.insert(tequilas).values({
        name: p.name,
        type: p.type,
        brand: 'Superbird',
        brand_id: brandId,
        nom: '1607',
        region: 'Jalisco (Los Valles)',
        category: 'Tequila',
        rating: 0,
        panel_rating: 0,
        community_rating: 0,
        total_ratings: 0
      });
      console.log(`Added: ${p.name}`);
    } else {
      console.log(`Exists: ${p.name}`);
    }
  }
  
  // Verify
  const count = await db.execute(sql`SELECT COUNT(*) as count FROM tequilas WHERE brand_id = ${brandId}`);
  console.log(`Superbird now has ${count.rows[0].count} products`);
}

main().catch(console.error);
