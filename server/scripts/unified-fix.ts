import * as fs from 'fs';
import { db } from '../db';
import { tequilas } from '@shared/schema';
import { sql, eq } from 'drizzle-orm';

const ALL_BRANDS_FILE = '/tmp/all_agave_brands.json';
const PROGRESS_FILE = '/tmp/unified_progress.json';
const DELAY_MS = 20000;

interface AgaveBrand { name: string; slug: string; }
interface AgaveProduct { name: string; imageUrl: string; }
interface Progress { discoveryId: number; brandIndex: number; productsFixed: number; }

function loadProgress(): Progress {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
    }
  } catch (e) {}
  return { discoveryId: 0, brandIndex: 0, productsFixed: 0 };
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

function saveBrands(brands: AgaveBrand[]) {
  fs.writeFileSync(ALL_BRANDS_FILE, JSON.stringify(brands, null, 2));
}

async function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function discoverBrandById(id: number): Promise<AgaveBrand | null> {
  const url = `https://www.agavematchmaker.com/brands/${id}`;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      redirect: 'follow',
      signal: controller.signal
    });
    clearTimeout(timeout);
    if (!response.ok) return null;
    const html = await response.text();
    const titleMatch = html.match(/<title>([^|<]+?)(?:\s*\||\s*-\s*Agave)/i);
    const brandName = titleMatch ? titleMatch[1].trim() : '';
    if (!brandName || brandName.toLowerCase().includes('agave matchmaker')) return null;
    const finalUrl = response.url;
    const slugMatch = finalUrl.match(/\/brands\/(\d+-[^/?#]+)/);
    const slug = slugMatch ? slugMatch[1] : `${id}-${brandName.toLowerCase().replace(/\s+/g, '-')}`;
    return { name: brandName, slug };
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
  const imgRegex = /kuinak\.com\/system\/base_product_images\/images\/[^"'\s]+/g;
  const matches = html.match(imgRegex) || [];
  for (const match of matches) {
    const imageUrl = 'https://www.' + match;
    const imgIndex = html.indexOf(match);
    const context = html.substring(Math.max(0, imgIndex - 500), imgIndex + 200);
    const altMatch = context.match(/alt=["']([^"']+)["']/);
    let name = altMatch ? altMatch[1] : '';
    if (!name) {
      const urlMatch = match.match(/\/([^/]+)(?:_\d+)?\.(?:jpg|png|jpeg)/i);
      name = urlMatch ? urlMatch[1].replace(/_/g, ' ') : '';
    }
    if (imageUrl && !products.some(p => p.imageUrl === imageUrl)) {
      products.push({ name, imageUrl });
    }
  }
  return products;
}

function normalizeForMatch(str: string): string {
  return str.toLowerCase()
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/tequila\s*/gi, '')
    .replace(/reposado|blanco|añejo|cristalino|extra añejo|joven/gi, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

function getSimilarity(str1: string, str2: string): number {
  const s1 = normalizeForMatch(str1);
  const s2 = normalizeForMatch(str2);
  if (s1 === s2) return 1;
  if (s1.includes(s2) || s2.includes(s1)) return 0.8;
  const words1 = s1.split(/\s+/);
  const words2 = s2.split(/\s+/);
  const common = words1.filter(w => words2.some(w2 => w2.includes(w) || w.includes(w2)));
  return common.length / Math.max(words1.length, words2.length) * 0.6;
}

async function main() {
  console.log('=== Unified Image Fix Script ===');
  console.log('Started at:', new Date().toISOString());
  
  let progress = loadProgress();
  let brands = loadBrands();
  const existingSlugs = new Set(brands.map(b => b.slug));
  
  // Phase 1: Discovery - scan for more brands
  console.log(`\nPhase 1: Discovery (starting from ID ${progress.discoveryId + 1})`);
  const BATCH_SIZE = 5;
  const MAX_ID = 10000;
  
  for (let id = progress.discoveryId + 1; id <= MAX_ID; id += BATCH_SIZE) {
    const promises = [];
    for (let i = 0; i < BATCH_SIZE && id + i <= MAX_ID; i++) {
      promises.push(discoverBrandById(id + i).then(b => ({ id: id + i, brand: b })));
    }
    
    try {
      const results = await Promise.all(promises);
      for (const { id: foundId, brand } of results) {
        if (brand && !existingSlugs.has(brand.slug)) {
          brands.push(brand);
          existingSlugs.add(brand.slug);
          console.log(`[${foundId}] ${brand.name}`);
        }
      }
      
      progress.discoveryId = id + BATCH_SIZE - 1;
      if (id % 100 === 1) {
        saveBrands(brands);
        saveProgress(progress);
        console.log(`=== ${brands.length} brands, ID ${id}/${MAX_ID} ===`);
      }
    } catch (e) {
      console.log(`Discovery error at ID ${id}, continuing...`);
    }
    
    await delay(1000);
  }
  
  saveBrands(brands);
  console.log(`\nDiscovery complete: ${brands.length} brands found`);
  
  // Phase 2: Fix images
  console.log('\nPhase 2: Fixing product images');
  
  // Get products needing images
  const needsImages = await db.select({ id: tequilas.id, name: tequilas.name, brand: tequilas.brand })
    .from(tequilas)
    .where(sql`image_url NOT LIKE '%kuinak.com%' OR image_url IS NULL`);
  
  console.log(`Products needing images: ${needsImages.length}`);
  
  for (let i = progress.brandIndex; i < brands.length; i++) {
    const brand = brands[i];
    console.log(`\n[${i + 1}/${brands.length}] ${brand.name} (${brand.slug})`);
    
    try {
      const html = await fetchBrandPage(brand.slug);
      const agaveProducts = extractProductImages(html);
      console.log(`  Found ${agaveProducts.length} product images`);
      
      let fixedCount = 0;
      for (const product of needsImages) {
        if (!product.name) continue;
        
        for (const agaveProduct of agaveProducts) {
          const similarity = getSimilarity(product.name, agaveProduct.name);
          if (similarity >= 0.35) {
            await db.update(tequilas)
              .set({ imageUrl: agaveProduct.imageUrl })
              .where(eq(tequilas.id, product.id));
            fixedCount++;
            break;
          }
        }
      }
      
      if (fixedCount > 0) {
        console.log(`  ✓ Fixed ${fixedCount} products`);
        progress.productsFixed += fixedCount;
      }
      
      progress.brandIndex = i + 1;
      saveProgress(progress);
      
    } catch (error) {
      console.log(`  Error: ${error}`);
    }
    
    console.log(`  Waiting ${DELAY_MS / 1000}s...`);
    await delay(DELAY_MS);
  }
  
  // Final stats
  const total = await db.select({ count: sql<number>`count(*)` }).from(tequilas);
  const withReal = await db.select({ count: sql<number>`count(*)` }).from(tequilas)
    .where(sql`image_url LIKE '%kuinak.com%'`);
  
  console.log('\n=== FINAL STATS ===');
  console.log(`Total products: ${total[0].count}`);
  console.log(`With real images: ${withReal[0].count}`);
  console.log(`Percentage: ${((Number(withReal[0].count) / Number(total[0].count)) * 100).toFixed(1)}%`);
  console.log('Completed at:', new Date().toISOString());
}

main().catch(console.error);
