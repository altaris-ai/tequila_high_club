import puppeteer, { Browser, Page } from 'puppeteer';
import { db } from '../db';
import { tequilas } from '@shared/schema';
import { eq, sql, and, or, like, isNull } from 'drizzle-orm';
import * as fs from 'fs';

const DELAY_MS = 1500;
const BATCH_SIZE = 200;
const PROGRESS_FILE = '/tmp/product_search_progress.json';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

interface Progress {
  lastProductIndex: number;
  imagesFixed: number;
  imagesFailed: number;
  productsProcessed: number;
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
  return { lastProductIndex: 0, imagesFixed: 0, imagesFailed: 0, productsProcessed: 0 };
}

function normalizeForSearch(name: string): string {
  return name
    .replace(/tequila\s*/gi, '')
    .replace(/\s+(blanco|reposado|añejo|anejo|extra\s*añejo|extra\s*anejo|cristalino|joven|plata|silver|gold|oro)\s*/gi, ' ')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 3)
    .join(' ');
}

async function searchProduct(page: Page, productName: string): Promise<string | null> {
  const searchTerm = normalizeForSearch(productName);
  if (searchTerm.length < 3) return null;
  
  try {
    await page.goto('https://www.agavematchmaker.com/products', {
      waitUntil: 'networkidle2',
      timeout: 20000
    });
    await delay(500);
    
    const input = await page.$('.ais-SearchBox-input, input[type="search"]');
    if (input) {
      await input.click({ clickCount: 3 });
      await input.type(searchTerm, { delay: 15 });
      await delay(1000);
    }
    
    const imageUrl = await page.evaluate((search) => {
      const rows = document.querySelectorAll('tr[data-href]');
      const target = search.toLowerCase();
      
      for (let i = 0; i < Math.min(rows.length, 5); i++) {
        const row = rows[i];
        const cell = row.querySelector('td:first-child');
        const cellText = cell?.textContent?.toLowerCase() || '';
        
        if (cellText.includes(target) || target.split(' ').every(w => cellText.includes(w))) {
          const img = row.querySelector('img[src*="kuinak"], img[src*="agave_spirit"]');
          if (img) return (img as HTMLImageElement).src;
        }
      }
      
      const firstRow = rows[0];
      if (firstRow) {
        const img = firstRow.querySelector('img[src*="kuinak"], img[src*="agave_spirit"]');
        if (img) return (img as HTMLImageElement).src;
      }
      
      return null;
    }, searchTerm);
    
    return imageUrl;
  } catch (e: any) {
    console.log(`    Search error: ${e.message}`);
    return null;
  }
}

async function main() {
  console.log(`=== Product Direct Search Fix ===`);
  console.log(`Started at: ${new Date().toISOString()}\n`);
  
  let progress = loadProgress();
  console.log(`Previous progress: ${progress.productsProcessed} products, ${progress.imagesFixed} images fixed\n`);
  
  const result = await db.execute(sql`
    SELECT id, name FROM tequilas
    WHERE image_url IS NULL OR image_url = '' 
      OR image_url LIKE '%placeholder%' OR image_url LIKE '%default%'
    ORDER BY id
  `);
  
  const allProducts = result.rows as { id: number; name: string }[];
  console.log(`Total products needing images: ${allProducts.length}`);
  
  const startIdx = progress.lastProductIndex;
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
      
      if (i % 50 === 0) {
        console.log(`[${idx + 1}/${allProducts.length}] Processing... (${progress.imagesFixed} fixed so far)`);
      }
      
      try {
        const imageUrl = await searchProduct(page, product.name);
        
        if (imageUrl) {
          await db.update(tequilas).set({ imageUrl }).where(eq(tequilas.id, product.id));
          progress.imagesFixed++;
          if (progress.imagesFixed % 10 === 0) {
            console.log(`  ✓ ${product.name} -> found image`);
          }
        } else {
          progress.imagesFailed++;
        }
        
        progress.productsProcessed++;
        progress.lastProductIndex = idx + 1;
        
        if ((idx + 1) % 50 === 0) {
          saveProgress(progress);
        }
        
      } catch (err: any) {
        console.log(`  Error on ${product.name}: ${err.message}`);
        progress.imagesFailed++;
        progress.productsProcessed++;
        progress.lastProductIndex = idx + 1;
      }
      
      await delay(DELAY_MS);
    }
  } finally {
    await browser.close();
  }
  
  saveProgress(progress);
  
  console.log(`\n=== Batch Complete ===`);
  console.log(`Products processed: ${progress.productsProcessed}`);
  console.log(`Images fixed: ${progress.imagesFixed}`);
  console.log(`Images failed: ${progress.imagesFailed}`);
  
  const stats = await db.execute(sql`
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN image_url LIKE '%kuinak.com%' THEN 1 ELSE 0 END) as real_images
    FROM tequilas
  `);
  console.log(`\nCurrent stats: ${(stats.rows[0] as any).real_images} / ${(stats.rows[0] as any).total} products have real images`);
}

main().catch(console.error);
