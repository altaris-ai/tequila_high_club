import { db } from '../db';
import { tequilas } from '@shared/schema';
import { sql, isNull, or, eq, like } from 'drizzle-orm';
import * as fs from 'fs';

const PROGRESS_FILE = '/tmp/http_image_progress.json';
const DB_BRANDS_FILE = '/tmp/db_brands.json';
const DELAY_MS = 20000;

interface DBBrand {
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

function loadDBBrands(): DBBrand[] {
  try {
    if (fs.existsSync(DB_BRANDS_FILE)) {
      return JSON.parse(fs.readFileSync(DB_BRANDS_FILE, 'utf-8'));
    }
  } catch (e) {}
  return [];
}

async function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function searchBrandOnAgave(brandSlug: string): Promise<string | null> {
  // Search AgaveMatchmaker for this brand
  const searchUrl = `https://www.agavematchmaker.com/brands?q=${encodeURIComponent(brandSlug)}`;
  
  try {
    const response = await fetch(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml',
      }
    });
    
    if (!response.ok) return null;
    const html = await response.text();
    
    // Look for brand links like /brands/123-brand-name
    const brandLinkRegex = /href=["']\/brands\/(\d+-[^"']+)["']/g;
    const matches = [...html.matchAll(brandLinkRegex)];
    
    if (matches.length > 0) {
      // Return the first matching slug
      return matches[0][1];
    }
    
    return null;
  } catch (e) {
    return null;
  }
}

async function fetchBrandPage(slug: string): Promise<string> {
  const url = `https://www.agavematchmaker.com/brands/${slug}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml',
      },
      signal: controller.signal
    });
    
    clearTimeout(timeout);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.text();
  } catch (error) {
    clearTimeout(timeout);
    throw error;
  }
}

function extractProductImages(html: string): AgaveProduct[] {
  const products: AgaveProduct[] = [];
  const seenUrls = new Set<string>();
  
  // Match kuinak.com base_product_images URLs
  const imgRegex = /kuinak\.com\/system\/base_product_images\/images\/[^"'\s]+/g;
  const matches = html.match(imgRegex) || [];
  
  for (const match of matches) {
    const imageUrl = 'https://www.' + match;
    
    if (seenUrls.has(imageUrl)) continue;
    seenUrls.add(imageUrl);
    
    // Try to extract product name from nearby context
    const imgIndex = html.indexOf(match);
    const context = html.substring(Math.max(0, imgIndex - 500), imgIndex + 200);
    
    // Look for alt text
    const altMatch = context.match(/alt=["']([^"']+)["']/);
    let name = altMatch ? altMatch[1] : '';
    
    // Extract name from URL 
    if (!name || name.length < 3) {
      const urlParts = match.split('/');
      const fileName = urlParts[urlParts.length - 1];
      name = fileName.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ');
    }
    
    if (name && imageUrl) {
      products.push({ name, imageUrl });
    }
  }
  
  return products;
}

function normalizeForMatch(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function calculateSimilarity(str1: string, str2: string): number {
  const s1 = normalizeForMatch(str1);
  const s2 = normalizeForMatch(str2);
  
  if (s1 === s2) return 1.0;
  if (s1.length === 0 || s2.length === 0) return 0;
  
  // Exact substring match
  if (s1.includes(s2) || s2.includes(s1)) return 0.8;
  
  // Word overlap
  const words1 = new Set(str1.toLowerCase().split(/\s+/));
  const words2 = new Set(str2.toLowerCase().split(/\s+/));
  let overlap = 0;
  for (const w of words1) if (words2.has(w)) overlap++;
  const wordScore = overlap / Math.max(words1.size, words2.size);
  
  // Character-level Levenshtein
  const matrix: number[][] = Array(s1.length + 1).fill(null).map(() => 
    Array(s2.length + 1).fill(0)
  );
  for (let i = 0; i <= s1.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= s2.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= s1.length; i++) {
    for (let j = 1; j <= s2.length; j++) {
      const cost = s1[i-1] === s2[j-1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i-1][j] + 1,
        matrix[i][j-1] + 1,
        matrix[i-1][j-1] + cost
      );
    }
  }
  const charScore = 1 - matrix[s1.length][s2.length] / Math.max(s1.length, s2.length);
  
  return Math.max(wordScore, charScore);
}

async function fixProductImages(brand: DBBrand, agaveProducts: AgaveProduct[]): Promise<{fixed: number, failed: number}> {
  let fixed = 0, failed = 0;
  
  // Get DB products for this brand that need images
  const dbProducts = await db.select().from(tequilas).where(
    sql`LOWER(${tequilas.brand}) = LOWER(${brand.name}) AND (
      ${tequilas.imageUrl} IS NULL OR 
      ${tequilas.imageUrl} = '' OR 
      ${tequilas.imageUrl} LIKE '%unsplash%' OR
      ${tequilas.imageUrl} LIKE '%images.unsplash.com%'
    )`
  );
  
  for (const product of dbProducts) {
    let bestMatch: AgaveProduct | null = null;
    let bestScore = 0;
    
    for (const agaveProduct of agaveProducts) {
      const score = calculateSimilarity(product.name, agaveProduct.name);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = agaveProduct;
      }
    }
    
    if (bestMatch && bestScore >= 0.35) {
      try {
        await db.update(tequilas)
          .set({ imageUrl: bestMatch.imageUrl })
          .where(eq(tequilas.id, product.id));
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

async function getDbStats(): Promise<{total: number, withImages: number, needsImages: number}> {
  const result = await db.execute(sql`
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN image_url LIKE '%kuinak.com%' THEN 1 ELSE 0 END) as with_images,
      SUM(CASE WHEN image_url IS NULL OR image_url = '' OR image_url LIKE '%unsplash%' THEN 1 ELSE 0 END) as needs_images
    FROM tequilas
  `);
  const row = result.rows[0] as any;
  return {
    total: parseInt(row.total),
    withImages: parseInt(row.with_images || '0'),
    needsImages: parseInt(row.needs_images || '0')
  };
}

// Cache for found AgaveMatchmaker slugs
const SLUG_CACHE_FILE = '/tmp/agave_slug_cache.json';

function loadSlugCache(): Record<string, string> {
  try {
    if (fs.existsSync(SLUG_CACHE_FILE)) {
      return JSON.parse(fs.readFileSync(SLUG_CACHE_FILE, 'utf-8'));
    }
  } catch (e) {}
  return {};
}

function saveSlugCache(cache: Record<string, string>) {
  fs.writeFileSync(SLUG_CACHE_FILE, JSON.stringify(cache, null, 2));
}

async function main() {
  console.log('=== HTTP Image Fix Script V2 ===');
  console.log(`Started at: ${new Date().toISOString()}`);
  console.log('Using 20s delay, DB brands list\n');

  const brands = loadDBBrands();
  if (brands.length === 0) {
    console.error('No DB brands found! Run generate-brand-list.ts first.');
    return;
  }
  console.log(`Loaded ${brands.length} brands from DB`);

  const progress = loadProgress();
  console.log(`Resuming from brand ${progress.brandIndex}, fixed so far: ${progress.productsFixed}`);

  const initialStats = await getDbStats();
  console.log(`DB: ${initialStats.withImages}/${initialStats.total} have images (${initialStats.needsImages} need fixing)\n`);

  const slugCache = loadSlugCache();

  for (let i = progress.brandIndex; i < brands.length; i++) {
    const brand = brands[i];
    console.log(`\n[${i + 1}/${brands.length}] ${brand.name} (${brand.slug})`);

    try {
      // Check if we have a cached AgaveMatchmaker slug
      let agaveSlug = slugCache[brand.slug];
      
      if (!agaveSlug) {
        // Try to find the brand on AgaveMatchmaker by searching
        const foundSlug = await searchBrandOnAgave(brand.slug);
        if (foundSlug) {
          agaveSlug = foundSlug;
          slugCache[brand.slug] = foundSlug;
          saveSlugCache(slugCache);
          console.log(`  Found on AgaveMatchmaker: ${foundSlug}`);
        } else {
          // Try common slug patterns
          const patterns = [
            brand.slug,
            brand.slug.replace(/-/g, ''),
          ];
          
          for (const pattern of patterns) {
            try {
              const testUrl = `https://www.agavematchmaker.com/brands`;
              // We'll just try fetching with the plain slug
              break;
            } catch {}
          }
        }
        
        await delay(1000); // Small delay for search
      }
      
      if (!agaveSlug) {
        console.log(`  Not found on AgaveMatchmaker`);
        progress.brandIndex = i + 1;
        saveProgress(progress);
        await delay(5000); // Shorter delay for not-found brands
        continue;
      }

      const html = await fetchBrandPage(agaveSlug);
      const agaveProducts = extractProductImages(html);
      
      console.log(`  Found ${agaveProducts.length} product images`);

      if (agaveProducts.length > 0) {
        const result = await fixProductImages(brand, agaveProducts);
        progress.productsFixed += result.fixed;
        progress.productsFailed += result.failed;
        
        if (result.fixed > 0) {
          console.log(`  ✓ Fixed ${result.fixed} products`);
        }
      }
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.log(`  Error: ${errMsg}`);
    }

    progress.brandIndex = i + 1;
    saveProgress(progress);

    if ((i + 1) % 50 === 0) {
      const stats = await getDbStats();
      console.log(`\n=== Progress: ${i + 1}/${brands.length} brands ===`);
      console.log(`DB: ${stats.withImages}/${stats.total} (${Math.round(stats.withImages/stats.total*100)}%)`);
      console.log(`Fixed: ${progress.productsFixed}, Failed: ${progress.productsFailed}`);
      console.log('==========================================');
    }

    console.log(`  Waiting ${DELAY_MS/1000}s...`);
    await delay(DELAY_MS);
  }

  console.log('\n=== COMPLETED ===');
  const finalStats = await getDbStats();
  console.log(`Final: ${finalStats.withImages}/${finalStats.total} (${Math.round(finalStats.withImages/finalStats.total*100)}%)`);
  console.log(`Total fixed: ${progress.productsFixed}`);
}

main().catch(console.error);
