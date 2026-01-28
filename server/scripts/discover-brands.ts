import * as fs from 'fs';

interface AgaveBrand {
  name: string;
  slug: string;
}

const OUTPUT_FILE = '/tmp/all_agave_brands.json';
const PROGRESS_FILE = '/tmp/discovery_progress.json';

function loadExisting(): AgaveBrand[] {
  try {
    if (fs.existsSync(OUTPUT_FILE)) {
      return JSON.parse(fs.readFileSync(OUTPUT_FILE, 'utf-8'));
    }
  } catch (e) {}
  return [];
}

function loadProgress(): number {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8')).lastId || 0;
    }
  } catch (e) {}
  return 0;
}

async function checkBrandId(id: number): Promise<AgaveBrand | null> {
  const url = `https://www.agavematchmaker.com/brands/${id}`;
  
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      redirect: 'follow',
      signal: controller.signal
    });
    
    clearTimeout(timeout);
    if (!response.ok) return null;
    const html = await response.text();
    
    const titleMatch = html.match(/<title>([^|<]+?)(?:\s*\||\s*-\s*Agave)/i);
    const brandName = titleMatch ? titleMatch[1].trim() : '';
    
    if (!brandName || brandName.toLowerCase().includes('agave matchmaker')) {
      return null;
    }
    
    const finalUrl = response.url;
    const slugMatch = finalUrl.match(/\/brands\/(\d+-[^/?#]+)/);
    const slug = slugMatch ? slugMatch[1] : `${id}-${brandName.toLowerCase().replace(/\s+/g, '-')}`;
    
    return { name: brandName, slug };
  } catch (e) {
    return null;
  }
}

async function main() {
  console.log('=== Fast Brand Discovery ===');
  
  const existingBrands = loadExisting();
  const existingSlugs = new Set(existingBrands.map(b => b.slug));
  const startId = loadProgress() + 1;
  const endId = 10000;
  
  console.log(`Resuming from ID ${startId}, existing brands: ${existingBrands.length}`);
  console.log(`Scanning IDs ${startId}-${endId}...\n`);
  
  const brands = [...existingBrands];
  const BATCH_SIZE = 5;
  const DELAY_MS = 1000;
  
  for (let batchStart = startId; batchStart <= endId; batchStart += BATCH_SIZE) {
    const promises: Promise<{id: number, brand: AgaveBrand | null}>[] = [];
    
    for (let i = 0; i < BATCH_SIZE && batchStart + i <= endId; i++) {
      const id = batchStart + i;
      promises.push(
        checkBrandId(id).then(brand => ({ id, brand }))
      );
    }
    
    try {
      const results = await Promise.all(promises);
      
      for (const { id, brand } of results) {
        if (brand && !existingSlugs.has(brand.slug)) {
          brands.push(brand);
          existingSlugs.add(brand.slug);
          console.log(`[${id}] ${brand.name} (${brand.slug})`);
        }
      }
      
      const lastId = batchStart + BATCH_SIZE - 1;
      fs.writeFileSync(PROGRESS_FILE, JSON.stringify({ lastId }));
      
      if (batchStart % 100 === 1) {
        fs.writeFileSync(OUTPUT_FILE, JSON.stringify(brands, null, 2));
        console.log(`=== Saved ${brands.length} brands (ID ${lastId}/${endId}) ===\n`);
      }
    } catch (e) {
      console.log(`Batch error at ${batchStart}, continuing...`);
    }
    
    await new Promise(r => setTimeout(r, DELAY_MS));
  }
  
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(brands, null, 2));
  console.log(`\n=== DONE: Found ${brands.length} brands ===`);
}

main().catch(console.error);
