import { db } from '../db';
import { sql } from 'drizzle-orm';
import { tequilas } from '../../shared/schema';

// Missing products identified from the verification
const MISSING_PRODUCTS = [
  { brand: "Dulce Vida", products: ["Dulce Vida Blanco 80 Proof", "Dulce Vida Blanco", "Dulce Vida Reposado", "Dulce Vida Reposado 80 Proof", "Dulce Vida Anejo", "Dulce Vida Anejo Lone Star Edition", "Dulce Vida Tequila Anejo Rocky Mountain Edition", "Dulce Vida Extra Anejo", "Dulce Vida 5 Year Extra Anejo"] },
  { brand: "Espero", products: ["Espero Blanco"] },
  { brand: "Leyenda de Mexico", products: ["Leyenda De Mexico Extra Anejo 9 Year"] },
  { brand: "Lost Lore", products: ["Lost Lore Valley Blanco", "Lost Lore Reposado Devil S Liquor Single Barrel", "Lost Lore Tequila Blanco", "Lost Lore Tahona Blanco", "Lost Lore On Premise Blanco", "Lost Lore Blanco High Proof", "Lost Lore Blanco Still Strength", "Lost Lore Long Island Lou Single Barrel Blanco", "Lost Lore Tequila Joven", "Lost Lore Tequila Reposado", "Lost Lore Reposado High Proof", "Lost Lore Reposado Amburana", "Lost Lore Westbound Reposado", "Lost Lore Reposado Pyrolou Single Barrel", "Lost Lore Reposado Rested Series Stout", "Lost Lore Reposado Rested Series Barleywine", "Lost Lore Tequila Anejo"] },
  { brand: "Madre Desde Siempre", products: ["Madre Tequila Blanco"] },
  { brand: "Mala Vida", products: ["Mala Vida Blanco", "Mala Vida Reposado", "Mala Vida Anejo", "Mala Vida Extra Anejo Limited Edition"] },
  { brand: "Mascota Tequila", products: ["Mascota Tequila Blanco", "Mascota Tequila Reposado", "Mascota Tequila Anejo"] },
  { brand: "Mijenta Tequila", products: ["Mijenta Tequila Blanco", "Mijenta Blanco Maestra Selection No 1", "Mijenta Blanco Maestra Selection No 2", "Mijenta Reposado Symphony Series No 2", "Mijenta Tequila Reposado", "Mijenta Tequila Anejo", "Mijenta Cristalino Tequila Reposado"] },
  { brand: "Montagave", products: ["Montagave Anejo Exploracion Volume Ii", "Montagave Exploracion Volume I Anejo"] },
  { brand: "Not A Celebrity Tequila", products: ["Not A Celebrity Tequila Blanco"] },
  { brand: "Nueveuno", products: ["Nueveuno Tequila Blanco", "Nueveuno Tequila Reposado", "Nueveuno Tequila Anejo Deep", "Nueveuno Tequila Anejo", "Nueveuno Tequila Reposado Deep"] },
  { brand: "Siembra Valles", products: ["Siembra Valles Aniversario Joven", "Siembra Valles Tequila Anejo", "Siembra Valles High Proof Blanco", "Siembra Valles High Proof Tahona Blanco"] },
  { brand: "Siempre Tequila", products: ["Siempre Exclusivo Conexiones", "Siempre Tequila Plata 1414", "Siempre Tequila Supremo Blanco", "Siempre Tequila Supremo Tahona", "Siempre Tequila Reposado 1414", "Siempre Tequila Anejo 1414", "Siempre Rebel Cask Anejo Long Island Lou", "Siempre Exclusivo Edicion Especial Vivo", "Siempre Exclusivo Edicion Especial Muerto", "Siempre Tequila Rebel Cask Reposado", "Siempre Tequila Rebel Cask New American Oak", "Siempre Tequila Rebel Cask Mythology Bourbon", "Siempre Tequila Rebel Cask Bordeaux Sauternes", "Siempre Tequila Rebel Cask New French Oak", "Siempre Tequila Plata 1438", "Siempre Tequila Reposado 1438", "Siempre Tequila Anejo 1438"] },
  { brand: "Siete Leguas", products: ["D Antano", "Siete Leguas Single Barrel Extra Anejo", "Siete Leguas Etiqueta Negra Anejo"] },
  { brand: "Socorro", products: ["Socorro Tequila Anejo", "Socorro Tequila Extra Anejo 5 Anos", "Socorro Tequila Blanco Square Label", "Socorro Tequila Reposado Square Label", "Socorro Tequila Anejo Square Label"] },
  { brand: "Tanteo", products: ["Tanteo Habanero", "Tanteo Chipotle", "Tanteo Cocoa", "Tanteo Tropical", "Tanteo Jalapeno"] },
  { brand: "Tepozán", products: ["Tepozan Extra Anejo", "Tepozan Blanco", "Tepozan Reposado", "Tepozan Anejo"] },
];

function detectType(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes('extra anejo') || lower.includes('extra añejo')) return 'Extra Añejo';
  if (lower.includes('anejo') || lower.includes('añejo')) return 'Añejo';
  if (lower.includes('reposado')) return 'Reposado';
  if (lower.includes('cristalino')) return 'Cristalino';
  if (lower.includes('joven')) return 'Joven';
  if (lower.includes('blanco') || lower.includes('plata') || lower.includes('silver')) return 'Blanco';
  return 'Blanco';
}

async function addMissingProducts() {
  console.log('=== Adding Known Missing Products ===\n');
  
  let added = 0;
  let skipped = 0;
  
  for (const entry of MISSING_PRODUCTS) {
    // Get brand info
    const brandResult = await db.execute(sql`
      SELECT id, nom, region FROM brands WHERE name = ${entry.brand} LIMIT 1
    `);
    
    if (brandResult.rows.length === 0) {
      console.log(`Brand not found: ${entry.brand}`);
      continue;
    }
    
    const brand = brandResult.rows[0] as any;
    
    // Get existing products for this brand
    const existingResult = await db.execute(sql`
      SELECT name FROM tequilas WHERE LOWER(brand) = ${entry.brand.toLowerCase()}
    `);
    const existingNames = new Set((existingResult.rows as any[]).map(r => r.name.toLowerCase()));
    
    for (const productName of entry.products) {
      // Check if exists
      if (existingNames.has(productName.toLowerCase())) {
        skipped++;
        continue;
      }
      
      try {
        await db.insert(tequilas).values({
          name: productName,
          brand: entry.brand,
          brandId: brand.id,
          type: detectType(productName),
          category: 'Tequila',
          nom: brand.nom,
          region: brand.region,
          agaveType: 'Tequilana Weber',
        });
        added++;
        console.log(`Added: ${productName}`);
      } catch (e) {
        skipped++;
      }
    }
  }
  
  console.log(`\n=== COMPLETE ===`);
  console.log(`Added: ${added}`);
  console.log(`Skipped (already exist): ${skipped}`);
  
  // Final stats
  const stats = await db.execute(sql`
    SELECT COUNT(*) as count FROM tequilas
  `);
  console.log(`Total products now: ${(stats.rows[0] as any).count}`);
}

addMissingProducts().catch(console.error);
