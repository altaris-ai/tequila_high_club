import puppeteer, { Browser, Page } from 'puppeteer';
import { db } from '../db';
import { tequilas, brands } from '@shared/schema';
import { eq, sql, and, or, like, isNull } from 'drizzle-orm';
import * as fs from 'fs';

const DELAY_MS = 2000;
const BATCH_SIZE = 100;
const PROGRESS_FILE = '/tmp/extract_brand_progress.json';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

interface Progress {
  lastIndex: number;
  imagesFixed: number;
  imagesFailed: number;
  processed: number;
  brandCache: { [key: string]: string | null };
}

function saveProgress(p: Progress) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(p, null, 2));
}

function loadProgress(): Progress {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
    }
  } catch {}
  return { lastIndex: 0, imagesFixed: 0, imagesFailed: 0, processed: 0, brandCache: {} };
}

function extractBrandFromName(productName: string): string {
  const name = productName
    .replace(/\s+(Blanco|Reposado|Añejo|Anejo|Extra\s*Añejo|Extra\s*Anejo|Cristalino|Joven|Plata|Silver|Gold|Oro|100%?\s*Agave|Premium|Reserve|Reserva|Special|Limited|Edition|Batch)\s*/gi, ' ')
    .replace(/Tequila\s*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  
  const words = name.split(' ').filter(w => w.length > 1);
  if (words.length >= 3) {
    return words.slice(0, 2).join(' ');
  }
  return words.slice(0, 2).join(' ') || words[0] || '';
}

function calculateSimilarity(a: string, b: string): number {
  const na = a.toLowerCase().replace(/tequila\s*/gi, '').replace(/[^a-z0-9\s]/g, '').trim();
  const nb = b.toLowerCase().replace(/tequila\s*/gi, '').replace(/[^a-z0-9\s]/g, '').trim();
  if (na === nb) return 1.0;
  if (na.includes(nb) || nb.includes(na)) return 0.9;
  
  const wa = na.split(/\s+/).filter(w => w.length > 1);
  const wb = nb.split(/\s+/).filter(w => w.length > 1);
  
  let matches = 0;
  for (const wordA of wa) {
    for (const wordB of wb) {
      if (wordA === wordB || wordA.includes(wordB) || wordB.includes(wordA)) {
        matches++;
        break;
      }
    }
  }
  return matches / Math.max(wa.length, wb.length, 1);
}

async function findBrandSlug(page: Page, brandName: string): Promise<string | null> {
  try {
    await page.goto('https://www.agavematchmaker.com/brands', {
      waitUntil: 'networkidle2',
      timeout: 20000
    });
    await delay(500);
    
    const input = await page.$('.ais-SearchBox-input, input[type="search"]');
    if (input) {
      await input.click({ clickCount: 3 });
      await input.type(brandName, { delay: 20 });
      await delay(1200);
    }
    
    return await page.evaluate((search) => {
      const target = search.toLowerCase().replace(/tequila\s*/gi, '').replace(/[^a-z0-9\s]/g, '').trim();
      const rows = document.querySelectorAll('tr[data-href]');
      
      for (let i = 0; i < rows.length && i < 5; i++) {
        const row = rows[i];
        const href = row.getAttribute('data-href');
        if (!href) continue;
        const cell = row.querySelector('td:first-child');
        const name = (cell?.textContent || '').toLowerCase().replace(/tequila\s*/gi, '').replace(/[^a-z0-9\s]/g, '').trim();
        
        if (name === target || name.includes(target) || target.includes(name)) {
          const m = href.match(/\/brands\/(.+)/);
          return m ? m[1] : null;
        }
      }
      return null;
    }, brandName);
  } catch {
    return null;
  }
}

async function scrapeProducts(page: Page, brandSlug: string): Promise<{name: string; imageUrl: string}[]> {
  try {
    await page.goto(`https://www.agavematchmaker.com/brands/${brandSlug}`, {
      waitUntil: 'networkidle2',
      timeout: 20000
    });
    await delay(800);
    
    return await page.evaluate(() => {
      const results: {name: string; imageUrl: string}[] = [];
      
      document.querySelectorAll('img[src*="kuinak"], img[src*="agave_spirit"]').forEach((img: any) => {
        const name = img.alt || img.closest('a')?.textContent || '';
        if (name && img.src) results.push({ name: name.trim(), imageUrl: img.src });
      });
      
      document.querySelectorAll('a[href*="/products/"]').forEach((a: any) => {
        const img = a.querySelector('img[src*="kuinak"], img[src*="agave_spirit"]');
        if (img?.src) {
          const name = a.textContent?.trim() || img.alt || '';
          if (name && !results.find(r => r.imageUrl === img.src)) {
            results.push({ name, imageUrl: img.src });
          }
        }
      });
      
      return results;
    });
  } catch {
    return [];
  }
}

async function main() {
  console.log(`=== Extract Brand Search Fix ===`);
  console.log(`Started at: ${new Date().toISOString()}\n`);
  
  let progress = loadProgress();
  console.log(`Previous progress: ${progress.processed} products, ${progress.imagesFixed} images fixed\n`);
  
  const regionBrands = ['Jalisco', 'Guanajuato', 'Michoacán', 'Tamaulipas', 'Nayarit', 'Oaxaca'];
  
  const result = await db.execute(sql`
    SELECT t.id, t.name, b.name as brand_name
    FROM tequilas t
    JOIN brands b ON t.brand_id = b.id
    WHERE (t.image_url IS NULL OR t.image_url = '' 
      OR t.image_url LIKE '%placeholder%' OR t.image_url LIKE '%default%')
    AND (b.name LIKE 'Jalisco%' OR b.name LIKE 'Guanajuato%' OR b.name LIKE 'Michoacán%'
      OR b.name LIKE 'Tamaulipas%' OR b.name LIKE 'Nayarit%' OR b.name LIKE 'Oaxaca%')
    ORDER BY t.id
  `);
  
  const allProducts = result.rows as { id: number; name: string; brand_name: string }[];
  console.log(`Total region-based products needing images: ${allProducts.length}`);
  
  const startIdx = progress.lastIndex;
  const endIdx = Math.min(startIdx + BATCH_SIZE, allProducts.length);
  const batchProducts = allProducts.slice(startIdx, endIdx);
  
  console.log(`Processing products ${startIdx + 1} to ${endIdx}...\n`);
  
  if (batchProducts.length === 0) {
    console.log('No more products to process!');
    return;
  }
  
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--single-process']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
  
  try {
    for (let i = 0; i < batchProducts.length; i++) {
      const product = batchProducts[i];
      const idx = startIdx + i;
      
      const extractedBrand = extractBrandFromName(product.name);
      
      if (!extractedBrand || extractedBrand.length < 3) {
        progress.imagesFailed++;
        progress.processed++;
        progress.lastIndex = idx + 1;
        continue;
      }
      
      let slug = progress.brandCache[extractedBrand];
      
      if (slug === undefined) {
        console.log(`[${idx + 1}/${allProducts.length}] ${product.name}`);
        console.log(`  Extracted brand: "${extractedBrand}"`);
        
        slug = await findBrandSlug(page, extractedBrand);
        progress.brandCache[extractedBrand] = slug;
        
        if (slug) {
          console.log(`  Found slug: ${slug}`);
        } else {
          console.log(`  Not found on AgaveMatchmaker`);
        }
        
        await delay(DELAY_MS);
      }
      
      if (slug) {
        const products = await scrapeProducts(page, slug);
        
        let best: {name: string; imageUrl: string} | null = null;
        let score = 0;
        
        for (const sc of products) {
          const s = calculateSimilarity(product.name, sc.name);
          if (s > score && s >= 0.3) {
            score = s;
            best = sc;
          }
        }
        
        if (!best && products.length > 0) {
          const productType = product.name.toLowerCase();
          for (const sc of products) {
            const scType = sc.name.toLowerCase();
            if ((productType.includes('blanco') && scType.includes('blanco')) ||
                (productType.includes('reposado') && scType.includes('reposado')) ||
                ((productType.includes('añejo') || productType.includes('anejo')) && 
                 (scType.includes('añejo') || scType.includes('anejo')))) {
              best = sc;
              score = 0.3;
              break;
            }
          }
        }
        
        if (best) {
          await db.update(tequilas).set({ imageUrl: best.imageUrl }).where(eq(tequilas.id, product.id));
          console.log(`  ✓ Fixed: ${product.name} -> ${best.name} (${Math.round(score * 100)}%)`);
          progress.imagesFixed++;
        } else {
          progress.imagesFailed++;
        }
        
        await delay(500);
      } else {
        progress.imagesFailed++;
      }
      
      progress.processed++;
      progress.lastIndex = idx + 1;
      
      if ((idx + 1) % 20 === 0) {
        saveProgress(progress);
      }
    }
  } finally {
    await browser.close();
  }
  
  saveProgress(progress);
  
  console.log(`\n=== Batch Complete ===`);
  console.log(`Products processed: ${progress.processed}`);
  console.log(`Images fixed: ${progress.imagesFixed}`);
  console.log(`Images failed: ${progress.imagesFailed}`);
  console.log(`Brands cached: ${Object.keys(progress.brandCache).length}`);
  
  const stats = await db.execute(sql`
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN image_url LIKE '%kuinak.com%' THEN 1 ELSE 0 END) as real_images
    FROM tequilas
  `);
  console.log(`\nCurrent stats: ${(stats.rows[0] as any).real_images} / ${(stats.rows[0] as any).total} products have real images`);
}

main().catch(console.error);
