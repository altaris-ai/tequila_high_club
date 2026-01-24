import * as cheerio from 'cheerio';
import { db } from '../db';
import { brands, tequilas } from '../../shared/schema';
import { eq, sql, and } from 'drizzle-orm';
import * as fs from 'fs';

const DELAY = 2500;
const PROGRESS_FILE = '/tmp/fix_final_progress.json';
const BRANDS_CACHE_FILE = '/tmp/rescrape_brands_cache.json';

interface ScrapedBrand {
  id: string;
  name: string;
  slug: string;
  url: string;
}

interface Progress {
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
  return { lastBrandIndex: -1, totalProductsAdded: 0 };
}

function saveProgress(progress: Progress) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2));
}

function loadBrandsCache(): ScrapedBrand[] {
  try {
    if (fs.existsSync(BRANDS_CACHE_FILE)) {
      return JSON.parse(fs.readFileSync(BRANDS_CACHE_FILE, 'utf-8'));
    }
  } catch (e) {}
  return [];
}

async function fetchWithRetry(url: string, retryCount = 0): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html'
      }
    });
    
    if (response.status === 429) {
      if (retryCount < 5) {
        const waitTime = 20000 * Math.pow(2, retryCount);
        console.log(`    429 - waiting ${waitTime/1000}s...`);
        await delay(waitTime);
        return fetchWithRetry(url, retryCount + 1);
      }
      return null;
    }
    
    if (!response.ok) return null;
    return await response.text();
  } catch (error) {
    if (retryCount < 5) {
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

function normalizeSlug(name: string): string {
  return name.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/tequila/g, '')
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .trim();
}

async function scrapeBrandProducts(url: string): Promise<{name: string, type: string}[]> {
  const html = await fetchWithRetry(`https://www.agavematchmaker.com${url}`);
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
  console.log('=== Fix Products Final ===');
  console.log(`Started at: ${new Date().toISOString()}\n`);
  
  let progress = loadProgress();
  const agaveBrands = loadBrandsCache();
  
  console.log(`Loaded ${agaveBrands.length} AgaveMatchmaker brands\n`);
  
  if (agaveBrands.length === 0) {
    console.log('No brands in cache. Run rescrape script first.');
    return;
  }
  
  // Create slug-based lookup map
  const slugToUrl = new Map<string, string>();
  for (const brand of agaveBrands) {
    slugToUrl.set(brand.slug, brand.url);
    slugToUrl.set(brand.slug.replace(/-/g, ''), brand.url);
  }
  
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
  
  let totalProductsAdded = progress.totalProductsAdded;
  let brandsFixed = 0;
  let brandsNotFound = 0;
  
  for (let i = 0; i < brandsWithNoProducts.rows.length; i++) {
    if (i <= progress.lastBrandIndex) continue;
    
    const brand = brandsWithNoProducts.rows[i] as any;
    const brandSlug = normalizeSlug(brand.name);
    
    console.log(`[${i + 1}/${brandsWithNoProducts.rows.length}] ${brand.name}`);
    
    // Find matching URL by slug
    let agaveUrl = slugToUrl.get(brandSlug);
    
    // Try partial matching
    if (!agaveUrl) {
      for (const [key, url] of slugToUrl.entries()) {
        if (key.includes(brandSlug) || brandSlug.includes(key)) {
          if (key.length > 3 && brandSlug.length > 3) {
            agaveUrl = url;
            break;
          }
        }
      }
    }
    
    if (!agaveUrl) {
      console.log(`    Not found`);
      brandsNotFound++;
    } else {
      console.log(`    -> ${agaveUrl}`);
      
      await delay(DELAY);
      const products = await scrapeBrandProducts(agaveUrl);
      
      if (products.length > 0) {
        console.log(`    Found ${products.length} products`);
        
        for (const product of products) {
          try {
            // Check for existing product using simpler query
            const existing = await db.execute(sql`
              SELECT id FROM tequilas 
              WHERE brand_id = ${brand.id} 
              AND LOWER(name) = LOWER(${product.name})
              LIMIT 1
            `);
            
            if (existing.rows.length === 0) {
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
            } else {
              console.log(`      - ${product.name} (already exists)`);
            }
          } catch (err: any) {
            console.log(`      Error: ${err.message.slice(0, 100)}`);
          }
        }
        brandsFixed++;
      } else {
        console.log(`    No products on page`);
      }
    }
    
    progress.lastBrandIndex = i;
    progress.totalProductsAdded = totalProductsAdded;
    saveProgress(progress);
    
    if ((i + 1) % 50 === 0) {
      console.log(`\n--- Progress: ${i + 1}/${brandsWithNoProducts.rows.length} | +${totalProductsAdded} products | ${brandsFixed} fixed ---\n`);
    }
  }
  
  const finalCount = await db.select({ count: sql<number>`count(*)::int` }).from(tequilas);
  
  console.log('\n=== COMPLETE ===');
  console.log(`Brands fixed: ${brandsFixed}`);
  console.log(`Brands not found: ${brandsNotFound}`);
  console.log(`Products added: ${totalProductsAdded}`);
  console.log(`Total products in DB: ${finalCount[0].count}`);
}

main().catch(console.error);
