import { db } from '../db';
import { sql } from 'drizzle-orm';

const AGAVE_BASE = 'https://www.agavematchmaker.com';

async function fetchWithRetry(url: string, retries = 3): Promise<string | null> {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'text/html,application/xhtml+xml',
        }
      });
      if (response.ok) {
        return await response.text();
      }
      if (response.status === 404) return null;
    } catch (e) {
      await new Promise(r => setTimeout(r, 1000 * (i + 1)));
    }
  }
  return null;
}

function extractProducts(html: string): string[] {
  const products: string[] = [];
  
  // Multiple patterns to catch products
  const patterns = [
    /<a[^>]*href="\/agave_spirits\/\d+"[^>]*>([^<]+)<\/a>/gi,
    /<h2[^>]*class="[^"]*product-name[^"]*"[^>]*>([^<]+)<\/h2>/gi,
  ];
  
  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(html)) !== null) {
      const name = match[1].trim();
      if (name.length > 3 && name.length < 200 && !name.includes('<')) {
        products.push(name);
      }
    }
  }
  
  return [...new Set(products)];
}

async function scrapeBrandProducts(brandId: number, slug: string): Promise<string[]> {
  const url = `${AGAVE_BASE}/brands/${brandId}-${slug}`;
  const html = await fetchWithRetry(url);
  if (!html) return [];
  return extractProducts(html);
}

function calculateSimilarity(a: string, b: string): number {
  const aWords = new Set(a.split(/\s+/));
  const bWords = new Set(b.split(/\s+/));
  let common = 0;
  for (const w of aWords) {
    if (bWords.has(w)) common++;
  }
  return common / Math.max(aWords.size, bWords.size);
}

async function deepVerify() {
  console.log('=== Deep Product Verification ===\n');
  console.log('Fetching brands index from AgaveMatchmaker...\n');
  
  const brandsIndexHtml = await fetchWithRetry(`${AGAVE_BASE}/brands?filter=In+Production`);
  if (!brandsIndexHtml) {
    console.log('Failed to fetch brands index');
    return;
  }
  
  const brandLinks: { id: number; slug: string; name: string }[] = [];
  const linkRegex = /<a[^>]*href="\/brands\/(\d+)-([^"]+)"[^>]*>([^<]+)<\/a>/gi;
  let match;
  while ((match = linkRegex.exec(brandsIndexHtml)) !== null) {
    brandLinks.push({
      id: parseInt(match[1]),
      slug: match[2],
      name: match[3].trim()
    });
  }
  
  console.log(`Found ${brandLinks.length} brands on AgaveMatchmaker\n`);
  
  // Get our DB counts
  const dbProducts = await db.execute(sql`
    SELECT brand, COUNT(*) as count FROM tequilas GROUP BY brand
  `);
  const dbProductCounts = new Map<string, number>();
  for (const row of dbProducts.rows as any[]) {
    dbProductCounts.set(row.brand.toLowerCase(), parseInt(row.count));
  }
  
  const issues: { brand: string; slug: string; brandId: number; agaveCount: number; dbCount: number; missing: string[] }[] = [];
  let checked = 0;
  
  for (const brand of brandLinks) {
    checked++;
    
    const agaveProducts = await scrapeBrandProducts(brand.id, brand.slug);
    const dbCount = dbProductCounts.get(brand.name.toLowerCase()) || 0;
    
    if (agaveProducts.length > dbCount) {
      // Get actual DB product names for comparison
      const dbProductNames = await db.execute(sql`
        SELECT name FROM tequilas WHERE LOWER(brand) = ${brand.name.toLowerCase()}
      `);
      const dbNames = new Set((dbProductNames.rows as any[]).map(r => r.name.toLowerCase()));
      
      const missing = agaveProducts.filter(p => {
        const pLower = p.toLowerCase();
        for (const dbName of dbNames) {
          if (dbName === pLower) return false;
          if (dbName.includes(pLower) || pLower.includes(dbName)) return false;
          const similarity = calculateSimilarity(pLower, dbName);
          if (similarity > 0.6) return false;
        }
        return true;
      });
      
      if (missing.length > 0) {
        issues.push({ brand: brand.name, slug: brand.slug, brandId: brand.id, agaveCount: agaveProducts.length, dbCount, missing });
        console.log(`MISSING: ${brand.name} - Agave: ${agaveProducts.length}, DB: ${dbCount}, Missing: ${missing.length}`);
        for (const p of missing) {
          console.log(`  - ${p}`);
        }
      }
    }
    
    if (checked % 100 === 0) {
      console.log(`\nProgress: ${checked}/${brandLinks.length} brands checked...`);
      console.log(`Issues found so far: ${issues.length}\n`);
    }
    
    await new Promise(r => setTimeout(r, 30));
  }
  
  console.log('\n=== VERIFICATION COMPLETE ===');
  console.log(`Total brands checked: ${checked}`);
  console.log(`Brands with missing products: ${issues.length}`);
  console.log(`Total missing products: ${issues.reduce((sum, i) => sum + i.missing.length, 0)}`);
  
  // Output as JSON for further processing
  if (issues.length > 0) {
    console.log('\n=== MISSING PRODUCTS JSON ===');
    console.log(JSON.stringify(issues, null, 2));
  }
  
  return issues;
}

deepVerify().catch(console.error);
