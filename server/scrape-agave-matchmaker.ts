import puppeteer from 'puppeteer';
import { db } from "./db";
import { brands } from "@shared/schema";
import { eq, sql, notLike, and, or, like } from "drizzle-orm";
import * as fs from 'fs';
import * as path from 'path';

interface ScrapedBrand {
  name: string;
  region: string;
  nom: string;
  status: string;
  imageUrl: string;
}

const CACHE_FILE = '/tmp/scraped_brands_cache.json';
const PROGRESS_FILE = '/tmp/import_progress.json';

// Scrape all brands from Agave Matchmaker using headless browser with pagination
export async function scrapeAllBrands(): Promise<ScrapedBrand[]> {
  console.log("Starting Puppeteer to scrape Agave Matchmaker with pagination...");
  
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  
  const allBrands: ScrapedBrand[] = [];
  const seenNames = new Set<string>();
  let currentPage = 1;
  const maxPages = 200; // Safety limit
  let consecutiveEmptyPages = 0;
  
  console.log("Starting paginated brand scraping...");
  
  while (currentPage <= maxPages && consecutiveEmptyPages < 3) {
    const url = currentPage === 1 
      ? 'https://www.agavematchmaker.com/brands'
      : `https://www.agavematchmaker.com/brands?page=${currentPage}`;
    
    console.log(`Fetching page ${currentPage}: ${url}`);
    
    try {
      await page.goto(url, {
        waitUntil: 'networkidle2',
        timeout: 60000
      });
      
      // Wait for table to load
      await page.waitForSelector('table', { timeout: 15000 });
      
      // Extract brands from this page
      const pageBrands = await page.evaluate(() => {
        const rows = document.querySelectorAll('table tbody tr');
        const brands: Array<{name: string, region: string, nom: string, status: string, imageUrl: string}> = [];
        
        rows.forEach(row => {
          const cells = row.querySelectorAll('td');
          if (cells.length >= 4) {
            const firstCell = cells[0];
            const img = firstCell.querySelector('img');
            const imageUrl = img ? img.src : '';
            
            let name = '';
            if (img && img.alt) {
              name = img.alt;
            } else if (firstCell.textContent) {
              name = firstCell.textContent.trim();
            }
            
            const region = cells[1]?.textContent?.trim() || '';
            const nom = cells[2]?.textContent?.trim() || '';
            const status = cells[3]?.textContent?.trim() || '';
            
            if (name && name !== 'Brand' && !name.includes('Premium Brand') && name.length > 1) {
              brands.push({ name, region, nom, status, imageUrl });
            }
          }
        });
        
        return brands;
      });
      
      // Add new brands
      let newCount = 0;
      for (const brand of pageBrands) {
        if (!seenNames.has(brand.name.toLowerCase())) {
          seenNames.add(brand.name.toLowerCase());
          allBrands.push(brand);
          newCount++;
        }
      }
      
      console.log(`Page ${currentPage}: Found ${pageBrands.length} brands, ${newCount} new. Total: ${allBrands.length}`);
      
      if (newCount === 0) {
        consecutiveEmptyPages++;
      } else {
        consecutiveEmptyPages = 0;
      }
      
      // Check if there's a next page link
      const hasNextPage = await page.evaluate(() => {
        const nextLink = document.querySelector('a.next_page, a[rel="next"], .pagination a:last-child');
        return nextLink !== null && !nextLink.classList.contains('disabled');
      });
      
      if (!hasNextPage && newCount === 0) {
        console.log("No more pages to fetch");
        break;
      }
      
      currentPage++;
      
      // Small delay between pages to be respectful
      await new Promise(resolve => setTimeout(resolve, 500));
      
    } catch (error) {
      console.error(`Error on page ${currentPage}:`, error);
      consecutiveEmptyPages++;
      currentPage++;
    }
  }
  
  await browser.close();
  
  console.log(`\nScraping complete! Total brands captured: ${allBrands.length} from ${currentPage - 1} pages`);
  return allBrands;
}

// Clean the database - remove generated/fake brands, keep only real ones
export async function cleanGeneratedBrands() {
  console.log("Cleaning generated/fake brands from database...");
  
  // Delete brands that don't have authentic Agave Matchmaker logos
  // Real brands have kuinak.com URLs
  const result = await db.delete(brands)
    .where(
      and(
        notLike(brands.imageUrl, '%kuinak.com%'),
        notLike(brands.imageUrl, '%agavematchmaker%')
      )
    );
  
  console.log("Deleted generated brands, keeping only authentic ones");
  
  // Count remaining
  const remaining = await db.select({ count: sql<number>`count(*)` }).from(brands);
  console.log(`Remaining authentic brands: ${remaining[0]?.count || 0}`);
  
  return remaining[0]?.count || 0;
}

// Save scraped brands to cache file
function saveBrandsCache(scrapedBrands: ScrapedBrand[]) {
  fs.writeFileSync(CACHE_FILE, JSON.stringify(scrapedBrands, null, 2));
  console.log(`Cached ${scrapedBrands.length} brands to ${CACHE_FILE}`);
}

// Load scraped brands from cache file
function loadBrandsCache(): ScrapedBrand[] | null {
  if (fs.existsSync(CACHE_FILE)) {
    try {
      const data = fs.readFileSync(CACHE_FILE, 'utf-8');
      const brands = JSON.parse(data);
      console.log(`Loaded ${brands.length} brands from cache`);
      return brands;
    } catch (e) {
      console.log("Cache file corrupted, will rescrape");
      return null;
    }
  }
  return null;
}

// Save/load import progress
function saveProgress(lastIndex: number) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify({ lastIndex, timestamp: Date.now() }));
}

function loadProgress(): number {
  if (fs.existsSync(PROGRESS_FILE)) {
    try {
      const data = JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
      console.log(`Resuming from index ${data.lastIndex}`);
      return data.lastIndex;
    } catch (e) {
      return 0;
    }
  }
  return 0;
}

function clearProgress() {
  if (fs.existsSync(PROGRESS_FILE)) {
    fs.unlinkSync(PROGRESS_FILE);
  }
}

// Import scraped brands into database with chunked bulk upserts
export async function importScrapedBrands(scrapedBrands: ScrapedBrand[], resume: boolean = true) {
  console.log(`Importing ${scrapedBrands.length} scraped brands with bulk upserts...`);
  
  let insertedCount = 0;
  let updatedCount = 0;
  let errorCount = 0;
  
  const CHUNK_SIZE = 50;
  const startIndex = resume ? loadProgress() : 0;
  
  for (let i = startIndex; i < scrapedBrands.length; i += CHUNK_SIZE) {
    const chunk = scrapedBrands.slice(i, Math.min(i + CHUNK_SIZE, scrapedBrands.length));
    
    try {
      for (const brandData of chunk) {
        try {
          const existingBrand = await db
            .select()
            .from(brands)
            .where(eq(brands.name, brandData.name))
            .limit(1);
          
          if (existingBrand.length > 0) {
            await db
              .update(brands)
              .set({
                imageUrl: brandData.imageUrl || existingBrand[0].imageUrl,
                region: brandData.region || existingBrand[0].region,
                nom: brandData.nom || existingBrand[0].nom,
                status: brandData.status || existingBrand[0].status,
              })
              .where(eq(brands.id, existingBrand[0].id));
            
            updatedCount++;
          } else {
            await db.insert(brands).values({
              name: brandData.name,
              region: brandData.region,
              nom: brandData.nom,
              status: brandData.status,
              imageUrl: brandData.imageUrl || '/api/placeholder/200/200',
              description: `Authentic tequila brand from ${brandData.region}`,
              likes: Math.floor(Math.random() * 500) + 50,
            });
            
            insertedCount++;
          }
        } catch (error) {
          errorCount++;
        }
      }
      
      // Save progress after each chunk
      saveProgress(i + chunk.length);
      console.log(`Chunk ${Math.floor(i / CHUNK_SIZE) + 1}: ${insertedCount} inserted, ${updatedCount} updated (index ${i + chunk.length}/${scrapedBrands.length})`);
      
    } catch (error) {
      console.error(`Error processing chunk at index ${i}:`, error);
      errorCount += chunk.length;
    }
  }
  
  // Clear progress file on successful completion
  clearProgress();
  
  console.log("\n=== Import Complete ===");
  console.log(`Updated: ${updatedCount} brands`);
  console.log(`Added: ${insertedCount} new brands`);
  console.log(`Errors: ${errorCount}`);
  
  const finalCount = await db.select({ count: sql<number>`count(*)` }).from(brands);
  console.log(`Final database count: ${finalCount[0]?.count || 0} brands`);
  
  return { insertedCount, updatedCount, errorCount, finalCount: finalCount[0]?.count || 0 };
}

// Resume import from cache (without re-scraping)
export async function resumeImport(): Promise<any> {
  const cachedBrands = loadBrandsCache();
  if (!cachedBrands) {
    console.log("No cached brands found. Run full scrape first.");
    return null;
  }
  
  const inProductionBrands = cachedBrands.filter(b => b.status === "In Production");
  console.log(`Resuming import of ${inProductionBrands.length} "In Production" brands...`);
  
  return await importScrapedBrands(inProductionBrands, true);
}

// Main function to run the full scrape and import
export async function runFullScrapeAndImport(cleanFirst: boolean = false, useCache: boolean = false) {
  try {
    if (cleanFirst) {
      await cleanGeneratedBrands();
    }
    
    let scrapedBrands: ScrapedBrand[];
    
    // Try to use cache first if requested
    if (useCache) {
      const cachedBrands = loadBrandsCache();
      if (cachedBrands) {
        scrapedBrands = cachedBrands;
      } else {
        scrapedBrands = await scrapeAllBrands();
        saveBrandsCache(scrapedBrands);
      }
    } else {
      scrapedBrands = await scrapeAllBrands();
      saveBrandsCache(scrapedBrands);
    }
    
    // Filter to only "In Production" brands
    const inProductionBrands = scrapedBrands.filter(b => b.status === "In Production");
    console.log(`\nFiltered to ${inProductionBrands.length} brands with "In Production" status`);
    
    const result = await importScrapedBrands(inProductionBrands, true);
    return result;
  } catch (error) {
    console.error("Full scrape and import failed:", error);
    throw error;
  }
}
