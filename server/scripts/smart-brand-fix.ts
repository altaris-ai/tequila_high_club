import puppeteer, { Browser, Page } from 'puppeteer';
import { db } from '../db';
import { tequilas, brands } from '@shared/schema';
import { eq, sql } from 'drizzle-orm';
import * as fs from 'fs';

const DELAY_MS = 25000;
const PROGRESS_FILE = '/tmp/smart_brand_progress.json';
const BRAND_CACHE_FILE = '/tmp/smart_brand_cache.json';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

interface Progress {
  brandIndex: number;
  productsFixed: number;
  productsFailed: number;
}

interface BrandCache {
  [brandName: string]: { slug: string | null; products: { name: string; imageUrl: string }[] };
}

function saveProgress(p: Progress) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(p, null, 2));
}

function loadProgress(): Progress {
  try {
    if (fs.existsSync(PROGRESS_FILE)) return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
  } catch {}
  return { brandIndex: 0, productsFixed: 0, productsFailed: 0 };
}

function saveBrandCache(c: BrandCache) {
  fs.writeFileSync(BRAND_CACHE_FILE, JSON.stringify(c, null, 2));
}

function loadBrandCache(): BrandCache {
  try {
    if (fs.existsSync(BRAND_CACHE_FILE)) return JSON.parse(fs.readFileSync(BRAND_CACHE_FILE, 'utf-8'));
  } catch {}
  return {};
}

function normalize(s: string): string {
  return s.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/tequila\s*/gi, '')
    .replace(/[^a-z0-9\s]/g, '')
    .trim();
}

function extractBrand(productName: string): string {
  const cleaned = productName
    .replace(/\s+(Blanco|Reposado|Añejo|Anejo|Extra\s*Añejo|Cristalino|Joven|Plata|Silver|Gold|Oro|100%?\s*Agave|Premium|Reserve|Reserva|Special|Limited|Edition|Batch|Single\s*Barrel)\s*/gi, ' ')
    .replace(/Tequila\s*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  
  const words = cleaned.split(' ').filter(w => w.length > 1);
  return words.slice(0, 2).join(' ');
}

async function searchBrandAndGetProducts(page: Page, brandName: string): Promise<{ slug: string | null; products: { name: string; imageUrl: string }[] }> {
  try {
    await page.goto('https://www.agavematchmaker.com/brands', { waitUntil: 'networkidle2', timeout: 30000 });
    await delay(2000);
    
    const input = await page.$('.ais-SearchBox-input, input[type="search"]');
    if (input) {
      await input.click({ clickCount: 3 });
      await delay(500);
      await input.type(brandName.slice(0, 25), { delay: 50 });
      await delay(3000);
    }
    
    const normalizedSearch = normalize(brandName);
    
    const brandInfo = await page.evaluate((search, normalizedSearch) => {
      const rows = document.querySelectorAll('tr[data-href]');
      
      for (let i = 0; i < Math.min(rows.length, 15); i++) {
        const row = rows[i];
        const href = row.getAttribute('data-href');
        if (!href) continue;
        
        const cell = row.querySelector('td:first-child');
        const cellText = cell?.textContent?.trim() || '';
        const normalizedCell = cellText.toLowerCase()
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
          .replace(/tequila\s*/gi, '')
          .replace(/[^a-z0-9\s]/g, '')
          .trim();
        
        if (normalizedCell === normalizedSearch) {
          const match = href.match(/\/brands\/(.+)/);
          return { slug: match ? match[1] : null, exactMatch: true };
        }
        
        if (normalizedCell.includes(normalizedSearch) || normalizedSearch.includes(normalizedCell)) {
          const match = href.match(/\/brands\/(.+)/);
          return { slug: match ? match[1] : null, exactMatch: false };
        }
        
        const searchWords = normalizedSearch.split(/\s+/).filter((w: string) => w.length > 2);
        const cellWords = normalizedCell.split(/\s+/).filter((w: string) => w.length > 2);
        
        let matches = 0;
        for (const sw of searchWords) {
          for (const cw of cellWords) {
            if (sw === cw || (sw.length > 3 && cw.length > 3 && (sw.includes(cw) || cw.includes(sw)))) {
              matches++;
              break;
            }
          }
        }
        
        if (searchWords.length > 0 && matches >= Math.ceil(searchWords.length * 0.7)) {
          const match = href.match(/\/brands\/(.+)/);
          return { slug: match ? match[1] : null, exactMatch: false };
        }
      }
      
      return { slug: null, exactMatch: false };
    }, brandName, normalizedSearch);
    
    if (!brandInfo.slug) {
      console.log(`    No matching brand found for "${brandName}"`);
      return { slug: null, products: [] };
    }
    
    console.log(`    Found brand slug: ${brandInfo.slug}`);
    
    await delay(2000);
    await page.goto(`https://www.agavematchmaker.com/brands/${brandInfo.slug}`, { waitUntil: 'networkidle2', timeout: 30000 });
    await delay(2000);
    
    const products = await page.evaluate(() => {
      const results: { name: string; imageUrl: string }[] = [];
      
      document.querySelectorAll('tr[data-href]').forEach(row => {
        const img = row.querySelector('img[src*="kuinak"], img[src*="agave_spirit"]') as HTMLImageElement;
        if (img?.src) {
          const nameCell = row.querySelector('td:nth-child(2)');
          const name = nameCell?.textContent?.trim() || img.alt || '';
          if (name) results.push({ name, imageUrl: img.src });
        }
      });
      
      if (results.length === 0) {
        document.querySelectorAll('img[src*="kuinak"], img[src*="agave_spirit"]').forEach((img: any) => {
          const name = img.alt || img.closest('a')?.textContent?.trim() || '';
          if (name && img.src) results.push({ name, imageUrl: img.src });
        });
      }
      
      return results;
    });
    
    return { slug: brandInfo.slug, products };
    
  } catch (e: any) {
    console.log(`    Error: ${e.message}`);
    return { slug: null, products: [] };
  }
}

function findBestProductMatch(productName: string, scrapedProducts: { name: string; imageUrl: string }[]): string | null {
  if (scrapedProducts.length === 0) return null;
  
  const pLower = productName.toLowerCase();
  const pType = pLower.includes('blanco') ? 'blanco' :
                pLower.includes('reposado') ? 'reposado' :
                (pLower.includes('añejo') || pLower.includes('anejo')) && !pLower.includes('extra') ? 'anejo' :
                pLower.includes('extra') ? 'extra' :
                pLower.includes('cristalino') ? 'cristalino' : null;
  
  let best: { name: string; imageUrl: string } | null = null;
  let bestScore = 0;
  
  for (const sp of scrapedProducts) {
    const spLower = sp.name.toLowerCase();
    let score = 0;
    
    const pNorm = normalize(productName);
    const spNorm = normalize(sp.name);
    
    if (pNorm === spNorm) score = 1.0;
    else if (pNorm.includes(spNorm) || spNorm.includes(pNorm)) score = 0.8;
    else {
      const pWords = pNorm.split(/\s+/);
      const spWords = spNorm.split(/\s+/);
      let matches = 0;
      for (const pw of pWords) {
        if (pw.length > 2 && spWords.some(sw => sw === pw || sw.includes(pw) || pw.includes(sw))) matches++;
      }
      score = matches / Math.max(pWords.length, 1);
    }
    
    if (pType) {
      const spType = spLower.includes('blanco') ? 'blanco' :
                     spLower.includes('reposado') ? 'reposado' :
                     (spLower.includes('añejo') || spLower.includes('anejo')) && !spLower.includes('extra') ? 'anejo' :
                     spLower.includes('extra') ? 'extra' :
                     spLower.includes('cristalino') ? 'cristalino' : null;
      
      if (pType === spType) score += 0.3;
    }
    
    if (score > bestScore) {
      bestScore = score;
      best = sp;
    }
  }
  
  return best ? best.imageUrl : (scrapedProducts.length > 0 ? scrapedProducts[0].imageUrl : null);
}

async function main() {
  console.log(`=== Smart Brand Fix (25s delay) ===`);
  console.log(`Started at: ${new Date().toISOString()}\n`);
  
  let progress = loadProgress();
  let brandCache = loadBrandCache();
  
  console.log(`Previous progress: ${progress.productsFixed} fixed, index ${progress.brandIndex}\n`);
  
  const result = await db.execute(sql`
    SELECT t.id, t.name, b.name as brand_name, b.id as brand_id
    FROM tequilas t
    JOIN brands b ON t.brand_id = b.id
    WHERE t.image_url IS NULL OR t.image_url = '' 
      OR t.image_url LIKE '%placeholder%' OR t.image_url LIKE '%default%'
    ORDER BY b.id, t.id
  `);
  
  const allProducts = result.rows as { id: number; name: string; brand_name: string; brand_id: number }[];
  console.log(`Products needing images: ${allProducts.length}\n`);
  
  const productsByBrand: Map<string, typeof allProducts> = new Map();
  for (const p of allProducts) {
    const isRegion = /^(Jalisco|Guanajuato|Michoacán|Tamaulipas|Nayarit|Oaxaca)/i.test(p.brand_name);
    const key = isRegion ? extractBrand(p.name) : p.brand_name;
    if (key.length >= 3) {
      if (!productsByBrand.has(key)) productsByBrand.set(key, []);
      productsByBrand.get(key)!.push(p);
    }
  }
  
  const brandKeys = Array.from(productsByBrand.keys());
  console.log(`Unique brands to process: ${brandKeys.length}\n`);
  
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--single-process']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
  
  const BATCH_SIZE = 50;
  const startIdx = progress.brandIndex;
  const endIdx = Math.min(startIdx + BATCH_SIZE, brandKeys.length);
  
  console.log(`Processing brands ${startIdx + 1} to ${endIdx}...\n`);
  
  try {
    for (let i = startIdx; i < endIdx; i++) {
      const brandKey = brandKeys[i];
      const products = productsByBrand.get(brandKey)!;
      
      console.log(`[${i + 1}/${brandKeys.length}] "${brandKey}" (${products.length} products)`);
      
      let cached = brandCache[brandKey];
      
      if (!cached) {
        cached = await searchBrandAndGetProducts(page, brandKey);
        brandCache[brandKey] = cached;
        
        console.log(`    Waiting 25 seconds...`);
        await delay(DELAY_MS);
      } else {
        console.log(`    Using cached data: ${cached.slug || 'not found'}`);
      }
      
      if (cached.slug && cached.products.length > 0) {
        console.log(`    -> Found: ${cached.slug} with ${cached.products.length} products`);
        
        for (const product of products) {
          const imageUrl = findBestProductMatch(product.name, cached.products);
          if (imageUrl) {
            await db.update(tequilas).set({ imageUrl }).where(eq(tequilas.id, product.id));
            progress.productsFixed++;
          } else {
            progress.productsFailed++;
          }
        }
        console.log(`    -> Fixed ${products.length} products`);
      } else {
        console.log(`    -> Not found on AgaveMatchmaker`);
        progress.productsFailed += products.length;
      }
      
      progress.brandIndex = i + 1;
      
      if ((i + 1) % 10 === 0) {
        saveProgress(progress);
        saveBrandCache(brandCache);
        
        const stats = await db.execute(sql`
          SELECT COUNT(*) as total,
            SUM(CASE WHEN image_url LIKE '%kuinak.com%' THEN 1 ELSE 0 END) as real_images
          FROM tequilas
        `);
        const s = stats.rows[0] as any;
        console.log(`\n=== Progress: ${s.real_images}/${s.total} products have real images ===\n`);
      }
    }
  } finally {
    await browser.close();
  }
  
  saveProgress(progress);
  saveBrandCache(brandCache);
  
  console.log(`\n=== Batch Complete ===`);
  console.log(`Brands processed: ${progress.brandIndex}`);
  console.log(`Products fixed: ${progress.productsFixed}`);
  console.log(`Products failed: ${progress.productsFailed}`);
  
  const stats = await db.execute(sql`
    SELECT COUNT(*) as total,
      SUM(CASE WHEN image_url LIKE '%kuinak.com%' THEN 1 ELSE 0 END) as real_images,
      SUM(CASE WHEN image_url IS NULL OR image_url = '' THEN 1 ELSE 0 END) as missing
    FROM tequilas
  `);
  const s = stats.rows[0] as any;
  console.log(`\nDatabase: ${s.real_images}/${s.total} have real images (${s.missing} null/empty)`);
}

main().catch(console.error);
