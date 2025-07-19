import { parse } from 'node-html-parser';
import fs from 'fs/promises';
import path from 'path';

interface BottleRaidersProduct {
  name: string;
  url: string;
  type: string;
  rating: number | null;
  priceRange: string;
  brandName: string;
  imageUrl?: string;
  distiller?: string;
  bottler?: string;
  abv?: string;
  age?: string;
  description?: string;
}

// Function to extract brand name from product name
function extractBrandName(productName: string): string {
  // Common patterns for brand names
  const patterns = [
    // Handle numbered brands like "123 Organic"
    /^(\d+\s+[A-Za-z]+)/,
    // Handle regular brands (first 1-3 words before type indicators)
    /^([A-Za-z0-9]+(?:\s+[A-Za-z0-9]+){0,2})/
  ];
  
  // Remove common type indicators to help isolate brand
  const typeIndicators = ['Tequila', 'Añejo', 'Reposado', 'Blanco', 'Extra', 'Cristalino', 'Joven', 'Silver', 'Gold'];
  let cleanName = productName;
  
  for (const pattern of patterns) {
    const match = cleanName.match(pattern);
    if (match) {
      let brand = match[1].trim();
      // Remove type indicators from the end
      for (const indicator of typeIndicators) {
        if (brand.endsWith(' ' + indicator)) {
          brand = brand.slice(0, -(indicator.length + 1));
        }
      }
      return brand;
    }
  }
  
  // Fallback: take first two words
  const words = productName.split(' ');
  return words.slice(0, 2).join(' ');
}

// Function to determine tequila type
function determineTequilaType(productName: string, type: string): string {
  const name = productName.toLowerCase();
  
  if (name.includes('cristalino')) return 'Cristalino';
  if (name.includes('extra añejo') || name.includes('extra anejo')) return 'Extra Añejo';
  if (name.includes('añejo') || name.includes('anejo')) return 'Añejo';
  if (name.includes('reposado')) return 'Reposado';
  if (name.includes('blanco') || name.includes('silver') || name.includes('plata')) return 'Blanco';
  if (name.includes('joven') || name.includes('gold')) return 'Joven';
  
  // Use the type from the page if no match
  return type;
}

// Function to convert price range to numeric value
function getPriceValue(priceRange: string): number {
  const ranges: { [key: string]: number } = {
    '$1 to $29': 20,
    '$30 to $59': 45,
    '$60 to $99': 80,
    '$100 to $199': 150,
    '$200+': 300
  };
  return ranges[priceRange] || 50;
}

async function fetchPage(pageNum: number): Promise<string> {
  const url = `https://bottleraiders.com/archive/page/${pageNum}/?variety=agave`;
  console.log(`Fetching page ${pageNum}...`);
  
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.text();
  } catch (error) {
    console.error(`Error fetching page ${pageNum}:`, error);
    throw error;
  }
}

async function scrapeProductDetails(url: string): Promise<Partial<BottleRaidersProduct>> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const html = await response.text();
    const root = parse(html);
    
    const details: Partial<BottleRaidersProduct> = {};
    
    // Extract image
    const imgElement = root.querySelector('.spirit-header img');
    if (imgElement) {
      details.imageUrl = imgElement.getAttribute('src') || undefined;
    }
    
    // Extract details from the info section
    const distillerElement = root.querySelector('.spirit-meta-item:contains("Distiller:") + .spirit-meta-value');
    if (distillerElement) {
      details.distiller = distillerElement.text.trim();
    }
    
    const bottlerElement = root.querySelector('.spirit-meta-item:contains("Bottler:") + .spirit-meta-value');
    if (bottlerElement) {
      details.bottler = bottlerElement.text.trim();
    }
    
    const abvElement = root.querySelector('.spirit-meta-item:contains("ABV:") + .spirit-meta-value');
    if (abvElement) {
      details.abv = abvElement.text.trim();
    }
    
    const ageElement = root.querySelector('.spirit-meta-item:contains("Age:") + .spirit-meta-value');
    if (ageElement) {
      details.age = ageElement.text.trim();
    }
    
    // Extract description (usually the first paragraph after the header)
    const descriptionElement = root.querySelector('.spirit-content p');
    if (descriptionElement) {
      details.description = descriptionElement.text.trim();
    }
    
    return details;
  } catch (error) {
    console.error(`Error fetching product details from ${url}:`, error);
    return {};
  }
}

async function scrapePage(pageNum: number): Promise<BottleRaidersProduct[]> {
  const html = await fetchPage(pageNum);
  const root = parse(html);
  
  const products: BottleRaidersProduct[] = [];
  
  // Find all table rows (skip header)
  const rows = root.querySelectorAll('table tbody tr');
  
  for (const row of rows) {
    const cells = row.querySelectorAll('td');
    if (cells.length >= 4) {
      const nameCell = cells[0];
      const typeCell = cells[1];
      const ratingCell = cells[2];
      const priceCell = cells[3];
      
      const nameLink = nameCell.querySelector('a');
      if (nameLink) {
        const name = nameLink.text.trim();
        const url = nameLink.getAttribute('href') || '';
        const type = typeCell.text.trim();
        const ratingText = ratingCell.text.trim();
        const rating = ratingText === 'TBD' ? null : parseInt(ratingText);
        const priceRange = priceCell.text.trim();
        
        const product: BottleRaidersProduct = {
          name,
          url,
          type: determineTequilaType(name, type),
          rating,
          priceRange,
          brandName: extractBrandName(name)
        };
        
        products.push(product);
      }
    }
  }
  
  return products;
}

async function scrapeAllPages(): Promise<BottleRaidersProduct[]> {
  const totalPages = 75; // As shown in the pagination
  const allProducts: BottleRaidersProduct[] = [];
  
  // Scrape pages in batches to avoid overwhelming the server
  const batchSize = 5;
  for (let i = 1; i <= totalPages; i += batchSize) {
    const batch = [];
    for (let j = i; j < Math.min(i + batchSize, totalPages + 1); j++) {
      batch.push(scrapePage(j));
    }
    
    const batchResults = await Promise.all(batch);
    for (const products of batchResults) {
      allProducts.push(...products);
    }
    
    console.log(`Scraped ${allProducts.length} products so far...`);
    
    // Add a small delay between batches
    if (i + batchSize <= totalPages) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  return allProducts;
}

async function enrichWithDetails(products: BottleRaidersProduct[]): Promise<BottleRaidersProduct[]> {
  console.log('Enriching products with detailed information...');
  
  // Only enrich a sample for now (first 10 products)
  const sampleSize = 10;
  const enrichedProducts = [...products];
  
  for (let i = 0; i < Math.min(sampleSize, products.length); i++) {
    const product = enrichedProducts[i];
    console.log(`Fetching details for ${product.name}...`);
    
    const details = await scrapeProductDetails(product.url);
    Object.assign(product, details);
    
    // Add delay to be respectful
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  return enrichedProducts;
}

async function main() {
  try {
    console.log('Starting Bottle Raiders scraper...');
    
    // Scrape all pages
    const products = await scrapeAllPages();
    console.log(`Scraped ${products.length} total products`);
    
    // Filter for tequila only (exclude mezcal, sotol, etc)
    const tequilaProducts = products.filter(p => 
      p.type.includes('Tequila') || 
      ['Blanco', 'Reposado', 'Añejo', 'Extra Añejo', 'Cristalino', 'Joven'].includes(p.type)
    );
    console.log(`Found ${tequilaProducts.length} tequila products`);
    
    // Enrich with details (sample only for now)
    const enrichedProducts = await enrichWithDetails(tequilaProducts);
    
    // Save to JSON file
    const outputPath = path.join(process.cwd(), 'data', 'bottle-raiders-tequilas.json');
    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    await fs.writeFile(outputPath, JSON.stringify(enrichedProducts, null, 2));
    
    console.log(`Saved ${enrichedProducts.length} products to ${outputPath}`);
    
    // Generate summary
    const brands = new Set(enrichedProducts.map(p => p.brandName));
    console.log(`\nSummary:`);
    console.log(`- Total tequilas: ${enrichedProducts.length}`);
    console.log(`- Unique brands: ${brands.size}`);
    console.log(`- Products with ratings: ${enrichedProducts.filter(p => p.rating !== null).length}`);
    
  } catch (error) {
    console.error('Scraping failed:', error);
    process.exit(1);
  }
}

// Run the scraper
main();