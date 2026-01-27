import { db } from '../db';
import { brands, tequilas } from '@shared/schema';
import { eq, isNull, or, sql, and } from 'drizzle-orm';
import * as fs from 'fs';

const DELAY_MS = 25000; // 25 seconds between requests
const PROGRESS_FILE = '/tmp/image_scraper_progress.json';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

interface AgaveBrand {
  name: string;
  slug: string;
  id: string;
}

interface ProductImage {
  name: string;
  imageUrl: string;
}

function normalizeName(name: string): string {
  return name.toLowerCase()
    .replace(/tequila\s*/gi, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

function saveProgress(brandIndex: number, stats: any) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify({ 
    lastBrandIndex: brandIndex, 
    stats,
    timestamp: Date.now() 
  }));
}

function loadProgress(): { lastBrandIndex: number; stats: any } | null {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      const data = JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
      console.log(`Resuming from brand index ${data.lastBrandIndex}...`);
      return data;
    }
  } catch (e) {}
  return null;
}

async function getBrandPageHtml(brandSlug: string): Promise<string | null> {
  try {
    const response = await fetch(`https://www.agavematchmaker.com/brands/${brandSlug}`, {
      headers: { 
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      }
    });
    
    if (!response.ok) {
      console.log(`  HTTP ${response.status} for ${brandSlug}`);
      return null;
    }
    
    return await response.text();
  } catch (error: any) {
    console.log(`  Error fetching ${brandSlug}: ${error.message}`);
    return null;
  }
}

function extractProductImages(html: string): ProductImage[] {
  const products: ProductImage[] = [];
  
  // Pattern 1: product-list__item with img and h2
  // <div class="product-list__item">
  //   <a class='product-list__item-link' href='...'>
  //     <img src='IMAGE_URL' ...>
  //     <h2>PRODUCT_NAME</h2>
  const pattern1 = /<div[^>]*class=['"][^'"]*product-list__item[^'"]*['"][^>]*>[\s\S]*?<img[^>]*src=['"]([^'"]+)['"][^>]*>[\s\S]*?<h2[^>]*>([^<]+)<\/h2>/gi;
  let match;
  
  while ((match = pattern1.exec(html)) !== null) {
    const imageUrl = match[1];
    const name = match[2].trim();
    if (imageUrl && name && !imageUrl.includes('placeholder')) {
      products.push({ name, imageUrl });
    }
  }
  
  // Pattern 2: Product links with preceding images
  // <a class='product-list__item-link' href='/agave_spirits/XXX-product-name'>
  const pattern2 = /<img[^>]*src=['"]([^'"]+)['"][^>]*>[\s\S]{0,200}?<a[^>]*class=['"][^'"]*product-list__item-link[^'"]*['"][^>]*>[\s\S]*?<h2>([^<]+)<\/h2>/gi;
  
  while ((match = pattern2.exec(html)) !== null) {
    const imageUrl = match[1];
    const name = match[2].trim();
    if (imageUrl && name && !imageUrl.includes('placeholder')) {
      const exists = products.some(p => normalizeName(p.name) === normalizeName(name));
      if (!exists) {
        products.push({ name, imageUrl });
      }
    }
  }
  
  // Pattern 3: Simple img followed by product name in heading
  const pattern3 = /<img[^>]*src=['"]([^'"]+agave[^'"]+)['"][^>]*alt=['"]([^'"]+)['"][^>]*>/gi;
  
  while ((match = pattern3.exec(html)) !== null) {
    const imageUrl = match[1];
    const name = match[2].trim();
    if (imageUrl && name && !imageUrl.includes('placeholder') && !imageUrl.includes('logo')) {
      const exists = products.some(p => normalizeName(p.name) === normalizeName(name));
      if (!exists) {
        products.push({ name, imageUrl });
      }
    }
  }
  
  return products;
}

function matchProductName(dbName: string, scrapedProducts: ProductImage[]): ProductImage | null {
  const normalizedDbName = normalizeName(dbName);
  
  // Exact match first
  for (const product of scrapedProducts) {
    if (normalizeName(product.name) === normalizedDbName) {
      return product;
    }
  }
  
  // Fuzzy match - check if one contains the other
  for (const product of scrapedProducts) {
    const normalizedScraped = normalizeName(product.name);
    if (normalizedScraped.includes(normalizedDbName) || normalizedDbName.includes(normalizedScraped)) {
      return product;
    }
  }
  
  // Word overlap match
  const dbWords = normalizedDbName.split(/\s+/).filter(w => w.length > 2);
  for (const product of scrapedProducts) {
    const scrapedWords = normalizeName(product.name).split(/\s+/).filter(w => w.length > 2);
    const overlap = dbWords.filter(w => scrapedWords.some(sw => sw.includes(w) || w.includes(sw)));
    if (overlap.length >= Math.min(2, dbWords.length)) {
      return product;
    }
  }
  
  return null;
}

async function findBrandSlug(brandName: string): Promise<string | null> {
  // Try common slug patterns
  const slugPatterns = [
    brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    brandName.toLowerCase().replace(/tequila\s*/gi, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  ];
  
  // Search the brands page to find the brand
  try {
    const response = await fetch(`https://www.agavematchmaker.com/brands?search=${encodeURIComponent(brandName)}`, {
      headers: { 
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      }
    });
    
    if (!response.ok) return null;
    
    const html = await response.text();
    
    // Find brand link: data-href='/brands/169-3-amigos'
    const brandRegex = /data-href='\/brands\/(\d+-[^']+)'/gi;
    let match;
    
    while ((match = brandRegex.exec(html)) !== null) {
      const slug = match[1];
      // Check if this is our brand by looking at nearby text
      const context = html.slice(match.index, match.index + 300);
      if (context.toLowerCase().includes(normalizeName(brandName))) {
        return slug;
      }
    }
    
    // Try direct slug match
    for (const slug of slugPatterns) {
      if (html.includes(`/brands/${slug}`) || html.includes(`/${slug}'`)) {
        // Extract full slug with ID
        const fullSlugMatch = html.match(new RegExp(`data-href='\/brands\/(\\d+-${slug}[^']*)'`));
        if (fullSlugMatch) {
          return fullSlugMatch[1];
        }
      }
    }
  } catch (error: any) {
    console.log(`  Error searching for brand ${brandName}: ${error.message}`);
  }
  
  return null;
}

async function main() {
  console.log('=== Product Image Verification and Fix Script ===');
  console.log(`Started at: ${new Date().toISOString()}`);
  console.log(`Using ${DELAY_MS / 1000} second delays between requests\n`);
  
  // Load progress if exists
  const savedProgress = loadProgress();
  let startIndex = savedProgress?.lastBrandIndex || 0;
  let stats = savedProgress?.stats || {
    brandsProcessed: 0,
    brandsWithMissingImages: 0,
    imagesFixed: 0,
    imagesFailed: 0,
    productsChecked: 0,
  };
  
  // Step 1: Get all brands with products missing images
  console.log('Step 1: Finding brands with products missing images...\n');
  
  const brandsWithMissingImages = await db
    .select({
      id: brands.id,
      name: brands.name,
      missingCount: sql<number>`(
        SELECT COUNT(*) FROM ${tequilas} 
        WHERE ${tequilas.brandId} = ${brands.id} 
        AND (${tequilas.imageUrl} IS NULL OR ${tequilas.imageUrl} = '' OR ${tequilas.imageUrl} LIKE '%unsplash%' OR ${tequilas.imageUrl} LIKE '%placeholder%')
      )`,
      totalCount: sql<number>`(
        SELECT COUNT(*) FROM ${tequilas} 
        WHERE ${tequilas.brandId} = ${brands.id}
      )`
    })
    .from(brands)
    .orderBy(brands.name);
  
  const brandsNeedingImages = brandsWithMissingImages.filter(b => b.missingCount > 0);
  
  const totalMissing = brandsNeedingImages.reduce((sum, b) => sum + Number(b.missingCount), 0);
  console.log(`Found ${brandsNeedingImages.length} brands with missing product images`);
  console.log(`Total products to check: ${totalMissing}\n`);
  
  if (startIndex > 0) {
    console.log(`Resuming from brand #${startIndex}`);
  }
  
  // Step 2: Process each brand
  console.log('Step 2: Scraping images from AgaveMatchmaker...\n');
  
  for (let i = startIndex; i < brandsNeedingImages.length; i++) {
    const brand = brandsNeedingImages[i];
    stats.brandsProcessed++;
    
    console.log(`\n[${i + 1}/${brandsNeedingImages.length}] ${brand.name} (${brand.missingCount}/${brand.totalCount} missing images)`);
    
    // Find brand on AgaveMatchmaker
    const brandSlug = await findBrandSlug(brand.name);
    
    if (!brandSlug) {
      console.log(`  Brand not found on AgaveMatchmaker`);
      saveProgress(i + 1, stats);
      await delay(DELAY_MS);
      continue;
    }
    
    console.log(`  Found brand slug: ${brandSlug}`);
    stats.brandsWithMissingImages++;
    
    // Fetch brand page
    await delay(DELAY_MS);
    const html = await getBrandPageHtml(brandSlug);
    
    if (!html) {
      console.log(`  Could not fetch brand page`);
      saveProgress(i + 1, stats);
      continue;
    }
    
    // Extract product images
    const scrapedProducts = extractProductImages(html);
    console.log(`  Found ${scrapedProducts.length} products with images on AgaveMatchmaker`);
    
    if (scrapedProducts.length === 0) {
      saveProgress(i + 1, stats);
      continue;
    }
    
    // Get products missing images for this brand
    const missingProducts = await db
      .select({
        id: tequilas.id,
        name: tequilas.name,
        imageUrl: tequilas.imageUrl,
      })
      .from(tequilas)
      .where(
        and(
          eq(tequilas.brandId, brand.id),
          or(
            isNull(tequilas.imageUrl),
            eq(tequilas.imageUrl, ''),
            sql`${tequilas.imageUrl} LIKE '%unsplash%'`,
            sql`${tequilas.imageUrl} LIKE '%placeholder%'`
          )
        )
      );
    
    stats.productsChecked += missingProducts.length;
    
    // Match and update images
    for (const product of missingProducts) {
      const matched = matchProductName(product.name, scrapedProducts);
      
      if (matched) {
        try {
          await db
            .update(tequilas)
            .set({ imageUrl: matched.imageUrl })
            .where(eq(tequilas.id, product.id));
          
          stats.imagesFixed++;
          console.log(`    Fixed: ${product.name} -> ${matched.imageUrl.substring(0, 60)}...`);
        } catch (error: any) {
          stats.imagesFailed++;
          console.log(`    Error updating ${product.name}: ${error.message}`);
        }
      } else {
        stats.imagesFailed++;
        console.log(`    No match found for: ${product.name}`);
      }
    }
    
    // Save progress
    saveProgress(i + 1, stats);
    
    // Progress update every 10 brands
    if ((i + 1) % 10 === 0) {
      console.log(`\n--- Progress Report ---`);
      console.log(`Brands processed: ${stats.brandsProcessed}/${brandsNeedingImages.length}`);
      console.log(`Images fixed: ${stats.imagesFixed}`);
      console.log(`Images failed: ${stats.imagesFailed}`);
      console.log(`------------------------\n`);
    }
  }
  
  // Clear progress file on completion
  if (fs.existsSync(PROGRESS_FILE)) {
    fs.unlinkSync(PROGRESS_FILE);
  }
  
  // Final report
  console.log('\n=== Final Report ===');
  console.log(`Brands processed: ${stats.brandsProcessed}`);
  console.log(`Brands with missing images: ${stats.brandsWithMissingImages}`);
  console.log(`Products checked: ${stats.productsChecked}`);
  console.log(`Images fixed: ${stats.imagesFixed}`);
  console.log(`Images failed: ${stats.imagesFailed}`);
  console.log(`Completed at: ${new Date().toISOString()}`);
  
  // Show remaining missing images count
  const remaining = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(tequilas)
    .where(
      or(
        isNull(tequilas.imageUrl),
        eq(tequilas.imageUrl, ''),
        sql`${tequilas.imageUrl} LIKE '%unsplash%'`,
        sql`${tequilas.imageUrl} LIKE '%placeholder%'`
      )
    );
  
  console.log(`Remaining products missing images: ${remaining[0].count}`);
}

main().catch(console.error);
