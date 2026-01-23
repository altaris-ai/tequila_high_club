import { db } from "../db";
import { distilleries, brands } from "@shared/schema";
import { eq, sql, and, or, ilike } from "drizzle-orm";

interface ScrapedDistillery {
  nom: string;
  name: string;
  region: string;
  city: string;
  state: string;
  status: string;
  ranking?: number;
  totalRanked?: number;
  latitude?: number;
  longitude?: number;
  activeBrands: number;
  privateLabelsAvailable: boolean;
  toursAvailable: boolean;
  favorites: number;
  heroImageUrl?: string;
  brandNames: string[];
  equipment?: {
    cooking?: string;
    extraction?: string;
    fermentation?: string;
    distillation?: string;
    still?: string;
  };
}

const BASE_URL = "https://www.agavematchmaker.com";
const RATE_LIMIT_DELAY = 1500;

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchWithRetry(url: string, retries = 3): Promise<string | null> {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.5",
          "Cache-Control": "no-cache",
        },
      });
      
      if (response.status === 429) {
        console.log(`  Rate limited, waiting ${(i + 1) * 3} seconds...`);
        await sleep((i + 1) * 3000);
        continue;
      }
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      return await response.text();
    } catch (error: any) {
      console.log(`  Retry ${i + 1}/${retries}: ${error.message}`);
      if (i === retries - 1) return null;
      await sleep((i + 1) * 2000);
    }
  }
  return null;
}

function parseDistilleriesFromListPage(html: string): { nom: string; slug: string; name: string; region: string; status: string; activeBrands: number }[] {
  const distilleries: { nom: string; slug: string; name: string; region: string; status: string; activeBrands: number }[] = [];
  const seenNoms = new Set<string>();
  
  // Parse table rows with clickable-row class (single quotes used on this site)
  const rowRegex = /<tr class='clickable-row' data-href='\/distilleries\/([^']+)'[^>]*>([\s\S]*?)<\/tr>/gi;
  let match;
  
  while ((match = rowRegex.exec(html)) !== null) {
    const slug = match[1];
    const row = match[2];
    
    // Extract NOM from <div class='nom-number'>1384</div>
    const nomMatch = row.match(/nom-number[^>]*>\s*(\d+)/i);
    const nom = nomMatch ? nomMatch[1].trim() : '';
    
    // Parse cells: NOM cell, Name, Region, Brands count, Status
    const cells = row.match(/<td[^>]*>([\s\S]*?)<\/td>/gi) || [];
    
    if (cells.length >= 5) {
      const name = cells[1] ? cells[1].replace(/<[^>]+>/g, '').trim() : '';
      const region = cells[2] ? cells[2].replace(/<[^>]+>/g, '').trim() : '';
      const brandsText = cells[3] ? cells[3].replace(/<[^>]+>/g, '').trim() : '0';
      const activeBrands = parseInt(brandsText) || 0;
      const status = cells[4] ? cells[4].replace(/<[^>]+>/g, '').trim() : '';
      
      if (nom && name && !seenNoms.has(nom)) {
        seenNoms.add(nom);
        distilleries.push({
          nom,
          slug,
          name,
          region,
          status: status.includes('Non Active') ? 'Non Active' : 'Active',
          activeBrands,
        });
      }
    }
  }
  
  console.log(`  Parsed ${distilleries.length} distilleries from page`);
  return distilleries;
}

function parseDistilleryDetailPage(html: string, basicInfo: { nom: string; name: string; region: string; status: string; activeBrands: number }): ScrapedDistillery {
  const distillery: ScrapedDistillery = {
    nom: basicInfo.nom,
    name: basicInfo.name,
    region: basicInfo.region,
    city: "Unknown",
    state: "Jalisco",
    status: basicInfo.status,
    activeBrands: basicInfo.activeBrands,
    privateLabelsAvailable: false,
    toursAvailable: false,
    favorites: 0,
    brandNames: [],
  };
  
  // Extract ranking from page - look for rank pattern in statistic boxes or badges
  // Pattern: "Ranked #50 of 139" or "#50 of 139 distilleries" or stat-value with rank
  const rankPatterns = [
    /#(\d+)\s*(?:of|\/)\s*(\d+)/i,
    /ranked?\s*#?(\d+)\s*(?:of|\/)\s*(\d+)/i,
    /stat-value[^>]*>\s*#?(\d+)\s*</i,
    />\s*#(\d+)\s*<\/[^>]+>\s*of\s*(\d+)/i,
  ];
  
  for (const pattern of rankPatterns) {
    const match = html.match(pattern);
    if (match) {
      distillery.ranking = parseInt(match[1]);
      if (match[2]) {
        distillery.totalRanked = parseInt(match[2]);
      }
      break;
    }
  }
  
  // Extract city from the address or location info  
  // Look for address patterns in the page content, avoiding form tokens
  const addressPatterns = [
    /class=['"]?address['"]?[^>]*>([^<]+)</i,
    /location[^>]*>([A-Za-z\s]+),\s*(Jalisco|Guanajuato|Michoacan|Nayarit|Tamaulipas)/i,
    />\s*([A-Za-z\s]{3,20}),\s*(Jalisco|Guanajuato)/i,
  ];
  
  for (const pattern of addressPatterns) {
    const match = html.match(pattern);
    if (match && match[1] && !match[1].includes('token') && !match[1].includes('=')) {
      distillery.city = match[1].trim();
      if (match[2]) {
        distillery.state = match[2];
      }
      break;
    }
  }
  
  // Extract state from region if still using default
  if (basicInfo.region) {
    if (basicInfo.region.includes('Jalisco')) distillery.state = 'Jalisco';
    else if (basicInfo.region.includes('Guanajuato')) distillery.state = 'Guanajuato';
    else if (basicInfo.region.includes('Michoacan')) distillery.state = 'Michoacan';
    else if (basicInfo.region.includes('Nayarit')) distillery.state = 'Nayarit';
    else if (basicInfo.region.includes('Tamaulipas')) distillery.state = 'Tamaulipas';
    
    // Extract city from region if in format "State (City)"
    const cityFromRegion = basicInfo.region.match(/\(([^)]+)\)/);
    if (cityFromRegion && distillery.city === 'Unknown') {
      distillery.city = cityFromRegion[1];
    }
  }
  
  // Extract coordinates from Google Maps embed or iframe
  const coordPatterns = [
    /maps[^"']*[@/](-?\d+\.?\d*),(-?\d+\.?\d*)/,
    /q=(-?\d+\.?\d*),(-?\d+\.?\d*)/,
    /center=(-?\d+\.?\d*),(-?\d+\.?\d*)/,
    /ll=(-?\d+\.?\d*),(-?\d+\.?\d*)/,
  ];
  
  for (const pattern of coordPatterns) {
    const match = html.match(pattern);
    if (match) {
      const lat = parseFloat(match[1]);
      const lng = parseFloat(match[2]);
      // Validate coordinates are in Mexico range
      if (lat >= 14 && lat <= 33 && lng >= -118 && lng <= -86) {
        distillery.latitude = lat;
        distillery.longitude = lng;
        break;
      }
    }
  }
  
  // Extract favorites/likes count - look for heart icon or likes counter
  const favPatterns = [
    /(\d+,?\d*)\s*<\/[^>]*>\s*(?:favorites?|likes?)/i,
    /favorites?[^>]*>\s*(\d+,?\d*)/i,
    /heart[^>]*>\s*(\d+,?\d*)/i,
  ];
  
  for (const pattern of favPatterns) {
    const match = html.match(pattern);
    if (match) {
      distillery.favorites = parseInt(match[1].replace(',', ''));
      break;
    }
  }
  
  // Check for private labels availability
  if (html.match(/private\s*label/i) || html.match(/contract\s*distill/i)) {
    distillery.privateLabelsAvailable = true;
  }
  
  // Check for tours availability
  if (html.match(/tours?\s*available/i) || html.match(/visit\s*(us|the\s*distillery)/i) || html.match(/open\s*for\s*tours/i)) {
    distillery.toursAvailable = true;
  }
  
  // Extract hero/main image - look for distillery images
  const imgPatterns = [
    /src=['"]([^'"]*distiller[^'"]*\.(jpg|jpeg|png|webp))['"]/i,
    /src=['"]([^'"]*nom[^'"]*\.(jpg|jpeg|png|webp))['"]/i,
    /data-src=['"]([^'"]+\.(jpg|jpeg|png|webp))['"]/i,
  ];
  
  for (const pattern of imgPatterns) {
    const match = html.match(pattern);
    if (match && match[1] && !match[1].includes('logo') && !match[1].includes('icon')) {
      distillery.heroImageUrl = match[1];
      break;
    }
  }
  
  // Extract brand names from brand list section
  // Look for brand links: <a href="/brands/xxx">Brand Name</a>
  const brandRegex = /<a[^>]+href=['"]\/brands\/[^'"]+['"][^>]*>([^<]+)<\/a>/gi;
  let brandMatch;
  const seenBrands = new Set<string>();
  while ((brandMatch = brandRegex.exec(html)) !== null) {
    const brandName = brandMatch[1].trim();
    // Skip navigation/menu items
    if (brandName && 
        brandName.length > 1 && 
        !brandName.includes('Brands') && 
        !seenBrands.has(brandName.toLowerCase())) {
      seenBrands.add(brandName.toLowerCase());
      distillery.brandNames.push(brandName);
    }
  }
  
  // Extract equipment information
  const equipment: ScrapedDistillery['equipment'] = {};
  
  const cookingMatch = html.match(/cooking[:\s]*([^<]+)/i) || html.match(/(?:autoclave|horno|oven|brick)[^<]*/i);
  if (cookingMatch) {
    equipment.cooking = cookingMatch[1]?.trim() || cookingMatch[0].trim();
  }
  
  const extractionMatch = html.match(/extraction[:\s]*([^<]+)/i) || html.match(/(?:roller\s*mill|tahona|diffuser)[^<]*/i);
  if (extractionMatch) {
    equipment.extraction = extractionMatch[1]?.trim() || extractionMatch[0].trim();
  }
  
  const fermentationMatch = html.match(/fermentation[:\s]*([^<]+)/i);
  if (fermentationMatch) {
    equipment.fermentation = fermentationMatch[1].trim();
  }
  
  const distillationMatch = html.match(/distillation[:\s]*([^<]+)/i) || html.match(/(\dx\s*distilled)/i);
  if (distillationMatch) {
    equipment.distillation = distillationMatch[1]?.trim() || distillationMatch[0].trim();
  }
  
  const stillMatch = html.match(/still[:\s]*([^<]+)/i) || html.match(/(?:pot\s*still|column\s*still|copper|stainless)[^<]*/i);
  if (stillMatch) {
    equipment.still = stillMatch[1]?.trim() || stillMatch[0].trim();
  }
  
  if (Object.keys(equipment).length > 0) {
    distillery.equipment = equipment;
  }
  
  return distillery;
}

async function scrapeAllDistilleryListPages(): Promise<Map<string, { nom: string; slug: string; name: string; region: string; status: string; activeBrands: number }>> {
  const results = new Map<string, { nom: string; slug: string; name: string; region: string; status: string; activeBrands: number }>();
  let page = 1;
  let hasMorePages = true;
  
  console.log("\n=== Scraping Distillery List Pages ===");
  
  while (hasMorePages) {
    const url = `${BASE_URL}/distilleries?page=${page}`;
    console.log(`Fetching distillery list page ${page}...`);
    
    const html = await fetchWithRetry(url);
    if (!html) {
      console.log(`  Failed to fetch page ${page}, stopping`);
      break;
    }
    
    const distilleriesOnPage = parseDistilleriesFromListPage(html);
    
    if (distilleriesOnPage.length === 0) {
      console.log(`  No more distilleries found, stopping`);
      hasMorePages = false;
      break;
    }
    
    for (const dist of distilleriesOnPage) {
      if (!results.has(dist.nom)) {
        results.set(dist.nom, dist);
      }
    }
    
    console.log(`  Total distilleries so far: ${results.size}`);
    
    // Check if there are more pages
    if (!html.includes(`page=${page + 1}`) && distilleriesOnPage.length < 50) {
      hasMorePages = false;
    }
    
    page++;
    await sleep(RATE_LIMIT_DELAY);
    
    // Safety limit
    if (page > 20) {
      console.log("  Reached page limit, stopping");
      break;
    }
  }
  
  return results;
}

async function scrapeDistilleryDetails(distilleryList: Map<string, { nom: string; slug: string; name: string; region: string; status: string; activeBrands: number }>): Promise<ScrapedDistillery[]> {
  const results: ScrapedDistillery[] = [];
  const entries = Array.from(distilleryList.entries());
  
  console.log(`\n=== Scraping ${entries.length} Distillery Detail Pages ===`);
  
  let count = 0;
  for (const [nom, basicInfo] of entries) {
    count++;
    console.log(`[${count}/${entries.length}] Scraping distillery: ${basicInfo.name} (NOM ${nom})`);
    
    const url = `${BASE_URL}/distilleries/${basicInfo.slug}`;
    const html = await fetchWithRetry(url);
    
    if (html) {
      const distillery = parseDistilleryDetailPage(html, basicInfo);
      results.push(distillery);
      console.log(`  Ranking: ${distillery.ranking || 'N/A'}, Brands: ${distillery.brandNames.length}, Location: ${distillery.city}, ${distillery.state}`);
    } else {
      // Still add basic info even if detail page fails
      results.push({
        ...basicInfo,
        city: "Unknown",
        state: "Jalisco",
        privateLabelsAvailable: false,
        toursAvailable: false,
        favorites: 0,
        brandNames: [],
      });
      console.log(`  Failed to fetch details, using basic info only`);
    }
    
    await sleep(RATE_LIMIT_DELAY);
  }
  
  return results;
}

async function updateDistilleriesInDatabase(scrapedData: ScrapedDistillery[]) {
  console.log(`\n=== Updating Database with ${scrapedData.length} Distilleries ===`);
  
  let added = 0;
  let updated = 0;
  let brandsLinked = 0;
  
  for (const distillery of scrapedData) {
    try {
      // Check if distillery already exists
      const existing = await db.select().from(distilleries).where(eq(distilleries.nom, distillery.nom));
      
      const distilleryData = {
        nom: distillery.nom,
        name: distillery.name,
        region: distillery.region,
        city: distillery.city,
        state: distillery.state,
        activeBrands: distillery.activeBrands,
        status: distillery.status,
        ranking: distillery.ranking || null,
        latitude: distillery.latitude || null,
        longitude: distillery.longitude || null,
        heroImageUrl: distillery.heroImageUrl || null,
        privateLabelsAvailable: distillery.privateLabelsAvailable,
        toursAvailable: distillery.toursAvailable,
        favorites: distillery.favorites,
      };
      
      let distilleryId: number;
      
      if (existing.length === 0) {
        // Insert new distillery
        const [newDist] = await db.insert(distilleries).values(distilleryData).returning();
        distilleryId = newDist.id;
        added++;
        console.log(`  Added: ${distillery.name} (NOM ${distillery.nom})`);
      } else {
        distilleryId = existing[0].id;
        // Update existing distillery with new data (preserve existing if new is null)
        await db.update(distilleries).set({
          name: distillery.name || existing[0].name,
          region: distillery.region || existing[0].region,
          city: distillery.city !== "Unknown" ? distillery.city : existing[0].city,
          state: distillery.state || existing[0].state,
          activeBrands: distillery.activeBrands || existing[0].activeBrands,
          status: distillery.status || existing[0].status,
          ranking: distillery.ranking || existing[0].ranking,
          latitude: distillery.latitude || existing[0].latitude,
          longitude: distillery.longitude || existing[0].longitude,
          heroImageUrl: distillery.heroImageUrl || existing[0].heroImageUrl,
          privateLabelsAvailable: distillery.privateLabelsAvailable || existing[0].privateLabelsAvailable,
          toursAvailable: distillery.toursAvailable || existing[0].toursAvailable,
          favorites: distillery.favorites || existing[0].favorites,
        }).where(eq(distilleries.id, distilleryId));
        updated++;
      }
      
      // Link brands to this distillery
      for (const brandName of distillery.brandNames) {
        const brandResult = await db.update(brands)
          .set({ distilleryId: distilleryId })
          .where(and(
            ilike(brands.name, brandName),
            eq(brands.nom, distillery.nom)
          ))
          .returning();
        
        if (brandResult.length > 0) {
          brandsLinked++;
        }
      }
      
    } catch (error: any) {
      console.error(`  Error processing ${distillery.name}: ${error.message}`);
    }
  }
  
  console.log(`\n=== Database Update Complete ===`);
  console.log(`  Distilleries added: ${added}`);
  console.log(`  Distilleries updated: ${updated}`);
  console.log(`  Brands linked: ${brandsLinked}`);
  
  return { added, updated, brandsLinked };
}

async function crossReferenceBrandsWithDistilleries() {
  console.log("\n=== Cross-Referencing Brands with Distilleries ===");
  
  // Find all brands without a distillery link but with a NOM
  const brandsWithoutDistillery = await db.select()
    .from(brands)
    .where(sql`distillery_id IS NULL AND nom IS NOT NULL AND nom != ''`);
  
  console.log(`Found ${brandsWithoutDistillery.length} brands without distillery links`);
  
  let linked = 0;
  
  for (const brand of brandsWithoutDistillery) {
    if (!brand.nom) continue;
    
    // Find matching distillery by NOM
    const matchingDistillery = await db.select()
      .from(distilleries)
      .where(eq(distilleries.nom, brand.nom))
      .limit(1);
    
    if (matchingDistillery.length > 0) {
      await db.update(brands)
        .set({ distilleryId: matchingDistillery[0].id })
        .where(eq(brands.id, brand.id));
      linked++;
    }
  }
  
  console.log(`Linked ${linked} brands to their distilleries`);
  return linked;
}

async function verifyDistilleryData() {
  console.log("\n=== Verifying Distillery Data ===");
  
  // Get counts
  const distilleryCount = await db.select({ count: sql`count(*)` }).from(distilleries);
  const activeDistilleries = await db.select({ count: sql`count(*)` })
    .from(distilleries)
    .where(eq(distilleries.status, "Active"));
  const distilleriesWithRanking = await db.select({ count: sql`count(*)` })
    .from(distilleries)
    .where(sql`ranking IS NOT NULL`);
  const distilleriesWithLocation = await db.select({ count: sql`count(*)` })
    .from(distilleries)
    .where(sql`latitude IS NOT NULL AND longitude IS NOT NULL`);
  const distilleriesWithBrands = await db.select({ count: sql`count(*)` })
    .from(distilleries)
    .where(sql`active_brands > 0`);
  
  console.log(`Total distilleries: ${distilleryCount[0].count}`);
  console.log(`Active distilleries: ${activeDistilleries[0].count}`);
  console.log(`With ranking: ${distilleriesWithRanking[0].count}`);
  console.log(`With location: ${distilleriesWithLocation[0].count}`);
  console.log(`With active brands: ${distilleriesWithBrands[0].count}`);
  
  // Check brand linkage
  const linkedBrands = await db.select({ count: sql`count(*)` })
    .from(brands)
    .where(sql`distillery_id IS NOT NULL`);
  const totalBrands = await db.select({ count: sql`count(*)` }).from(brands);
  
  console.log(`\nBrand linkage: ${linkedBrands[0].count} of ${totalBrands[0].count} brands linked to distilleries`);
  
  return {
    totalDistilleries: Number(distilleryCount[0].count),
    activeDistilleries: Number(activeDistilleries[0].count),
    withRanking: Number(distilleriesWithRanking[0].count),
    withLocation: Number(distilleriesWithLocation[0].count),
    withBrands: Number(distilleriesWithBrands[0].count),
    linkedBrands: Number(linkedBrands[0].count),
    totalBrands: Number(totalBrands[0].count),
  };
}

export async function runDistilleryScraper() {
  console.log("=== Comprehensive Distillery Scraper ===");
  console.log("Scraping all distilleries from AgaveMatchmaker.com");
  console.log("This will take several minutes due to rate limiting...\n");
  
  try {
    // Step 1: Scrape list pages to get all distillery NOMs and slugs
    const distilleryList = await scrapeAllDistilleryListPages();
    console.log(`\nTotal distilleries found: ${distilleryList.size}`);
    
    // Step 2: Scrape individual distillery pages for detailed info
    const detailedData = await scrapeDistilleryDetails(distilleryList);
    
    // Step 3: Update database
    const updateStats = await updateDistilleriesInDatabase(detailedData);
    
    // Step 4: Cross-reference brands
    const brandsLinked = await crossReferenceBrandsWithDistilleries();
    
    // Step 5: Verify data
    const verification = await verifyDistilleryData();
    
    console.log("\n=== Scraping Complete! ===");
    
    return {
      success: true,
      distilleriesScraped: distilleryList.size,
      ...updateStats,
      brandsLinkedTotal: brandsLinked + updateStats.brandsLinked,
      verification,
    };
  } catch (error: any) {
    console.error("Scraping failed:", error);
    return { success: false, error: error.message };
  }
}

export async function updateExistingDistilleries() {
  console.log("=== Updating Existing Distilleries with Missing Data ===\n");
  
  // Get distilleries missing key data
  const incompleteDistilleries = await db.select()
    .from(distilleries)
    .where(sql`ranking IS NULL OR latitude IS NULL OR active_brands = 0`);
  
  console.log(`Found ${incompleteDistilleries.length} distilleries with incomplete data`);
  
  let updated = 0;
  
  for (const dist of incompleteDistilleries) {
    // Create slug from NOM for URL
    const url = `${BASE_URL}/distilleries?search=${encodeURIComponent(dist.nom)}`;
    
    await sleep(RATE_LIMIT_DELAY);
    
    console.log(`Updating: ${dist.name} (NOM ${dist.nom})`);
    const html = await fetchWithRetry(url);
    
    if (html) {
      // Try to find the specific distillery link
      const linkMatch = html.match(new RegExp(`href=['"]\/distilleries\/(\\d+)['"][^>]*>[^<]*${dist.nom}`, 'i'));
      
      if (linkMatch) {
        const detailUrl = `${BASE_URL}/distilleries/${linkMatch[1]}`;
        const detailHtml = await fetchWithRetry(detailUrl);
        
        if (detailHtml) {
          const parsed = parseDistilleryDetailPage(detailHtml, {
            nom: dist.nom,
            name: dist.name,
            region: dist.region,
            status: dist.status,
            activeBrands: dist.activeBrands,
          });
          
          await db.update(distilleries).set({
            ranking: parsed.ranking || dist.ranking,
            latitude: parsed.latitude || dist.latitude,
            longitude: parsed.longitude || dist.longitude,
            heroImageUrl: parsed.heroImageUrl || dist.heroImageUrl,
            privateLabelsAvailable: parsed.privateLabelsAvailable || dist.privateLabelsAvailable,
            toursAvailable: parsed.toursAvailable || dist.toursAvailable,
            favorites: parsed.favorites || dist.favorites,
          }).where(eq(distilleries.id, dist.id));
          
          updated++;
          console.log(`  Updated with ranking: ${parsed.ranking}, location: ${parsed.latitude ? 'Yes' : 'No'}`);
        }
      }
    }
  }
  
  console.log(`\nUpdated ${updated} distilleries`);
  return { success: true, updated };
}
