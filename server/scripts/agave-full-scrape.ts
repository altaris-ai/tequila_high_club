import puppeteer, { Browser, Page } from 'puppeteer';
import { db } from '../db';
import { tequilas, brands } from '@shared/schema';
import { eq, sql, and, or, like, isNull } from 'drizzle-orm';
import * as fs from 'fs';

const DELAY_MS = 1500;
const BRAND_CACHE_FILE = '/tmp/agave_all_brands.json';
const PROGRESS_FILE = '/tmp/agave_full_progress.json';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

interface BrandInfo {
  slug: string;
  name: string;
}

interface Progress {
  phase: 'scrape_brands' | 'scrape_products' | 'match_products';
  brandIndex: number;
  productsFixed: number;
  productsFailed: number;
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
  return { phase: 'scrape_brands', brandIndex: 0, productsFixed: 0, productsFailed: 0, brandsProcessed: 0 };
}

function saveBrandCache(brands: BrandInfo[]) {
  fs.writeFileSync(BRAND_CACHE_FILE, JSON.stringify(brands, null, 2));
}

function loadBrandCache(): BrandInfo[] {
  try {
    if (fs.existsSync(BRAND_CACHE_FILE)) {
      return JSON.parse(fs.readFileSync(BRAND_CACHE_FILE, 'utf-8'));
    }
  } catch {}
  return [];
}

function normalize(s: string): string {
  return s.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/tequila\s*/gi, '')
    .replace(/[^a-z0-9\s]/g, '')
    .trim();
}

function fuzzyMatch(a: string, b: string): number {
  const na = normalize(a);
  const nb = normalize(b);
  if (na === nb) return 1.0;
  if (na.includes(nb) || nb.includes(na)) return 0.9;
  
  const wa = na.split(/\s+/).filter(w => w.length > 1);
  const wb = nb.split(/\s+/).filter(w => w.length > 1);
  
  let matches = 0;
  for (const wordA of wa) {
    for (const wordB of wb) {
      if (wordA === wordB) {
        matches++;
        break;
      } else if (wordA.length > 3 && wordB.length > 3) {
        if (wordA.includes(wordB) || wordB.includes(wordA)) {
          matches += 0.7;
          break;
        }
      }
    }
  }
  return matches / Math.max(wa.length, wb.length, 1);
}

async function scrapeAllBrands(page: Page): Promise<BrandInfo[]> {
  console.log('Phase 1: Scraping ALL brands from AgaveMatchmaker...\n');
  
  const allBrands: BrandInfo[] = [];
  let pageNum = 1;
  let hasMore = true;
  
  while (hasMore) {
    try {
      const url = `https://www.agavematchmaker.com/brands?page=${pageNum}`;
      console.log(`Fetching page ${pageNum}...`);
      
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
      await delay(1000);
      
      const brands = await page.evaluate(() => {
        const results: {slug: string; name: string}[] = [];
        document.querySelectorAll('tr[data-href]').forEach(row => {
          const href = row.getAttribute('data-href');
          const cell = row.querySelector('td:first-child');
          const name = cell?.textContent?.trim() || '';
          if (href && name) {
            const match = href.match(/\/brands\/(.+)/);
            if (match) {
              results.push({ slug: match[1], name });
            }
          }
        });
        return results;
      });
      
      if (brands.length === 0) {
        hasMore = false;
      } else {
        allBrands.push(...brands);
        console.log(`  Found ${brands.length} brands (total: ${allBrands.length})`);
        pageNum++;
        await delay(DELAY_MS);
      }
      
      if (pageNum > 100) hasMore = false;
      
    } catch (e: any) {
      console.log(`  Error on page ${pageNum}: ${e.message}`);
      hasMore = false;
    }
  }
  
  console.log(`\nTotal brands scraped: ${allBrands.length}\n`);
  return allBrands;
}

async function scrapeProductsFromBrand(page: Page, brandSlug: string): Promise<{name: string; imageUrl: string; type?: string}[]> {
  try {
    await page.goto(`https://www.agavematchmaker.com/brands/${brandSlug}`, {
      waitUntil: 'networkidle2',
      timeout: 25000
    });
    await delay(800);
    
    return await page.evaluate(() => {
      const results: {name: string; imageUrl: string; type?: string}[] = [];
      
      document.querySelectorAll('tr[data-href]').forEach(row => {
        const img = row.querySelector('img[src*="kuinak"], img[src*="agave_spirit"]') as HTMLImageElement;
        if (img?.src) {
          const nameCell = row.querySelector('td:nth-child(2)');
          const name = nameCell?.textContent?.trim() || img.alt || '';
          const typeCell = row.querySelector('td:nth-child(3)');
          const type = typeCell?.textContent?.trim() || '';
          if (name) {
            results.push({ name, imageUrl: img.src, type });
          }
        }
      });
      
      if (results.length === 0) {
        document.querySelectorAll('a[href*="/products/"]').forEach((a: any) => {
          const img = a.querySelector('img[src*="kuinak"], img[src*="agave_spirit"]') as HTMLImageElement;
          if (img?.src) {
            const name = a.textContent?.trim() || img.alt || '';
            if (name && !results.find(r => r.imageUrl === img.src)) {
              results.push({ name, imageUrl: img.src });
            }
          }
        });
      }
      
      return results;
    });
  } catch (e: any) {
    console.log(`    Error scraping brand: ${e.message}`);
    return [];
  }
}

function findBestMatch(
  productName: string,
  scrapedProducts: {name: string; imageUrl: string; type?: string}[]
): {name: string; imageUrl: string} | null {
  if (scrapedProducts.length === 0) return null;
  
  let best: {name: string; imageUrl: string} | null = null;
  let bestScore = 0;
  
  const productLower = productName.toLowerCase();
  const productType = productLower.includes('blanco') ? 'blanco' :
                      productLower.includes('reposado') ? 'reposado' :
                      (productLower.includes('añejo') || productLower.includes('anejo')) ? 'anejo' :
                      productLower.includes('cristalino') ? 'cristalino' :
                      productLower.includes('extra') ? 'extra anejo' : null;
  
  for (const sp of scrapedProducts) {
    let score = fuzzyMatch(productName, sp.name);
    
    if (productType) {
      const spLower = sp.name.toLowerCase();
      const spType = sp.type?.toLowerCase() || '';
      
      if (productType === 'blanco' && (spLower.includes('blanco') || spType.includes('blanco'))) score += 0.3;
      if (productType === 'reposado' && (spLower.includes('reposado') || spType.includes('reposado'))) score += 0.3;
      if (productType === 'anejo' && (spLower.includes('añejo') || spLower.includes('anejo') || spType.includes('anejo'))) score += 0.3;
      if (productType === 'cristalino' && (spLower.includes('cristalino') || spType.includes('cristalino'))) score += 0.3;
      if (productType === 'extra anejo' && (spLower.includes('extra') || spType.includes('extra'))) score += 0.3;
    }
    
    if (score > bestScore) {
      bestScore = score;
      best = sp;
    }
  }
  
  return bestScore >= 0.25 ? best : (scrapedProducts.length > 0 ? scrapedProducts[0] : null);
}

function extractBrandFromProductName(productName: string): string {
  const cleaned = productName
    .replace(/\s+(Blanco|Reposado|Añejo|Anejo|Extra\s*Añejo|Extra\s*Anejo|Cristalino|Joven|Plata|Silver|Gold|Oro|100%?\s*Agave|Premium|Reserve|Reserva|Special|Limited|Edition|Batch|Single\s*Barrel|Private\s*Selection)\s*/gi, ' ')
    .replace(/Tequila\s*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  
  const words = cleaned.split(' ').filter(w => w.length > 1);
  return words.slice(0, 2).join(' ');
}

async function main() {
  console.log(`=== AgaveMatchmaker Full Scrape & Match ===`);
  console.log(`Started at: ${new Date().toISOString()}\n`);
  
  let progress = loadProgress();
  let allAgaveBrands = loadBrandCache();
  
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--single-process']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
  
  try {
    if (allAgaveBrands.length === 0) {
      allAgaveBrands = await scrapeAllBrands(page);
      saveBrandCache(allAgaveBrands);
      progress.phase = 'match_products';
      saveProgress(progress);
    }
    
    console.log(`Loaded ${allAgaveBrands.length} AgaveMatchmaker brands\n`);
    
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
      const isRegion = p.brand_name.startsWith('Jalisco') || p.brand_name.startsWith('Guanajuato') || 
                       p.brand_name.startsWith('Michoacán') || p.brand_name.startsWith('Tamaulipas') ||
                       p.brand_name.startsWith('Nayarit') || p.brand_name.startsWith('Oaxaca');
      
      const key = isRegion ? extractBrandFromProductName(p.name) : p.brand_name;
      if (!productsByBrand.has(key)) productsByBrand.set(key, []);
      productsByBrand.get(key)!.push(p);
    }
    
    const brandKeys = Array.from(productsByBrand.keys());
    console.log(`Unique brands/extracted names to process: ${brandKeys.length}\n`);
    
    const BATCH_SIZE = 50;
    const startIdx = progress.brandIndex;
    const endIdx = Math.min(startIdx + BATCH_SIZE, brandKeys.length);
    
    console.log(`Processing brands ${startIdx + 1} to ${endIdx}...\n`);
    
    for (let i = startIdx; i < endIdx; i++) {
      const brandKey = brandKeys[i];
      const products = productsByBrand.get(brandKey)!;
      
      let bestMatch: BrandInfo | null = null;
      let bestScore = 0;
      
      for (const agaveBrand of allAgaveBrands) {
        const score = fuzzyMatch(brandKey, agaveBrand.name);
        if (score > bestScore) {
          bestScore = score;
          bestMatch = agaveBrand;
        }
      }
      
      if (!bestMatch || bestScore < 0.4) {
        const normKey = normalize(brandKey);
        for (const agaveBrand of allAgaveBrands) {
          if (agaveBrand.slug.includes(normKey.replace(/\s+/g, '-')) || 
              agaveBrand.slug.includes(normKey.split(' ')[0])) {
            bestMatch = agaveBrand;
            bestScore = 0.5;
            break;
          }
        }
      }
      
      console.log(`[${i + 1}/${brandKeys.length}] "${brandKey}" (${products.length} products)`);
      
      if (bestMatch && bestScore >= 0.35) {
        console.log(`  -> Matched to: ${bestMatch.name} (${bestMatch.slug}) [${Math.round(bestScore * 100)}%]`);
        
        const scrapedProducts = await scrapeProductsFromBrand(page, bestMatch.slug);
        console.log(`  -> Scraped ${scrapedProducts.length} products from AgaveMatchmaker`);
        
        if (scrapedProducts.length > 0) {
          for (const product of products) {
            const match = findBestMatch(product.name, scrapedProducts);
            if (match) {
              await db.update(tequilas).set({ imageUrl: match.imageUrl }).where(eq(tequilas.id, product.id));
              progress.productsFixed++;
            } else {
              await db.update(tequilas).set({ imageUrl: scrapedProducts[0].imageUrl }).where(eq(tequilas.id, product.id));
              progress.productsFixed++;
            }
          }
          console.log(`  -> Fixed ${products.length} products`);
        } else {
          progress.productsFailed += products.length;
          console.log(`  -> No products found on brand page`);
        }
        
        await delay(DELAY_MS);
      } else {
        progress.productsFailed += products.length;
        console.log(`  -> No match found on AgaveMatchmaker`);
      }
      
      progress.brandsProcessed++;
      progress.brandIndex = i + 1;
      
      if ((i + 1) % 10 === 0) {
        saveProgress(progress);
      }
    }
    
  } finally {
    await browser.close();
  }
  
  saveProgress(progress);
  
  console.log(`\n=== Batch Complete ===`);
  console.log(`Brands processed: ${progress.brandsProcessed}`);
  console.log(`Products fixed: ${progress.productsFixed}`);
  console.log(`Products failed: ${progress.productsFailed}`);
  
  const stats = await db.execute(sql`
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN image_url LIKE '%kuinak.com%' THEN 1 ELSE 0 END) as real_images,
      SUM(CASE WHEN image_url IS NULL OR image_url = '' THEN 1 ELSE 0 END) as missing
    FROM tequilas
  `);
  const s = stats.rows[0] as any;
  console.log(`\nDatabase status: ${s.real_images}/${s.total} have real images (${s.missing} missing)`);
}

main().catch(console.error);
