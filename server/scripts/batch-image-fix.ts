import puppeteer, { Browser, Page } from 'puppeteer';
import { db } from '../db';
import { brands, tequilas } from '@shared/schema';
import { eq, sql, and, or, like, isNull } from 'drizzle-orm';
import * as fs from 'fs';

const DELAY_MS = 3000;
const BATCH_SIZE = 50;
const PROGRESS_FILE = '/tmp/batch_image_progress.json';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

interface Progress {
  lastBrandIndex: number;
  imagesFixed: number;
  imagesFailed: number;
  brandsProcessed: number;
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
  return { lastBrandIndex: 0, imagesFixed: 0, imagesFailed: 0, brandsProcessed: 0 };
}

function normalizeForMatch(name: string): string {
  return name.toLowerCase().replace(/tequila\s*/gi, '').replace(/[^a-z0-9\s]/g, '').trim();
}

function calculateSimilarity(a: string, b: string): number {
  const na = normalizeForMatch(a);
  const nb = normalizeForMatch(b);
  if (na === nb) return 1.0;
  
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

async function scrapeProducts(page: Page, brandSlug: string): Promise<{name: string; imageUrl: string}[]> {
  try {
    await page.goto(`https://www.agavematchmaker.com/brands/${brandSlug}`, {
      waitUntil: 'networkidle2',
      timeout: 20000
    });
    await delay(1500);
    
    return await page.evaluate(() => {
      const results: {name: string; imageUrl: string}[] = [];
      const items = document.querySelectorAll('.product-list__item, [class*="product"]');
      
      items.forEach(item => {
        const img = item.querySelector('img');
        const nameEl = item.querySelector('h2, h3, [class*="name"]');
        if (img?.src && nameEl?.textContent) {
          const url = img.src;
          const name = nameEl.textContent.trim();
          if (!url.includes('placeholder') && !url.includes('default')) {
            results.push({ name, imageUrl: url });
          }
        }
      });
      
      if (results.length === 0) {
        document.querySelectorAll('img[src*="kuinak"], img[src*="agave_spirit"]').forEach((img: any) => {
          if (img.alt) results.push({ name: img.alt, imageUrl: img.src });
        });
      }
      return results;
    });
  } catch (e: any) {
    console.log(`    Scrape error: ${e.message}`);
    return [];
  }
}

async function findBrandSlug(page: Page, brandName: string): Promise<string | null> {
  try {
    await page.goto('https://www.agavematchmaker.com/brands', {
      waitUntil: 'networkidle2',
      timeout: 20000
    });
    await delay(800);
    
    const input = await page.$('.ais-SearchBox-input, input[type="search"]');
    if (input) {
      await input.click({ clickCount: 3 });
      await input.type(brandName.split(' ')[0], { delay: 30 });
      await delay(1500);
    }
    
    return await page.evaluate((search) => {
      const target = search.toLowerCase().replace(/tequila\s*/gi, '').replace(/[^a-z0-9\s]/g, '').trim();
      const rows = document.querySelectorAll('tr[data-href]');
      
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const href = row.getAttribute('data-href');
        if (!href) continue;
        const cell = row.querySelector('td:first-child');
        const cellText = cell?.textContent || '';
        const name = cellText.toLowerCase().replace(/tequila\s*/gi, '').replace(/[^a-z0-9\s]/g, '').trim();
        if (name === target || name.includes(target) || target.includes(name)) {
          const m = href.match(/\/brands\/(.+)/);
          return m ? m[1] : null;
        }
      }
      return null;
    }, brandName);
  } catch (e: any) {
    console.log(`    Find error: ${e.message}`);
    return null;
  }
}

async function main() {
  const batchNum = parseInt(process.argv[2] || '1');
  console.log(`=== Batch Image Fix - Batch #${batchNum} (${BATCH_SIZE} brands) ===`);
  console.log(`Started at: ${new Date().toISOString()}\n`);
  
  const progress = loadProgress();
  console.log(`Previous progress: ${progress.brandsProcessed} brands, ${progress.imagesFixed} images fixed\n`);
  
  const result = await db.execute(sql`
    SELECT b.id, b.name, COUNT(t.id) as cnt
    FROM brands b
    JOIN tequilas t ON t.brand_id = b.id
    WHERE t.image_url IS NULL OR t.image_url = '' 
      OR t.image_url LIKE '%placeholder%' OR t.image_url LIKE '%default%'
    GROUP BY b.id, b.name
    ORDER BY b.name
  `);
  
  const allBrands = (result.rows as any[]).map(r => ({
    id: r.id, name: r.name, count: Number(r.cnt)
  }));
  
  console.log(`Total brands needing images: ${allBrands.length}`);
  
  const startIdx = progress.lastBrandIndex;
  const endIdx = Math.min(startIdx + BATCH_SIZE, allBrands.length);
  const batchBrands = allBrands.slice(startIdx, endIdx);
  
  console.log(`Processing brands ${startIdx + 1} to ${endIdx}...\n`);
  
  if (batchBrands.length === 0) {
    console.log('No more brands to process!');
    return;
  }
  
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
  
  try {
    for (let i = 0; i < batchBrands.length; i++) {
      const brand = batchBrands[i];
      const idx = startIdx + i;
      
      console.log(`[${idx + 1}/${allBrands.length}] ${brand.name} (${brand.count} missing)`);
      
      try {
        const slug = await findBrandSlug(page, brand.name);
        
        if (!slug) {
          console.log(`  Not found on AgaveMatchmaker`);
          progress.imagesFailed += brand.count;
          progress.brandsProcessed++;
          progress.lastBrandIndex = idx + 1;
          saveProgress(progress);
          await delay(DELAY_MS);
          continue;
        }
        
        console.log(`  Found slug: ${slug}`);
        const products = await scrapeProducts(page, slug);
        console.log(`  Scraped ${products.length} products`);
        
        if (products.length === 0) {
          progress.imagesFailed += brand.count;
          progress.brandsProcessed++;
          progress.lastBrandIndex = idx + 1;
          saveProgress(progress);
          await delay(DELAY_MS);
          continue;
        }
        
        const toFix = await db.select().from(tequilas).where(
          and(
            eq(tequilas.brandId, brand.id),
            or(
              isNull(tequilas.imageUrl),
              eq(tequilas.imageUrl, ''),
              like(tequilas.imageUrl, '%placeholder%'),
              like(tequilas.imageUrl, '%default%')
            )
          )
        );
        
        let fixed = 0;
        for (const p of toFix) {
          let best: {name: string; imageUrl: string} | null = null;
          let score = 0;
          
          for (const sc of products) {
            const s = calculateSimilarity(p.name, sc.name);
            if (s > score && s >= 0.4) {
              score = s;
              best = sc;
            }
          }
          
          if (best) {
            await db.update(tequilas).set({ imageUrl: best.imageUrl }).where(eq(tequilas.id, p.id));
            console.log(`    ✓ ${p.name} -> ${best.name} (${Math.round(score * 100)}%)`);
            fixed++;
            progress.imagesFixed++;
          } else {
            progress.imagesFailed++;
          }
        }
        
        console.log(`  Fixed ${fixed}/${toFix.length}\n`);
        progress.brandsProcessed++;
        progress.lastBrandIndex = idx + 1;
        saveProgress(progress);
        
      } catch (err: any) {
        console.log(`  Error: ${err.message}`);
        progress.imagesFailed += brand.count;
        progress.brandsProcessed++;
        progress.lastBrandIndex = idx + 1;
        saveProgress(progress);
      }
      
      await delay(DELAY_MS);
    }
  } finally {
    await browser.close();
  }
  
  console.log(`\n=== Batch Complete ===`);
  console.log(`Brands processed: ${progress.brandsProcessed}`);
  console.log(`Images fixed: ${progress.imagesFixed}`);
  console.log(`Images failed: ${progress.imagesFailed}`);
  console.log(`Next batch starts at: ${progress.lastBrandIndex}`);
  console.log(`\nRun again to continue: npx tsx server/scripts/batch-image-fix.ts`);
}

main().catch(console.error);
