import { db } from '../db';
import { brands, tequilas } from '@shared/schema';
import { eq, lt, sql, and, like, ilike } from 'drizzle-orm';
import * as fs from 'fs';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

interface AgaveBrand {
  name: string;
  url: string;
}

interface ProductData {
  name: string;
  type: string;
  imageUrl?: string;
}

// Scrape all brand URLs from AgaveMatchmaker
async function getBrandUrls(): Promise<AgaveBrand[]> {
  const allBrands: AgaveBrand[] = [];
  let page = 1;
  
  while (true) {
    console.log(`Fetching brands page ${page}...`);
    try {
      const response = await fetch(`https://www.agavematchmaker.com/brands?page=${page}`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
      });
      
      if (!response.ok) break;
      
      const html = await response.text();
      
      // Parse brand rows: <tr class='premium-row clickable-row' data-href='/brands/169-3-amigos'>
      const brandRegex = /data-href='\/brands\/(\d+)-([^']+)'/g;
      let match;
      let foundOnPage = 0;
      
      while ((match = brandRegex.exec(html)) !== null) {
        const brandId = match[1];
        const slug = match[2];
        // Extract brand name from following cells
        const nameMatch = html.slice(match.index, match.index + 500).match(/<td>([^<]+)<\/td>/);
        const name = nameMatch ? nameMatch[1].trim() : slug.replace(/-/g, ' ');
        
        allBrands.push({
          name,
          url: `/brands/${brandId}-${slug}`
        });
        foundOnPage++;
      }
      
      console.log(`  Found ${foundOnPage} brands on page ${page}`);
      
      if (foundOnPage === 0 || !html.includes(`page=${page + 1}`)) {
        break;
      }
      
      page++;
      await delay(1000);
    } catch (error: any) {
      console.log(`Error fetching page ${page}: ${error.message}`);
      break;
    }
  }
  
  return allBrands;
}

// Scrape products from a brand page
async function scrapeProductsFromBrandPage(brandUrl: string): Promise<ProductData[]> {
  try {
    const response = await fetch(`https://www.agavematchmaker.com${brandUrl}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    
    if (!response.ok) return [];
    
    const html = await response.text();
    const products: ProductData[] = [];
    
    // Parse product list items
    // <a class='product-list__item-link' href='/agave_spirits/2372-arette-blanco'>
    // <h2>Arette Blanco</h2>
    const productRegex = /<a class='product-list__item-link[^']*' href='\/agave_spirits\/[^']+'>[\s\S]*?<h2>([^<]+)<\/h2>/g;
    let match;
    
    while ((match = productRegex.exec(html)) !== null) {
      const name = match[1].trim();
      // Determine type from name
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
      
      // Get image URL if available
      const imgMatch = html.slice(Math.max(0, match.index - 200), match.index).match(/src='([^']+)'/);
      
      products.push({
        name,
        type,
        imageUrl: imgMatch ? imgMatch[1] : undefined
      });
    }
    
    return products;
  } catch (error: any) {
    console.log(`  Error scraping ${brandUrl}: ${error.message}`);
    return [];
  }
}

// Fuzzy match brand names
function normalizeName(name: string): string {
  return name.toLowerCase()
    .replace(/tequila\s*/gi, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

const PROGRESS_FILE = '/tmp/scraper_progress.json';

function saveProgress(index: number) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify({ lastIndex: index, timestamp: Date.now() }));
}

function loadProgress(): number {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      const data = JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
      console.log(`Resuming from index ${data.lastIndex}...`);
      return data.lastIndex;
    }
  } catch (e) {}
  return 0;
}

async function main() {
  const startIndex = loadProgress();
  console.log('=== Brand Page Scraper (Full Verification Mode) ===');
  console.log(`Started at: ${new Date().toISOString()}`);
  if (startIndex > 0) console.log(`Resuming from brand #${startIndex}`);
  
  // Get all brand URLs from AgaveMatchmaker
  console.log('\nStep 1: Fetching brand URLs from AgaveMatchmaker...');
  const agaveBrands = await getBrandUrls();
  console.log(`Found ${agaveBrands.length} brands on AgaveMatchmaker`);
  
  // Get ALL our brands to do a full verification
  const ourBrands = await db
    .select({
      id: brands.id,
      name: brands.name,
      productCount: sql<number>`(SELECT COUNT(*) FROM ${tequilas} WHERE ${tequilas.brandId} = ${brands.id})`
    })
    .from(brands)
    .orderBy(brands.name);
  
  console.log(`\nStep 2: Found ${ourBrands.length} total brands to verify (full scan mode)`);
  
  // Create lookup map for agave brands
  const agaveMap = new Map<string, AgaveBrand>();
  for (const ab of agaveBrands) {
    agaveMap.set(normalizeName(ab.name), ab);
  }
  
  let totalAdded = 0;
  let brandsMatched = 0;
  let brandsProcessed = startIndex;
  
  console.log('\nStep 3: Scraping products for matching brands...\n');
  
  for (let i = startIndex; i < ourBrands.length; i++) {
    const brand = ourBrands[i];
    brandsProcessed++;
    const normalizedName = normalizeName(brand.name);
    const agaveBrand = agaveMap.get(normalizedName);
    
    if (agaveBrand) {
      brandsMatched++;
      console.log(`[${i + 1}/${ourBrands.length}] ${brand.name} -> ${agaveBrand.url}`);
      
      const products = await scrapeProductsFromBrandPage(agaveBrand.url);
      
      if (products.length > 0) {
        console.log(`  Found ${products.length} products`);
        
        for (const product of products) {
          try {
            // Check if product already exists
            const existing = await db
              .select({ id: tequilas.id })
              .from(tequilas)
              .where(eq(tequilas.name, product.name))
              .limit(1);
            
            if (existing.length === 0) {
              await db.insert(tequilas).values({
                name: product.name,
                brand: brand.name,
                brandId: brand.id,
                type: product.type,
                category: 'Tequila',
                description: `${product.name} from ${brand.name}`,
                imageUrl: product.imageUrl || null,
                rating: 0
              });
              totalAdded++;
              console.log(`    Added: ${product.name}`);
            }
          } catch (error: any) {
            console.log(`    Error adding ${product.name}: ${error.message}`);
          }
        }
      }
      
      await delay(1500); // Rate limit
    }
    
    // Save progress after each brand
    saveProgress(i + 1);
    
    // Progress update every 100 brands
    if ((i + 1) % 100 === 0) {
      const currentCount = await db.select({ count: sql<number>`COUNT(*)` }).from(tequilas);
      console.log(`\n--- Progress: ${i + 1}/${ourBrands.length} brands, ${brandsMatched} matched, ${currentCount[0].count} total products ---\n`);
    }
  }
  
  // Clear progress file on completion
  if (fs.existsSync(PROGRESS_FILE)) {
    fs.unlinkSync(PROGRESS_FILE);
  }
  
  const finalCount = await db.select({ count: sql<number>`COUNT(*)` }).from(tequilas);
  console.log(`\n=== Scraping Complete ===`);
  console.log(`Brands processed: ${brandsProcessed}`);
  console.log(`Brands matched: ${brandsMatched}`);
  console.log(`Total products added: ${totalAdded}`);
  console.log(`Total products in database: ${finalCount[0].count}`);
  console.log(`Finished at: ${new Date().toISOString()}`);
}

main().catch(console.error);
