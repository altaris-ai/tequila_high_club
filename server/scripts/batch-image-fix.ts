import puppeteer, { Browser, Page } from 'puppeteer';
import { db } from '../db';
import { brands, tequilas } from '@shared/schema';
import { eq, sql, and, or, like, isNull, not } from 'drizzle-orm';
import * as fs from 'fs';

const DELAY_MS = 2000;
const BATCH_SIZE = 100;
const PROGRESS_FILE = '/tmp/batch_image_progress.json';
const MATCH_THRESHOLD = 0.25;

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

interface Progress {
  lastBrandIndex: number;
  imagesFixed: number;
  imagesFailed: number;
  brandsProcessed: number;
  startTime?: string;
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
  return { lastBrandIndex: 0, imagesFixed: 0, imagesFailed: 0, brandsProcessed: 0, startTime: new Date().toISOString() };
}

function normalizeForMatch(name: string): string {
  return name.toLowerCase()
    .replace(/tequila\s*/gi, '')
    .replace(/blanco|reposado|añejo|anejo|extra\s*añejo|extra\s*anejo|cristalino|joven|plata|silver|gold|oro/gi, '')
    .replace(/[^a-z0-9\s]/g, '')
    .trim();
}

function extractType(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes('extra') && (lower.includes('añejo') || lower.includes('anejo'))) return 'extra anejo';
  if (lower.includes('añejo') || lower.includes('anejo')) return 'anejo';
  if (lower.includes('reposado')) return 'reposado';
  if (lower.includes('cristalino')) return 'cristalino';
  if (lower.includes('blanco') || lower.includes('plata') || lower.includes('silver')) return 'blanco';
  if (lower.includes('joven')) return 'joven';
  if (lower.includes('gold') || lower.includes('oro')) return 'gold';
  return '';
}

function levenshtein(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      matrix[i][j] = b[i-1] === a[j-1] 
        ? matrix[i-1][j-1]
        : Math.min(matrix[i-1][j-1] + 1, matrix[i][j-1] + 1, matrix[i-1][j] + 1);
    }
  }
  return matrix[b.length][a.length];
}

function calculateSimilarity(a: string, b: string): number {
  const na = normalizeForMatch(a);
  const nb = normalizeForMatch(b);
  if (na === nb) return 1.0;
  if (na.includes(nb) || nb.includes(na)) return 0.9;
  
  const wa = na.split(/\s+/).filter(w => w.length > 1);
  const wb = nb.split(/\s+/).filter(w => w.length > 1);
  
  let matches = 0;
  for (const wordA of wa) {
    for (const wordB of wb) {
      if (wordA === wordB) {
        matches += 1;
        break;
      } else if (wordA.includes(wordB) || wordB.includes(wordA)) {
        matches += 0.7;
        break;
      } else if (levenshtein(wordA, wordB) <= 2) {
        matches += 0.5;
        break;
      }
    }
  }
  
  const wordScore = matches / Math.max(wa.length, wb.length, 1);
  const maxLen = Math.max(na.length, nb.length);
  const levScore = 1 - (levenshtein(na, nb) / maxLen);
  
  return Math.max(wordScore, levScore * 0.8);
}

function matchByType(productName: string, scrapedProducts: {name: string; imageUrl: string}[]): {name: string; imageUrl: string} | null {
  const productType = extractType(productName);
  if (!productType) return null;
  
  for (const sc of scrapedProducts) {
    const scType = extractType(sc.name);
    if (scType === productType) {
      return sc;
    }
  }
  return null;
}

async function scrapeProducts(page: Page, brandSlug: string): Promise<{name: string; imageUrl: string}[]> {
  try {
    await page.goto(`https://www.agavematchmaker.com/brands/${brandSlug}`, {
      waitUntil: 'networkidle2',
      timeout: 25000
    });
    await delay(1000);
    
    return await page.evaluate(() => {
      const results: {name: string; imageUrl: string}[] = [];
      
      const items = document.querySelectorAll('.product-list__item, [class*="product"]');
      items.forEach(item => {
        const img = item.querySelector('img');
        const nameEl = item.querySelector('h2, h3, [class*="name"], .product-list__name');
        if (img?.src && nameEl?.textContent) {
          const url = img.src;
          const name = nameEl.textContent.trim();
          if (url.includes('kuinak') || url.includes('agave_spirit')) {
            results.push({ name, imageUrl: url });
          }
        }
      });
      
      if (results.length === 0) {
        document.querySelectorAll('img[src*="kuinak"], img[src*="agave_spirit"]').forEach((img: any) => {
          const name = img.alt || img.closest('a')?.textContent || '';
          if (name && img.src) results.push({ name: name.trim(), imageUrl: img.src });
        });
      }
      
      document.querySelectorAll('a[href*="/products/"]').forEach((a: any) => {
        const img = a.querySelector('img[src*="kuinak"], img[src*="agave_spirit"]');
        if (img?.src) {
          const name = a.textContent?.trim() || img.alt || '';
          if (name && !results.find(r => r.imageUrl === img.src)) {
            results.push({ name, imageUrl: img.src });
          }
        }
      });
      
      return results;
    });
  } catch (e: any) {
    console.log(`    Scrape error: ${e.message}`);
    return [];
  }
}

async function findBrandSlug(page: Page, brandName: string): Promise<string | null> {
  const searchTerms = [
    brandName,
    brandName.split(' ')[0],
    brandName.replace(/tequila/gi, '').trim(),
    brandName.replace(/\s+(de|del|la|el|los|las)\s+/gi, ' ').trim()
  ].filter(t => t.length > 2);
  
  for (const term of searchTerms) {
    try {
      await page.goto('https://www.agavematchmaker.com/brands', {
        waitUntil: 'networkidle2',
        timeout: 20000
      });
      await delay(600);
      
      const input = await page.$('.ais-SearchBox-input, input[type="search"]');
      if (input) {
        await input.click({ clickCount: 3 });
        await input.type(term, { delay: 20 });
        await delay(1200);
      }
      
      const slug = await page.evaluate((search) => {
        const target = search.toLowerCase().replace(/tequila\s*/gi, '').replace(/[^a-z0-9\s]/g, '').trim();
        const rows = document.querySelectorAll('tr[data-href]');
        
        let bestMatch: string | null = null;
        let bestScore = 0;
        
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          const href = row.getAttribute('data-href');
          if (!href) continue;
          const cell = row.querySelector('td:first-child');
          const cellText = cell?.textContent || '';
          const name = cellText.toLowerCase().replace(/tequila\s*/gi, '').replace(/[^a-z0-9\s]/g, '').trim();
          
          if (name === target) {
            const m = href.match(/\/brands\/(.+)/);
            return m ? m[1] : null;
          }
          
          if (name.includes(target) || target.includes(name)) {
            const score = Math.min(name.length, target.length) / Math.max(name.length, target.length);
            if (score > bestScore) {
              bestScore = score;
              const m = href.match(/\/brands\/(.+)/);
              if (m) bestMatch = m[1];
            }
          }
        }
        
        return bestMatch;
      }, term);
      
      if (slug) return slug;
    } catch (e: any) {
      console.log(`    Search error for "${term}": ${e.message}`);
    }
  }
  
  return null;
}

async function main() {
  console.log(`=== Enhanced Batch Image Fix ===`);
  console.log(`Started at: ${new Date().toISOString()}\n`);
  
  let progress = loadProgress();
  console.log(`Previous progress: ${progress.brandsProcessed} brands, ${progress.imagesFixed} images fixed\n`);
  
  const result = await db.execute(sql`
    SELECT b.id, b.name, COUNT(t.id) as cnt
    FROM brands b
    JOIN tequilas t ON t.brand_id = b.id
    WHERE t.image_url IS NULL OR t.image_url = '' 
      OR t.image_url LIKE '%placeholder%' OR t.image_url LIKE '%default%'
      OR t.image_url LIKE '%unsplash%' OR t.image_url LIKE '%stock%'
    GROUP BY b.id, b.name
    ORDER BY cnt DESC, b.name
  `);
  
  const allBrands = (result.rows as any[]).map(r => ({
    id: r.id, name: r.name, count: Number(r.cnt)
  }));
  
  console.log(`Total brands needing images: ${allBrands.length}`);
  
  const startIdx = progress.lastBrandIndex;
  const endIdx = Math.min(startIdx + BATCH_SIZE, allBrands.length);
  const batchBrands = allBrands.slice(startIdx, endIdx);
  
  console.log(`Processing brands ${startIdx + 1} to ${endIdx}...\n`);
  
  if (batchBrands.length === 0) {
    console.log('No more brands to process!');
    
    const stats = await db.execute(sql`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN image_url LIKE '%kuinak.com%' THEN 1 ELSE 0 END) as real_images
      FROM tequilas
    `);
    console.log(`\nFinal stats: ${(stats.rows[0] as any).real_images} / ${(stats.rows[0] as any).total} products have real images`);
    return;
  }
  
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--single-process']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
  
  try {
    for (let i = 0; i < batchBrands.length; i++) {
      const brand = batchBrands[i];
      const idx = startIdx + i;
      
      console.log(`[${idx + 1}/${allBrands.length}] ${brand.name} (${brand.count} missing)`);
      
      try {
        const slug = await findBrandSlug(page, brand.name);
        
        if (!slug) {
          console.log(`  Not found on AgaveMatchmaker`);
          progress.imagesFailed += brand.count;
          progress.brandsProcessed++;
          progress.lastBrandIndex = idx + 1;
          saveProgress(progress);
          await delay(DELAY_MS);
          continue;
        }
        
        console.log(`  Found slug: ${slug}`);
        const products = await scrapeProducts(page, slug);
        console.log(`  Scraped ${products.length} products`);
        
        if (products.length === 0) {
          progress.imagesFailed += brand.count;
          progress.brandsProcessed++;
          progress.lastBrandIndex = idx + 1;
          saveProgress(progress);
          await delay(DELAY_MS);
          continue;
        }
        
        const toFix = await db.select().from(tequilas).where(
          and(
            eq(tequilas.brandId, brand.id),
            or(
              isNull(tequilas.imageUrl),
              eq(tequilas.imageUrl, ''),
              like(tequilas.imageUrl, '%placeholder%'),
              like(tequilas.imageUrl, '%default%'),
              like(tequilas.imageUrl, '%unsplash%'),
              like(tequilas.imageUrl, '%stock%')
            )
          )
        );
        
        let fixed = 0;
        for (const p of toFix) {
          let best: {name: string; imageUrl: string} | null = null;
          let score = 0;
          
          for (const sc of products) {
            const s = calculateSimilarity(p.name, sc.name);
            if (s > score && s >= MATCH_THRESHOLD) {
              score = s;
              best = sc;
            }
          }
          
          if (!best) {
            best = matchByType(p.name, products);
            if (best) score = 0.3;
          }
          
          if (!best && products.length === 1) {
            best = products[0];
            score = 0.2;
          }
          
          if (best) {
            await db.update(tequilas).set({ imageUrl: best.imageUrl }).where(eq(tequilas.id, p.id));
            console.log(`    ✓ ${p.name} -> ${best.name} (${Math.round(score * 100)}%)`);
            fixed++;
            progress.imagesFixed++;
          } else {
            progress.imagesFailed++;
          }
        }
        
        console.log(`  Fixed ${fixed}/${toFix.length}\n`);
        progress.brandsProcessed++;
        progress.lastBrandIndex = idx + 1;
        saveProgress(progress);
        
      } catch (err: any) {
        console.log(`  Error: ${err.message}`);
        progress.imagesFailed += brand.count;
        progress.brandsProcessed++;
        progress.lastBrandIndex = idx + 1;
        saveProgress(progress);
      }
      
      await delay(DELAY_MS);
    }
  } finally {
    await browser.close();
  }
  
  console.log(`\n=== Batch Complete ===`);
  console.log(`Brands processed: ${progress.brandsProcessed}`);
  console.log(`Images fixed: ${progress.imagesFixed}`);
  console.log(`Images failed: ${progress.imagesFailed}`);
  console.log(`Next batch starts at: ${progress.lastBrandIndex}`);
  
  const stats = await db.execute(sql`
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN image_url LIKE '%kuinak.com%' THEN 1 ELSE 0 END) as real_images
    FROM tequilas
  `);
  console.log(`\nCurrent stats: ${(stats.rows[0] as any).real_images} / ${(stats.rows[0] as any).total} products have real images`);
  console.log(`\nRun again to continue: npx tsx server/scripts/batch-image-fix.ts`);
}

main().catch(console.error);
