import * as cheerio from 'cheerio';
import { db } from '../db';
import { tequilas } from '../../shared/schema';
import { sql } from 'drizzle-orm';

async function test() {
  // Test Superbird
  const url = 'https://www.agavematchmaker.com/brands/2954-superbird';
  console.log('Fetching:', url);
  
  const response = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'text/html' }
  });
  
  const html = await response.text();
  const $ = cheerio.load(html);
  
  console.log('\nProducts found:');
  $('.product-list__item h2').each((_, el) => {
    const name = $(el).text().trim();
    console.log('  -', name);
  });
  
  // Try to insert a test product
  const testName = 'Test Product Blanco';
  console.log('\nTrying to insert test product...');
  
  try {
    const result = await db.insert(tequilas).values({
      name: testName,
      type: 'Blanco',
      brand: 'Superbird',
      brand_id: 7213, // Superbird's ID
      nom: '1607',
      region: 'Jalisco (Los Valles)',
      category: 'Tequila',
      rating: 0,
      panel_rating: 0,
      community_rating: 0,
      total_ratings: 0
    });
    console.log('Insert successful!', result);
  } catch (err: any) {
    console.log('Insert error:', err.message);
  }
  
  // Clean up test
  await db.delete(tequilas).where(sql`${tequilas.name} = ${testName}`);
  console.log('Cleaned up test product');
}

test().catch(console.error);
