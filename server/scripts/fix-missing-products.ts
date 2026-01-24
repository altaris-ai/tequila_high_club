import * as cheerio from 'cheerio';
import { db } from '../db';
import { brands, tequilas } from '../../shared/schema';
import { eq, sql, and } from 'drizzle-orm';
import * as fs from 'fs';

const DELAY_BETWEEN_BRANDS = 3000;
const DELAY_AFTER_429 = 30000;
const MAX_RETRIES = 5;
const PROGRESS_FILE = '/tmp/fix_products_progress.json';

interface Progress {
  lastBrandIndex: number;
  totalProductsAdded: number;
  brandsProcessed: number;
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function loadProgress(): Progress {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
    }
  } catch (e) {}
  return { lastBrandIndex: -1, totalProductsAdded: 0, brandsProcessed: 0 };
}

function saveProgress(progress: Progress) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2));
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
        console.log(`    Rate limited. Waiting ${waitTime/1000}s...`);
        await delay(waitTime);
        return fetchWithRetry(url, retryCount + 1);
      }
      return null;
    }

    if (!response.ok) {
      return null;
    }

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
  const nameLower = name.toLowerCase();
  if (nameLower.includes('extra añejo') || nameLower.includes('extra anejo') || nameLower.includes('extra-anejo')) return 'Extra Añejo';
  if (nameLower.includes('añejo') || nameLower.includes('anejo')) return 'Añejo';
  if (nameLower.includes('reposado')) return 'Reposado';
  if (nameLower.includes('cristalino')) return 'Cristalino';
  if (nameLower.includes('joven')) return 'Joven';
  if (nameLower.includes('blanco') || nameLower.includes('silver') || nameLower.includes('plata') || nameLower.includes('platinum')) return 'Blanco';
  if (nameLower.includes('gold') || nameLower.includes('oro')) return 'Gold';
  return 'Blanco';
}

function createSlug(name: string): string {
  return name.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function searchBrandOnAgave(brandName: string): Promise<string | null> {
  // Try direct search on AgaveMatchmaker
  const searchUrl = `https://www.agavematchmaker.com/brands?q=${encodeURIComponent(brandName)}`;
  const html = await fetchWithRetry(searchUrl);
  
  if (!html) return null;
  
  const $ = cheerio.load(html);
  let foundSlug: string | null = null;
  
  // Look for brand links
  $('a[href^="/brands/"]').each((_, el) => {
    const href = $(el).attr('href') || '';
    const text = $(el).text().trim().toLowerCase();
    const brandLower = brandName.toLowerCase();
    
    if (href.match(/\/brands\/\d+/) && (text.includes(brandLower) || brandLower.includes(text))) {
      foundSlug = href;
      return false; // break
    }
  });
  
  return foundSlug;
}

async function scrapeBrandProducts(brandSlug: string): Promise<{name: string, type: string}[]> {
  const url = `https://www.agavematchmaker.com${brandSlug}`;
  const html = await fetchWithRetry(url);
  
  if (!html) return [];
  
  const $ = cheerio.load(html);
  const products: {name: string, type: string}[] = [];
  const seenNames = new Set<string>();
  
  // Find products in product-list items with h2 tags
  $('.product-list__item h2, .product-list li h2').each((_, el) => {
    const productName = $(el).text().trim();
    if (productName && productName.length > 2) {
      const normalizedName = productName.toLowerCase();
      if (!seenNames.has(normalizedName)) {
        seenNames.add(normalizedName);
        const type = inferTequilaType(productName);
        products.push({ name: productName, type });
      }
    }
  });
  
  // Also check for agave_spirits links
  $('a[href*="/agave_spirits/"]').each((_, el) => {
    const productName = $(el).find('h2').text().trim() || $(el).text().trim();
    if (productName && productName.length > 2 && !productName.includes('View All')) {
      const normalizedName = productName.toLowerCase();
      if (!seenNames.has(normalizedName)) {
        seenNames.add(normalizedName);
        const type = inferTequilaType(productName);
        products.push({ name: productName, type });
      }
    }
  });
  
  return products;
}

async function main() {
  console.log('=== Fix Missing Products Script ===');
  console.log(`Started at: ${new Date().toISOString()}\n`);

  let progress = loadProgress();
  
  // Get all brands with 0 products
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
  
  if (progress.lastBrandIndex >= 0) {
    console.log(`Resuming from brand #${progress.lastBrandIndex + 1}`);
    console.log(`Previous: ${progress.brandsProcessed} processed, ${progress.totalProductsAdded} products added\n`);
  }
  
  let totalProductsAdded = progress.totalProductsAdded;
  let brandsFixed = 0;
  let brandsNotFound = 0;
  
  for (let i = 0; i < brandsWithNoProducts.rows.length; i++) {
    if (i <= progress.lastBrandIndex) continue;
    
    const brand = brandsWithNoProducts.rows[i] as any;
    
    console.log(`[${i + 1}/${brandsWithNoProducts.rows.length}] ${brand.name}`);
    
    await delay(DELAY_BETWEEN_BRANDS);
    
    // Search for brand on AgaveMatchmaker
    const brandSlug = await searchBrandOnAgave(brand.name);
    
    if (!brandSlug) {
      console.log(`    Not found on AgaveMatchmaker`);
      brandsNotFound++;
    } else {
      console.log(`    Found: ${brandSlug}`);
      
      await delay(2000);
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
    progress.brandsProcessed = i + 1;
    progress.totalProductsAdded = totalProductsAdded;
    saveProgress(progress);
    
    if ((i + 1) % 50 === 0) {
      console.log(`\n--- Progress: ${i + 1}/${brandsWithNoProducts.rows.length} | +${totalProductsAdded} products | ${brandsFixed} fixed ---\n`);
    }
  }
  
  const finalCount = await db.select({ count: sql<number>`count(*)::int` }).from(tequilas);
  
  console.log('\n=== COMPLETE ===');
  console.log(`Brands processed: ${brandsWithNoProducts.rows.length}`);
  console.log(`Brands fixed: ${brandsFixed}`);
  console.log(`Brands not found: ${brandsNotFound}`);
  console.log(`Products added: ${totalProductsAdded}`);
  console.log(`Total products in DB: ${finalCount[0].count}`);
  console.log(`\nFinished at: ${new Date().toISOString()}`);
}

main().catch(console.error);
