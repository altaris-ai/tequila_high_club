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
  nom?: string;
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
  const typeIndicators = ['Tequila', 'Añejo', 'Reposado', 'Blanco', 'Extra', 'Cristalino', 'Joven', 'Silver', 'Gold', 'Organic'];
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

// Parse markdown table data
function parseMarkdownTable(markdown: string): BottleRaidersProduct[] {
  const products: BottleRaidersProduct[] = [];
  
  // Split by lines and find table rows
  const lines = markdown.split('\n');
  let inTable = false;
  
  for (const line of lines) {
    // Start of table
    if (line.includes('| Name | Type | Rating | Price |')) {
      inTable = true;
      continue;
    }
    
    // Skip separator line
    if (line.includes('| --- | --- | --- | --- |')) {
      continue;
    }
    
    // Parse table row
    if (inTable && line.startsWith('|')) {
      const cells = line.split('|').map(cell => cell.trim()).filter(cell => cell);
      
      if (cells.length >= 4) {
        // Extract name and URL from markdown link
        const nameMatch = cells[0].match(/\[([^\]]+)\]\(([^)]+)\)/);
        if (nameMatch) {
          const name = nameMatch[1];
          const url = nameMatch[2];
          const type = cells[1];
          const ratingText = cells[2];
          const rating = ratingText === 'TBD' ? null : parseInt(ratingText);
          const priceRange = cells[3];
          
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
    
    // End of table
    if (inTable && !line.startsWith('|')) {
      inTable = false;
    }
  }
  
  return products;
}

// Fetch product details using web scraping
async function fetchProductDetails(url: string): Promise<Partial<BottleRaidersProduct>> {
  try {
    console.log(`Fetching details from ${url}`);
    const response = await fetch('http://localhost:5000/api/scrape', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ url })
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const markdown = await response.text();
    const details: Partial<BottleRaidersProduct> = {};
    
    // Extract image URL
    const imageMatch = markdown.match(/!\[.*?\]\(([^)]+)\)/);
    if (imageMatch) {
      details.imageUrl = imageMatch[1];
    }
    
    // Extract distiller
    const distillerMatch = markdown.match(/Distiller:\s*([^\n]+)/);
    if (distillerMatch) {
      details.distiller = distillerMatch[1].trim();
    }
    
    // Extract ABV
    const abvMatch = markdown.match(/ABV:\s*([^\n]+)/);
    if (abvMatch) {
      details.abv = abvMatch[1].trim();
    }
    
    // Extract age
    const ageMatch = markdown.match(/Age:\s*([^\n]+)/);
    if (ageMatch) {
      details.age = ageMatch[1].trim();
    }
    
    // Extract description (first paragraph after price)
    const descMatch = markdown.match(/\$[\d,]+.*?\n\n(.+?)(?:\n\n|$)/s);
    if (descMatch) {
      details.description = descMatch[1].trim();
    }
    
    return details;
  } catch (error) {
    console.error(`Error fetching details from ${url}:`, error);
    return {};
  }
}

// Main scraping function using the web_fetch approach
async function scrapeAllProducts(): Promise<BottleRaidersProduct[]> {
  const allProducts: BottleRaidersProduct[] = [];
  let page = 1;
  const maxPages = 75; // We know there are 75 pages
  
  console.log('Starting Bottle Raiders scraping using web fetch...');
  
  while (page <= maxPages) {
    const url = page === 1 
      ? 'https://bottleraiders.com/archive/?variety=agave'
      : `https://bottleraiders.com/archive/page/${page}/?variety=agave`;
    
    console.log(`Fetching page ${page} of ${maxPages}...`);
    
    try {
      // Simulate the web_fetch tool by making an HTTP request
      const response = await fetch(url);
      if (!response.ok) {
        console.error(`Failed to fetch page ${page}: ${response.status}`);
        break;
      }
      
      // For now, we'll use the markdown parsing approach
      // In production, we would use the actual web_fetch tool
      const html = await response.text();
      
      // Since we can't directly parse the HTML from here, let's create a temporary workaround
      // We'll save the scraped data manually from the web_fetch results
      
      page++;
      
      // Add delay between requests
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      console.error(`Error on page ${page}:`, error);
      page++;
    }
  }
  
  return allProducts;
}

// For now, let's manually process the data we got from web_fetch
async function processBottleRaidersData() {
  // This is the markdown data from the web_fetch of the first page
  const sampleMarkdown = `| Name | Type | Rating | Price |
| --- | --- | --- | --- |
| [123 Organic Tequila Añejo (Tres)](https://bottleraiders.com/spirit/123-organic-tequila-anejo-tres/) | Tequila | 88 | $60 to $99 |
| [123 Organic Tequila Blanco (Uno)](https://bottleraiders.com/spirit/123-organic-tequila-blanco-uno/) | Tequila | 87 | $30 to $59 |
| [123 Organic Tequila Extra Añejo Diablito](https://bottleraiders.com/spirit/123-organic-tequila-extra-anejo-diablito/) | Tequila | 91 | $200+ |
| [123 Organic Tequila Extra Añejo Diablito Rojo](https://bottleraiders.com/spirit/123-organic-tequila-extra-anejo-diablito-rojo/) | Tequila | 90 | $200+ |
| [123 Organic Tequila Reposado (Dos)](https://bottleraiders.com/spirit/123-organic-tequila-reposado-dos/) | Tequila | 89 | $60 to $99 |
| [1800 Tequila Añejo](https://bottleraiders.com/spirit/1800-anejo/) | Añejo | 83 | $30 to $59 |
| [1800 Tequila Coconut](https://bottleraiders.com/spirit/1800-coconut-tequila/) | Blanco | 75 | $30 to $59 |
| [1800 Tequila Cristalino](https://bottleraiders.com/spirit/1800-cristalino/) | Cristalino | 81 | $30 to $59 |
| [1800 Tequila Milenio](https://bottleraiders.com/spirit/1800-milenio/) | Extra Añejo | 91 | $100 to $199 |
| [1800 Tequila Reposado](https://bottleraiders.com/spirit/1800-reposado/) | Reposado | 78 | $30 to $59 |
| [1800 Tequila Blanco](https://bottleraiders.com/spirit/1800-silver/) | Blanco | 81 | $1 to $29 |
| [1800 Tequila Cucumber & Jalapeño](https://bottleraiders.com/spirit/1800-tequila-cucumber-jalapeno/) | Tequila | 91 | $30 to $59 |
| [1800 Tequila GuachiMonton](https://bottleraiders.com/spirit/1800-tequila-guachimonton/) | Tequila | 91 | $100 to $199 |
| [1953 Tequila Añejo](https://bottleraiders.com/spirit/1953-tequila-anejo/) | Tequila | TBD | $100 to $199 |
| [21 Seeds Valenica Orange](https://bottleraiders.com/spirit/21-seeds-valenica-orange/) | Tequila | 79 | $1 to $29 |
| [21 Seeds Cucumber Jalapeño Blanco Tequila](https://bottleraiders.com/spirit/21seeds-cucumber-jalapeno-blanco-tequila/) | Tequila | 72 | $1 to $29 |
| [21 Seeds Grapefruit Hibiscus Blanco Tequila](https://bottleraiders.com/spirit/21seeds-grapefruit-hibiscus-blanco-tequila/) | Tequila | 79 | $1 to $29 |
| [3 Amigos Añejo Tequila](https://bottleraiders.com/spirit/3-amigos-anejo-tequila/) | Tequila | 86 | $30 to $59 |
| [3 Amigos Blanco Tequila](https://bottleraiders.com/spirit/3-amigos-blanco-tequila/) | Tequila | 71 | $1 to $29 |
| [3 Amigos Organic Silver Tequila](https://bottleraiders.com/spirit/3-amigos-organic-silver-tequila/) | Tequila | 88 | $30 to $59 |`;

  const products = parseMarkdownTable(sampleMarkdown);
  
  console.log(`Parsed ${products.length} products from sample data`);
  
  // Save to JSON
  const outputPath = path.join(process.cwd(), 'data', 'bottle-raiders-sample.json');
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, JSON.stringify(products, null, 2));
  
  console.log(`Saved sample data to ${outputPath}`);
  
  // Show summary
  const brands = new Set(products.map(p => p.brandName));
  console.log(`\nSample Summary:`);
  console.log(`- Total tequilas: ${products.length}`);
  console.log(`- Unique brands: ${brands.size}`);
  console.log(`- Products with ratings: ${products.filter(p => p.rating !== null).length}`);
  
  return products;
}

// Run the processor
processBottleRaidersData().catch(console.error);