import * as cheerio from 'cheerio';
import { db } from '../db';
import { tequilas, brands } from '../../shared/schema';
import { sql } from 'drizzle-orm';
import * as fs from 'fs';

const BRANDS_CACHE_FILE = '/tmp/rescrape_brands_cache.json';
const PROGRESS_FILE = '/tmp/batch_fix_progress.json';
const DELAY = 2000;

interface ScrapedBrand { id: string; name: string; slug: string; url: string; }
interface Progress { lastIndex: number; added: number; }

const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

function loadCache(): ScrapedBrand[] {
  try { return JSON.parse(fs.readFileSync(BRANDS_CACHE_FILE, 'utf-8')); } 
  catch { return []; }
}

function loadProgress(): Progress {
  try { return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8')); } 
  catch { return { lastIndex: -1, added: 0 }; }
}

function saveProgress(p: Progress) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(p));
}

function normalize(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '').trim();
}

async function fetchProducts(url: string): Promise<{name: string, type: string}[]> {
  try {
    const resp = await fetch(`https://www.agavematchmaker.com${url}`, {
      headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'text/html' }
    });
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

async function main() {
  console.log('=== Batch Fix Products ===');
  console.log(`Started: ${new Date().toISOString()}\n`);
  
  let progress = loadProgress();
  const cache = loadCache();
  console.log(`Loaded ${cache.length} AgaveMatchmaker brands`);
  
  // Create lookup by slug
  const slugToUrl = new Map<string, string>();
  for (const b of cache) {
    slugToUrl.set(normalize(b.slug), b.url);
    slugToUrl.set(b.slug.replace(/-/g, ''), b.url);
  }
  
  // Get brands with 0 products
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
  
  for (let i = 0; i < missing.length; i++) {
    if (i <= progress.lastIndex) continue;
    
    const brand = missing[i];
    const slug = normalize(brand.name.replace(/tequila/gi, ''));
    
    process.stdout.write(`[${i+1}/${missing.length}] ${brand.name} `);
    
    let url = slugToUrl.get(slug);
    if (!url) {
      for (const [k, v] of slugToUrl) {
        if (k.includes(slug) || slug.includes(k)) { url = v; break; }
      }
    }
    
    if (!url) {
      console.log('- not found');
    } else {
      await delay(DELAY);
      const products = await fetchProducts(url);
      
      if (products.length === 0) {
        console.log('- no products');
      } else {
        console.log(`- ${products.length} products`);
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
              console.log(`    + ${p.name}`);
              progress.added++;
            }
          } catch (e: any) {
            console.log(`    ! ${e.message.slice(0, 50)}`);
          }
        }
      }
    }
    
    progress.lastIndex = i;
    saveProgress(progress);
  }
  
  const finalCount = await db.execute(sql`SELECT COUNT(*) as c FROM tequilas`);
  console.log(`\n=== Done ===`);
  console.log(`Products added: ${progress.added}`);
  console.log(`Total products: ${(finalCount.rows[0] as any).c}`);
}

main().catch(console.error);
