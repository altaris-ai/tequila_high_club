import { db } from '../db';
import { sql } from 'drizzle-orm';
import { tequilas, brands } from '../../shared/schema';
import * as fs from 'fs';

const AGAVE_BASE = 'https://www.agavematchmaker.com';
const DELAY_MS = 10000; // 10 seconds between requests
const PROGRESS_FILE = '/tmp/ultra-progress.json';

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchSafe(url: string): Promise<string | null> {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { 
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        }
      });
      
      if (response.status === 429) {
        console.log('Rate limited, waiting 90 seconds...');
        await sleep(90000);
        continue;
      }
      
      if (response.ok) return await response.text();
      console.log(`HTTP ${response.status} for ${url}`);
      return null;
    } catch (e: any) {
      console.log(`Fetch error: ${e.message}`);
      await sleep(15000);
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

function extractProducts(html: string): string[] {
  const products: string[] = [];
  const seen = new Set<string>();
  
  const regex = /href='\/agave_spirits\/\d+-([^']+)'/g;
  let match;
  while ((match = regex.exec(html)) !== null) {
    const slug = match[1];
    if (seen.has(slug)) continue;
    seen.add(slug);
    
    const name = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    products.push(name);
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

interface Progress {
  lastPage: number;
  checkedBrands: string[];
  added: number;
}

function loadProgress(): Progress {
  try {
    return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
  } catch {
    return { lastPage: 0, checkedBrands: [], added: 0 };
  }
}

function saveProgress(p: Progress) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(p));
}

async function run() {
  console.log('=== Ultra-Slow Verification (10s delays) ===\n');
  
  const progress = loadProgress();
  const checkedSet = new Set(progress.checkedBrands);
  let added = progress.added;
  
  // Get DB data upfront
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
  
  console.log(`Starting from page ${progress.lastPage + 1}`);
  console.log(`Already checked ${checkedSet.size} brands, added ${added} products\n`);
  
  for (let page = progress.lastPage + 1; page <= 100; page++) {
    console.log(`\n--- Page ${page} ---`);
    await sleep(DELAY_MS);
    
    const html = await fetchSafe(`${AGAVE_BASE}/brands?filter=In+Production&page=${page}`);
    if (!html) {
      console.log('Failed to fetch page, stopping.');
      break;
    }
    
    const rowRegex = /data-href='\/brands\/(\d+)-([^']+)'/g;
    const nameRegex = /<div class='brand-name'>\s*([^<]+)\s*<\/div>/g;
    
    const rows = [...html.matchAll(rowRegex)];
    const names = [...html.matchAll(nameRegex)];
    
    if (rows.length === 0) {
      console.log('No brands found, last page reached.');
      break;
    }
    
    console.log(`Found ${rows.length} brands`);
    
    for (let i = 0; i < rows.length; i++) {
      const brandId = rows[i][1];
      const brandSlug = rows[i][2];
      const brandName = names[i]?.[1]?.trim() || brandSlug;
      const key = `${brandId}-${brandSlug}`;
      
      if (checkedSet.has(key)) continue;
      
      await sleep(DELAY_MS);
      const brandHtml = await fetchSafe(`${AGAVE_BASE}/brands/${brandId}-${brandSlug}`);
      
      if (brandHtml) {
        const agaveProducts = extractProducts(brandHtml);
        const existing = dbByBrand.get(brandName.toLowerCase()) || new Set();
        const info = brandInfo.get(brandName.toLowerCase());
        
        for (const product of agaveProducts) {
          const pLower = product.toLowerCase();
          
          let exists = false;
          for (const dbName of existing) {
            if (dbName === pLower || dbName.includes(pLower) || pLower.includes(dbName) || similarity(pLower, dbName) > 0.6) {
              exists = true;
              break;
            }
          }
          
          if (!exists && info) {
            try {
              await db.insert(tequilas).values({
                name: product,
                brand: brandName,
                brandId: info.id,
                type: detectType(product),
                category: 'Tequila',
                nom: info.nom,
                region: info.region,
                agaveType: 'Tequilana Weber',
              });
              added++;
              existing.add(pLower);
              console.log(`+ ${product}`);
            } catch (e) {}
          }
        }
      }
      
      checkedSet.add(key);
      progress.checkedBrands = [...checkedSet];
      progress.added = added;
      progress.lastPage = page;
      saveProgress(progress);
    }
    
    console.log(`Page ${page} complete. Total added: ${added}`);
  }
  
  console.log('\n=== COMPLETE ===');
  console.log(`Products added: ${added}`);
  
  const stats = await db.execute(sql`SELECT COUNT(*) as count FROM tequilas`);
  console.log(`Total products: ${(stats.rows[0] as any).count}`);
}

run().catch(console.error);
