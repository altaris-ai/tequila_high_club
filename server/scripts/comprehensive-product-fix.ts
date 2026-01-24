import * as cheerio from 'cheerio';
import { db } from '../db';
import { brands, tequilas } from '../../shared/schema';
import { eq, sql, and } from 'drizzle-orm';
import * as fs from 'fs';

const DELAY_BETWEEN_PAGES = 3500;
const DELAY_BETWEEN_BRANDS = 2500;
const DELAY_AFTER_429 = 25000;
const MAX_RETRIES = 5;
const PROGRESS_FILE = '/tmp/comprehensive_fix_progress.json';
const URL_CACHE_FILE = '/tmp/agave_brand_urls.json';

interface BrandUrl {
  agaveId: string;
  name: string;
  slug: string;
}

interface Progress {
  phase: 'collecting' | 'fixing';
  collectionPage: number;
  lastBrandIndex: number;
  totalProductsAdded: number;
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function loadProgress(): Progress {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
    }
  } catch (e) {}
  return { phase: 'collecting', collectionPage: 1, lastBrandIndex: -1, totalProductsAdded: 0 };
}

function saveProgress(progress: Progress) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2));
}

function loadUrlCache(): Map<string, BrandUrl> {
  try {
    if (fs.existsSync(URL_CACHE_FILE)) {
      const data = JSON.parse(fs.readFileSync(URL_CACHE_FILE, 'utf-8'));
      return new Map(Object.entries(data));
    }
  } catch (e) {}
  return new Map();
}

function saveUrlCache(cache: Map<string, BrandUrl>) {
  fs.writeFileSync(URL_CACHE_FILE, JSON.stringify(Object.fromEntries(cache), null, 2));
}

function normalizeForMatch(name: string): string {
  return name.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/tequila/g, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

async function fetchWithRetry(url: string, retryCount = 0): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      }
    });

    if (response.status === 429) {
      if (retryCount < MAX_RETRIES) {
        const waitTime = DELAY_AFTER_429 * Math.pow(2, retryCount);
        console.log(`    Rate limited. Waiting ${waitTime/1000}s (retry ${retryCount + 1}/${MAX_RETRIES})...`);
        await delay(waitTime);
        return fetchWithRetry(url, retryCount + 1);
      }
      return null;
    }

    if (!response.ok) return null;
    return await response.text();
  } catch (error) {
    if (retryCount < MAX_RETRIES) {
      await delay(5000);
      return fetchWithRetry(url, retryCount + 1);
    }
    return null;
  }
}

function inferTequilaType(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('extra añejo') || n.includes('extra anejo') || n.includes('extra-anejo')) return 'Extra Añejo';
  if (n.includes('añejo') || n.includes('anejo')) return 'Añejo';
  if (n.includes('reposado')) return 'Reposado';
  if (n.includes('cristalino')) return 'Cristalino';
  if (n.includes('joven')) return 'Joven';
  if (n.includes('blanco') || n.includes('silver') || n.includes('plata') || n.includes('platinum')) return 'Blanco';
  if (n.includes('gold') || n.includes('oro')) return 'Gold';
  return 'Blanco';
}

async function collectBrandUrls(startPage: number): Promise<Map<string, BrandUrl>> {
  console.log('=== Phase 1: Collecting Brand URLs from AgaveMatchmaker ===\n');
  
  const urlCache = loadUrlCache();
  let page = startPage;
  let emptyPages = 0;
  
  while (emptyPages < 3 && page <= 200) {
    const url = `https://www.agavematchmaker.com/brands?page=${page}`;
    console.log(`Page ${page}...`);
    
    await delay(DELAY_BETWEEN_PAGES);
    const html = await fetchWithRetry(url);
    
    if (!html) {
      console.log(`  Failed to fetch page ${page}`);
      emptyPages++;
      page++;
      continue;
    }
    
    const $ = cheerio.load(html);
    let foundOnPage = 0;
    
    // Find all brand links with format /brands/ID-name
    $('a[href^="/brands/"]').each((_, el) => {
      const href = $(el).attr('href') || '';
      const match = href.match(/\/brands\/(\d+)-(.+)/);
      
      if (match) {
        const agaveId = match[1];
        const slug = match[2];
        const name = $(el).text().trim();
        
        if (name && name.length > 1) {
          const key = normalizeForMatch(name);
          if (!urlCache.has(key)) {
            urlCache.set(key, { agaveId, name, slug: href });
            foundOnPage++;
          }
        }
      }
    });
    
    console.log(`  Found ${foundOnPage} new brands (Total: ${urlCache.size})`);
    
    if (foundOnPage === 0) {
      emptyPages++;
    } else {
      emptyPages = 0;
    }
    
    // Save cache and progress periodically
    saveUrlCache(urlCache);
    const progress = loadProgress();
    progress.collectionPage = page + 1;
    saveProgress(progress);
    
    page++;
  }
  
  console.log(`\nCollection complete: ${urlCache.size} brand URLs cached\n`);
  return urlCache;
}

async function scrapeBrandProducts(slug: string): Promise<{name: string, type: string}[]> {
  const url = `https://www.agavematchmaker.com${slug}`;
  const html = await fetchWithRetry(url);
  
  if (!html) return [];
  
  const $ = cheerio.load(html);
  const products: {name: string, type: string}[] = [];
  const seenNames = new Set<string>();
  
  // Find products in product list
  $('.product-list__item h2').each((_, el) => {
    const productName = $(el).text().trim();
    if (productName && productName.length > 2) {
      const normalized = productName.toLowerCase();
      // Filter out non-product h2 elements
      if (!normalized.includes('see how') && !normalized.includes('personalized') && !normalized.includes('community')) {
        if (!seenNames.has(normalized)) {
          seenNames.add(normalized);
          products.push({ name: productName, type: inferTequilaType(productName) });
        }
      }
    }
  });
  
  return products;
}

async function fixMissingProducts(urlCache: Map<string, BrandUrl>, startIndex: number): Promise<void> {
  console.log('=== Phase 2: Fixing Missing Products ===\n');
  
  // Get brands with 0 products
  const brandsWithNoProducts = await db.execute(sql`
    SELECT b.id, b.name, b.nom, b.region
    FROM brands b
    LEFT JOIN tequilas t ON t.brand_id = b.id
    WHERE b.status = 'In Production'
    GROUP BY b.id, b.name, b.nom, b.region
    HAVING COUNT(t.id) = 0
    ORDER BY b.name
  `);
  
  console.log(`Found ${brandsWithNoProducts.rows.length} brands with 0 products\n`);
  
  let progress = loadProgress();
  let totalProductsAdded = progress.totalProductsAdded;
  let brandsFixed = 0;
  let brandsNotFound = 0;
  
  for (let i = 0; i < brandsWithNoProducts.rows.length; i++) {
    if (i <= startIndex) continue;
    
    const brand = brandsWithNoProducts.rows[i] as any;
    const normalizedName = normalizeForMatch(brand.name);
    
    console.log(`[${i + 1}/${brandsWithNoProducts.rows.length}] ${brand.name}`);
    
    // Find matching URL in cache
    let brandUrl = urlCache.get(normalizedName);
    
    // Try partial matching if exact match fails
    if (!brandUrl) {
      for (const [key, value] of urlCache.entries()) {
        if (key.includes(normalizedName) || normalizedName.includes(key)) {
          brandUrl = value;
          break;
        }
      }
    }
    
    if (!brandUrl) {
      console.log(`    Not found in URL cache`);
      brandsNotFound++;
    } else {
      console.log(`    -> ${brandUrl.slug}`);
      
      await delay(DELAY_BETWEEN_BRANDS);
      const products = await scrapeBrandProducts(brandUrl.slug);
      
      if (products.length > 0) {
        console.log(`    Found ${products.length} products`);
        
        for (const product of products) {
          try {
            const existing = await db.select().from(tequilas)
              .where(and(
                eq(tequilas.brand_id, brand.id),
                sql`LOWER(${tequilas.name}) = LOWER(${product.name})`
              ))
              .limit(1);
            
            if (existing.length === 0) {
              await db.insert(tequilas).values({
                name: product.name,
                type: product.type,
                brand: brand.name,
                brand_id: brand.id,
                nom: brand.nom,
                region: brand.region,
                category: 'Tequila',
                rating: 0,
                panel_rating: 0,
                community_rating: 0,
                total_ratings: 0
              });
              console.log(`      + ${product.name} (${product.type})`);
              totalProductsAdded++;
            }
          } catch (err: any) {
            console.log(`      Error: ${err.message}`);
          }
        }
        brandsFixed++;
      } else {
        console.log(`    No products on page`);
      }
    }
    
    // Save progress
    progress.lastBrandIndex = i;
    progress.totalProductsAdded = totalProductsAdded;
    saveProgress(progress);
    
    if ((i + 1) % 50 === 0) {
      console.log(`\n--- Progress: ${i + 1}/${brandsWithNoProducts.rows.length} | +${totalProductsAdded} products | ${brandsFixed} fixed ---\n`);
    }
  }
  
  console.log(`\nBrands fixed: ${brandsFixed}`);
  console.log(`Brands not found: ${brandsNotFound}`);
  console.log(`Products added: ${totalProductsAdded}`);
}

async function main() {
  console.log('=== Comprehensive Product Fix Script ===');
  console.log(`Started at: ${new Date().toISOString()}\n`);
  
  let progress = loadProgress();
  let urlCache = loadUrlCache();
  
  // Phase 1: Collect URLs if needed
  if (progress.phase === 'collecting' || urlCache.size < 1000) {
    urlCache = await collectBrandUrls(progress.collectionPage);
    progress.phase = 'fixing';
    progress.lastBrandIndex = -1;
    saveProgress(progress);
  } else {
    console.log(`Loaded ${urlCache.size} brand URLs from cache\n`);
  }
  
  // Phase 2: Fix missing products
  await fixMissingProducts(urlCache, progress.lastBrandIndex);
  
  // Final stats
  const finalCount = await db.select({ count: sql<number>`count(*)::int` }).from(tequilas);
  console.log(`\nTotal products in DB: ${finalCount[0].count}`);
  console.log(`Finished at: ${new Date().toISOString()}`);
}

main().catch(console.error);
