import { db } from '../db';
import { sql } from 'drizzle-orm';
import { tequilas, brands } from '../../shared/schema';
import * as fs from 'fs';

const AGAVE_BASE = 'https://www.agavematchmaker.com';
const DELAY_MS = 5000; // 5 seconds between ALL requests
const PROGRESS_FILE = '/tmp/verify-progress.json';

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchSafe(url: string): Promise<string | null> {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await sleep(DELAY_MS);
      const response = await fetch(url, {
        headers: { 
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'text/html,application/xhtml+xml',
        }
      });
      
      if (response.status === 429) {
        console.log(`Rate limited, waiting 60 seconds...`);
        await sleep(60000);
        continue;
      }
      
      if (response.ok) return await response.text();
      return null;
    } catch (e) {
      await sleep(10000);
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

async function loadProgress(): Promise<{ checked: Set<string>; added: number }> {
  try {
    const data = fs.readFileSync(PROGRESS_FILE, 'utf-8');
    const parsed = JSON.parse(data);
    return { checked: new Set(parsed.checked), added: parsed.added };
  } catch {
    return { checked: new Set(), added: 0 };
  }
}

function saveProgress(checked: Set<string>, added: number) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify({ checked: [...checked], added }));
}

async function run() {
  console.log('=== Slow Verification (5s delays) ===\n');
  
  const progress = await loadProgress();
  console.log(`Resuming from progress: ${progress.checked.size} brands already checked\n`);
  
  // First, collect all brands
  const allBrands: BrandToCheck[] = [];
  
  for (let page = 1; page <= 100; page++) {
    const html = await fetchSafe(`${AGAVE_BASE}/brands?page=${page}`);
    if (!html) break;
    
    const rowRegex = /data-href='\/brands\/(\d+)-([^']+)'/g;
    const nameRegex = /<div class='brand-name'>\s*([^<]+)\s*<\/div>/g;
    
    const rows = [...html.matchAll(rowRegex)];
    const names = [...html.matchAll(nameRegex)];
    
    if (rows.length === 0) break;
    
    for (let i = 0; i < rows.length; i++) {
      allBrands.push({
        id: parseInt(rows[i][1]),
        slug: rows[i][2],
        name: names[i]?.[1]?.trim() || rows[i][2]
      });
    }
    
    console.log(`Page ${page}: ${rows.length} brands (total: ${allBrands.length})`);
    
    if (!html.includes(`page=${page + 1}`)) break;
  }
  
  console.log(`\nTotal brands to check: ${allBrands.length}`);
  console.log(`Already checked: ${progress.checked.size}`);
  console.log(`Remaining: ${allBrands.length - progress.checked.size}\n`);
  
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
  
  let added = progress.added;
  let checked = 0;
  
  for (const brand of allBrands) {
    const key = `${brand.id}-${brand.slug}`;
    if (progress.checked.has(key)) continue;
    
    checked++;
    const html = await fetchSafe(`${AGAVE_BASE}/brands/${brand.id}-${brand.slug}`);
    
    if (html) {
      const agaveProducts = extractProducts(html);
      const existing = dbByBrand.get(brand.name.toLowerCase()) || new Set();
      const info = brandInfo.get(brand.name.toLowerCase());
      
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
            added++;
            existing.add(pLower);
            console.log(`ADDED: ${product.name} (${brand.name})`);
          } catch (e) {}
        }
      }
    }
    
    progress.checked.add(key);
    saveProgress(progress.checked, added);
    
    if (checked % 20 === 0) {
      console.log(`Progress: ${progress.checked.size}/${allBrands.length} | Added: ${added}`);
    }
  }
  
  console.log('\n=== COMPLETE ===');
  console.log(`Brands checked: ${progress.checked.size}`);
  console.log(`Products added: ${added}`);
  
  const stats = await db.execute(sql`SELECT COUNT(*) as count FROM tequilas`);
  console.log(`Total products: ${(stats.rows[0] as any).count}`);
}

run().catch(console.error);
