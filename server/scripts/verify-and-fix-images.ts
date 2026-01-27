import puppeteer, { Browser, Page } from 'puppeteer';
import { db } from '../db';
import { brands, tequilas } from '@shared/schema';
import { eq, sql, and, or, like, ilike, isNull } from 'drizzle-orm';
import * as fs from 'fs';

const DELAY_MS = 5000;
const PROGRESS_FILE = '/tmp/image_fix_progress.json';
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

interface ScrapedProduct {
  name: string;
  imageUrl: string;
  type?: string;
}

interface Progress {
  lastBrandIndex: number;
  stats: {
    brandsProcessed: number;
    imagesFixed: number;
    imagesFailed: number;
  };
  timestamp: number;
}

function normalizeForMatch(name: string): string {
  return name
    .toLowerCase()
    .replace(/tequila\s*/gi, '')
    .replace(/[^a-z0-9\s]/g, '')
    .trim();
}

function calculateSimilarity(a: string, b: string): number {
  const normalizedA = normalizeForMatch(a);
  const normalizedB = normalizeForMatch(b);
  
  if (normalizedA === normalizedB) return 1.0;
  
  const wordsA = normalizedA.split(/\s+/).filter(w => w.length > 1);
  const wordsB = normalizedB.split(/\s+/).filter(w => w.length > 1);
  
  let matchingWords = 0;
  for (const wordA of wordsA) {
    for (const wordB of wordsB) {
      if (wordA === wordB || wordA.includes(wordB) || wordB.includes(wordA)) {
        matchingWords++;
        break;
      }
    }
  }
  
  return matchingWords / Math.max(wordsA.length, wordsB.length, 1);
}

function saveProgress(progress: Progress) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2));
}

function loadProgress(): Progress | null {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
    }
  } catch {}
  return null;
}

async function scrapeBrandProducts(page: Page, brandSlug: string): Promise<ScrapedProduct[]> {
  const url = `https://www.agavematchmaker.com/brands/${brandSlug}`;
  
  try {
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    await delay(2000);
    
    const products = await page.evaluate(() => {
      const results: { name: string; imageUrl: string; type?: string }[] = [];
      
      const productItems = document.querySelectorAll('.product-list__item, [class*="product"]');
      
      productItems.forEach(item => {
        const img = item.querySelector('img');
        const nameEl = item.querySelector('h2, h3, .product-name, [class*="name"]');
        
        if (img && img.src && nameEl) {
          const imageUrl = img.src;
          const name = nameEl.textContent?.trim() || '';
          
          if (name && imageUrl && !imageUrl.includes('placeholder') && !imageUrl.includes('default')) {
            results.push({ name, imageUrl });
          }
        }
      });
      
      if (results.length === 0) {
        const allImages = document.querySelectorAll('img[src*="agave_spirit"], img[src*="product"]');
        allImages.forEach((img: any) => {
          if (img.src && img.alt) {
            results.push({ name: img.alt, imageUrl: img.src });
          }
        });
      }
      
      return results;
    });
    
    return products;
  } catch (error: any) {
    console.log(`    Error scraping ${brandSlug}: ${error.message}`);
    return [];
  }
}

async function findBrandSlug(page: Page, brandName: string): Promise<string | null> {
  try {
    await page.goto('https://www.agavematchmaker.com/brands', { waitUntil: 'networkidle2', timeout: 30000 });
    await delay(1000);
    
    const searchInput = await page.$('input[type="search"], input[type="text"], .ais-SearchBox-input');
    if (searchInput) {
      await searchInput.click({ clickCount: 3 });
      await searchInput.type(brandName.split(' ')[0], { delay: 50 });
      await delay(2000);
    }
    
    const slug = await page.evaluate((searchBrand: string) => {
      const normalizedSearch = searchBrand.toLowerCase().replace(/tequila\s*/gi, '').replace(/[^a-z0-9\s]/g, '').trim();
      const rows = document.querySelectorAll('tr[data-href], [data-href*="/brands/"]');
      
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const href = row.getAttribute('data-href');
        if (!href) continue;
        
        const nameCell = row.querySelector('td:first-child');
        const name = nameCell?.textContent?.trim() || '';
        const normalizedName = name.toLowerCase().replace(/tequila\s*/gi, '').replace(/[^a-z0-9\s]/g, '').trim();
        
        if (normalizedName === normalizedSearch || 
            normalizedName.includes(normalizedSearch) || 
            normalizedSearch.includes(normalizedName)) {
          const match = href.match(/\/brands\/(.+)/);
          return match ? match[1] : null;
        }
      }
      
      return null;
    }, brandName);
    
    return slug;
  } catch (error: any) {
    console.log(`    Error finding slug for ${brandName}: ${error.message}`);
    return null;
  }
}

async function main() {
  console.log('=== Product Image Fix Script (Puppeteer) ===');
  console.log(`Started at: ${new Date().toISOString()}`);
  
  process.on('uncaughtException', (err) => {
    console.error('Uncaught exception:', err.message);
  });
  
  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled rejection:', reason);
  });
  console.log(`Using ${DELAY_MS/1000}s delays between requests\n`);
  
  let existingProgress = loadProgress();
  let startIndex = existingProgress?.lastBrandIndex || 0;
  let stats = existingProgress?.stats || { brandsProcessed: 0, imagesFixed: 0, imagesFailed: 0 };
  
  if (startIndex > 0) {
    console.log(`Resuming from brand index ${startIndex}...`);
  }
  
  console.log('Step 1: Finding brands with products missing real images...\n');
  
  const result = await db.execute(sql`
    SELECT b.id, b.name, COUNT(t.id) as missing_count
    FROM brands b
    JOIN tequilas t ON t.brand_id = b.id
    WHERE t.image_url IS NULL 
       OR t.image_url = '' 
       OR t.image_url LIKE '%placeholder%'
       OR t.image_url LIKE '%unsplash%'
       OR t.image_url LIKE '%stock%'
       OR t.image_url LIKE '%generic%'
       OR t.image_url LIKE '%default%'
    GROUP BY b.id, b.name
    ORDER BY b.name
  `);
  
  const brandsWithMissingImages: { id: number; name: string; missingCount: number }[] = [];
  
  for (const row of result.rows as any[]) {
    brandsWithMissingImages.push({
      id: row.id,
      name: row.name,
      missingCount: Number(row.missing_count)
    });
  }
  
  const brandsNeedingFix = brandsWithMissingImages;
  
  console.log(`Found ${brandsNeedingFix.length} brands with products needing real images`);
  console.log(`Total products to fix: ${brandsNeedingFix.reduce((sum, b) => sum + b.missingCount, 0)}\n`);
  
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
  
  console.log('Step 2: Scraping images from AgaveMatchmaker...\n');
  
  try {
    for (let i = startIndex; i < brandsNeedingFix.length; i++) {
      const brand = brandsNeedingFix[i];
      const missingCount = Number(brand.missingCount);
      
      try {
        console.log(`[${i + 1}/${brandsNeedingFix.length}] ${brand.name} (${missingCount} missing)`);
        
        const brandSlug = await findBrandSlug(page, brand.name);
      
      if (!brandSlug) {
        console.log(`  Could not find brand on AgaveMatchmaker`);
        stats.imagesFailed += missingCount;
        stats.brandsProcessed++;
        saveProgress({ lastBrandIndex: i + 1, stats, timestamp: Date.now() });
        await delay(DELAY_MS);
        continue;
      }
      
      const scrapedProducts = await scrapeBrandProducts(page, brandSlug);
      console.log(`  Found ${scrapedProducts.length} products with images`);
      
      if (scrapedProducts.length === 0) {
        stats.imagesFailed += missingCount;
        stats.brandsProcessed++;
        saveProgress({ lastBrandIndex: i + 1, stats, timestamp: Date.now() });
        await delay(DELAY_MS);
        continue;
      }
      
      const productsToFix = await db
        .select()
        .from(tequilas)
        .where(
          and(
            eq(tequilas.brandId, brand.id),
            or(
              isNull(tequilas.imageUrl),
              eq(tequilas.imageUrl, ''),
              like(tequilas.imageUrl, '%placeholder%'),
              like(tequilas.imageUrl, '%unsplash%'),
              like(tequilas.imageUrl, '%stock%'),
              like(tequilas.imageUrl, '%generic%'),
              like(tequilas.imageUrl, '%default%')
            )
          )
        );
      
      let fixedCount = 0;
      
      for (const product of productsToFix) {
        let bestMatch: ScrapedProduct | null = null;
        let bestScore = 0;
        
        for (const scraped of scrapedProducts) {
          const score = calculateSimilarity(product.name, scraped.name);
          if (score > bestScore && score >= 0.5) {
            bestScore = score;
            bestMatch = scraped;
          }
        }
        
        if (bestMatch) {
          await db.update(tequilas)
            .set({ imageUrl: bestMatch.imageUrl })
            .where(eq(tequilas.id, product.id));
          
          console.log(`    ✓ Fixed "${product.name}" -> ${bestMatch.name} (${Math.round(bestScore * 100)}%)`);
          fixedCount++;
          stats.imagesFixed++;
        } else {
          console.log(`    ✗ No match for "${product.name}"`);
          stats.imagesFailed++;
        }
      }
      
      console.log(`  Fixed ${fixedCount}/${productsToFix.length} products\n`);
      stats.brandsProcessed++;
      saveProgress({ lastBrandIndex: i + 1, stats, timestamp: Date.now() });
      
      } catch (brandError: any) {
        console.log(`  Error processing ${brand.name}: ${brandError.message}`);
        stats.imagesFailed += missingCount;
        stats.brandsProcessed++;
        saveProgress({ lastBrandIndex: i + 1, stats, timestamp: Date.now() });
      }
      
      await delay(DELAY_MS);
    }
  } finally {
    await browser.close();
  }
  
  console.log('\n=== Final Summary ===');
  console.log(`Brands processed: ${stats.brandsProcessed}`);
  console.log(`Images fixed: ${stats.imagesFixed}`);
  console.log(`Images not found: ${stats.imagesFailed}`);
  console.log(`Completed at: ${new Date().toISOString()}`);
  
  if (fs.existsSync(PROGRESS_FILE)) {
    fs.unlinkSync(PROGRESS_FILE);
  }
}

main().catch(console.error);
