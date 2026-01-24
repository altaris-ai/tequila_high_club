import { db } from '../db';
import { sql } from 'drizzle-orm';
import { tequilas, brands } from '../../shared/schema';

const AGAVE_BASE = 'https://www.agavematchmaker.com';
const DELAY_BETWEEN_REQUESTS = 2000; // 2 seconds between requests
const DELAY_BETWEEN_PAGES = 3000; // 3 seconds between page fetches
const MAX_RETRIES = 3;

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchWithRateLimit(url: string): Promise<string | null> {
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { 
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
        }
      });
      
      if (response.status === 429) {
        console.log(`Rate limited, waiting 30 seconds... (attempt ${attempt + 1})`);
        await sleep(30000);
        continue;
      }
      
      if (response.ok) {
        return await response.text();
      }
      return null;
    } catch (e) {
      console.log(`Fetch error, retrying in 5 seconds... (attempt ${attempt + 1})`);
      await sleep(5000);
    }
  }
  return null;
}

interface AgaveBrand {
  id: number;
  slug: string;
  name: string;
}

async function getAllAgaveBrands(): Promise<AgaveBrand[]> {
  const brands: AgaveBrand[] = [];
  
  console.log('Fetching brand listings from AgaveMatchmaker...\n');
  
  for (let page = 1; page <= 100; page++) {
    const url = `${AGAVE_BASE}/brands?filter=In+Production&page=${page}`;
    console.log(`Fetching page ${page}...`);
    
    const html = await fetchWithRateLimit(url);
    if (!html) {
      console.log(`Failed to fetch page ${page}, stopping.`);
      break;
    }
    
    const rowRegex = /data-href='\/brands\/(\d+)-([^']+)'/g;
    const nameRegex = /<div class='brand-name'>\s*([^<]+)\s*<\/div>/g;
    
    const rowMatches = [...html.matchAll(rowRegex)];
    const nameMatches = [...html.matchAll(nameRegex)];
    
    if (rowMatches.length === 0) {
      console.log('No more brands found.');
      break;
    }
    
    for (let i = 0; i < rowMatches.length; i++) {
      brands.push({
        id: parseInt(rowMatches[i][1]),
        slug: rowMatches[i][2],
        name: nameMatches[i]?.[1]?.trim() || rowMatches[i][2]
      });
    }
    
    console.log(`  Found ${rowMatches.length} brands (total: ${brands.length})`);
    
    if (!html.includes(`page=${page + 1}`)) {
      console.log('Last page reached.');
      break;
    }
    
    await sleep(DELAY_BETWEEN_PAGES);
  }
  
  return brands;
}

interface ProductInfo {
  id: number;
  slug: string;
  name: string;
}

function extractProducts(html: string): ProductInfo[] {
  const products: ProductInfo[] = [];
  const seen = new Set<number>();
  
  const regex = /href='\/agave_spirits\/(\d+)-([^']+)'/g;
  let match;
  while ((match = regex.exec(html)) !== null) {
    const id = parseInt(match[1]);
    if (seen.has(id)) continue;
    seen.add(id);
    
    const slug = match[2];
    const name = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    products.push({ id, slug, name });
  }
  
  return products;
}

function similarity(a: string, b: string): number {
  const aWords = new Set(a.toLowerCase().split(/\s+/));
  const bWords = new Set(b.toLowerCase().split(/\s+/));
  let common = 0;
  for (const w of aWords) if (bWords.has(w)) common++;
  return common / Math.max(aWords.size, bWords.size);
}

function detectType(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes('extra anejo') || lower.includes('extra añejo')) return 'Extra Añejo';
  if (lower.includes('anejo') || lower.includes('añejo')) return 'Añejo';
  if (lower.includes('reposado')) return 'Reposado';
  if (lower.includes('cristalino')) return 'Cristalino';
  if (lower.includes('joven')) return 'Joven';
  if (lower.includes('blanco') || lower.includes('plata') || lower.includes('silver')) return 'Blanco';
  return 'Blanco';
}

async function verifyAndAddMissing() {
  console.log('=== Rate-Limited Verification & Product Addition ===\n');
  console.log(`Settings: ${DELAY_BETWEEN_REQUESTS}ms between brand checks, ${DELAY_BETWEEN_PAGES}ms between pages\n`);
  
  const agaveBrands = await getAllAgaveBrands();
  console.log(`\nTotal brands found: ${agaveBrands.length}\n`);
  
  if (agaveBrands.length === 0) {
    console.log('ERROR: Could not fetch brands. Rate limited or network issue.');
    return;
  }
  
  // Get all DB products
  const dbProductsResult = await db.execute(sql`SELECT brand, name FROM tequilas`);
  const dbBrandProducts = new Map<string, Set<string>>();
  for (const row of dbProductsResult.rows as any[]) {
    const brandLower = row.brand.toLowerCase();
    if (!dbBrandProducts.has(brandLower)) {
      dbBrandProducts.set(brandLower, new Set());
    }
    dbBrandProducts.get(brandLower)!.add(row.name.toLowerCase());
  }
  
  // Get brand info from DB
  const dbBrandsResult = await db.execute(sql`
    SELECT id, name, nom, region FROM brands WHERE status = 'In Production'
  `);
  const brandInfo = new Map<string, { id: number; nom: string; region: string }>();
  for (const row of dbBrandsResult.rows as any[]) {
    brandInfo.set(row.name.toLowerCase(), { id: row.id, nom: row.nom, region: row.region });
  }
  
  let checked = 0;
  let added = 0;
  let issuesFound = 0;
  
  console.log('Checking each brand for missing products...\n');
  
  for (const brand of agaveBrands) {
    checked++;
    
    const html = await fetchWithRateLimit(`${AGAVE_BASE}/brands/${brand.id}-${brand.slug}`);
    if (!html) {
      console.log(`Could not fetch: ${brand.name}`);
      await sleep(DELAY_BETWEEN_REQUESTS);
      continue;
    }
    
    const agaveProducts = extractProducts(html);
    const existingNames = dbBrandProducts.get(brand.name.toLowerCase()) || new Set();
    const info = brandInfo.get(brand.name.toLowerCase());
    
    const missingProducts: ProductInfo[] = [];
    
    for (const product of agaveProducts) {
      const productLower = product.name.toLowerCase();
      
      let exists = false;
      for (const dbName of existingNames) {
        if (dbName === productLower) { exists = true; break; }
        if (dbName.includes(productLower) || productLower.includes(dbName)) { exists = true; break; }
        if (similarity(productLower, dbName) > 0.65) { exists = true; break; }
      }
      
      if (!exists) {
        missingProducts.push(product);
      }
    }
    
    if (missingProducts.length > 0) {
      issuesFound++;
      console.log(`\nMISSING: ${brand.name} (Agave: ${agaveProducts.length}, DB: ${existingNames.size})`);
      
      for (const product of missingProducts) {
        if (info) {
          try {
            await db.insert(tequilas).values({
              name: product.name,
              brand: brand.name,
              brandId: info.id,
              type: detectType(product.name),
              category: 'Tequila',
              nom: info.nom,
              region: info.region,
              agaveType: 'Tequilana Weber',
            });
            added++;
            console.log(`  ADDED: ${product.name}`);
            existingNames.add(product.name.toLowerCase());
          } catch (e) {
            console.log(`  SKIP (exists): ${product.name}`);
          }
        } else {
          console.log(`  SKIP (no brand): ${product.name}`);
        }
      }
    }
    
    if (checked % 50 === 0) {
      console.log(`\n--- Progress: ${checked}/${agaveBrands.length} | Issues: ${issuesFound} | Added: ${added} ---\n`);
    }
    
    await sleep(DELAY_BETWEEN_REQUESTS);
  }
  
  console.log('\n=== VERIFICATION COMPLETE ===');
  console.log(`Brands checked: ${checked}`);
  console.log(`Brands with missing products: ${issuesFound}`);
  console.log(`Products added: ${added}`);
  
  const finalStats = await db.execute(sql`
    SELECT 
      (SELECT COUNT(*) FROM tequilas) as total_products,
      (SELECT COUNT(DISTINCT brand_id) FROM tequilas WHERE brand_id IS NOT NULL) as brands_with_products
  `);
  console.log(`\nFinal stats:`);
  console.log(`Total products: ${(finalStats.rows[0] as any).total_products}`);
  console.log(`Brands with products: ${(finalStats.rows[0] as any).brands_with_products}`);
}

verifyAndAddMissing().catch(console.error);
