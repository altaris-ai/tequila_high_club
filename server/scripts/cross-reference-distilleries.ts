import * as cheerio from 'cheerio';
import { db } from '../db';
import { sql } from 'drizzle-orm';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function fetchDistilleryBrands(nom: string): Promise<string[]> {
  const url = `https://www.agavematchmaker.com/distilleries/${nom}`;
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      }
    });
    
    if (!response.ok) {
      console.log(`  Failed to fetch NOM ${nom}: ${response.status}`);
      return [];
    }
    
    const html = await response.text();
    const $ = cheerio.load(html);
    
    const brandNames: string[] = [];
    
    // Find brand links on the page
    $('a[href^="/brands/"]').each((_, el) => {
      const text = $(el).text().trim();
      if (text && text.length > 1 && !text.includes('View All')) {
        brandNames.push(text);
      }
    });
    
    return [...new Set(brandNames)];
  } catch (error) {
    console.log(`  Error fetching NOM ${nom}:`, error);
    return [];
  }
}

async function main() {
  console.log('=== Cross-Reference Distilleries vs AgaveMatchmaker ===\n');
  
  // Get distilleries with brand count discrepancies using raw SQL via db.execute
  const result = await db.execute(sql`
    SELECT 
      d.id,
      d.nom,
      d.name as distillery_name,
      d.active_brands as claimed_active_brands,
      COALESCE(COUNT(b.id), 0)::int as actual_linked_brands
    FROM distilleries d
    LEFT JOIN brands b ON b.distillery_id = d.id
    GROUP BY d.id, d.nom, d.name, d.active_brands
    HAVING ABS(d.active_brands - COALESCE(COUNT(b.id), 0)) > 3
    ORDER BY ABS(d.active_brands - COALESCE(COUNT(b.id), 0)) DESC
    LIMIT 20
  `);
  
  console.log(`Found ${result.rows.length} distilleries with brand count discrepancies (>3)\n`);
  
  for (const row of result.rows as any[]) {
    const diff = row.claimed_active_brands - row.actual_linked_brands;
    console.log(`NOM ${row.nom}: ${row.distillery_name}`);
    console.log(`  Claimed: ${row.claimed_active_brands} | Actual in DB: ${row.actual_linked_brands} | Diff: ${diff}`);
    
    // Fetch from AgaveMatchmaker
    console.log(`  Checking AgaveMatchmaker...`);
    await delay(3000);
    const agaveBrands = await fetchDistilleryBrands(row.nom);
    console.log(`  AgaveMatchmaker shows: ${agaveBrands.length} brands`);
    
    if (agaveBrands.length > 0 && row.actual_linked_brands === 0) {
      console.log(`  ⚠️ MISSING BRANDS: ${agaveBrands.slice(0, 10).join(', ')}`);
    } else if (agaveBrands.length > 0) {
      console.log(`  Sample: ${agaveBrands.slice(0, 5).join(', ')}`);
    }
    console.log();
  }
  
  console.log('=== Analysis Complete ===');
}

main().catch(console.error);
