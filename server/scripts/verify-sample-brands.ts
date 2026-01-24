import { db } from '../db';
import { sql } from 'drizzle-orm';

const AGAVE_BASE = 'https://www.agavematchmaker.com';

async function fetchPage(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml',
      }
    });
    if (response.ok) return await response.text();
    return null;
  } catch (e) {
    return null;
  }
}

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

function extractProducts(html: string): string[] {
  const products: string[] = [];
  
  // Pattern 1: Links to agave_spirits
  const linkRegex = /<a[^>]*href="\/agave_spirits\/\d+"[^>]*>([^<]+)<\/a>/gi;
  let match;
  while ((match = linkRegex.exec(html)) !== null) {
    const name = match[1].trim();
    if (name.length > 3 && name.length < 200) {
      products.push(name);
    }
  }
  
  return [...new Set(products)];
}

async function findBrandPage(brandName: string): Promise<{ url: string; products: string[] } | null> {
  const slug = generateSlug(brandName);
  
  // Try multiple ID ranges
  for (let id = 1; id <= 4000; id++) {
    const url = `${AGAVE_BASE}/brands/${id}-${slug}`;
    const html = await fetchPage(url);
    if (html && html.toLowerCase().includes(brandName.toLowerCase())) {
      const products = extractProducts(html);
      return { url, products };
    }
    
    // Try without ID prefix using redirect
    if (id === 1) {
      const altUrl = `${AGAVE_BASE}/brands/${slug}`;
      const altHtml = await fetchPage(altUrl);
      if (altHtml && altHtml.toLowerCase().includes(brandName.toLowerCase())) {
        const products = extractProducts(altHtml);
        return { url: altUrl, products };
      }
    }
  }
  
  return null;
}

async function verify() {
  console.log('=== Sample Brand Verification ===\n');
  
  // Get a random sample of brands with 0 products in our DB
  const brandsWithZero = await db.execute(sql`
    SELECT b.id, b.name
    FROM brands b
    LEFT JOIN tequilas t ON t.brand_id = b.id
    WHERE b.status = 'In Production'
    GROUP BY b.id, b.name
    HAVING COUNT(t.id) = 0
    ORDER BY RANDOM()
    LIMIT 30
  `);
  
  console.log(`Checking ${brandsWithZero.rows.length} brands with 0 products in DB...\n`);
  
  const issues: { brand: string; agaveProducts: string[] }[] = [];
  
  for (const row of brandsWithZero.rows as any[]) {
    const brandName = row.name;
    const slug = generateSlug(brandName);
    
    // Try to find brand on AgaveMatchmaker
    for (let id = 1; id <= 3000; id++) {
      const url = `${AGAVE_BASE}/brands/${id}-${slug}`;
      const html = await fetchPage(url);
      
      if (html) {
        const products = extractProducts(html);
        if (products.length > 0) {
          issues.push({ brand: brandName, agaveProducts: products });
          console.log(`FOUND: ${brandName} has ${products.length} products on Agave!`);
          for (const p of products) {
            console.log(`  - ${p}`);
          }
          break;
        }
      }
      
      await new Promise(r => setTimeout(r, 50));
    }
  }
  
  console.log(`\n=== Results ===`);
  console.log(`Brands checked: ${brandsWithZero.rows.length}`);
  console.log(`Brands with products on Agave but not in DB: ${issues.length}`);
}

verify().catch(console.error);
