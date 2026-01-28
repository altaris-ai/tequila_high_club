import * as fs from 'fs';
import { db } from '../db';
import { tequilas } from '@shared/schema';
import { sql, eq } from 'drizzle-orm';

const BRANDS_FILE = '/tmp/all_agave_brands.json';
const PROGRESS_FILE = '/tmp/complete_progress.json';
const DELAY_MS = 20000;
const MAX_BRAND_ID = 10000;

interface AgaveBrand { id: number; name: string; slug: string; }
interface AgaveProduct { name: string; imageUrl: string; }
interface Progress {
  phase: 'discovery' | 'fixing';
  currentBrandId: number;
  brandIndex: number;
  totalFixed: number;
  lastUpdate: string;
}

function log(msg: string) {
  const timestamp = new Date().toISOString();
  const line = `[${timestamp}] ${msg}`;
  console.log(line);
  try {
    fs.appendFileSync('/tmp/complete.log', line + '\n');
  } catch {}
}

function loadProgress(): Progress {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
    }
  } catch (e) {}
  return { phase: 'discovery', currentBrandId: 0, brandIndex: 0, totalFixed: 0, lastUpdate: '' };
}

function saveProgress(progress: Progress) {
  progress.lastUpdate = new Date().toISOString();
  try {
    fs.writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2));
  } catch {}
}

function loadBrands(): AgaveBrand[] {
  try {
    if (fs.existsSync(BRANDS_FILE)) {
      return JSON.parse(fs.readFileSync(BRANDS_FILE, 'utf-8'));
    }
  } catch (e) {}
  return [];
}

function saveBrands(brands: AgaveBrand[]) {
  try {
    fs.writeFileSync(BRANDS_FILE, JSON.stringify(brands, null, 2));
  } catch {}
}

async function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchWithRetry(url: string, retries = 3): Promise<string | null> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);
      
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
        },
        redirect: 'follow',
        signal: controller.signal
      });
      
      clearTimeout(timeout);
      
      if (response.status === 429) {
        log(`  Rate limited, waiting 60s before retry...`);
        await delay(60000);
        continue;
      }
      
      if (!response.ok) return null;
      return await response.text();
    } catch (error: any) {
      if (attempt < retries) {
        log(`  Fetch error (attempt ${attempt}): ${error.message}, retrying in 10s...`);
        await delay(10000);
      }
    }
  }
  return null;
}

async function discoverBrand(id: number): Promise<AgaveBrand | null> {
  const url = `https://www.agavematchmaker.com/brands/${id}`;
  const html = await fetchWithRetry(url);
  
  if (!html) return null;
  
  const titleMatch = html.match(/<title>([^|<]+?)(?:\s*\||\s*-\s*Agave)/i);
  const brandName = titleMatch ? titleMatch[1].trim() : '';
  
  if (!brandName || brandName.toLowerCase().includes('agave matchmaker') || brandName.toLowerCase().includes('404')) {
    return null;
  }
  
  const slugMatch = html.match(/\/brands\/(\d+-[^"'\s/?#]+)/);
  const slug = slugMatch ? slugMatch[1] : `${id}-${brandName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')}`;
  
  return { id, name: brandName, slug };
}

function extractProductImages(html: string): AgaveProduct[] {
  const products: AgaveProduct[] = [];
  const seen = new Set<string>();
  
  const imgRegex = /kuinak\.com\/system\/base_product_images\/images\/[^"'\s]+/g;
  const matches = html.match(imgRegex) || [];
  
  for (const match of matches) {
    const imageUrl = 'https://www.' + match.replace(/\\u002F/g, '/');
    if (seen.has(imageUrl)) continue;
    seen.add(imageUrl);
    
    const imgIndex = html.indexOf(match);
    const context = html.substring(Math.max(0, imgIndex - 800), imgIndex + 300);
    
    let name = '';
    const altMatch = context.match(/alt=["']([^"']+)["']/i);
    if (altMatch) name = altMatch[1];
    
    if (!name) {
      const titleMatch = context.match(/title=["']([^"']+)["']/i);
      if (titleMatch) name = titleMatch[1];
    }
    
    if (!name) {
      const urlMatch = match.match(/\/([^/]+?)(?:_\d+)?\.(?:jpg|png|jpeg|webp)/i);
      if (urlMatch) name = urlMatch[1].replace(/[-_]/g, ' ');
    }
    
    products.push({ name: name || 'Unknown', imageUrl });
  }
  
  return products;
}

function normalizeForMatch(str: string): string {
  return str.toLowerCase()
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/tequila\s*/gi, '')
    .replace(/\s*(reposado|blanco|añejo|anejo|cristalino|extra\s*añejo|extra\s*anejo|joven|silver|gold|platinum)\s*/gi, ' ')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getSimilarity(dbProduct: string, agaveProduct: string): number {
  const s1 = normalizeForMatch(dbProduct);
  const s2 = normalizeForMatch(agaveProduct);
  
  if (!s1 || !s2) return 0;
  if (s1 === s2) return 1;
  if (s1.includes(s2) || s2.includes(s1)) return 0.85;
  
  const words1 = s1.split(' ').filter(w => w.length > 1);
  const words2 = s2.split(' ').filter(w => w.length > 1);
  
  if (words1.length === 0 || words2.length === 0) return 0;
  
  let matchCount = 0;
  for (const w1 of words1) {
    for (const w2 of words2) {
      if (w1 === w2 || (w1.length > 3 && w2.length > 3 && (w1.includes(w2) || w2.includes(w1)))) {
        matchCount++;
        break;
      }
    }
  }
  
  return matchCount / Math.max(words1.length, words2.length);
}

async function getProductsNeedingImages(): Promise<Array<{id: number, name: string, brand: string | null}>> {
  const results = await db.select({ 
    id: tequilas.id, 
    name: tequilas.name, 
    brand: tequilas.brand 
  })
  .from(tequilas)
  .where(sql`image_url NOT LIKE '%kuinak.com%' OR image_url IS NULL`);
  
  return results;
}

async function getStats(): Promise<{total: number, withReal: number, needsImages: number}> {
  const total = await db.select({ count: sql<number>`count(*)` }).from(tequilas);
  const withReal = await db.select({ count: sql<number>`count(*)` }).from(tequilas)
    .where(sql`image_url LIKE '%kuinak.com%'`);
  
  const totalNum = Number(total[0].count);
  const realNum = Number(withReal[0].count);
  
  return { total: totalNum, withReal: realNum, needsImages: totalNum - realNum };
}

async function runDiscovery(progress: Progress, brands: AgaveBrand[]): Promise<void> {
  const existingSlugs = new Set(brands.map(b => b.slug));
  const existingIds = new Set(brands.map(b => b.id));
  
  log(`\n=== PHASE 1: BRAND DISCOVERY ===`);
  log(`Starting from brand ID ${progress.currentBrandId + 1}`);
  log(`Currently have ${brands.length} brands`);
  
  for (let id = progress.currentBrandId + 1; id <= MAX_BRAND_ID; id++) {
    if (existingIds.has(id)) continue;
    
    try {
      const brand = await discoverBrand(id);
      
      if (brand && !existingSlugs.has(brand.slug)) {
        brands.push(brand);
        existingSlugs.add(brand.slug);
        existingIds.add(id);
        log(`[${id}] FOUND: ${brand.name} (${brand.slug})`);
        saveBrands(brands);
      }
      
      progress.currentBrandId = id;
      
      if (id % 50 === 0) {
        saveProgress(progress);
        const stats = await getStats();
        log(`--- ID ${id}/${MAX_BRAND_ID} | ${brands.length} brands | ${stats.withReal}/${stats.total} images (${((stats.withReal/stats.total)*100).toFixed(1)}%) ---`);
      }
      
    } catch (error: any) {
      log(`[${id}] Error: ${error.message}`);
    }
    
    await delay(DELAY_MS);
  }
  
  progress.phase = 'fixing';
  progress.currentBrandId = MAX_BRAND_ID;
  saveProgress(progress);
  saveBrands(brands);
  
  log(`\nDiscovery complete! Found ${brands.length} total brands.`);
}

async function runImageFix(progress: Progress, brands: AgaveBrand[]): Promise<void> {
  log(`\n=== PHASE 2: IMAGE FIXING ===`);
  log(`Processing brands starting from index ${progress.brandIndex}`);
  
  let productsToFix = await getProductsNeedingImages();
  log(`Products needing images: ${productsToFix.length}`);
  
  for (let i = progress.brandIndex; i < brands.length; i++) {
    const brand = brands[i];
    log(`\n[${i + 1}/${brands.length}] ${brand.name} (${brand.slug})`);
    
    try {
      const url = `https://www.agavematchmaker.com/brands/${brand.slug}`;
      const html = await fetchWithRetry(url);
      
      if (!html) {
        log(`  Could not fetch brand page`);
        progress.brandIndex = i + 1;
        saveProgress(progress);
        await delay(DELAY_MS);
        continue;
      }
      
      const agaveProducts = extractProductImages(html);
      log(`  Found ${agaveProducts.length} product images on page`);
      
      if (agaveProducts.length === 0) {
        progress.brandIndex = i + 1;
        saveProgress(progress);
        await delay(DELAY_MS);
        continue;
      }
      
      let fixedInBrand = 0;
      
      for (const dbProduct of productsToFix) {
        if (!dbProduct.name) continue;
        
        let bestMatch: AgaveProduct | null = null;
        let bestScore = 0;
        
        for (const agaveProduct of agaveProducts) {
          const score = getSimilarity(dbProduct.name, agaveProduct.name);
          if (score > bestScore && score >= 0.35) {
            bestScore = score;
            bestMatch = agaveProduct;
          }
        }
        
        if (bestMatch) {
          try {
            await db.update(tequilas)
              .set({ imageUrl: bestMatch.imageUrl })
              .where(eq(tequilas.id, dbProduct.id));
            
            fixedInBrand++;
            progress.totalFixed++;
          } catch (e) {}
        }
      }
      
      if (fixedInBrand > 0) {
        log(`  ✓ Fixed ${fixedInBrand} products (total: ${progress.totalFixed})`);
        productsToFix = await getProductsNeedingImages();
      }
      
      progress.brandIndex = i + 1;
      saveProgress(progress);
      
      if (i % 10 === 0) {
        const stats = await getStats();
        log(`  --- Stats: ${stats.withReal}/${stats.total} (${((stats.withReal/stats.total)*100).toFixed(1)}%) ---`);
      }
      
    } catch (error: any) {
      log(`  Error: ${error.message}`);
      progress.brandIndex = i + 1;
      saveProgress(progress);
    }
    
    await delay(DELAY_MS);
  }
  
  log(`\nImage fixing complete!`);
}

async function main() {
  log(`\n${'='.repeat(60)}`);
  log(`COMPLETE IMAGE FIX - CONTINUOUS MODE`);
  log(`${'='.repeat(60)}`);
  log(`Using ${DELAY_MS / 1000}s delay between requests`);
  log(`Scanning brand IDs 1-${MAX_BRAND_ID}`);
  
  while (true) {
    try {
      const progress = loadProgress();
      const brands = loadBrands();
      const stats = await getStats();
      
      log(`\nCurrent Status:`);
      log(`  Phase: ${progress.phase}`);
      log(`  Brands: ${brands.length}`);
      log(`  Products: ${stats.withReal}/${stats.total} have real images (${((stats.withReal/stats.total)*100).toFixed(1)}%)`);
      log(`  Need images: ${stats.needsImages}`);
      log(`  Total fixed: ${progress.totalFixed}`);
      
      if (stats.needsImages === 0) {
        log(`\n*** ALL PRODUCTS HAVE REAL IMAGES! ***`);
        log(`Waiting 5 minutes before rechecking...`);
        await delay(300000);
        continue;
      }
      
      if (progress.phase === 'discovery' && progress.currentBrandId < MAX_BRAND_ID) {
        await runDiscovery(progress, brands);
      } else if (progress.brandIndex < brands.length) {
        progress.phase = 'fixing';
        await runImageFix(progress, brands);
      } else {
        log(`\nAll brands processed. Restarting discovery to find any new brands...`);
        progress.phase = 'discovery';
        progress.currentBrandId = 0;
        progress.brandIndex = 0;
        saveProgress(progress);
        
        for (let i = 0; i < brands.length; i++) {
          if (!brands[i].id) {
            const idMatch = brands[i].slug.match(/^(\d+)-/);
            if (idMatch) brands[i].id = parseInt(idMatch[1]);
          }
        }
        saveBrands(brands);
      }
      
    } catch (error: any) {
      log(`\nFATAL ERROR: ${error.message}`);
      log(`Stack: ${error.stack}`);
      log(`Waiting 30 seconds before retry...`);
      await delay(30000);
    }
  }
}

main().catch(err => {
  log(`CRASH: ${err.message}`);
  log(`Stack: ${err.stack}`);
});
