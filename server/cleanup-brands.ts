import { db } from "./db";
import { brands, tequilas } from "@shared/schema";
import { inArray, sql, not } from "drizzle-orm";
import * as fs from 'fs';

interface ScrapedBrand {
  name: string;
  region: string;
  nom: string;
  status: string;
  imageUrl: string;
}

async function cleanupDatabase() {
  console.log("Starting database cleanup...");
  
  const cacheFile = '/tmp/scraped_brands_cache.json';
  if (!fs.existsSync(cacheFile)) {
    console.error("Scraped brands cache not found. Run scraper first.");
    process.exit(1);
  }
  
  const scrapedData: ScrapedBrand[] = JSON.parse(fs.readFileSync(cacheFile, 'utf-8'));
  const inProductionBrands = scrapedData.filter(b => b.status === 'In Production');
  console.log(`Loaded ${inProductionBrands.length} 'In Production' brands from cache`);
  
  const allowlistNames = new Set(inProductionBrands.map(b => b.name.toLowerCase().trim()));
  console.log(`Allowlist contains ${allowlistNames.size} unique brand names`);
  
  const allDbBrands = await db.select({ id: brands.id, name: brands.name }).from(brands);
  console.log(`Database has ${allDbBrands.length} total brands`);
  
  const brandsToDelete = allDbBrands.filter(b => !allowlistNames.has(b.name.toLowerCase().trim()));
  const brandsToDeleteIds = brandsToDelete.map(b => b.id);
  console.log(`Brands to delete: ${brandsToDeleteIds.length}`);
  
  if (brandsToDeleteIds.length === 0) {
    console.log("No brands to delete. Database already clean.");
    process.exit(0);
  }
  
  console.log("\nSample brands to delete:");
  brandsToDelete.slice(0, 10).forEach(b => console.log(`  - ${b.name} (id: ${b.id})`));
  console.log("...");
  
  const chunkSize = 100;
  let deletedTequilas = 0;
  let deletedBrands = 0;
  
  console.log("\nStep 1: Deleting tequilas for brands not in allowlist...");
  for (let i = 0; i < brandsToDeleteIds.length; i += chunkSize) {
    const chunk = brandsToDeleteIds.slice(i, i + chunkSize);
    const result = await db.delete(tequilas).where(inArray(tequilas.brandId, chunk));
    deletedTequilas += chunk.length;
    console.log(`  Processed tequilas for brands ${i + 1}-${Math.min(i + chunkSize, brandsToDeleteIds.length)} of ${brandsToDeleteIds.length}`);
  }
  console.log(`  Total tequilas deleted for ${brandsToDeleteIds.length} brands`);
  
  console.log("\nStep 2: Deleting non-allowlisted brands...");
  for (let i = 0; i < brandsToDeleteIds.length; i += chunkSize) {
    const chunk = brandsToDeleteIds.slice(i, i + chunkSize);
    await db.delete(brands).where(inArray(brands.id, chunk));
    deletedBrands += chunk.length;
    console.log(`  Deleted brands ${i + 1}-${Math.min(i + chunkSize, brandsToDeleteIds.length)} of ${brandsToDeleteIds.length}`);
  }
  console.log(`  Total brands deleted: ${deletedBrands}`);
  
  const remainingBrands = await db.select({ count: sql<number>`count(*)` }).from(brands);
  console.log(`\nCleanup complete. Remaining brands in database: ${remainingBrands[0].count}`);
  
  const inProductionCount = await db.select({ count: sql<number>`count(*)` })
    .from(brands)
    .where(sql`status = 'In Production'`);
  console.log(`  'In Production' brands: ${inProductionCount[0].count}`);
}

cleanupDatabase().catch(console.error);
