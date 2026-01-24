import * as cheerio from 'cheerio';

async function test() {
  // Directly fetch Superbird page
  const brandUrl = 'https://www.agavematchmaker.com/brands/2954-superbird';
  console.log('Fetching:', brandUrl);
  
  const res = await fetch(brandUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept': 'text/html'
    }
  });
  
  console.log('Status:', res.status);
  
  const html = await res.text();
  const $ = cheerio.load(html);
  
  console.log('\nProducts found:');
  
  // Find products in product list
  $('.product-list__item').each((_, el) => {
    const h2 = $(el).find('h2').text().trim();
    if (h2) console.log('  -', h2);
  });
  
  // Also check all h2 elements
  console.log('\nAll h2 elements:');
  $('h2').each((_, el) => {
    const text = $(el).text().trim();
    if (text && text.length > 2) console.log('  h2:', text);
  });
}

test().catch(console.error);
