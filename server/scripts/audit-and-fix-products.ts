import * as cheerio from 'cheerio';
import { db } from '../db';
import { brands, tequilas } from '../../shared/schema';
import { eq, sql, and } from 'drizzle-orm';
import * as fs from 'fs';

const DELAY_BETWEEN_PAGES = 3000;
const DELAY_BETWEEN_BRANDS = 2500;
const DELAY_AFTER_429 = 20000;
const MAX_RETRIES = 5;
const PROGRESS_FILE = '/tmp/product_audit_progress.json';
const BRANDS_MAP_FILE = '/tmp/agave_brands_map.json';

interface AgaveBrand {
  id: string;
  name: string;
  slug: string;
  region?: string;
}

interface AuditProgress {
  lastBrandIndex: number;
  totalBrandsAudited: number;
  totalProductsAdded: number;
  phase: 'collecting' | 'auditing';
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function loadProgress(): AuditProgress {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
    }
  } catch (e) {}
  return { 
    lastBrandIndex: -1, 
    totalBrandsAudited: 0, 
    totalProductsAdded: 0,
    phase: 'collecting'
  };
}

function saveProgress(progress: AuditProgress) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2));
}

function loadBrandsMap(): Map<string, AgaveBrand> | null {
  try {
    if (fs.existsSync(BRANDS_MAP_FILE)) {
      const data = JSON.parse(fs.readFileSync(BRANDS_MAP_FILE, 'utf-8'));
      return new Map(Object.entries(data));
    }
  } catch (e) {}
  return null;
}

function saveBrandsMap(map: Map<string, AgaveBrand>) {
  const obj = Object.fromEntries(map);
  fs.writeFileSync(BRANDS_MAP_FILE, JSON.stringify(obj, null, 2));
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
        console.log(`    Rate limited (429). Waiting ${waitTime/1000}s before retry ${retryCount + 1}/${MAX_RETRIES}...`);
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
  if (nameLower.includes('extra añejo') || nameLower.includes('extra anejo')) return 'Extra Añejo';
  if (nameLower.includes('añejo') || nameLower.includes('anejo')) return 'Añejo';
  if (nameLower.includes('reposado')) return 'Reposado';
  if (nameLower.includes('cristalino')) return 'Cristalino';
  if (nameLower.includes('joven')) return 'Joven';
  if (nameLower.includes('blanco') || nameLower.includes('silver') || nameLower.includes('plata') || nameLower.includes('platinum')) return 'Blanco';
  if (nameLower.includes('gold') || nameLower.includes('oro')) return 'Gold';
  return 'Blanco';
}

function normalizeForMatch(name: string): string {
  return name.toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/tequila/g, '');
}

async function collectAllAgaveBrands(): Promise<Map<string, AgaveBrand>> {
  console.log('\n=== Phase 1: Collecting AgaveMatchmaker Brand URLs ===\n');
  
  const brandsMap = new Map<string, AgaveBrand>();
  let page = 1;
  let hasMore = true;
  
  while (hasMore) {
    const url = `https://www.agavematchmaker.com/brands?page=${page}`;
    console.log(`Fetching page ${page}...`);
    
    await delay(DELAY_BETWEEN_PAGES);
    const html = await fetchWithRetry(url);
    
    if (!html) {
      console.log(`Failed to fetch page ${page}`);
      break;
    }
    
    const $ = cheerio.load(html);
    let foundOnPage = 0;
    
    $('a[href^="/brands/"]').each((_, el) => {
      const href = $(el).attr('href') || '';
      const name = $(el).text().trim();
      
      if (href && name && name.length > 1 && !href.includes('?') && href.match(/\/brands\/\d+/)) {
        const idMatch = href.match(/\/brands\/(\d+)/);
        if (idMatch) {
          const key = normalizeForMatch(name);
          brandsMap.set(key, {
            id: idMatch[1],
            name: name,
            slug: href
          });
          foundOnPage++;
        }
      }
    });
    
    console.log(`  Found ${foundOnPage} brands on page ${page} (Total: ${brandsMap.size})`);
    
    // Check if there's a next page
    const hasNextPage = $('a[href*="page="]:contains("Next"), a.next-page, .pagination a:last-child').length > 0;
    const noResults = $('body').text().includes('No brands found') || foundOnPage === 0;
    
    if (noResults || page > 200) {
      hasMore = false;
    } else {
      page++;
    }
  }
  
  console.log(`\nCollected ${brandsMap.size} brand URLs from AgaveMatchmaker`);
  saveBrandsMap(brandsMap);
  
  return brandsMap;
}

async function scrapeBrandProducts(slug: string, brandName: string): Promise<{name: string, type: string}[]> {
  const url = `https://www.agavematchmaker.com${slug}`;
  const html = await fetchWithRetry(url);
  
  if (!html) {
    return [];
  }
  
  const $ = cheerio.load(html);
  const products: {name: string, type: string}[] = [];
  const seenNames = new Set<string>();
  
  // Find product links
  $('a[href*="/tequilas/"]').each((_, el) => {
    let productName = $(el).text().trim();
    if (productName && productName.length > 2 && !productName.includes('View All')) {
      // Clean up product name
      productName = productName.replace(/\s+/g, ' ').trim();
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
  console.log('=== Product Audit and Fix Script ===');
  console.log(`Started at: ${new Date().toISOString()}`);
  console.log(`Delays: ${DELAY_BETWEEN_PAGES/1000}s pages, ${DELAY_BETWEEN_BRANDS/1000}s brands\n`);

  let progress = loadProgress();
  let brandsMap = loadBrandsMap();
  
  // Phase 1: Collect all brand URLs from AgaveMatchmaker if not already done
  if (!brandsMap || brandsMap.size === 0) {
    brandsMap = await collectAllAgaveBrands();
    progress.phase = 'auditing';
    progress.lastBrandIndex = -1;
    saveProgress(progress);
  } else {
    console.log(`Loaded ${brandsMap.size} brand URLs from cache`);
  }
  
  // Phase 2: Find brands with 0 products and fix them
  console.log('\n=== Phase 2: Auditing Brands with 0 Products ===\n');
  
  // Get all brands with 0 products
  const brandsWithNoProducts = await db.execute(sql`
    SELECT b.id, b.name, b.nom, b.region, b.status
    FROM brands b
    LEFT JOIN tequilas t ON t.brand_id = b.id
    WHERE b.status = 'In Production'
    GROUP BY b.id, b.name, b.nom, b.region, b.status
    HAVING COUNT(t.id) = 0
    ORDER BY b.id
  `);
  
  console.log(`Found ${brandsWithNoProducts.rows.length} brands with 0 products\n`);
  
  let totalProductsAdded = progress.totalProductsAdded;
  let brandsFixed = 0;
  let brandsNotFound = 0;
  
  for (let i = 0; i < brandsWithNoProducts.rows.length; i++) {
    if (i <= progress.lastBrandIndex) continue;
    
    const brand = brandsWithNoProducts.rows[i] as any;
    const normalizedName = normalizeForMatch(brand.name);
    
    // Find matching AgaveMatchmaker brand
    let agaveBrand = brandsMap.get(normalizedName);
    
    // Try alternative matches
    if (!agaveBrand) {
      for (const [key, value] of brandsMap.entries()) {
        if (key.includes(normalizedName) || normalizedName.includes(key)) {
          agaveBrand = value;
          break;
        }
      }
    }
    
    console.log(`[${i + 1}/${brandsWithNoProducts.rows.length}] ${brand.name}`);
    
    if (!agaveBrand) {
      console.log(`    Not found on AgaveMatchmaker`);
      brandsNotFound++;
    } else {
      console.log(`    -> ${agaveBrand.slug}`);
      
      await delay(DELAY_BETWEEN_BRANDS);
      const products = await scrapeBrandProducts(agaveBrand.slug, brand.name);
      
      if (products.length > 0) {
        console.log(`    Found ${products.length} products`);
        
        for (const product of products) {
          try {
            // Check if product already exists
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
        console.log(`    No products found`);
      }
    }
    
    // Save progress
    progress.lastBrandIndex = i;
    progress.totalBrandsAudited = i + 1;
    progress.totalProductsAdded = totalProductsAdded;
    saveProgress(progress);
    
    // Progress update every 100 brands
    if ((i + 1) % 100 === 0) {
      console.log(`\n--- Progress: ${i + 1}/${brandsWithNoProducts.rows.length} | +${totalProductsAdded} products ---\n`);
    }
  }
  
  // Final stats
  const finalTequilaCount = await db.select({ count: sql<number>`count(*)::int` }).from(tequilas);
  
  console.log('\n=== AUDIT COMPLETE ===');
  console.log(`Brands audited: ${brandsWithNoProducts.rows.length}`);
  console.log(`Brands fixed: ${brandsFixed}`);
  console.log(`Brands not found on AgaveMatchmaker: ${brandsNotFound}`);
  console.log(`Products added: ${totalProductsAdded}`);
  console.log(`Total products in DB: ${finalTequilaCount[0].count}`);
  console.log(`\nFinished at: ${new Date().toISOString()}`);
}

main().catch(console.error);
