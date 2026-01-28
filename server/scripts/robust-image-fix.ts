import puppeteer, { Browser } from 'puppeteer';
import { db } from '../db';
import { tequilas } from '@shared/schema';
import { sql, isNull, or, eq, like } from 'drizzle-orm';
import * as fs from 'fs';

const PROGRESS_FILE = '/tmp/robust_image_progress.json';
const ALL_BRANDS_FILE = '/tmp/all_agave_brands.json';
const PRODUCT_CACHE_FILE = '/tmp/brand_products_scraped.json';
const DELAY_MS = 20000;
const BATCH_SIZE = 15;

interface AgaveBrand {
  name: string;
  slug: string;
}

interface AgaveProduct {
  name: string;
  imageUrl: string;
}

interface Progress {
  brandIndex: number;
  productsFixed: number;
  productsFailed: number;
}

interface ProductCache {
  [brandSlug: string]: AgaveProduct[];
}

function loadProgress(): Progress {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
    }
  } catch (e) {}
  return { brandIndex: 0, productsFixed: 0, productsFailed: 0 };
}

function saveProgress(progress: Progress) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2));
}

function loadProductCache(): ProductCache {
  try {
    if (fs.existsSync(PRODUCT_CACHE_FILE)) {
      return JSON.parse(fs.readFileSync(PRODUCT_CACHE_FILE, 'utf-8'));
    }
  } catch (e) {}
  return {};
}

function saveProductCache(cache: ProductCache) {
  fs.writeFileSync(PRODUCT_CACHE_FILE, JSON.stringify(cache, null, 2));
}

function loadAllBrands(): AgaveBrand[] {
  try {
    if (fs.existsSync(ALL_BRANDS_FILE)) {
      return JSON.parse(fs.readFileSync(ALL_BRANDS_FILE, 'utf-8'));
    }
  } catch (e) {}
  return [];
}

async function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function createBrowser(): Promise<Browser> {
  return puppeteer.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--no-first-run',
      '--no-zygote',
      '--single-process',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-sync',
      '--disable-translate'
    ]
  });
}

async function scrapeBrandProductsWithBrowser(brand: AgaveBrand, browser: Browser): Promise<AgaveProduct[]> {
  const products: AgaveProduct[] = [];
  const url = `https://www.agavematchmaker.com/brands/${brand.slug}`;
  
  let page;
  try {
    page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
    
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 45000 });
    await delay(2000);

    const pageProducts = await page.evaluate(() => {
      const items: { name: string; imageUrl: string }[] = [];
      
      document.querySelectorAll('img').forEach(img => {
        const src = img.src || img.getAttribute('data-src') || '';
        if (src.includes('kuinak.com') && src.includes('/tequilas/')) {
          const nameEl = img.closest('a, div, article')?.querySelector('h2, h3, h4, .name, [class*="name"], [class*="title"]');
          let name = nameEl?.textContent?.trim() || '';
          if (!name) {
            name = img.alt || '';
          }
          if (name && src && !items.find(p => p.imageUrl === src)) {
            items.push({ name, imageUrl: src });
          }
        }
      });

      document.querySelectorAll('a[href*="/tequilas/"]').forEach(link => {
        const img = link.querySelector('img');
        const src = img?.src || img?.getAttribute('data-src') || '';
        if (src && src.includes('kuinak.com')) {
          const name = link.textContent?.trim() || img?.alt || '';
          if (name && !items.find(p => p.imageUrl === src)) {
            items.push({ name, imageUrl: src });
          }
        }
      });

      return items;
    });

    products.push(...pageProducts);
    
  } catch (error) {
    console.error(`  Error: ${(error as Error).message}`);
  } finally {
    if (page) {
      try { await page.close(); } catch (e) {}
    }
  }

  return products;
}

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function calculateSimilarity(a: string, b: string): number {
  const aNorm = normalizeForMatch(a);
  const bNorm = normalizeForMatch(b);
  
  if (aNorm === bNorm) return 1.0;
  if (aNorm.includes(bNorm) || bNorm.includes(aNorm)) return 0.9;
  
  const aWords = aNorm.split(' ').filter(w => w.length > 1);
  const bWords = bNorm.split(' ').filter(w => w.length > 1);
  
  let matches = 0;
  for (const word of aWords) {
    if (bWords.some(bw => bw.includes(word) || word.includes(bw))) {
      matches++;
    }
  }
  
  return matches / Math.max(aWords.length, bWords.length, 1);
}

async function fixProductImages(brand: AgaveBrand, agaveProducts: AgaveProduct[]): Promise<{ fixed: number; failed: number }> {
  if (agaveProducts.length === 0) {
    return { fixed: 0, failed: 0 };
  }

  const brandNameNorm = normalizeForMatch(brand.name);
  const brandWords = brandNameNorm.split(' ').filter(w => w.length > 2);

  const dbProducts = await db.select()
    .from(tequilas)
    .where(
      or(
        isNull(tequilas.imageUrl),
        eq(tequilas.imageUrl, ''),
        like(tequilas.imageUrl, '%placeholder%'),
        like(tequilas.imageUrl, '%unsplash%'),
        like(tequilas.imageUrl, '%stock%')
      )
    );

  const relevantProducts = dbProducts.filter(p => {
    const productNorm = normalizeForMatch(p.name);
    for (const word of brandWords) {
      if (productNorm.includes(word)) return true;
    }
    return false;
  });

  let fixed = 0;
  let failed = 0;

  for (const dbProduct of relevantProducts) {
    let bestMatch: AgaveProduct | null = null;
    let bestScore = 0;

    for (const agaveProduct of agaveProducts) {
      const score = calculateSimilarity(dbProduct.name, agaveProduct.name);
      if (score > bestScore && score >= 0.4) {
        bestScore = score;
        bestMatch = agaveProduct;
      }
    }

    if (bestMatch) {
      try {
        await db.update(tequilas)
          .set({ imageUrl: bestMatch.imageUrl })
          .where(eq(tequilas.id, dbProduct.id));
        fixed++;
      } catch (e) {
        failed++;
      }
    } else {
      failed++;
    }
  }

  return { fixed, failed };
}

async function getDbStats(): Promise<{ total: number; withImages: number; needsImages: number }> {
  const result = await db.execute(sql`
    SELECT 
      COUNT(*) as total,
      COUNT(CASE WHEN image_url IS NOT NULL AND image_url != '' 
            AND image_url NOT LIKE '%placeholder%' 
            AND image_url NOT LIKE '%unsplash%' 
            AND image_url NOT LIKE '%stock%' THEN 1 END) as with_images
    FROM tequilas
  `);
  
  const total = Number(result.rows[0]?.total || 0);
  const withImages = Number(result.rows[0]?.with_images || 0);
  
  return { total, withImages, needsImages: total - withImages };
}

async function processBatch(brands: AgaveBrand[], startIdx: number, progress: Progress, productCache: ProductCache): Promise<void> {
  let browser: Browser | null = null;
  
  try {
    browser = await createBrowser();
    console.log(`\n--- Starting batch at index ${startIdx} ---`);
    
    const endIdx = Math.min(startIdx + BATCH_SIZE, brands.length);
    
    for (let i = startIdx; i < endIdx; i++) {
      const brand = brands[i];
      console.log(`\n[${i + 1}/${brands.length}] ${brand.name} (${brand.slug})`);
      
      let agaveProducts: AgaveProduct[];
      
      if (productCache[brand.slug]) {
        agaveProducts = productCache[brand.slug];
        console.log(`  Using cached ${agaveProducts.length} products`);
      } else {
        agaveProducts = await scrapeBrandProductsWithBrowser(brand, browser);
        productCache[brand.slug] = agaveProducts;
        saveProductCache(productCache);
        console.log(`  Scraped ${agaveProducts.length} products`);
        
        console.log(`  Waiting ${DELAY_MS / 1000}s...`);
        await delay(DELAY_MS);
      }

      if (agaveProducts.length > 0) {
        const result = await fixProductImages(brand, agaveProducts);
        progress.productsFixed += result.fixed;
        progress.productsFailed += result.failed;
        
        if (result.fixed > 0) {
          console.log(`  ✓ Fixed ${result.fixed} products`);
        }
      }

      progress.brandIndex = i + 1;
      saveProgress(progress);
    }
    
  } catch (error) {
    console.error(`Batch error: ${(error as Error).message}`);
  } finally {
    if (browser) {
      try { 
        await browser.close();
        console.log(`Browser closed cleanly`);
      } catch (e) {
        console.log(`Browser already closed`);
      }
    }
  }
}

async function main() {
  console.log('=== Robust Image Fix Script ===');
  console.log(`Started at: ${new Date().toISOString()}`);
  console.log(`Delay: ${DELAY_MS / 1000}s, Batch size: ${BATCH_SIZE} brands per browser`);

  const allBrands = loadAllBrands();
  if (allBrands.length === 0) {
    console.error('No brands found in cache! Run complete-image-fix.ts first to build brand cache.');
    return;
  }
  console.log(`\nLoaded ${allBrands.length} brands from cache`);

  const progress = loadProgress();
  const productCache = loadProductCache();
  
  console.log(`Resuming from brand ${progress.brandIndex}`);
  console.log(`Previously fixed: ${progress.productsFixed}`);
  console.log(`Product cache has ${Object.keys(productCache).length} brands`);

  const initialStats = await getDbStats();
  console.log(`\nDatabase: ${initialStats.withImages}/${initialStats.total} have images (${initialStats.needsImages} need fixing)`);

  while (progress.brandIndex < allBrands.length) {
    await processBatch(allBrands, progress.brandIndex, progress, productCache);
    
    if ((progress.brandIndex) % 50 === 0 || progress.brandIndex >= allBrands.length) {
      const stats = await getDbStats();
      console.log(`\n=== Progress: ${progress.brandIndex}/${allBrands.length} brands ===`);
      console.log(`Database: ${stats.withImages}/${stats.total} (${Math.round(stats.withImages/stats.total*100)}%)`);
      console.log(`Fixed this session: ${progress.productsFixed}`);
      console.log(`==========================================\n`);
    }
  }

  const finalStats = await getDbStats();
  console.log('\n=== COMPLETE ===');
  console.log(`Brands processed: ${allBrands.length}`);
  console.log(`Products fixed: ${progress.productsFixed}`);
  console.log(`Database: ${finalStats.withImages}/${finalStats.total} have images`);
  console.log(`Remaining: ${finalStats.needsImages}`);
}

main().catch(console.error);
