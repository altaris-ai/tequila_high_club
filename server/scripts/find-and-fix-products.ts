import * as cheerio from 'cheerio';
import { db } from '../db';
import { brands, tequilas } from '../../shared/schema';
import { eq, sql, and } from 'drizzle-orm';
import * as fs from 'fs';

const DELAY_BETWEEN_REQUESTS = 2500;
const MAX_RETRIES = 5;
const PROGRESS_FILE = '/tmp/find_fix_progress.json';

interface Progress {
  lastBrandIndex: number;
  totalProductsAdded: number;
  foundUrls: Record<string, string>;
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function loadProgress(): Progress {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
    }
  } catch (e) {}
  return { lastBrandIndex: -1, totalProductsAdded: 0, foundUrls: {} };
}

function saveProgress(progress: Progress) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2));
}

function createSlug(name: string): string {
  return name.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function fetchWithRetry(url: string, retryCount = 0): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml'
      }
    });

    if (response.status === 429) {
      if (retryCount < MAX_RETRIES) {
        const waitTime = 20000 * Math.pow(2, retryCount);
        console.log(`    429 - waiting ${waitTime/1000}s...`);
        await delay(waitTime);
        return fetchWithRetry(url, retryCount + 1);
      }
      return null;
    }

    if (response.status === 404) return null;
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

function inferType(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('extra añejo') || n.includes('extra anejo')) return 'Extra Añejo';
  if (n.includes('añejo') || n.includes('anejo')) return 'Añejo';
  if (n.includes('reposado')) return 'Reposado';
  if (n.includes('cristalino')) return 'Cristalino';
  if (n.includes('joven')) return 'Joven';
  if (n.includes('blanco') || n.includes('silver') || n.includes('plata')) return 'Blanco';
  return 'Blanco';
}

async function tryFindBrandUrl(brandName: string): Promise<string | null> {
  const slug = createSlug(brandName);
  
  // Try IDs from 1 to 4000 in batches
  // AgaveMatchmaker uses sequential IDs
  const idRanges = [
    [1, 500], [500, 1000], [1000, 1500], [1500, 2000],
    [2000, 2500], [2500, 3000], [3000, 3500], [3500, 4000]
  ];
  
  for (const [start, end] of idRanges) {
    for (let id = start; id < end; id += 100) {
      const testUrl = `https://www.agavematchmaker.com/brands/${id}-${slug}`;
      const html = await fetchWithRetry(testUrl);
      if (html && html.includes(brandName)) {
        return `/brands/${id}-${slug}`;
      }
    }
  }
  
  return null;
}

async function scrapeBrandProducts(slug: string): Promise<{name: string, type: string}[]> {
  const url = `https://www.agavematchmaker.com${slug}`;
  const html = await fetchWithRetry(url);
  
  if (!html) return [];
  
  const $ = cheerio.load(html);
  const products: {name: string, type: string}[] = [];
  const seenNames = new Set<string>();
  
  $('.product-list__item h2').each((_, el) => {
    const name = $(el).text().trim();
    if (name && name.length > 2 && !name.includes('See how') && !name.includes('personalized')) {
      const normalized = name.toLowerCase();
      if (!seenNames.has(normalized)) {
        seenNames.add(normalized);
        products.push({ name, type: inferType(name) });
      }
    }
  });
  
  return products;
}

async function main() {
  console.log('=== Find and Fix Products Script ===');
  console.log(`Started at: ${new Date().toISOString()}\n`);
  
  let progress = loadProgress();
  
  // Get brands with 0 products, ordered by ID for more predictable URL matching
  const brandsWithNoProducts = await db.execute(sql`
    SELECT b.id, b.name, b.nom, b.region
    FROM brands b
    LEFT JOIN tequilas t ON t.brand_id = b.id
    WHERE b.status = 'In Production'
    GROUP BY b.id, b.name, b.nom, b.region
    HAVING COUNT(t.id) = 0
    ORDER BY b.id
    LIMIT 200
  `);
  
  console.log(`Processing ${brandsWithNoProducts.rows.length} brands with 0 products\n`);
  
  let totalProductsAdded = progress.totalProductsAdded;
  let brandsFixed = 0;
  
  for (let i = 0; i < brandsWithNoProducts.rows.length; i++) {
    if (i <= progress.lastBrandIndex) continue;
    
    const brand = brandsWithNoProducts.rows[i] as any;
    const slug = createSlug(brand.name);
    
    console.log(`[${i + 1}/${brandsWithNoProducts.rows.length}] ${brand.name}`);
    
    // Check if we have a cached URL
    let brandSlug = progress.foundUrls[brand.name];
    
    if (!brandSlug) {
      // Try direct URL patterns
      for (let id = 1; id <= 4000; id++) {
        const testUrl = `/brands/${id}-${slug}`;
        await delay(100); // Quick check
        const html = await fetchWithRetry(`https://www.agavematchmaker.com${testUrl}`);
        
        if (html) {
          // Found it!
          brandSlug = testUrl;
          progress.foundUrls[brand.name] = testUrl;
          console.log(`    Found at ID ${id}`);
          break;
        }
        
        // Skip ahead if getting 404s
        if (id % 500 === 0) {
          await delay(DELAY_BETWEEN_REQUESTS);
        }
      }
    }
    
    if (brandSlug) {
      const products = await scrapeBrandProducts(brandSlug);
      
      if (products.length > 0) {
        console.log(`    ${products.length} products found`);
        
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
                rating: 0
              });
              console.log(`      + ${product.name}`);
              totalProductsAdded++;
            }
          } catch (err) {}
        }
        brandsFixed++;
      }
    } else {
      console.log(`    Not found`);
    }
    
    progress.lastBrandIndex = i;
    progress.totalProductsAdded = totalProductsAdded;
    saveProgress(progress);
    
    await delay(DELAY_BETWEEN_REQUESTS);
  }
  
  console.log(`\nBrands fixed: ${brandsFixed}`);
  console.log(`Products added: ${totalProductsAdded}`);
  
  const finalCount = await db.select({ count: sql<number>`count(*)::int` }).from(tequilas);
  console.log(`Total products: ${finalCount[0].count}`);
}

main().catch(console.error);
