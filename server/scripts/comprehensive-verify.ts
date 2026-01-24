import { db } from '../db';
import { sql } from 'drizzle-orm';

const AGAVE_BASE = 'https://www.agavematchmaker.com';

async function fetchPage(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      }
    });
    if (response.ok) return await response.text();
    return null;
  } catch (e) {
    return null;
  }
}

interface AgaveBrand {
  id: number;
  slug: string;
  name: string;
}

async function getAllAgaveBrands(): Promise<AgaveBrand[]> {
  const brands: AgaveBrand[] = [];
  
  // Fetch all pages of brands
  for (let page = 1; page <= 100; page++) {
    const url = `${AGAVE_BASE}/brands?filter=In+Production&page=${page}`;
    const html = await fetchPage(url);
    if (!html) break;
    
    // Extract brand rows: data-href='/brands/169-3-amigos'
    const rowRegex = /data-href='\/brands\/(\d+)-([^']+)'/g;
    const nameRegex = /<div class='brand-name'>\s*([^<]+)\s*<\/div>/g;
    
    const rowMatches = [...html.matchAll(rowRegex)];
    const nameMatches = [...html.matchAll(nameRegex)];
    
    if (rowMatches.length === 0) break;
    
    for (let i = 0; i < rowMatches.length; i++) {
      const id = parseInt(rowMatches[i][1]);
      const slug = rowMatches[i][2];
      const name = nameMatches[i]?.[1]?.trim() || slug;
      brands.push({ id, slug, name });
    }
    
    console.log(`Page ${page}: Found ${rowMatches.length} brands (total: ${brands.length})`);
    
    // Check if there's a next page
    if (!html.includes(`page=${page + 1}`)) break;
    
    await new Promise(r => setTimeout(r, 100));
  }
  
  return brands;
}

function extractProducts(html: string): string[] {
  const products: string[] = [];
  
  // Look for product list items
  const productRegex = /<div class='product-list__item'[^>]*>[\s\S]*?<a[^>]*href="\/agave_spirits\/(\d+)"[^>]*>([^<]+)<\/a>/gi;
  let match;
  while ((match = productRegex.exec(html)) !== null) {
    products.push(match[2].trim());
  }
  
  // Also try simpler pattern
  if (products.length === 0) {
    const simpleRegex = /href="\/agave_spirits\/\d+"[^>]*>([^<]+)<\/a>/gi;
    while ((match = simpleRegex.exec(html)) !== null) {
      const name = match[1].trim();
      if (name.length > 3 && name.length < 200) {
        products.push(name);
      }
    }
  }
  
  return [...new Set(products)];
}

async function verify() {
  console.log('=== Comprehensive Product Verification ===\n');
  console.log('Step 1: Fetching all brands from AgaveMatchmaker...\n');
  
  const agaveBrands = await getAllAgaveBrands();
  console.log(`\nTotal brands found on AgaveMatchmaker: ${agaveBrands.length}\n`);
  
  // Get our DB products by brand
  const dbProducts = await db.execute(sql`
    SELECT brand, COUNT(*) as count FROM tequilas GROUP BY brand
  `);
  const dbCounts = new Map<string, number>();
  for (const row of dbProducts.rows as any[]) {
    dbCounts.set(row.brand.toLowerCase(), parseInt(row.count));
  }
  
  console.log('Step 2: Checking each brand for missing products...\n');
  
  const issues: { brand: string; agaveId: number; slug: string; agaveCount: number; dbCount: number; missing: string[] }[] = [];
  let checked = 0;
  
  for (const brand of agaveBrands) {
    checked++;
    
    // Get products from AgaveMatchmaker
    const brandUrl = `${AGAVE_BASE}/brands/${brand.id}-${brand.slug}`;
    const html = await fetchPage(brandUrl);
    const agaveProducts = html ? extractProducts(html) : [];
    
    // Get our DB count
    const dbCount = dbCounts.get(brand.name.toLowerCase()) || 0;
    
    if (agaveProducts.length > dbCount) {
      // Get actual DB product names
      const dbProductNames = await db.execute(sql`
        SELECT name FROM tequilas WHERE LOWER(brand) = ${brand.name.toLowerCase()}
      `);
      const dbNames = new Set((dbProductNames.rows as any[]).map(r => r.name.toLowerCase()));
      
      const missing = agaveProducts.filter(p => {
        const pLower = p.toLowerCase();
        for (const dbName of dbNames) {
          if (dbName === pLower) return false;
          if (dbName.includes(pLower) || pLower.includes(dbName)) return false;
          // Word overlap check
          const pWords = pLower.split(/\s+/);
          const dbWords = dbName.split(/\s+/);
          const overlap = pWords.filter(w => dbWords.includes(w)).length;
          if (overlap >= 2) return false;
        }
        return true;
      });
      
      if (missing.length > 0) {
        issues.push({ 
          brand: brand.name, 
          agaveId: brand.id, 
          slug: brand.slug,
          agaveCount: agaveProducts.length, 
          dbCount, 
          missing 
        });
        console.log(`MISSING: ${brand.name} - Agave: ${agaveProducts.length}, DB: ${dbCount}, Missing: ${missing.length}`);
        for (const p of missing.slice(0, 3)) {
          console.log(`  - ${p}`);
        }
        if (missing.length > 3) console.log(`  ... and ${missing.length - 3} more`);
      }
    }
    
    if (checked % 50 === 0) {
      console.log(`\nProgress: ${checked}/${agaveBrands.length} (${issues.length} issues found)\n`);
    }
    
    await new Promise(r => setTimeout(r, 30));
  }
  
  console.log('\n=== VERIFICATION COMPLETE ===');
  console.log(`Brands checked: ${checked}`);
  console.log(`Brands with missing products: ${issues.length}`);
  console.log(`Total missing products: ${issues.reduce((sum, i) => sum + i.missing.length, 0)}`);
  
  if (issues.length > 0) {
    console.log('\n=== ALL MISSING PRODUCTS (JSON) ===');
    console.log(JSON.stringify(issues, null, 2));
  }
  
  return issues;
}

verify().catch(console.error);
