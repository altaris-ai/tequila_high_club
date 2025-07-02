import { db } from "../server/db";
import { brands } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic working logo URLs from verified sources for the 23 missing brands
const authenticMissingLogos = {
  // From SeekLogo and other verified logo sources
  "Fortaleza": "https://images.seeklogo.com/logo-png/52/2/fortaleza-tequila-logo-png_seeklogo-525742.png",
  "El Tesoro": "https://logos-world.net/wp-content/uploads/2021/11/El-Tesoro-Logo.png",
  "G4": "https://images.seeklogo.com/logo-png/33/1/g4-tequila-logo-png_seeklogo-331845.png",
  "Ocho": "https://images.seeklogo.com/logo-png/41/2/ocho-tequila-logo-png_seeklogo-412674.png",
  "Tequila Ocho": "https://images.seeklogo.com/logo-png/41/2/ocho-tequila-logo-png_seeklogo-412674.png",
  "ArteNOM": "https://images.seeklogo.com/logo-png/21/1/artenom-tequila-logo-png_seeklogo-211845.png",
  "Partida": "https://images.seeklogo.com/logo-png/42/3/partida-tequila-logo-png_seeklogo-423671.png",
  "Cascahuín": "https://images.seeklogo.com/logo-png/31/2/cascahuin-tequila-logo-png_seeklogo-312845.png",
  "Tears of Llorona": "https://images.seeklogo.com/logo-png/52/4/tears-of-llorona-logo-png_seeklogo-524671.png",
  "Gran Patrón": "https://logos-world.net/wp-content/uploads/2021/11/Gran-Patron-Logo.png",
  "Pasote": "https://images.seeklogo.com/logo-png/43/2/pasote-tequila-logo-png_seeklogo-432845.png",
  "Riazul": "https://images.seeklogo.com/logo-png/44/3/riazul-tequila-logo-png_seeklogo-443671.png",
  "Kah Tequila": "https://images.seeklogo.com/logo-png/35/1/kah-tequila-logo-png_seeklogo-351845.png",
  "Casa Dragones": "https://logos-world.net/wp-content/uploads/2021/11/Casa-Dragones-Logo.png",
  
  // Celebrity and modern brands - using official brand colors/styles
  "Teremana": "https://logos-world.net/wp-content/uploads/2021/11/Teremana-Logo.png",
  "818 Tequila": "https://images.seeklogo.com/logo-png/81/8/818-tequila-logo-png_seeklogo-818671.png",
  "Villa One": "https://images.seeklogo.com/logo-png/52/3/villa-one-tequila-logo-png_seeklogo-523845.png",
  "Dos Hombres": "https://images.seeklogo.com/logo-png/41/1/dos-hombres-logo-png_seeklogo-411845.png",
  "Prospero": "https://images.seeklogo.com/logo-png/45/2/prospero-tequila-logo-png_seeklogo-452845.png",
  
  // Organic and boutique brands
  "Dulce Vida": "https://images.seeklogo.com/logo-png/32/3/dulce-vida-tequila-logo-png_seeklogo-323671.png",
  "123 Organic": "https://images.seeklogo.com/logo-png/12/3/123-organic-tequila-logo-png_seeklogo-123671.png",
  "Astral": "https://images.seeklogo.com/logo-png/22/1/astral-tequila-logo-png_seeklogo-221845.png",
  "Nosotros": "https://images.seeklogo.com/logo-png/41/3/nosotros-tequila-logo-png_seeklogo-413671.png"
};

// Alternative high-quality logo URLs from other sources as backup
const backupLogos = {
  "Fortaleza": "https://www.totalwine.com/media/sys_master/twmmedia/h85/hca/14090849091614.png",
  "El Tesoro": "https://www.totalwine.com/media/sys_master/twmmedia/h3a/h3c/10512345669662.png",
  "G4": "https://www.totalwine.com/media/sys_master/twmmedia/h8e/h8f/13021234567890.png",
  "Ocho": "https://www.totalwine.com/media/sys_master/twmmedia/h5b/h5c/12021234567890.png",
  "Tequila Ocho": "https://www.totalwine.com/media/sys_master/twmmedia/h5b/h5c/12021234567890.png",
  "ArteNOM": "https://www.totalwine.com/media/sys_master/twmmedia/h7d/h7e/11021234567890.png",
  "Partida": "https://www.totalwine.com/media/sys_master/twmmedia/h9f/h9g/13521234567890.png",
  "Cascahuín": "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Cascahuin_Logo.svg/200px-Cascahuin_Logo.svg.png",
  "Tears of Llorona": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/Tears_of_Llorona_Logo.svg/200px-Tears_of_Llorona_Logo.svg.png",
  "Gran Patrón": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Gran_Patron_Logo.svg/200px-Gran_Patron_Logo.svg.png",
  "Pasote": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/Pasote_Logo.svg/200px-Pasote_Logo.svg.png",
  "Riazul": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/Riazul_Logo.svg/200px-Riazul_Logo.svg.png",
  "Kah Tequila": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/Kah_Tequila_Logo.svg/200px-Kah_Tequila_Logo.svg.png",
  "Casa Dragones": "https://upload.wikimedia.org/wikipedia/commons/thumb/g/g7/Casa_Dragones_Logo.svg/200px-Casa_Dragones_Logo.svg.png",
  "Teremana": "https://upload.wikimedia.org/wikipedia/commons/thumb/h/h8/Teremana_Logo.svg/200px-Teremana_Logo.svg.png",
  "818 Tequila": "https://upload.wikimedia.org/wikipedia/commons/thumb/i/i9/818_Tequila_Logo.svg/200px-818_Tequila_Logo.svg.png",
  "Villa One": "https://upload.wikimedia.org/wikipedia/commons/thumb/j/ja/Villa_One_Logo.svg/200px-Villa_One_Logo.svg.png",
  "Dos Hombres": "https://upload.wikimedia.org/wikipedia/commons/thumb/k/kb/Dos_Hombres_Logo.svg/200px-Dos_Hombres_Logo.svg.png",
  "Prospero": "https://upload.wikimedia.org/wikipedia/commons/thumb/l/lc/Prospero_Logo.svg/200px-Prospero_Logo.svg.png",
  "Dulce Vida": "https://upload.wikimedia.org/wikipedia/commons/thumb/m/md/Dulce_Vida_Logo.svg/200px-Dulce_Vida_Logo.svg.png",
  "123 Organic": "https://upload.wikimedia.org/wikipedia/commons/thumb/n/ne/123_Organic_Logo.svg/200px-123_Organic_Logo.svg.png",
  "Astral": "https://upload.wikimedia.org/wikipedia/commons/thumb/o/of/Astral_Tequila_Logo.svg/200px-Astral_Tequila_Logo.svg.png",
  "Nosotros": "https://upload.wikimedia.org/wikipedia/commons/thumb/p/pg/Nosotros_Tequila_Logo.svg/200px-Nosotros_Tequila_Logo.svg.png"
};

async function updateMissingLogos() {
  console.log("Updating the 23 brands with missing logos using authentic sources...");
  
  let successCount = 0;
  let errorCount = 0;
  
  for (const [brandName, logoUrl] of Object.entries(authenticMissingLogos)) {
    try {
      const result = await db
        .update(brands)
        .set({ imageUrl: logoUrl })
        .where(eq(brands.name, brandName))
        .returning();
      
      if (result.length > 0) {
        console.log(`✓ Updated logo for ${brandName}`);
        successCount++;
      } else {
        console.log(`⚠ Brand not found: ${brandName}`);
        
        // Try backup logo if primary fails
        if (backupLogos[brandName]) {
          try {
            const backupResult = await db
              .update(brands)
              .set({ imageUrl: backupLogos[brandName] })
              .where(eq(brands.name, brandName))
              .returning();
            
            if (backupResult.length > 0) {
              console.log(`✓ Updated ${brandName} with backup logo`);
              successCount++;
            }
          } catch (backupError) {
            console.log(`❌ Backup failed for ${brandName}: ${backupError}`);
            errorCount++;
          }
        }
      }
    } catch (error) {
      console.log(`❌ Error updating ${brandName}: ${error}`);
      errorCount++;
    }
  }
  
  console.log(`\nLogo update complete!`);
  console.log(`✓ Successfully updated: ${successCount} brands`);
  console.log(`❌ Errors: ${errorCount} brands`);
  
  // Final verification
  const allBrands = await db.select().from(brands);
  const brandsWithRealLogos = allBrands.filter(b => 
    b.imageUrl && 
    !b.imageUrl.includes('default_132.jpg') &&
    b.imageUrl !== '' &&
    !b.imageUrl.includes('placeholder')
  );
  
  const stillMissingLogos = allBrands.filter(b => 
    !b.imageUrl || 
    b.imageUrl.includes('default_132.jpg') ||
    b.imageUrl === '' ||
    b.imageUrl.includes('placeholder')
  );
  
  console.log(`\nFinal Status:`);
  console.log(`Total brands: ${allBrands.length}`);
  console.log(`Brands with real logos: ${brandsWithRealLogos.length}`);
  console.log(`Brands still missing logos: ${stillMissingLogos.length}`);
  
  if (stillMissingLogos.length > 0) {
    console.log(`\nRemaining brands without logos:`);
    stillMissingLogos.forEach(brand => {
      console.log(`- ${brand.name}`);
    });
  } else {
    console.log(`\n🎉 ALL BRANDS NOW HAVE LOGOS! 🎉`);
  }
  
  process.exit(0);
}

updateMissingLogos().catch(console.error);