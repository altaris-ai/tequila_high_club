import { db } from '../db';
import { tequilas } from '@shared/schema';
import { sql, eq } from 'drizzle-orm';
import * as fs from 'fs';

const PROGRESS_FILE = '/tmp/scan_progress.json';
const DELAY_MS = 20000;
const START_ID = 1;
const END_ID = 4500;

interface AgaveProduct {
  name: string;
  imageUrl: string;
}

interface Progress {
  brandId: number;
  productsFixed: number;
  productsFailed: number;
}

function loadProgress(): Progress {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
    }
  } catch (e) {}
  return { brandId: START_ID, productsFixed: 0, productsFailed: 0 };
}

function saveProgress(progress: Progress) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2));
}

async function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchBrandById(id: number): Promise<{html: string, brandName: string, slug: string} | null> {
  const url = `https://www.agavematchmaker.com/brands/${id}`;
  
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml',
      },
      redirect: 'follow'
    });
    
    if (!response.ok) return null;
    const html = await response.text();
    
    // Check if it's a valid brand page (has product images)
    if (!html.includes('kuinak.com/system/base_product_images')) {
      // Check title for brand name
      const titleMatch = html.match(/<title>([^|<]+?)(?:\s*\||\s*-\s*Agave)/i);
      if (!titleMatch) return null;
    }
    
    // Extract brand name from page title - format is "Brand Name | Agave Matchmaker"
    const titleMatch = html.match(/<title>([^|<]+?)(?:\s*\||\s*-\s*Agave)/i);
    const brandName = titleMatch ? titleMatch[1].trim() : '';
    
    if (!brandName || brandName.toLowerCase().includes('agave matchmaker') || brandName.toLowerCase() === 'brands') {
      return null;
    }
    
    const finalUrl = response.url;
    const slugMatch = finalUrl.match(/\/brands\/(\d+-[^/?#]+)/);
    const slug = slugMatch ? slugMatch[1] : `${id}`;
    
    return { html, brandName, slug };
  } catch (e) {
    return null;
  }
}

function extractProductImages(html: string): AgaveProduct[] {
  const products: AgaveProduct[] = [];
  const seenUrls = new Set<string>();
  
  const imgRegex = /kuinak\.com\/system\/base_product_images\/images\/[^"'\s]+/g;
  const matches = html.match(imgRegex) || [];
  
  for (const match of matches) {
    const imageUrl = 'https://www.' + match;
    
    if (seenUrls.has(imageUrl)) continue;
    seenUrls.add(imageUrl);
    
    const imgIndex = html.indexOf(match);
    const context = html.substring(Math.max(0, imgIndex - 500), imgIndex + 200);
    
    const altMatch = context.match(/alt=["']([^"']+)["']/);
    let name = altMatch ? altMatch[1] : '';
    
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
  return str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
}

function calculateSimilarity(str1: string, str2: string): number {
  const s1 = normalizeForMatch(str1);
  const s2 = normalizeForMatch(str2);
  
  if (s1 === s2) return 1.0;
  if (s1.length === 0 || s2.length === 0) return 0;
  if (s1.includes(s2) || s2.includes(s1)) return 0.8;
  
  const words1 = new Set(str1.toLowerCase().split(/\s+/));
  const words2 = new Set(str2.toLowerCase().split(/\s+/));
  let overlap = 0;
  for (const w of words1) if (words2.has(w)) overlap++;
  const wordScore = overlap / Math.max(words1.size, words2.size);
  
  const matrix: number[][] = Array(s1.length + 1).fill(null).map(() => Array(s2.length + 1).fill(0));
  for (let i = 0; i <= s1.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= s2.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= s1.length; i++) {
    for (let j = 1; j <= s2.length; j++) {
      const cost = s1[i-1] === s2[j-1] ? 0 : 1;
      matrix[i][j] = Math.min(matrix[i-1][j] + 1, matrix[i][j-1] + 1, matrix[i-1][j-1] + cost);
    }
  }
  const charScore = 1 - matrix[s1.length][s2.length] / Math.max(s1.length, s2.length);
  
  return Math.max(wordScore, charScore);
}

async function fixProductImages(brandName: string, agaveProducts: AgaveProduct[]): Promise<{fixed: number, failed: number}> {
  let fixed = 0, failed = 0;
  
  const dbProducts = await db.select().from(tequilas).where(
    sql`LOWER(${tequilas.brand}) = LOWER(${brandName}) AND (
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
        await db.update(tequilas).set({ imageUrl: bestMatch.imageUrl }).where(eq(tequilas.id, product.id));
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

async function main() {
  console.log('=== HTTP Image Fix Script (ID Scan) ===');
  console.log(`Started at: ${new Date().toISOString()}`);
  console.log(`Scanning brand IDs ${START_ID} to ${END_ID}\n`);

  const progress = loadProgress();
  console.log(`Resuming from ID ${progress.brandId}, fixed so far: ${progress.productsFixed}`);

  const initialStats = await getDbStats();
  console.log(`DB: ${initialStats.withImages}/${initialStats.total} have images (${initialStats.needsImages} need fixing)\n`);

  let brandsFound = 0;
  let brandsWithImages = 0;

  for (let id = progress.brandId; id <= END_ID; id++) {
    try {
      const result = await fetchBrandById(id);
      
      if (!result || !result.brandName) {
        progress.brandId = id + 1;
        saveProgress(progress);
        await delay(1000); // Short delay for 404s/empty
        continue;
      }
      
      brandsFound++;
      const { html, brandName, slug } = result;
      console.log(`[ID ${id}] ${brandName} (${slug})`);

      const agaveProducts = extractProductImages(html);
      
      if (agaveProducts.length > 0) {
        brandsWithImages++;
        console.log(`  Found ${agaveProducts.length} product images`);
        
        const fixResult = await fixProductImages(brandName, agaveProducts);
        progress.productsFixed += fixResult.fixed;
        progress.productsFailed += fixResult.failed;
        
        if (fixResult.fixed > 0) {
          console.log(`  ✓ Fixed ${fixResult.fixed} products`);
        }
        
        console.log(`  Waiting ${DELAY_MS/1000}s...`);
        await delay(DELAY_MS);
      } else {
        console.log(`  No product images`);
        await delay(2000);
      }
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.log(`[ID ${id}] Error: ${errMsg}`);
      await delay(2000);
    }

    progress.brandId = id + 1;
    saveProgress(progress);

    if (id % 100 === 0 && brandsFound > 0) {
      const stats = await getDbStats();
      console.log(`\n=== Progress: ID ${id}/${END_ID} ===`);
      console.log(`Brands found: ${brandsFound}, with images: ${brandsWithImages}`);
      console.log(`DB: ${stats.withImages}/${stats.total} (${Math.round(stats.withImages/stats.total*100)}%)`);
      console.log(`Fixed: ${progress.productsFixed}`);
      console.log('==========================================\n');
    }
  }

  console.log('\n=== COMPLETED ===');
  const finalStats = await getDbStats();
  console.log(`Final: ${finalStats.withImages}/${finalStats.total} (${Math.round(finalStats.withImages/finalStats.total*100)}%)`);
  console.log(`Total fixed: ${progress.productsFixed}`);
}

main().catch(console.error);
