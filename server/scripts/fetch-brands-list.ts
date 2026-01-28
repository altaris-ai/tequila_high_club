import * as fs from 'fs';
import * as cheerio from 'cheerio';

interface AgaveBrand {
  name: string;
  slug: string;
}

async function fetchBrandsPage(page: number): Promise<string> {
  const url = `https://www.agavematchmaker.com/brands?page=${page}`;
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });
  return response.text();
}

async function extractBrands(html: string): Promise<AgaveBrand[]> {
  const $ = cheerio.load(html);
  const brands: AgaveBrand[] = [];
  
  $('a[href^="/brands/"]').each((_, el) => {
    const href = $(el).attr('href');
    const name = $(el).text().trim();
    if (href && name && href !== '/brands') {
      const slug = href.replace('/brands/', '');
      if (slug.match(/^\d+-/)) {
        brands.push({ name, slug });
      }
    }
  });
  
  return brands;
}

async function main() {
  console.log('Fetching brand list from AgaveMatchmaker...');
  const allBrands: AgaveBrand[] = [];
  const seenSlugs = new Set<string>();
  
  for (let page = 1; page <= 150; page++) {
    process.stdout.write(`Page ${page}... `);
    const html = await fetchBrandsPage(page);
    const brands = await extractBrands(html);
    
    let added = 0;
    for (const brand of brands) {
      if (!seenSlugs.has(brand.slug)) {
        seenSlugs.add(brand.slug);
        allBrands.push(brand);
        added++;
      }
    }
    console.log(`found ${added} new brands`);
    
    if (brands.length === 0 || added === 0) {
      console.log(`No more brands found on page ${page}`);
      break;
    }
    
    await new Promise(r => setTimeout(r, 500));
  }
  
  console.log(`Total brands found: ${allBrands.length}`);
  fs.writeFileSync('/tmp/all_agave_brands.json', JSON.stringify(allBrands, null, 2));
  console.log('Saved to /tmp/all_agave_brands.json');
}

main().catch(console.error);
