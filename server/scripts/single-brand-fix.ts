import puppeteer from 'puppeteer';
import { db } from '../db';
import { tequilas } from '@shared/schema';
import { sql, isNull, or, eq, like } from 'drizzle-orm';
import * as fs from 'fs';

const PROGRESS_FILE = '/tmp/single_brand_progress.json';
const ALL_BRANDS_FILE = '/tmp/all_agave_brands.json';

interface AgaveBrand {
  name: string;
  slug: string;
}

interface Progress {
  brandIndex: number;
  productsFixed: number;
}

function loadProgress(): Progress {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
    }
  } catch (e) {}
  return { brandIndex: 0, productsFixed: 0 };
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

async function processSingleBrand(brand: AgaveBrand): Promise<number> {
  const url = `https://www.agavematchmaker.com/brands/${brand.slug}`;
  let browser = null;
  let fixed = 0;

  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--single-process']
    });

    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(r => setTimeout(r, 2000));

    const agaveProducts = await page.evaluate(() => {
      const items: { name: string; imageUrl: string }[] = [];
      document.querySelectorAll('img').forEach(img => {
        const src = img.src || '';
        // Match kuinak.com images for products (base_product_images)
        if (src.includes('kuinak.com') && src.includes('/base_product_images/')) {
          const name = img.alt || img.closest('a, div')?.textContent?.trim()?.split('\n')[0] || '';
          if (name && !items.find(p => p.imageUrl === src)) {
            items.push({ name: name.substring(0, 100), imageUrl: src });
          }
        }
      });
      return items;
    });

    await browser.close();
    browser = null;

    if (agaveProducts.length === 0) {
      console.log(`  No products found`);
      return 0;
    }

    console.log(`  Found ${agaveProducts.length} products on AgaveMatchmaker`);

    const brandNameNorm = normalizeForMatch(brand.name);
    const brandWords = brandNameNorm.split(' ').filter(w => w.length > 2);

    const dbProducts = await db.select()
      .from(tequilas)
      .where(
        or(
          isNull(tequilas.imageUrl),
          eq(tequilas.imageUrl, ''),
          like(tequilas.imageUrl, '%placeholder%'),
          like(tequilas.imageUrl, '%unsplash%')
        )
      );

    const relevantProducts = dbProducts.filter(p => {
      const productNorm = normalizeForMatch(p.name);
      return brandWords.some(word => productNorm.includes(word));
    });

    for (const dbProduct of relevantProducts) {
      let bestMatch = null;
      let bestScore = 0;

      for (const agaveProduct of agaveProducts) {
        const score = calculateSimilarity(dbProduct.name, agaveProduct.name);
        if (score > bestScore && score >= 0.4) {
          bestScore = score;
          bestMatch = agaveProduct;
        }
      }

      if (bestMatch) {
        await db.update(tequilas)
          .set({ imageUrl: bestMatch.imageUrl })
          .where(eq(tequilas.id, dbProduct.id));
        fixed++;
      }
    }

    return fixed;

  } catch (error) {
    console.log(`  Error: ${(error as Error).message}`);
    if (browser) try { await browser.close(); } catch (e) {}
    return 0;
  }
}

async function main() {
  const brands = loadBrands();
  if (brands.length === 0) {
    console.log('No brands found. Exiting.');
    return;
  }

  const progress = loadProgress();
  
  if (progress.brandIndex >= brands.length) {
    console.log('All brands processed!');
    return;
  }

  const brand = brands[progress.brandIndex];
  console.log(`[${progress.brandIndex + 1}/${brands.length}] ${brand.name}`);
  
  const fixed = await processSingleBrand(brand);
  
  progress.brandIndex++;
  progress.productsFixed += fixed;
  saveProgress(progress);
  
  if (fixed > 0) {
    console.log(`  ✓ Fixed ${fixed} products (total: ${progress.productsFixed})`);
  }
  
  console.log(`Next: ${progress.brandIndex}/${brands.length}`);
}

main().catch(console.error);
