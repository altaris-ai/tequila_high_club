import { db } from '../db';
import { sql } from 'drizzle-orm';
import { tequilas, brands } from '../../shared/schema';
import * as fs from 'fs';

const AGAVE_BASE = 'https://www.agavematchmaker.com';
const DELAY_MS = 90000; // 90 seconds between ALL requests
const PROGRESS_FILE = '/tmp/verify-progress.json';

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchSafe(url: string): Promise<string | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { 
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        }
      });
      
      if (response.status === 429) {
        console.log(`Rate limited! Waiting 3 minutes before retry...`);
        await sleep(180000); // 3 minutes
        continue;
      }
      
      if (response.ok) return await response.text();
      console.log(`HTTP ${response.status} for ${url}`);
      return null;
    } catch (e: any) {
      console.log(`Network error: ${e.message}`);
      await sleep(30000);
    }
  }
  return null;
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

function extractProducts(html: string): { name: string }[] {
  const products: { name: string }[] = [];
  const seen = new Set<string>();
  
  const regex = /href='\/agave_spirits\/(\d+)-([^']+)'/g;
  let match;
  while ((match = regex.exec(html)) !== null) {
    const slug = match[2];
    if (seen.has(slug)) continue;
    seen.add(slug);
    
    const name = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    products.push({ name });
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

interface BrandToCheck {
  id: number;
  slug: string;
  name: string;
}

interface Progress {
  checked: string[];
  added: number;
  allBrands: BrandToCheck[];
}

function loadProgress(): Progress {
  try {
    const data = fs.readFileSync(PROGRESS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return { checked: [], added: 0, allBrands: [] };
  }
}

function saveProgress(progress: Progress) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(progress));
}

async function run() {
  console.log('=== Ultra-Slow Verification (90s delays) ===');
  console.log(`Started: ${new Date().toISOString()}\n`);
  
  let progress = loadProgress();
  const checkedSet = new Set(progress.checked);
  
  // First, collect all brands if not already done
  if (progress.allBrands.length === 0) {
    console.log('Fetching brand list (this will take a while with 90s delays)...\n');
    
    for (let page = 1; page <= 100; page++) {
      console.log(`Fetching page ${page}...`);
      const html = await fetchSafe(`${AGAVE_BASE}/brands?filter=In+Production&page=${page}`);
      
      if (!html) {
        console.log(`Could not fetch page ${page}`);
        break;
      }
      
      const rowRegex = /data-href='\/brands\/(\d+)-([^']+)'/g;
      const nameRegex = /<div class='brand-name'>\s*([^<]+)\s*<\/div>/g;
      
      const rows = [...html.matchAll(rowRegex)];
      const names = [...html.matchAll(nameRegex)];
      
      if (rows.length === 0) {
        console.log('No more brands found.');
        break;
      }
      
      for (let i = 0; i < rows.length; i++) {
        progress.allBrands.push({
          id: parseInt(rows[i][1]),
          slug: rows[i][2],
          name: names[i]?.[1]?.trim() || rows[i][2]
        });
      }
      
      console.log(`  Found ${rows.length} brands (total: ${progress.allBrands.length})`);
      saveProgress(progress);
      
      if (!html.includes(`page=${page + 1}`)) {
        console.log('Last page reached.');
        break;
      }
      
      console.log(`Waiting 90 seconds before next page...`);
      await sleep(DELAY_MS);
    }
    
    saveProgress(progress);
  }
  
  console.log(`\nTotal brands to check: ${progress.allBrands.length}`);
  console.log(`Already checked: ${checkedSet.size}`);
  console.log(`Remaining: ${progress.allBrands.length - checkedSet.size}\n`);
  
  if (progress.allBrands.length === 0) {
    console.log('ERROR: No brands loaded. Rate limiting too aggressive.');
    return;
  }
  
  // Get DB data
  const dbProducts = await db.execute(sql`SELECT brand, name FROM tequilas`);
  const dbByBrand = new Map<string, Set<string>>();
  for (const row of dbProducts.rows as any[]) {
    const key = row.brand.toLowerCase();
    if (!dbByBrand.has(key)) dbByBrand.set(key, new Set());
    dbByBrand.get(key)!.add(row.name.toLowerCase());
  }
  
  const dbBrands = await db.execute(sql`SELECT id, name, nom, region FROM brands`);
  const brandInfo = new Map<string, { id: number; nom: string; region: string }>();
  for (const row of dbBrands.rows as any[]) {
    brandInfo.set(row.name.toLowerCase(), { id: row.id, nom: row.nom, region: row.region });
  }
  
  let count = 0;
  
  for (const brand of progress.allBrands) {
    const key = `${brand.id}-${brand.slug}`;
    if (checkedSet.has(key)) continue;
    
    count++;
    console.log(`[${count}] Checking: ${brand.name}...`);
    
    const html = await fetchSafe(`${AGAVE_BASE}/brands/${brand.id}-${brand.slug}`);
    
    if (html) {
      const agaveProducts = extractProducts(html);
      const existing = dbByBrand.get(brand.name.toLowerCase()) || new Set();
      const info = brandInfo.get(brand.name.toLowerCase());
      
      console.log(`  Agave: ${agaveProducts.length} products, DB: ${existing.size} products`);
      
      for (const product of agaveProducts) {
        const pLower = product.name.toLowerCase();
        
        let exists = false;
        for (const dbName of existing) {
          if (dbName === pLower || dbName.includes(pLower) || pLower.includes(dbName)) {
            exists = true;
            break;
          }
          if (similarity(pLower, dbName) > 0.6) {
            exists = true;
            break;
          }
        }
        
        if (!exists && info) {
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
            progress.added++;
            existing.add(pLower);
            console.log(`  ADDED: ${product.name}`);
          } catch (e) {
            // Already exists
          }
        }
      }
    } else {
      console.log(`  Failed to fetch brand page`);
    }
    
    checkedSet.add(key);
    progress.checked = [...checkedSet];
    saveProgress(progress);
    
    console.log(`  Progress: ${checkedSet.size}/${progress.allBrands.length} | Total added: ${progress.added}`);
    console.log(`  Waiting 90 seconds before next brand...\n`);
    await sleep(DELAY_MS);
  }
  
  console.log('\n=== VERIFICATION COMPLETE ===');
  console.log(`Brands checked: ${checkedSet.size}`);
  console.log(`Products added: ${progress.added}`);
  
  const stats = await db.execute(sql`SELECT COUNT(*) as count FROM tequilas`);
  console.log(`Total products in database: ${(stats.rows[0] as any).count}`);
  console.log(`Finished: ${new Date().toISOString()}`);
}

run().catch(console.error);
