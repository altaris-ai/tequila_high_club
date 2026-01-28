import { db } from '../db';
import { tequilas } from '@shared/schema';
import { sql } from 'drizzle-orm';
import * as fs from 'fs';

interface AgaveBrand {
  name: string;
  slug: string;
}

function generateSlug(brandName: string): string {
  // Convert brand name to AgaveMatchmaker URL slug format
  // Format: {id}-{lowercase-hyphenated-name}
  // Since we don't know the IDs, we'll try common patterns
  return brandName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove accents
    .replace(/[^a-z0-9\s-]/g, '') // Remove special chars
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens
    .replace(/^-|-$/g, ''); // Trim hyphens
}

async function main() {
  console.log('Fetching brands from database...');
  
  // Get unique brands from database
  const result = await db.execute(sql`
    SELECT DISTINCT brand FROM tequilas 
    WHERE brand IS NOT NULL AND brand != ''
    ORDER BY brand
  `);
  
  const brands: AgaveBrand[] = [];
  
  for (const row of result.rows) {
    const brandName = row.brand as string;
    const slug = generateSlug(brandName);
    if (slug) {
      brands.push({ name: brandName, slug });
    }
  }
  
  console.log(`Found ${brands.length} unique brands in database`);
  fs.writeFileSync('/tmp/db_brands.json', JSON.stringify(brands, null, 2));
  console.log('Saved to /tmp/db_brands.json');
}

main().catch(console.error);
