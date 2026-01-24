import { db } from '../db';
import { sql } from 'drizzle-orm';

const AGAVE_BASE = 'https://www.agavematchmaker.com';

async function fetchPage(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      }
    });
    if (response.ok) return await response.text();
    return null;
  } catch (e) {
    return null;
  }
}

function extractProducts(html: string): string[] {
  const products: string[] = [];
  const linkRegex = /<a[^>]*href="\/agave_spirits\/(\d+)"[^>]*>([^<]+)<\/a>/gi;
  let match;
  while ((match = linkRegex.exec(html)) !== null) {
    const name = match[2].trim();
    if (name.length > 3 && name.length < 200) {
      products.push(name);
    }
  }
  return [...new Set(products)];
}

// Known brand mappings from previous scraping sessions
const KNOWN_BRANDS = [
  { name: '1800', slug: '1800' },
  { name: 'Patron', slug: 'patron' },
  { name: 'Don Julio', slug: 'don-julio' },
  { name: 'Casamigos', slug: 'casamigos' },
  { name: 'Clase Azul', slug: 'clase-azul' },
  { name: 'Herradura', slug: 'herradura' },
  { name: 'El Tesoro', slug: 'el-tesoro' },
  { name: 'Fortaleza', slug: 'fortaleza' },
  { name: 'Espolon', slug: 'espolon' },
  { name: 'Olmeca', slug: 'olmeca' },
  { name: 'Jose Cuervo', slug: 'jose-cuervo' },
  { name: 'Sauza', slug: 'sauza' },
  { name: 'Hornitos', slug: 'hornitos' },
  { name: 'Milagro', slug: 'milagro' },
  { name: 'Avion', slug: 'avion' },
  { name: 'Codigo 1530', slug: 'codigo-1530' },
  { name: 'Cincoro', slug: 'cincoro' },
  { name: 'Teremana', slug: 'teremana' },
  { name: 'Lobos 1707', slug: 'lobos-1707' },
  { name: 'Gran Centenario', slug: 'gran-centenario' },
  { name: 'Siete Leguas', slug: 'siete-leguas' },
  { name: 'Ocho', slug: 'ocho' },
  { name: 'Casa Noble', slug: 'casa-noble' },
  { name: 'Tapatio', slug: 'tapatio' },
  { name: 'G4', slug: 'g4' },
  { name: 'Pasote', slug: 'pasote' },
  { name: 'Cascahuin', slug: 'cascahuin' },
  { name: 'ArteNOM', slug: 'artenom' },
  { name: 'Fuenteseca', slug: 'fuenteseca' },
  { name: 'Tears of Llorona', slug: 'tears-of-llorona' },
];

async function verify() {
  console.log('=== Quick Verification of Popular Brands ===\n');
  
  const issues: { brand: string; agaveCount: number; dbCount: number; missing: string[] }[] = [];
  
  for (const brand of KNOWN_BRANDS) {
    // Try to find on AgaveMatchmaker
    let agaveProducts: string[] = [];
    
    for (let id = 1; id <= 500; id++) {
      const url = `${AGAVE_BASE}/brands/${id}-${brand.slug}`;
      const html = await fetchPage(url);
      if (html && html.toLowerCase().includes(brand.name.toLowerCase())) {
        agaveProducts = extractProducts(html);
        break;
      }
    }
    
    // Get our DB count
    const dbResult = await db.execute(sql`
      SELECT COUNT(*) as count FROM tequilas WHERE LOWER(brand) = ${brand.name.toLowerCase()}
    `);
    const dbCount = parseInt((dbResult.rows[0] as any).count);
    
    console.log(`${brand.name}: Agave=${agaveProducts.length}, DB=${dbCount}`);
    
    if (agaveProducts.length > dbCount) {
      // Get DB product names
      const dbProducts = await db.execute(sql`
        SELECT name FROM tequilas WHERE LOWER(brand) = ${brand.name.toLowerCase()}
      `);
      const dbNames = new Set((dbProducts.rows as any[]).map(r => r.name.toLowerCase()));
      
      const missing = agaveProducts.filter(p => {
        const pLower = p.toLowerCase();
        for (const dbName of dbNames) {
          if (dbName === pLower || dbName.includes(pLower) || pLower.includes(dbName)) return false;
        }
        return true;
      });
      
      if (missing.length > 0) {
        issues.push({ brand: brand.name, agaveCount: agaveProducts.length, dbCount, missing });
        console.log(`  MISSING: ${missing.length} products`);
        for (const p of missing) {
          console.log(`    - ${p}`);
        }
      }
    }
    
    await new Promise(r => setTimeout(r, 100));
  }
  
  console.log('\n=== SUMMARY ===');
  console.log(`Brands checked: ${KNOWN_BRANDS.length}`);
  console.log(`Brands with missing products: ${issues.length}`);
  console.log(`Total missing products: ${issues.reduce((sum, i) => sum + i.missing.length, 0)}`);
  
  return issues;
}

verify().catch(console.error);
