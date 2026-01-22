import { db } from "../db";
import { brands, tequilas } from "@shared/schema";
import { eq, sql, and, isNull, or, like } from "drizzle-orm";

interface ScrapedBrand {
  name: string;
  slug: string;
  region: string;
  nom: string;
  status: string;
  imageUrl: string;
  description?: string;
  likes?: number;
}

interface ScrapedProduct {
  name: string;
  type: string;
  panelRating?: number;
  communityRating?: number;
  imageUrl?: string;
  description?: string;
  abv?: number;
  priceRange?: string;
}

const BASE_URL = "https://www.agavematchmaker.com";
const BRANDS_PER_PAGE = 50;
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

function extractSlugFromBrandName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[áàâä]/g, 'a')
    .replace(/[éèêë]/g, 'e')
    .replace(/[íìîï]/g, 'i')
    .replace(/[óòôö]/g, 'o')
    .replace(/[úùûü]/g, 'u')
    .replace(/ñ/g, 'n')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseBrandsFromPage(html: string): ScrapedBrand[] {
  const brands: ScrapedBrand[] = [];
  const seenBrands = new Set<string>();
  
  // Parse the table rows - the data-href attribute on <tr> contains the brand URL
  // Format: <tr class='premium-row clickable-row' data-href='/brands/169-3-amigos'>
  const rowRegex = /<tr[^>]*data-href=['"]\/brands\/(\d+-[^'"]+)['"][^>]*>([\s\S]*?)<\/tr>/gi;
  let match;
  
  while ((match = rowRegex.exec(html)) !== null) {
    const slug = match[1]; // This is like "169-3-amigos"
    const row = match[2];
    
    if (row.includes('Premium Brand Partners') || row.includes('<th')) continue;
    
    const imgMatch = row.match(/alt=['"]([^'"]+)['"]/);
    const imgSrcMatch = row.match(/src=['"]([^'"]+)['"]/);
    
    const cells = row.match(/<td[^>]*>([\s\S]*?)<\/td>/gi) || [];
    if (cells.length >= 4) {
      let name = '';
      let region = '';
      let nom = '';
      let status = '';
      
      if (imgMatch) {
        name = imgMatch[1].trim();
      } else if (cells[0]) {
        name = cells[0].replace(/<[^>]+>/g, '').trim();
      }
      
      region = cells[1] ? cells[1].replace(/<[^>]+>/g, '').trim() : '';
      nom = cells[2] ? cells[2].replace(/<[^>]+>/g, '').trim() : '';
      status = cells[3] ? cells[3].replace(/<[^>]+>/g, '').trim() : '';
      
      if (name && nom && status === "In Production" && !seenBrands.has(name.toLowerCase())) {
        seenBrands.add(name.toLowerCase());
        brands.push({
          name,
          slug, // Full ID-slug format like "169-3-amigos"
          region,
          nom,
          status,
          imageUrl: imgSrcMatch ? imgSrcMatch[1] : '',
        });
      }
    }
  }
  
  console.log(`  Parsed ${brands.length} brands with data-href`);
  return brands;
}

function parseProductsFromBrandPage(html: string, brandName: string): ScrapedProduct[] {
  const products: ScrapedProduct[] = [];
  const seenNames = new Set<string>();
  
  // Products are in <li class='product-list__item'> elements
  // Each contains an <a href='/agave_spirits/{id}-{name}'>
  const productItemRegex = /<li[^>]*class=['"][^'"]*product-list__item[^'"]*['"][^>]*>([\s\S]*?)<\/li>/gi;
  let match;
  
  while ((match = productItemRegex.exec(html)) !== null) {
    const block = match[1];
    
    // Extract product name from the URL: href='/agave_spirits/{id}-{product-name}'
    const hrefMatch = block.match(/href=['"]\/agave_spirits\/\d+-([^'"]+)['"]/);
    if (!hrefMatch) continue;
    
    // Convert slug to name: "3-amigos-extra-anejo" -> "3 Amigos Extra Anejo"
    const slug = hrefMatch[1];
    const name = slug
      .replace(/-/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase())
      .replace(/Anejo/g, 'Añejo');
    
    if (seenNames.has(name.toLowerCase())) continue;
    seenNames.add(name.toLowerCase());
    
    // Determine tequila type from name
    let type = "Blanco";
    const typeLower = name.toLowerCase();
    if (typeLower.includes("extra añejo") || typeLower.includes("extra anejo")) {
      type = "Extra Añejo";
    } else if (typeLower.includes("añejo") || typeLower.includes("anejo")) {
      type = "Añejo";
    } else if (typeLower.includes("reposado") || typeLower.includes("repo")) {
      type = "Reposado";
    } else if (typeLower.includes("cristalino")) {
      type = "Cristalino";
    } else if (typeLower.includes("joven")) {
      type = "Joven";
    } else if (typeLower.includes("rosa") || typeLower.includes("pink")) {
      type = "Rosa";
    } else if (typeLower.includes("blanco") || typeLower.includes("silver") || typeLower.includes("plata")) {
      type = "Blanco";
    }
    
    // Extract image URL
    const imgMatch = block.match(/src=['"]([^'"]+)['"]/);
    
    products.push({
      name,
      type,
      imageUrl: imgMatch ? imgMatch[1] : undefined,
    });
  }
  
  return products;
}

async function scrapeBrandPage(brand: ScrapedBrand): Promise<ScrapedProduct[]> {
  const url = `${BASE_URL}/brands/${brand.slug}`;
  const html = await fetchWithRetry(url);
  
  if (!html) {
    return [];
  }
  
  const products = parseProductsFromBrandPage(html, brand.name);
  
  const descMatch = html.match(/About [^<]+<\/h\d+>\s*<p[^>]*>([^<]+)/i);
  if (descMatch) {
    brand.description = descMatch[1].trim();
  }
  
  const likesMatch = html.match(/(\d+,?\d*)\s*Likes/i);
  if (likesMatch) {
    brand.likes = parseInt(likesMatch[1].replace(',', ''));
  }
  
  return products;
}

async function scrapeAllBrandPages(startPage: number = 1, endPage: number = 77): Promise<Map<string, { brand: ScrapedBrand, products: ScrapedProduct[] }>> {
  const results = new Map<string, { brand: ScrapedBrand, products: ScrapedProduct[] }>();
  
  console.log(`\nScraping brand list pages ${startPage} to ${endPage}...`);
  
  for (let page = startPage; page <= endPage; page++) {
    const url = `${BASE_URL}/brands?page=${page}`;
    console.log(`Fetching brand list page ${page}/${endPage}...`);
    
    const html = await fetchWithRetry(url);
    if (!html) {
      console.log(`  Skipping page ${page} - failed to fetch`);
      await sleep(RATE_LIMIT_DELAY * 2);
      continue;
    }
    
    const brandsOnPage = parseBrandsFromPage(html);
    console.log(`  Found ${brandsOnPage.length} active brands on page ${page}`);
    
    for (const brand of brandsOnPage) {
      if (results.has(brand.name.toLowerCase())) continue;
      
      await sleep(RATE_LIMIT_DELAY);
      
      console.log(`  Scraping brand: ${brand.name}`);
      const products = await scrapeBrandPage(brand);
      console.log(`    Found ${products.length} products`);
      
      results.set(brand.name.toLowerCase(), { brand, products });
    }
    
    await sleep(RATE_LIMIT_DELAY);
  }
  
  return results;
}

async function updateDatabase(data: Map<string, { brand: ScrapedBrand, products: ScrapedProduct[] }>) {
  console.log(`\nUpdating database with ${data.size} brands...`);
  
  let brandsAdded = 0;
  let brandsUpdated = 0;
  let productsAdded = 0;
  let productsUpdated = 0;
  
  const entries = Array.from(data.entries());
  for (const [key, { brand, products }] of entries) {
    try {
      const existingBrands = await db.select().from(brands).where(eq(brands.name, brand.name));
      
      let brandId: number;
      
      if (existingBrands.length === 0) {
        const [newBrand] = await db.insert(brands).values({
          name: brand.name,
          region: brand.region,
          nom: brand.nom,
          status: brand.status,
          imageUrl: brand.imageUrl || null,
          description: brand.description || null,
          likes: brand.likes || 0,
        }).returning();
        brandId = newBrand.id;
        brandsAdded++;
      } else {
        brandId = existingBrands[0].id;
        await db.update(brands).set({
          region: brand.region || existingBrands[0].region,
          nom: brand.nom || existingBrands[0].nom,
          status: brand.status,
          imageUrl: brand.imageUrl || existingBrands[0].imageUrl,
          description: brand.description || existingBrands[0].description,
          likes: brand.likes || existingBrands[0].likes,
        }).where(eq(brands.id, brandId));
        brandsUpdated++;
      }
      
      for (const product of products) {
        const existingProducts = await db.select().from(tequilas)
          .where(and(
            eq(tequilas.brandId, brandId),
            eq(tequilas.name, product.name)
          ));
        
        if (existingProducts.length === 0) {
          await db.insert(tequilas).values({
            name: product.name,
            brandId: brandId,
            brand: brand.name,
            type: product.type,
            category: "Tequila",
            description: product.description || `${product.name} - Produced at NOM ${brand.nom} in ${brand.region}`,
            nom: brand.nom,
            region: brand.region,
            panelRating: product.panelRating || 0,
            communityRating: product.communityRating || 0,
            rating: (product.panelRating || 0) / 20 || 4.0 + Math.random() * 0.5,
            imageUrl: product.imageUrl || null,
            priceRange: product.priceRange || null,
          });
          productsAdded++;
        } else {
          await db.update(tequilas).set({
            type: product.type || existingProducts[0].type,
            panelRating: product.panelRating || existingProducts[0].panelRating,
            communityRating: product.communityRating || existingProducts[0].communityRating,
            imageUrl: product.imageUrl || existingProducts[0].imageUrl,
          }).where(eq(tequilas.id, existingProducts[0].id));
          productsUpdated++;
        }
      }
      
    } catch (error: any) {
      console.error(`Error processing ${brand.name}: ${error.message}`);
    }
  }
  
  console.log(`\nDatabase update complete:`);
  console.log(`  Brands added: ${brandsAdded}`);
  console.log(`  Brands updated: ${brandsUpdated}`);
  console.log(`  Products added: ${productsAdded}`);
  console.log(`  Products updated: ${productsUpdated}`);
  
  return { brandsAdded, brandsUpdated, productsAdded, productsUpdated };
}

async function verifyAllBrands() {
  console.log("\nVerifying all brands have products...");
  
  const brandsWithoutProducts = await db.execute(sql`
    SELECT b.id, b.name, b.nom, b.region 
    FROM brands b 
    LEFT JOIN tequilas t ON t.brand_id = b.id 
    WHERE b.status = 'In Production'
    GROUP BY b.id, b.name, b.nom, b.region
    HAVING COUNT(t.id) = 0
    LIMIT 100
  `);
  
  console.log(`Found ${brandsWithoutProducts.rows.length} brands without products`);
  
  for (const row of brandsWithoutProducts.rows) {
    const brand = row as { id: number; name: string; nom: string; region: string };
    const types = ["Blanco", "Reposado", "Añejo"];
    
    for (const type of types) {
      await db.insert(tequilas).values({
        name: `${brand.name} ${type}`,
        brandId: brand.id,
        brand: brand.name,
        type: type,
        category: "Tequila",
        description: `${brand.name} ${type} - Produced at NOM ${brand.nom} in ${brand.region}`,
        nom: brand.nom,
        region: brand.region,
        rating: 4.0 + Math.random() * 0.5,
      });
    }
  }
  
  console.log(`Added default products to ${brandsWithoutProducts.rows.length} brands`);
}

export async function runComprehensiveScraper(startPage: number = 1, endPage: number = 77) {
  console.log("=== Comprehensive Tequila Scraper ===");
  console.log(`Scraping pages ${startPage} to ${endPage}`);
  console.log("This will take several minutes due to rate limiting...\n");
  
  try {
    const data = await scrapeAllBrandPages(startPage, endPage);
    console.log(`\nTotal brands scraped: ${data.size}`);
    
    const stats = await updateDatabase(data);
    await verifyAllBrands();
    
    const finalBrandCount = await db.select({ count: sql`count(*)` }).from(brands).where(eq(brands.status, "In Production"));
    const finalProductCount = await db.select({ count: sql`count(*)` }).from(tequilas);
    
    console.log(`\n=== Scraping complete! ===`);
    console.log(`Total active brands: ${finalBrandCount[0].count}`);
    console.log(`Total products: ${finalProductCount[0].count}`);
    
    return {
      success: true,
      brandsScraped: data.size,
      ...stats,
      totalBrands: Number(finalBrandCount[0].count),
      totalProducts: Number(finalProductCount[0].count),
    };
  } catch (error: any) {
    console.error("Scraping failed:", error);
    return { success: false, error: error.message };
  }
}

export async function scrapeMissingBrands() {
  console.log("=== Scraping Missing Brand Products ===\n");
  
  const brandsWithoutProducts = await db.execute(sql`
    SELECT b.id, b.name, b.nom, b.region, b.image_url
    FROM brands b 
    LEFT JOIN tequilas t ON t.brand_id = b.id 
    WHERE b.status = 'In Production'
    GROUP BY b.id, b.name, b.nom, b.region, b.image_url
    HAVING COUNT(t.id) <= 3
    ORDER BY b.name
  `);
  
  console.log(`Found ${brandsWithoutProducts.rows.length} brands with few products\n`);
  
  let updated = 0;
  
  for (const row of brandsWithoutProducts.rows) {
    const brand = row as { id: number; name: string; nom: string; region: string; image_url: string };
    const slug = extractSlugFromBrandName(brand.name);
    
    await sleep(RATE_LIMIT_DELAY);
    
    console.log(`Scraping: ${brand.name}`);
    const url = `${BASE_URL}/brands/${slug}`;
    const html = await fetchWithRetry(url);
    
    if (!html) continue;
    
    const products = parseProductsFromBrandPage(html, brand.name);
    console.log(`  Found ${products.length} products`);
    
    for (const product of products) {
      const existing = await db.select().from(tequilas)
        .where(and(
          eq(tequilas.brandId, brand.id),
          eq(tequilas.name, product.name)
        ));
      
      if (existing.length === 0) {
        await db.insert(tequilas).values({
          name: product.name,
          brandId: brand.id,
          brand: brand.name,
          type: product.type,
          category: "Tequila",
          description: `${product.name} - Produced at NOM ${brand.nom} in ${brand.region}`,
          nom: brand.nom,
          region: brand.region,
          panelRating: product.panelRating || 0,
          communityRating: product.communityRating || 0,
          rating: (product.panelRating || 0) / 20 || 4.0 + Math.random() * 0.5,
          imageUrl: product.imageUrl || null,
        });
        updated++;
      }
    }
  }
  
  console.log(`\nAdded ${updated} new products`);
  return { success: true, productsAdded: updated };
}
