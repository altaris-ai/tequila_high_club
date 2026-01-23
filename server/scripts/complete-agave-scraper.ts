import { db } from '../db';
import { brands, tequilas, distilleries } from '@shared/schema';
import { eq, sql } from 'drizzle-orm';
import * as fs from 'fs';

const PROGRESS_FILE = '/tmp/agave_scraper_progress.json';
const BRANDS_CACHE_FILE = '/tmp/agave_brands_cache.json';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

interface ScrapedBrand {
  id: string;
  name: string;
  slug: string;
  url: string;
  nomId?: string;
}

interface ScrapedProduct {
  name: string;
  type: string;
  url: string;
  imageUrl?: string;
}

interface Progress {
  lastBrandIndex: number;
  totalBrandsScraped: number;
  totalProductsAdded: number;
  timestamp: number;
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
  return { lastBrandIndex: 0, totalBrandsScraped: 0, totalProductsAdded: 0, timestamp: Date.now() };
}

function saveBrandsCache(brands: ScrapedBrand[]) {
  fs.writeFileSync(BRANDS_CACHE_FILE, JSON.stringify(brands, null, 2));
}

function loadBrandsCache(): ScrapedBrand[] | null {
  try {
    if (fs.existsSync(BRANDS_CACHE_FILE)) {
      const data = JSON.parse(fs.readFileSync(BRANDS_CACHE_FILE, 'utf-8'));
      if (Array.isArray(data) && data.length > 0) {
        console.log(`Loaded ${data.length} brands from cache`);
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
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Connection': 'keep-alive',
        }
      });
      
      if (response.status === 429) {
        const waitTime = Math.pow(2, attempt) * 10000;
        console.log(`    Rate limited (429). Waiting ${waitTime/1000}s before retry ${attempt}/${maxRetries}...`);
        await delay(waitTime);
        continue;
      }
      
      if (!response.ok) {
        console.log(`    HTTP ${response.status} for ${url}`);
        if (attempt < maxRetries) {
          await delay(5000 * attempt);
          continue;
        }
        return null;
      }
      
      return await response.text();
    } catch (error: any) {
      console.log(`    Fetch error (attempt ${attempt}): ${error.message}`);
      if (attempt < maxRetries) {
        await delay(5000 * attempt);
        continue;
      }
      return null;
    }
  }
  return null;
}

async function getAllBrandUrls(): Promise<ScrapedBrand[]> {
  const cached = loadBrandsCache();
  if (cached) {
    return cached;
  }
  
  const allBrands: ScrapedBrand[] = [];
  let page = 1;
  let consecutiveEmptyPages = 0;
  
  console.log('Fetching all brand URLs from AgaveMatchmaker...');
  
  while (consecutiveEmptyPages < 3) {
    console.log(`  Fetching page ${page}...`);
    
    const html = await fetchWithRetry(`https://www.agavematchmaker.com/brands?page=${page}`);
    
    if (!html) {
      console.log(`  Failed to fetch page ${page}, waiting 30s...`);
      await delay(30000);
      consecutiveEmptyPages++;
      continue;
    }
    
    const brandRegex = /data-href='\/brands\/(\d+)-([^']+)'/g;
    let match;
    let foundOnPage = 0;
    
    while ((match = brandRegex.exec(html)) !== null) {
      const brandId = match[1];
      const slug = match[2];
      
      const rowHtml = html.slice(match.index, match.index + 800);
      const nameMatch = rowHtml.match(/<td[^>]*>([^<]+)<\/td>/);
      const name = nameMatch ? nameMatch[1].trim() : slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
      
      allBrands.push({
        id: brandId,
        name,
        slug,
        url: `/brands/${brandId}-${slug}`
      });
      foundOnPage++;
    }
    
    console.log(`    Found ${foundOnPage} brands on page ${page}`);
    
    if (foundOnPage === 0) {
      consecutiveEmptyPages++;
    } else {
      consecutiveEmptyPages = 0;
    }
    
    if (!html.includes(`page=${page + 1}`) && foundOnPage === 0) {
      break;
    }
    
    page++;
    await delay(3000);
  }
  
  console.log(`Total brands found: ${allBrands.length}`);
  
  if (allBrands.length > 100) {
    saveBrandsCache(allBrands);
  }
  
  return allBrands;
}

async function scrapeProductsFromBrandPage(brandUrl: string): Promise<ScrapedProduct[]> {
  const html = await fetchWithRetry(`https://www.agavematchmaker.com${brandUrl}`);
  
  if (!html) return [];
  
  const products: ScrapedProduct[] = [];
  
  const productRegex = /<a[^>]*class='product-list__item-link[^']*'[^>]*href='(\/agave_spirits\/[^']+)'[^>]*>[\s\S]*?<h2[^>]*>([^<]+)<\/h2>/g;
  let match;
  
  while ((match = productRegex.exec(html)) !== null) {
    const productUrl = match[1];
    const name = match[2].trim().replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'");
    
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
    } else if (nameLower.includes('rosa') || nameLower.includes('pink')) {
      type = 'Rosa';
    }
    
    const imgSection = html.slice(Math.max(0, match.index - 300), match.index);
    const imgMatch = imgSection.match(/src='([^']+(?:cloudinary|agave)[^']+)'/);
    
    products.push({
      name,
      type,
      url: productUrl,
      imageUrl: imgMatch ? imgMatch[1] : undefined
    });
  }
  
  return products;
}

async function ensureBrandExists(scrapedBrand: ScrapedBrand): Promise<number> {
  const normalizedName = scrapedBrand.name.toLowerCase().trim();
  
  const existing = await db
    .select({ id: brands.id, name: brands.name })
    .from(brands)
    .where(sql`LOWER(TRIM(${brands.name})) = ${normalizedName}`)
    .limit(1);
  
  if (existing.length > 0) {
    return existing[0].id;
  }
  
  const result = await db.insert(brands).values({
    name: scrapedBrand.name,
    region: 'Jalisco',
    nom: 'Unknown',
    status: 'In Production',
    description: `${scrapedBrand.name} - Tequila brand from Mexico`,
    imageUrl: null
  }).returning({ id: brands.id });
  
  console.log(`    Created new brand: ${scrapedBrand.name}`);
  return result[0].id;
}

async function addProductIfNotExists(product: ScrapedProduct, brandId: number, brandName: string): Promise<boolean> {
  const normalizedName = product.name.toLowerCase().trim();
  
  const existing = await db
    .select({ id: tequilas.id })
    .from(tequilas)
    .where(sql`LOWER(TRIM(${tequilas.name})) = ${normalizedName}`)
    .limit(1);
  
  if (existing.length > 0) {
    return false;
  }
  
  await db.insert(tequilas).values({
    name: product.name,
    brand: brandName,
    brandId: brandId,
    type: product.type,
    category: 'Tequila',
    description: `${product.name} from ${brandName}`,
    imageUrl: product.imageUrl || null,
    rating: 0
  });
  
  return true;
}

async function main() {
  console.log('=== Complete AgaveMatchmaker Scraper ===');
  console.log(`Started at: ${new Date().toISOString()}`);
  console.log('Configuration: 3s delay between pages, 2s between brands, 5 retries with exponential backoff\n');
  
  const progress = loadProgress();
  
  if (progress.lastBrandIndex > 0) {
    console.log(`Resuming from brand #${progress.lastBrandIndex}`);
    console.log(`Previous session: ${progress.totalBrandsScraped} brands scraped, ${progress.totalProductsAdded} products added\n`);
  }
  
  const allBrands = await getAllBrandUrls();
  
  if (allBrands.length === 0) {
    console.log('ERROR: Could not fetch any brands. Website may be blocking requests.');
    console.log('Try again in a few hours.');
    return;
  }
  
  console.log(`\nProcessing ${allBrands.length} brands (starting from #${progress.lastBrandIndex})...\n`);
  
  let totalProductsAdded = progress.totalProductsAdded;
  let brandsWithProducts = 0;
  
  for (let i = progress.lastBrandIndex; i < allBrands.length; i++) {
    const brand = allBrands[i];
    
    console.log(`[${i + 1}/${allBrands.length}] ${brand.name} -> ${brand.url}`);
    
    const brandId = await ensureBrandExists(brand);
    
    const products = await scrapeProductsFromBrandPage(brand.url);
    
    if (products.length > 0) {
      console.log(`    Found ${products.length} products`);
      brandsWithProducts++;
      
      for (const product of products) {
        try {
          const added = await addProductIfNotExists(product, brandId, brand.name);
          if (added) {
            totalProductsAdded++;
            console.log(`      + ${product.name}`);
          }
        } catch (error: any) {
          console.log(`      Error adding ${product.name}: ${error.message}`);
        }
      }
    }
    
    saveProgress({
      lastBrandIndex: i + 1,
      totalBrandsScraped: i + 1,
      totalProductsAdded,
      timestamp: Date.now()
    });
    
    if ((i + 1) % 50 === 0) {
      const dbCount = await db.select({ count: sql<number>`COUNT(*)` }).from(tequilas);
      console.log(`\n--- Progress: ${i + 1}/${allBrands.length} brands | ${brandsWithProducts} with products | ${dbCount[0].count} total in DB ---\n`);
    }
    
    await delay(2000);
  }
  
  if (fs.existsSync(PROGRESS_FILE)) fs.unlinkSync(PROGRESS_FILE);
  if (fs.existsSync(BRANDS_CACHE_FILE)) fs.unlinkSync(BRANDS_CACHE_FILE);
  
  const finalCounts = await db.select({
    products: sql<number>`(SELECT COUNT(*) FROM tequilas)`,
    brands: sql<number>`(SELECT COUNT(*) FROM brands)`,
    brandsWithProducts: sql<number>`(SELECT COUNT(DISTINCT brand_id) FROM tequilas WHERE brand_id IS NOT NULL)`
  }).from(sql`(SELECT 1) as dummy`);
  
  console.log('\n=== SCRAPING COMPLETE ===');
  console.log(`Total brands processed: ${allBrands.length}`);
  console.log(`Brands with products: ${brandsWithProducts}`);
  console.log(`New products added this session: ${totalProductsAdded}`);
  console.log(`\nDatabase totals:`);
  console.log(`  - Total products: ${finalCounts[0].products}`);
  console.log(`  - Total brands: ${finalCounts[0].brands}`);
  console.log(`  - Brands with products: ${finalCounts[0].brandsWithProducts}`);
  console.log(`\nFinished at: ${new Date().toISOString()}`);
}

main().catch(console.error);
