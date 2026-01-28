import puppeteer, { Browser, Page } from 'puppeteer';
import { db } from '../db';
import { tequilas } from '@shared/schema';
import { eq, sql } from 'drizzle-orm';
import * as fs from 'fs';

const DELAY_MS = 30000;
const PAGE_DELAY_MS = 30000;
const BRANDS_FILE = '/tmp/all_agave_brands.json';
const PROGRESS_FILE = '/tmp/complete_image_progress.json';
const PRODUCT_CACHE_FILE = '/tmp/brand_products_cache.json';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

interface AgaveBrand {
  name: string;
  slug: string;
}

interface Progress {
  phase: 'scrape_brands' | 'process_products';
  brandPagesDone: number;
  currentBrandIndex: number;
  productsFixed: number;
  productsFailed: number;
}

interface ProductCache {
  [slug: string]: { name: string; imageUrl: string }[];
}

function saveProgress(p: Progress) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(p, null, 2));
}

function loadProgress(): Progress {
  try {
    if (fs.existsSync(PROGRESS_FILE)) return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
  } catch {}
  return { phase: 'scrape_brands', brandPagesDone: 0, currentBrandIndex: 0, productsFixed: 0, productsFailed: 0 };
}

function saveBrands(b: AgaveBrand[]) {
  fs.writeFileSync(BRANDS_FILE, JSON.stringify(b, null, 2));
}

function loadBrands(): AgaveBrand[] {
  try {
    if (fs.existsSync(BRANDS_FILE)) return JSON.parse(fs.readFileSync(BRANDS_FILE, 'utf-8'));
  } catch {}
  return [];
}

function saveProductCache(c: ProductCache) {
  fs.writeFileSync(PRODUCT_CACHE_FILE, JSON.stringify(c, null, 2));
}

function loadProductCache(): ProductCache {
  try {
    if (fs.existsSync(PRODUCT_CACHE_FILE)) return JSON.parse(fs.readFileSync(PRODUCT_CACHE_FILE, 'utf-8'));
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

function findBestBrandMatch(searchName: string, allBrands: AgaveBrand[]): AgaveBrand | null {
  const searchNorm = normalize(searchName);
  const searchWords = searchNorm.split(/\s+/).filter(w => w.length > 1);
  const searchFirst = searchWords[0] || '';
  
  let bestMatch: AgaveBrand | null = null;
  let bestScore = 0;
  
  for (const brand of allBrands) {
    const brandNorm = normalize(brand.name);
    const brandWords = brandNorm.split(/\s+/).filter(w => w.length > 1);
    const brandFirst = brandWords[0] || '';
    let score = 0;
    
    if (brandNorm === searchNorm) {
      return brand;
    }
    
    if (searchFirst.length >= 3 && brandFirst.length >= 3) {
      if (searchFirst === brandFirst) {
        score = 0.85;
        
        if (searchWords.length > 1 && brandWords.length > 1) {
          if (searchWords[1] === brandWords[1]) score = 0.95;
        }
      } else if (searchFirst.includes(brandFirst) && brandFirst.length >= 4) {
        score = 0.7;
      } else if (brandFirst.includes(searchFirst) && searchFirst.length >= 4) {
        score = 0.7;
      }
    }
    
    if (score === 0) {
      if (brandNorm === searchNorm) {
        score = 1.0;
      } else if (brandNorm.includes(searchNorm) && searchNorm.length >= 5) {
        score = 0.8;
      } else if (searchNorm.includes(brandNorm) && brandNorm.length >= 5) {
        score = 0.8;
      }
    }
    
    if (score > bestScore && score >= 0.7) {
      bestScore = score;
      bestMatch = brand;
    }
  }
  
  return bestMatch;
}

async function scrapeBrandPage(page: Page, pageNum: number): Promise<AgaveBrand[]> {
  try {
    console.log(`Fetching brand page ${pageNum}...`);
    
    await page.goto(`https://www.agavematchmaker.com/brands?page=${pageNum}`, {
      waitUntil: 'networkidle2',
      timeout: 45000
    });
    await delay(3000);
    
    const brands = await page.evaluate(() => {
      const results: { name: string; slug: string }[] = [];
      document.querySelectorAll('tr[data-href]').forEach(row => {
        const href = row.getAttribute('data-href');
        const cell = row.querySelector('td:first-child');
        const name = cell?.textContent?.trim() || '';
        if (href && name) {
          const match = href.match(/\/brands\/(.+)/);
          if (match) {
            results.push({ name, slug: match[1] });
          }
        }
      });
      return results;
    });
    
    return brands;
  } catch (e: any) {
    console.log(`  Error on page ${pageNum}: ${e.message}`);
    return [];
  }
}

async function scrapeAllBrands(page: Page, existingBrands: AgaveBrand[], startPage: number): Promise<AgaveBrand[]> {
  const allBrands = [...existingBrands];
  let currentPage = startPage;
  let consecutiveEmpty = 0;
  
  console.log(`\n=== Phase 1: Scraping Brands (starting page ${startPage}) ===\n`);
  
  while (consecutiveEmpty < 2 && currentPage <= 100) {
    const brands = await scrapeBrandPage(page, currentPage);
    
    if (brands.length === 0) {
      consecutiveEmpty++;
      console.log(`  No brands on page ${currentPage} (${consecutiveEmpty}/2 empty)`);
    } else {
      consecutiveEmpty = 0;
      const newBrands = brands.filter(b => !allBrands.some(ab => ab.slug === b.slug));
      allBrands.push(...newBrands);
      console.log(`  Found ${brands.length} brands, ${newBrands.length} new (total: ${allBrands.length})`);
      
      saveBrands(allBrands);
    }
    
    currentPage++;
    
    console.log(`  Waiting ${PAGE_DELAY_MS / 1000}s...`);
    await delay(PAGE_DELAY_MS);
  }
  
  return allBrands;
}

async function scrapeProductsFromBrand(page: Page, slug: string): Promise<{ name: string; imageUrl: string }[]> {
  try {
    await page.goto(`https://www.agavematchmaker.com/brands/${slug}`, {
      waitUntil: 'networkidle2',
      timeout: 45000
    });
    await delay(2000);
    
    return await page.evaluate(() => {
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
  } catch (e: any) {
    console.log(`    Error scraping products: ${e.message}`);
    return [];
  }
}

function findBestProductMatch(productName: string, products: { name: string; imageUrl: string }[]): string | null {
  if (products.length === 0) return null;
  
  const pNorm = normalize(productName);
  const pLower = productName.toLowerCase();
  
  const pType = pLower.includes('blanco') ? 'blanco' :
                pLower.includes('reposado') ? 'reposado' :
                (pLower.includes('añejo') || pLower.includes('anejo')) && !pLower.includes('extra') ? 'anejo' :
                pLower.includes('extra') ? 'extra' :
                pLower.includes('cristalino') ? 'cristalino' : null;
  
  let best: { name: string; imageUrl: string } | null = null;
  let bestScore = 0;
  
  for (const p of products) {
    const spNorm = normalize(p.name);
    const spLower = p.name.toLowerCase();
    let score = 0;
    
    if (pNorm === spNorm) score = 1.0;
    else if (pNorm.includes(spNorm) || spNorm.includes(pNorm)) score = 0.8;
    else {
      const pWords = pNorm.split(/\s+/).filter(w => w.length > 2);
      const spWords = spNorm.split(/\s+/).filter(w => w.length > 2);
      let matches = 0;
      for (const pw of pWords) {
        if (spWords.some(sw => sw === pw || sw.includes(pw) || pw.includes(sw))) matches++;
      }
      score = pWords.length > 0 ? matches / pWords.length : 0;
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
      best = p;
    }
  }
  
  return best ? best.imageUrl : products[0].imageUrl;
}

async function main() {
  console.log(`=== Complete Image Fix (25s delay) ===`);
  console.log(`Started at: ${new Date().toISOString()}\n`);
  
  let progress = loadProgress();
  let allBrands = loadBrands();
  let productCache = loadProductCache();
  
  console.log(`Previous progress: phase=${progress.phase}, brands=${allBrands.length}, fixed=${progress.productsFixed}`);
  console.log(`Cached product sets: ${Object.keys(productCache).length}\n`);
  
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--single-process', '--disable-extensions']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
  
  try {
    if (allBrands.length < 2000) {
      const startPage = Math.floor(allBrands.length / 50) + 1;
      allBrands = await scrapeAllBrands(page, allBrands, startPage);
      saveBrands(allBrands);
      progress.phase = 'process_products';
      saveProgress(progress);
      console.log(`\nBrand scraping complete. Total: ${allBrands.length} brands.\n`);
    } else {
      progress.phase = 'process_products';
    }
    
    console.log(`Loaded ${allBrands.length} AgaveMatchmaker brands\n`);
    
    const result = await db.execute(sql`
      SELECT t.id, t.name, b.name as brand_name
      FROM tequilas t
      JOIN brands b ON t.brand_id = b.id
      WHERE t.image_url IS NULL OR t.image_url = '' 
        OR t.image_url LIKE '%placeholder%' OR t.image_url LIKE '%default%'
      ORDER BY b.id, t.id
    `);
    
    const allProducts = result.rows as { id: number; name: string; brand_name: string }[];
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
    console.log(`Unique brands to match: ${brandKeys.length}\n`);
    
    const BATCH_SIZE = 10;
    const startIdx = progress.currentBrandIndex;
    const endIdx = Math.min(startIdx + BATCH_SIZE, brandKeys.length);
    
    console.log(`Processing brands ${startIdx + 1} to ${endIdx}...\n`);
    
    for (let i = startIdx; i < endIdx; i++) {
      const brandKey = brandKeys[i];
      const products = productsByBrand.get(brandKey)!;
      
      console.log(`[${i + 1}/${brandKeys.length}] "${brandKey}" (${products.length} products)`);
      
      const matchedBrand = findBestBrandMatch(brandKey, allBrands);
      
      if (!matchedBrand) {
        console.log(`    No match found in AgaveMatchmaker`);
        progress.productsFailed += products.length;
        progress.currentBrandIndex = i + 1;
        continue;
      }
      
      console.log(`    Matched to: ${matchedBrand.name} (${matchedBrand.slug})`);
      
      let brandProducts = productCache[matchedBrand.slug];
      
      if (!brandProducts) {
        brandProducts = await scrapeProductsFromBrand(page, matchedBrand.slug);
        productCache[matchedBrand.slug] = brandProducts;
        console.log(`    Scraped ${brandProducts.length} products`);
        
        saveProductCache(productCache);
        
        console.log(`    Waiting 25 seconds...`);
        await delay(DELAY_MS);
      } else {
        console.log(`    Using cached ${brandProducts.length} products`);
      }
      
      if (brandProducts.length > 0) {
        for (const product of products) {
          const imageUrl = findBestProductMatch(product.name, brandProducts);
          if (imageUrl) {
            await db.update(tequilas).set({ imageUrl }).where(eq(tequilas.id, product.id));
            progress.productsFixed++;
          } else {
            progress.productsFailed++;
          }
        }
        console.log(`    Fixed ${products.length} products`);
      } else {
        progress.productsFailed += products.length;
        console.log(`    No products found on brand page`);
      }
      
      progress.currentBrandIndex = i + 1;
      saveProgress(progress);
      
      if ((i + 1) % 10 === 0) {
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
  saveProductCache(productCache);
  
  console.log(`\n=== Batch Complete ===`);
  console.log(`Brands processed: ${progress.currentBrandIndex}`);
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
