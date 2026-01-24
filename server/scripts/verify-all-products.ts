import { db } from '../db';
import { sql } from 'drizzle-orm';

const AGAVE_BASE = 'https://www.agavematchmaker.com';

async function fetchPage(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    if (response.ok) return await response.text();
    return null;
  } catch { return null; }
}

interface AgaveBrand {
  id: number;
  slug: string;
  name: string;
}

async function getAllAgaveBrands(): Promise<AgaveBrand[]> {
  const brands: AgaveBrand[] = [];
  
  for (let page = 1; page <= 100; page++) {
    const url = `${AGAVE_BASE}/brands?filter=In+Production&page=${page}`;
    const html = await fetchPage(url);
    if (!html) break;
    
    const rowRegex = /data-href='\/brands\/(\d+)-([^']+)'/g;
    const nameRegex = /<div class='brand-name'>\s*([^<]+)\s*<\/div>/g;
    
    const rowMatches = [...html.matchAll(rowRegex)];
    const nameMatches = [...html.matchAll(nameRegex)];
    
    if (rowMatches.length === 0) break;
    
    for (let i = 0; i < rowMatches.length; i++) {
      brands.push({
        id: parseInt(rowMatches[i][1]),
        slug: rowMatches[i][2],
        name: nameMatches[i]?.[1]?.trim() || rowMatches[i][2]
      });
    }
    
    if (!html.includes(`page=${page + 1}`)) break;
    await new Promise(r => setTimeout(r, 50));
  }
  
  return brands;
}

function extractProducts(html: string): string[] {
  const products: string[] = [];
  
  // Match: href='/agave_spirits/6265-3-amigos-extra-anejo'
  const regex = /href='\/agave_spirits\/(\d+)-([^']+)'/g;
  let match;
  while ((match = regex.exec(html)) !== null) {
    const slug = match[2];
    // Convert slug to name: 3-amigos-extra-anejo -> 3 Amigos Extra Anejo
    const name = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    products.push(name);
  }
  
  return [...new Set(products)];
}

function similarity(a: string, b: string): number {
  const aWords = new Set(a.toLowerCase().split(/\s+/));
  const bWords = new Set(b.toLowerCase().split(/\s+/));
  let common = 0;
  for (const w of aWords) if (bWords.has(w)) common++;
  return common / Math.max(aWords.size, bWords.size);
}

async function verify() {
  console.log('=== Complete Product Verification ===\n');
  
  const agaveBrands = await getAllAgaveBrands();
  console.log(`Found ${agaveBrands.length} brands on AgaveMatchmaker\n`);
  
  const dbProducts = await db.execute(sql`SELECT brand, COUNT(*) as count FROM tequilas GROUP BY brand`);
  const dbCounts = new Map<string, number>();
  for (const row of dbProducts.rows as any[]) {
    dbCounts.set(row.brand.toLowerCase(), parseInt(row.count));
  }
  
  const issues: any[] = [];
  let checked = 0;
  let totalAgaveProducts = 0;
  let totalDbProducts = 0;
  
  for (const brand of agaveBrands) {
    checked++;
    
    const html = await fetchPage(`${AGAVE_BASE}/brands/${brand.id}-${brand.slug}`);
    const agaveProducts = html ? extractProducts(html) : [];
    const dbCount = dbCounts.get(brand.name.toLowerCase()) || 0;
    
    totalAgaveProducts += agaveProducts.length;
    totalDbProducts += dbCount;
    
    if (agaveProducts.length > dbCount) {
      const dbProductNames = await db.execute(sql`
        SELECT name FROM tequilas WHERE LOWER(brand) = ${brand.name.toLowerCase()}
      `);
      const dbNames = (dbProductNames.rows as any[]).map(r => r.name.toLowerCase());
      
      const missing = agaveProducts.filter(p => {
        const pLower = p.toLowerCase();
        for (const dbName of dbNames) {
          if (dbName === pLower) return false;
          if (dbName.includes(pLower) || pLower.includes(dbName)) return false;
          if (similarity(pLower, dbName) > 0.6) return false;
        }
        return true;
      });
      
      if (missing.length > 0) {
        issues.push({ brand: brand.name, agaveId: brand.id, slug: brand.slug, agaveCount: agaveProducts.length, dbCount, missing });
        console.log(`MISSING: ${brand.name} - Agave: ${agaveProducts.length}, DB: ${dbCount}, Missing: ${missing.length}`);
        for (const p of missing) console.log(`  - ${p}`);
      }
    }
    
    if (checked % 100 === 0) {
      console.log(`Progress: ${checked}/${agaveBrands.length} (${issues.length} issues)`);
    }
    
    await new Promise(r => setTimeout(r, 30));
  }
  
  console.log('\n=== COMPLETE ===');
  console.log(`Brands: ${checked}`);
  console.log(`Total products on Agave: ${totalAgaveProducts}`);
  console.log(`Total products in DB: ${totalDbProducts}`);
  console.log(`Brands with missing products: ${issues.length}`);
  console.log(`Total missing: ${issues.reduce((s, i) => s + i.missing.length, 0)}`);
  
  if (issues.length > 0) {
    console.log('\n=== MISSING PRODUCTS ===');
    console.log(JSON.stringify(issues, null, 2));
  }
  
  return issues;
}

verify().catch(console.error);
