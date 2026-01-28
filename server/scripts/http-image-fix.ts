import { db } from '../db';
import { tequilas } from '@shared/schema';
import { sql, isNull, or, eq, like } from 'drizzle-orm';
import * as fs from 'fs';

const PROGRESS_FILE = '/tmp/http_image_progress.json';
const ALL_BRANDS_FILE = '/tmp/all_agave_brands.json';
const DELAY_MS = 20000;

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

function loadBrands(): AgaveBrand[] {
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

async function fetchBrandPage(slug: string): Promise<string> {
  const url = `https://www.agavematchmaker.com/brands/${slug}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.5',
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
  
  // Match kuinak.com base_product_images URLs
  const imgRegex = /kuinak\.com\/system\/base_product_images\/images\/[^"'\s]+/g;
  const matches = html.match(imgRegex) || [];
  
  for (const match of matches) {
    const imageUrl = 'https://www.' + match;
    
    // Try to extract product name from nearby context
    const imgIndex = html.indexOf(match);
    const context = html.substring(Math.max(0, imgIndex - 500), imgIndex + 200);
    
    // Look for alt text
    const altMatch = context.match(/alt=["']([^"']+)["']/);
    let name = altMatch ? altMatch[1] : '';
    
    // Look for title or heading nearby
    if (!name) {
      const titleMatch = context.match(/<(?:h[1-6]|title)[^>]*>([^<]+)<\//i);
      name = titleMatch ? titleMatch[1].trim() : '';
    }
    
    // Extract name from URL
    if (!name) {
      const urlMatch = match.match(/\/detail\/([^.]+)/);
      if (urlMatch) {
        name = urlMatch[1].replace(/-\d+$/, '').replace(/-/g, ' ');
      }
    }
    
    if (name && !products.find(p => p.imageUrl === imageUrl)) {
      products.push({ name, imageUrl });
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

async function main() {
  console.log('=== HTTP Image Fix Script ===');
  console.log(`Started at: ${new Date().toISOString()}`);
  console.log(`Using ${DELAY_MS / 1000}s delay, no browser needed`);

  const brands = loadBrands();
  if (brands.length === 0) {
    console.error('No brands cache found!');
    return;
  }
  console.log(`Loaded ${brands.length} brands`);

  const progress = loadProgress();
  console.log(`Resuming from brand ${progress.brandIndex}, fixed so far: ${progress.productsFixed}`);

  const initialStats = await getDbStats();
  console.log(`DB: ${initialStats.withImages}/${initialStats.total} have images (${initialStats.needsImages} need fixing)\n`);

  for (let i = progress.brandIndex; i < brands.length; i++) {
    const brand = brands[i];
    console.log(`\n[${i + 1}/${brands.length}] ${brand.name} (${brand.slug})`);

    try {
      const html = await fetchBrandPage(brand.slug);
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
      console.log(`  Error: ${(error as Error).message}`);
    }

    progress.brandIndex = i + 1;
    saveProgress(progress);

    if ((i + 1) % 50 === 0) {
      const stats = await getDbStats();
      console.log(`\n=== Progress: ${i + 1}/${brands.length} brands ===`);
      console.log(`DB: ${stats.withImages}/${stats.total} (${Math.round(stats.withImages/stats.total*100)}%)`);
      console.log(`Fixed: ${progress.productsFixed}, Failed: ${progress.productsFailed}`);
      console.log(`==========================================\n`);
    }

    console.log(`  Waiting ${DELAY_MS / 1000}s...`);
    await delay(DELAY_MS);
  }

  const finalStats = await getDbStats();
  console.log('\n=== COMPLETE ===');
  console.log(`Brands: ${brands.length}`);
  console.log(`Fixed: ${progress.productsFixed}`);
  console.log(`DB: ${finalStats.withImages}/${finalStats.total}`);
  console.log(`Remaining: ${finalStats.needsImages}`);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
