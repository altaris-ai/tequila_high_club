import { db } from '../db';
import { brands, tequilas } from '../../shared/schema';
import { eq, sql, and } from 'drizzle-orm';
import * as fs from 'fs';

const PROGRESS_FILE = '/tmp/rescrape_progress.json';
const BRANDS_CACHE_FILE = '/tmp/rescrape_brands_cache.json';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

interface ScrapedBrand {
  id: string;
  name: string;
  slug: string;
  url: string;
}

interface Progress {
  lastBrandIndex: number;
  totalProductsAdded: number;
  phase: 'collecting' | 'scraping';
  collectionPage: number;
}

function saveProgress(progress: Progress) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2));
}

function loadProgress(): Progress {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
    }
  } catch (e) {}
  return { lastBrandIndex: -1, totalProductsAdded: 0, phase: 'collecting', collectionPage: 1 };
}

function saveBrandsCache(brands: ScrapedBrand[]) {
  fs.writeFileSync(BRANDS_CACHE_FILE, JSON.stringify(brands, null, 2));
}

function loadBrandsCache(): ScrapedBrand[] | null {
  try {
    if (fs.existsSync(BRANDS_CACHE_FILE)) {
      const data = JSON.parse(fs.readFileSync(BRANDS_CACHE_FILE, 'utf-8'));
      if (Array.isArray(data) && data.length > 100) {
        return data;
      }
    }
  } catch (e) {}
  return null;
}

async function fetchWithRetry(url: string, maxRetries: number = 5): Promise<string | null> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
        }
      });
      
      if (response.status === 429) {
        const waitTime = Math.pow(2, attempt) * 10000;
        console.log(`    Rate limited (429). Waiting ${waitTime/1000}s before retry ${attempt}/${maxRetries}...`);
        await delay(waitTime);
        continue;
      }
      
      if (!response.ok) {
        if (attempt < maxRetries) {
          await delay(5000 * attempt);
          continue;
        }
        return null;
      }
      
      return await response.text();
    } catch (error: any) {
      if (attempt < maxRetries) {
        await delay(5000 * attempt);
        continue;
      }
      return null;
    }
  }
  return null;
}

async function getAllBrandUrls(startPage: number): Promise<ScrapedBrand[]> {
  const cached = loadBrandsCache();
  if (cached && cached.length > 2000) {
    console.log(`Loaded ${cached.length} brands from cache`);
    return cached;
  }
  
  const allBrands: ScrapedBrand[] = cached || [];
  let page = startPage;
  let consecutiveEmptyPages = 0;
  
  console.log('Fetching all brand URLs from AgaveMatchmaker...');
  
  while (consecutiveEmptyPages < 5 && page <= 200) {
    console.log(`  Page ${page}...`);
    
    const html = await fetchWithRetry(`https://www.agavematchmaker.com/brands?page=${page}`);
    
    if (!html) {
      console.log(`  Failed to fetch page ${page}`);
      consecutiveEmptyPages++;
      page++;
      await delay(30000);
      continue;
    }
    
    // Try multiple patterns to find brand links
    let foundOnPage = 0;
    
    // Pattern 1: data-href attribute
    const dataHrefRegex = /data-href='\/brands\/(\d+)-([^']+)'/g;
    let match;
    while ((match = dataHrefRegex.exec(html)) !== null) {
      const brandId = match[1];
      const slug = match[2];
      const rowHtml = html.slice(match.index, match.index + 1000);
      const nameMatch = rowHtml.match(/<td[^>]*>([^<]+)<\/td>/);
      const name = nameMatch ? nameMatch[1].trim() : slug.replace(/-/g, ' ');
      
      if (!allBrands.some(b => b.id === brandId)) {
        allBrands.push({ id: brandId, name, slug, url: `/brands/${brandId}-${slug}` });
        foundOnPage++;
      }
    }
    
    // Pattern 2: href attribute in anchor tags
    const hrefRegex = /href=['"]\/brands\/(\d+)-([^'"]+)['"]/g;
    while ((match = hrefRegex.exec(html)) !== null) {
      const brandId = match[1];
      const slug = match[2];
      
      if (!allBrands.some(b => b.id === brandId)) {
        const name = slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        allBrands.push({ id: brandId, name, slug, url: `/brands/${brandId}-${slug}` });
        foundOnPage++;
      }
    }
    
    console.log(`    Found ${foundOnPage} new brands (Total: ${allBrands.length})`);
    
    if (foundOnPage === 0) {
      consecutiveEmptyPages++;
    } else {
      consecutiveEmptyPages = 0;
    }
    
    // Save cache periodically
    if (page % 10 === 0) {
      saveBrandsCache(allBrands);
      const progress = loadProgress();
      progress.collectionPage = page + 1;
      saveProgress(progress);
    }
    
    page++;
    await delay(3000);
  }
  
  console.log(`Total brands found: ${allBrands.length}`);
  saveBrandsCache(allBrands);
  
  return allBrands;
}

interface ScrapedProduct {
  name: string;
  type: string;
}

async function scrapeProductsFromBrandPage(brandUrl: string): Promise<ScrapedProduct[]> {
  const html = await fetchWithRetry(`https://www.agavematchmaker.com${brandUrl}`);
  
  if (!html) return [];
  
  const products: ScrapedProduct[] = [];
  const seenNames = new Set<string>();
  
  // Pattern 1: product-list__item-link with h2
  const productRegex = /<a[^>]*class=['"]product-list__item-link[^'"]*['"][^>]*href=['"]([^'"]+)['"][^>]*>[\s\S]*?<h2[^>]*>([^<]+)<\/h2>/g;
  let match;
  
  while ((match = productRegex.exec(html)) !== null) {
    const name = match[2].trim()
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&#39;/g, "'")
      .replace(/&apos;/g, "'");
    
    if (name && name.length > 2 && !seenNames.has(name.toLowerCase())) {
      seenNames.add(name.toLowerCase());
      
      let type = 'Blanco';
      const nameLower = name.toLowerCase();
      if (nameLower.includes('extra añejo') || nameLower.includes('extra anejo')) {
        type = 'Extra Añejo';
      } else if (nameLower.includes('añejo') || nameLower.includes('anejo')) {
        type = 'Añejo';
      } else if (nameLower.includes('reposado')) {
        type = 'Reposado';
      } else if (nameLower.includes('cristalino')) {
        type = 'Cristalino';
      } else if (nameLower.includes('joven')) {
        type = 'Joven';
      } else if (nameLower.includes('gold') || nameLower.includes('oro')) {
        type = 'Gold';
      } else if (nameLower.includes('blanco') || nameLower.includes('silver') || nameLower.includes('plata')) {
        type = 'Blanco';
      }
      
      products.push({ name, type });
    }
  }
  
  // Pattern 2: Look for h2 tags within product-list
  const h2Regex = /<li[^>]*class=['"][^'"]*product-list__item[^'"]*['"][^>]*>[\s\S]*?<h2[^>]*>([^<]+)<\/h2>/g;
  while ((match = h2Regex.exec(html)) !== null) {
    const name = match[1].trim()
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&#39;/g, "'");
    
    if (name && name.length > 2 && !seenNames.has(name.toLowerCase())) {
      if (!name.includes('See how') && !name.includes('personalized')) {
        seenNames.add(name.toLowerCase());
        
        let type = 'Blanco';
        const nameLower = name.toLowerCase();
        if (nameLower.includes('extra añejo') || nameLower.includes('extra anejo')) type = 'Extra Añejo';
        else if (nameLower.includes('añejo') || nameLower.includes('anejo')) type = 'Añejo';
        else if (nameLower.includes('reposado')) type = 'Reposado';
        else if (nameLower.includes('cristalino')) type = 'Cristalino';
        else if (nameLower.includes('joven')) type = 'Joven';
        
        products.push({ name, type });
      }
    }
  }
  
  return products;
}

function normalizeForMatch(name: string): string {
  return name.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/tequila/g, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

async function main() {
  console.log('=== Rescrape Missing Products Script ===');
  console.log(`Started at: ${new Date().toISOString()}\n`);
  
  let progress = loadProgress();
  
  // Phase 1: Collect brand URLs
  let agaveBrands: ScrapedBrand[];
  if (progress.phase === 'collecting') {
    agaveBrands = await getAllBrandUrls(progress.collectionPage);
    progress.phase = 'scraping';
    progress.lastBrandIndex = -1;
    saveProgress(progress);
  } else {
    agaveBrands = loadBrandsCache() || [];
    console.log(`Loaded ${agaveBrands.length} brands from cache`);
  }
  
  if (agaveBrands.length === 0) {
    console.log('No brands found. Exiting.');
    return;
  }
  
  // Create a map for quick lookup
  const agaveBrandMap = new Map<string, ScrapedBrand>();
  for (const brand of agaveBrands) {
    const key = normalizeForMatch(brand.name);
    agaveBrandMap.set(key, brand);
  }
  
  // Phase 2: Get brands with 0 products and fix them
  console.log('\n=== Phase 2: Fixing Brands with 0 Products ===\n');
  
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
    const normalizedName = normalizeForMatch(brand.name);
    
    console.log(`[${i + 1}/${brandsWithNoProducts.rows.length}] ${brand.name}`);
    
    // Find matching AgaveMatchmaker brand
    let agaveBrand = agaveBrandMap.get(normalizedName);
    
    // Try partial matching
    if (!agaveBrand) {
      for (const [key, value] of agaveBrandMap.entries()) {
        if (key.includes(normalizedName) || normalizedName.includes(key)) {
          agaveBrand = value;
          break;
        }
      }
    }
    
    if (!agaveBrand) {
      console.log(`    Not found on AgaveMatchmaker`);
      brandsNotFound++;
    } else {
      console.log(`    -> ${agaveBrand.url}`);
      
      await delay(2500);
      const products = await scrapeProductsFromBrandPage(agaveBrand.url);
      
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
        console.log(`    No products found`);
      }
    }
    
    progress.lastBrandIndex = i;
    progress.totalProductsAdded = totalProductsAdded;
    saveProgress(progress);
    
    if ((i + 1) % 100 === 0) {
      console.log(`\n--- Progress: ${i + 1}/${brandsWithNoProducts.rows.length} | +${totalProductsAdded} products | ${brandsFixed} fixed ---\n`);
    }
  }
  
  // Final stats
  const finalCount = await db.select({ count: sql<number>`count(*)::int` }).from(tequilas);
  
  console.log('\n=== COMPLETE ===');
  console.log(`Brands processed: ${brandsWithNoProducts.rows.length}`);
  console.log(`Brands fixed: ${brandsFixed}`);
  console.log(`Brands not found: ${brandsNotFound}`);
  console.log(`Products added: ${totalProductsAdded}`);
  console.log(`Total products in DB: ${finalCount[0].count}`);
  console.log(`Finished at: ${new Date().toISOString()}`);
}

main().catch(console.error);
