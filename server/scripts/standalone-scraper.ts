import { db } from '../db';
import { brands, tequilas } from '@shared/schema';
import { eq, lt, sql } from 'drizzle-orm';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

interface ProductData {
  name: string;
  type: string;
  agaveType?: string;
  abv?: string;
  price?: string;
  imageUrl?: string;
  description?: string;
}

async function scrapeProductsForBrand(brandName: string): Promise<ProductData[]> {
  const searchUrl = `https://www.agavematchmaker.com/search?q=${encodeURIComponent(brandName)}`;
  
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(searchUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      
      if (!response.ok) {
        console.log(`  Retry ${attempt}/3: HTTP ${response.status}`);
        await delay(3000);
        continue;
      }
      
      const html = await response.text();
      const products: ProductData[] = [];
      
      // Parse product cards from search results
      const productCardRegex = /<div class="product-card"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/g;
      const nameRegex = /<h3[^>]*class="[^"]*product-name[^"]*"[^>]*>([^<]+)<\/h3>/;
      const typeRegex = /<span[^>]*class="[^"]*product-type[^"]*"[^>]*>([^<]+)<\/span>/;
      const priceRegex = /\$[\d,.]+/;
      const imageRegex = /<img[^>]*src="([^"]+)"[^>]*>/;
      
      // Alternative: parse from structured data or table
      const rowRegex = /<tr[^>]*class="[^"]*product[^"]*"[^>]*>([\s\S]*?)<\/tr>/gi;
      let match;
      
      while ((match = rowRegex.exec(html)) !== null) {
        const row = match[1];
        const nameMatch = row.match(/<td[^>]*>([^<]+)<\/td>/);
        const typeMatch = row.match(/(?:Blanco|Reposado|Añejo|Extra Añejo|Joven|Cristalino)/i);
        
        if (nameMatch) {
          products.push({
            name: nameMatch[1].trim(),
            type: typeMatch ? typeMatch[0] : 'Blanco'
          });
        }
      }
      
      // Also try parsing product links
      const linkRegex = /<a[^>]*href="\/tequila\/([^"]+)"[^>]*>([^<]+)<\/a>/gi;
      while ((match = linkRegex.exec(html)) !== null) {
        const name = match[2].trim();
        if (name && !products.find(p => p.name === name)) {
          const typeMatch = name.match(/(?:Blanco|Reposado|Añejo|Extra Añejo|Joven|Cristalino)/i);
          products.push({
            name,
            type: typeMatch ? typeMatch[0] : 'Blanco'
          });
        }
      }
      
      return products;
    } catch (error: any) {
      console.log(`  Error: ${error.message}`);
      await delay(2000);
    }
  }
  
  return [];
}

function normalizeType(type: string): string {
  const normalized = type.toLowerCase().trim();
  if (normalized.includes('extra') && normalized.includes('añejo')) return 'Extra Añejo';
  if (normalized.includes('anejo') || normalized.includes('añejo')) return 'Añejo';
  if (normalized.includes('reposado')) return 'Reposado';
  if (normalized.includes('cristalino')) return 'Cristalino';
  if (normalized.includes('joven')) return 'Joven';
  return 'Blanco';
}

async function main() {
  console.log('=== Standalone Scraper ===');
  console.log(`Started at: ${new Date().toISOString()}`);
  
  // Get brands with few products
  const brandsWithFewProducts = await db
    .select({
      id: brands.id,
      name: brands.name,
      productCount: sql<number>`(SELECT COUNT(*) FROM ${tequilas} WHERE ${tequilas.brandId} = ${brands.id})`
    })
    .from(brands)
    .where(sql`(SELECT COUNT(*) FROM ${tequilas} WHERE ${tequilas.brandId} = ${brands.id}) < 2`)
    .orderBy(brands.name);
  
  console.log(`Found ${brandsWithFewProducts.length} brands with few products\n`);
  
  let totalAdded = 0;
  let brandsProcessed = 0;
  
  for (const brand of brandsWithFewProducts) {
    brandsProcessed++;
    console.log(`[${brandsProcessed}/${brandsWithFewProducts.length}] Scraping: ${brand.name}`);
    
    const products = await scrapeProductsForBrand(brand.name);
    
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
              type: normalizeType(product.type),
              category: 'Tequila',
              description: product.description || `${product.name} from ${brand.name}`,
              imageUrl: product.imageUrl || null,
              rating: 0,
              priceRange: product.price || null
            });
            totalAdded++;
          }
        } catch (error: any) {
          console.log(`  Error adding ${product.name}: ${error.message}`);
        }
      }
    }
    
    // Progress update every 50 brands
    if (brandsProcessed % 50 === 0) {
      const currentCount = await db.select({ count: sql<number>`COUNT(*)` }).from(tequilas);
      console.log(`\n--- Progress: ${brandsProcessed}/${brandsWithFewProducts.length} brands, ${currentCount[0].count} total products ---\n`);
    }
    
    // Delay between requests to avoid rate limiting
    await delay(1500);
  }
  
  const finalCount = await db.select({ count: sql<number>`COUNT(*)` }).from(tequilas);
  console.log(`\n=== Scraping Complete ===`);
  console.log(`Total products added: ${totalAdded}`);
  console.log(`Total products in database: ${finalCount[0].count}`);
  console.log(`Finished at: ${new Date().toISOString()}`);
}

main().catch(console.error);
