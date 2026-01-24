import { db } from '../db';
import { sql } from 'drizzle-orm';
import { tequilas, brands } from '../../shared/schema';

const AGAVE_BASE = 'https://www.agavematchmaker.com';

async function fetchPage(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    if (response.ok) return await response.text();
    return null;
  } catch { return null; }
}

interface AgaveBrand {
  id: number;
  slug: string;
  name: string;
}

async function getAllAgaveBrands(): Promise<AgaveBrand[]> {
  const brands: AgaveBrand[] = [];
  
  for (let page = 1; page <= 100; page++) {
    const url = `${AGAVE_BASE}/brands?filter=In+Production&page=${page}`;
    const html = await fetchPage(url);
    if (!html) break;
    
    const rowRegex = /data-href='\/brands\/(\d+)-([^']+)'/g;
    const nameRegex = /<div class='brand-name'>\s*([^<]+)\s*<\/div>/g;
    
    const rowMatches = [...html.matchAll(rowRegex)];
    const nameMatches = [...html.matchAll(nameRegex)];
    
    if (rowMatches.length === 0) break;
    
    for (let i = 0; i < rowMatches.length; i++) {
      brands.push({
        id: parseInt(rowMatches[i][1]),
        slug: rowMatches[i][2],
        name: nameMatches[i]?.[1]?.trim() || rowMatches[i][2]
      });
    }
    
    if (!html.includes(`page=${page + 1}`)) break;
    await new Promise(r => setTimeout(r, 30));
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

async function addMissingProducts() {
  console.log('=== Adding Missing Products ===\n');
  
  const agaveBrands = await getAllAgaveBrands();
  console.log(`Found ${agaveBrands.length} brands on AgaveMatchmaker\n`);
  
  // Get all DB products
  const dbProductsResult = await db.execute(sql`SELECT brand, name FROM tequilas`);
  const dbProducts = new Set<string>();
  const dbBrandProducts = new Map<string, Set<string>>();
  
  for (const row of dbProductsResult.rows as any[]) {
    const key = `${row.brand.toLowerCase()}:::${row.name.toLowerCase()}`;
    dbProducts.add(key);
    
    if (!dbBrandProducts.has(row.brand.toLowerCase())) {
      dbBrandProducts.set(row.brand.toLowerCase(), new Set());
    }
    dbBrandProducts.get(row.brand.toLowerCase())!.add(row.name.toLowerCase());
  }
  
  // Get brand info from DB
  const dbBrandsResult = await db.execute(sql`
    SELECT id, name, nom, region FROM brands WHERE status = 'In Production'
  `);
  const brandInfo = new Map<string, { id: number; nom: string; region: string }>();
  for (const row of dbBrandsResult.rows as any[]) {
    brandInfo.set(row.name.toLowerCase(), { id: row.id, nom: row.nom, region: row.region });
  }
  
  let added = 0;
  let checked = 0;
  
  for (const brand of agaveBrands) {
    checked++;
    
    const html = await fetchPage(`${AGAVE_BASE}/brands/${brand.id}-${brand.slug}`);
    if (!html) continue;
    
    const agaveProducts = extractProducts(html);
    const existingNames = dbBrandProducts.get(brand.name.toLowerCase()) || new Set();
    const info = brandInfo.get(brand.name.toLowerCase());
    
    for (const product of agaveProducts) {
      const productLower = product.name.toLowerCase();
      
      // Check if already exists
      let exists = false;
      for (const dbName of existingNames) {
        if (dbName === productLower) { exists = true; break; }
        if (dbName.includes(productLower) || productLower.includes(dbName)) { exists = true; break; }
        if (similarity(productLower, dbName) > 0.65) { exists = true; break; }
      }
      
      if (!exists && info) {
        // Add the product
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
          console.log(`Added: ${product.name} (${brand.name})`);
          existingNames.add(productLower);
        } catch (e) {
          // Skip duplicates
        }
      }
    }
    
    if (checked % 100 === 0) {
      console.log(`\nProgress: ${checked}/${agaveBrands.length}, Added: ${added}\n`);
    }
    
    await new Promise(r => setTimeout(r, 30));
  }
  
  console.log('\n=== COMPLETE ===');
  console.log(`Brands checked: ${checked}`);
  console.log(`Products added: ${added}`);
  
  // Final stats
  const finalStats = await db.execute(sql`
    SELECT 
      (SELECT COUNT(*) FROM tequilas) as total_products,
      (SELECT COUNT(DISTINCT brand_id) FROM tequilas WHERE brand_id IS NOT NULL) as brands_with_products
  `);
  console.log(`Total products now: ${(finalStats.rows[0] as any).total_products}`);
  console.log(`Brands with products: ${(finalStats.rows[0] as any).brands_with_products}`);
}

addMissingProducts().catch(console.error);
