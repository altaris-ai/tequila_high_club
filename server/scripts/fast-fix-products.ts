import * as cheerio from 'cheerio';
import { db } from '../db';
import { tequilas } from '../../shared/schema';
import { sql } from 'drizzle-orm';
import * as fs from 'fs';

const CACHE_FILE = '/tmp/rescrape_brands_cache.json';
const PROGRESS_FILE = '/tmp/fast_fix_progress.json';

interface ScrapedBrand { id: string; name: string; slug: string; url: string; }

function loadCache(): ScrapedBrand[] {
  try { return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8')); } 
  catch { return []; }
}

function normalize(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '').trim();
}

async function fetchProducts(url: string): Promise<{name: string, type: string}[]> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    
    const resp = await fetch(`https://www.agavematchmaker.com${url}`, {
      headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'text/html' },
      signal: controller.signal
    });
    clearTimeout(timeout);
    
    if (!resp.ok) return [];
    const html = await resp.text();
    const $ = cheerio.load(html);
    
    const products: {name: string, type: string}[] = [];
    const seen = new Set<string>();
    
    $('.product-list__item h2').each((_, el) => {
      const name = $(el).text().trim();
      if (name && name.length > 2 && !name.includes('See how') && !name.includes('personalized') && !name.includes('Keep up')) {
        if (!seen.has(name.toLowerCase())) {
          seen.add(name.toLowerCase());
          let type = 'Blanco';
          const n = name.toLowerCase();
          if (n.includes('extra añejo') || n.includes('extra anejo') || n.includes(' xa')) type = 'Extra Añejo';
          else if (n.includes('añejo') || n.includes('anejo')) type = 'Añejo';
          else if (n.includes('reposado')) type = 'Reposado';
          else if (n.includes('cristalino') || n.includes('cristal')) type = 'Cristalino';
          else if (n.includes('joven')) type = 'Joven';
          products.push({ name, type });
        }
      }
    });
    return products;
  } catch { return []; }
}

function loadProgress(): Set<number> {
  try {
    const data = JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
    return new Set(data.processed || []);
  } catch { return new Set(); }
}

function saveProgress(processed: Set<number>, added: number) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify({ 
    processed: Array.from(processed), 
    added,
    timestamp: new Date().toISOString()
  }));
}

async function main() {
  console.log('=== Fast Fix Products ===\n');
  
  const cache = loadCache();
  const slugToUrl = new Map<string, string>();
  for (const b of cache) {
    slugToUrl.set(normalize(b.slug), b.url);
    slugToUrl.set(b.slug.replace(/-/g, ''), b.url);
  }
  console.log(`Loaded ${cache.length} AgaveMatchmaker brands`);
  
  // Get all brands with 0 products
  const res = await db.execute(sql`
    SELECT b.id, b.name, b.nom, b.region
    FROM brands b
    LEFT JOIN tequilas t ON t.brand_id = b.id
    WHERE b.status = 'In Production'
    GROUP BY b.id, b.name, b.nom, b.region
    HAVING COUNT(t.id) = 0
    ORDER BY b.name
  `);
  
  const missing = res.rows as any[];
  console.log(`${missing.length} brands with 0 products\n`);
  
  let processed = loadProgress();
  let added = 0;
  let noProducts = 0;
  let notFound = 0;
  
  // Process 50 brands at a time
  const BATCH_SIZE = 50;
  
  for (let start = 0; start < missing.length; start += BATCH_SIZE) {
    const batch = missing.slice(start, start + BATCH_SIZE);
    console.log(`Processing batch ${start/BATCH_SIZE + 1} (${start} - ${Math.min(start + BATCH_SIZE, missing.length)})`);
    
    for (const brand of batch) {
      if (processed.has(brand.id)) continue;
      
      const slug = normalize(brand.name.replace(/tequila/gi, ''));
      let url = slugToUrl.get(slug);
      if (!url) {
        for (const [k, v] of slugToUrl) {
          if (k.includes(slug) || slug.includes(k)) { url = v; break; }
        }
      }
      
      if (!url) {
        notFound++;
        processed.add(brand.id);
        continue;
      }
      
      const products = await fetchProducts(url);
      
      if (products.length === 0) {
        noProducts++;
      } else {
        console.log(`  ${brand.name}: ${products.length} products`);
        for (const p of products) {
          try {
            const existing = await db.execute(sql`
              SELECT id FROM tequilas WHERE brand_id = ${brand.id} AND LOWER(name) = LOWER(${p.name}) LIMIT 1
            `);
            if (existing.rows.length === 0) {
              await db.insert(tequilas).values({
                name: p.name, type: p.type, brand: brand.name, brand_id: brand.id,
                nom: brand.nom, region: brand.region, category: 'Tequila', rating: 0,
                panel_rating: 0, community_rating: 0, total_ratings: 0
              });
              added++;
            }
          } catch {}
        }
      }
      
      processed.add(brand.id);
      
      // Small delay to avoid rate limiting
      await new Promise(r => setTimeout(r, 1500));
    }
    
    saveProgress(processed, added);
    console.log(`  Batch complete. Added: ${added}, No products: ${noProducts}, Not found: ${notFound}\n`);
  }
  
  const finalCount = await db.execute(sql`SELECT COUNT(*) as c FROM tequilas`);
  console.log(`\n=== Done ===`);
  console.log(`Products added: ${added}`);
  console.log(`Total products: ${(finalCount.rows[0] as any).c}`);
}

main().catch(console.error);
