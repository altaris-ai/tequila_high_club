import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";

async function checkAllBrandStatus() {
  console.log("Checking all brand and tequila image status...");
  
  const allBrands = await db.select().from(brands);
  const allTequilas = await db.select().from(tequilas);
  
  console.log(`\nBrand Status Report:`);
  console.log(`Total brands: ${allBrands.length}`);
  
  // Check brands without proper logos
  const brandsNeedingLogos = allBrands.filter(brand => 
    !brand.imageUrl || 
    brand.imageUrl.includes('placeholder') ||
    brand.imageUrl.includes('unsplash') ||
    brand.imageUrl === ''
  );
  
  // Check brands with proper logos
  const brandsWithLogos = allBrands.filter(brand => 
    brand.imageUrl && 
    !brand.imageUrl.includes('placeholder') &&
    !brand.imageUrl.includes('unsplash') &&
    brand.imageUrl !== ''
  );
  
  console.log(`Brands with proper logos: ${brandsWithLogos.length}`);
  console.log(`Brands needing logos: ${brandsNeedingLogos.length}`);
  
  if (brandsNeedingLogos.length > 0) {
    console.log(`\nBrands needing logo fixes:`);
    brandsNeedingLogos.forEach((brand, index) => {
      console.log(`${index + 1}. ${brand.name} (${brand.region}) - Current: ${brand.imageUrl || 'none'}`);
    });
  }
  
  // Check tequila images
  const tequilasNeedingImages = allTequilas.filter(tequila => 
    !tequila.imageUrl || 
    tequila.imageUrl.includes('placeholder') ||
    tequila.imageUrl.includes('unsplash') ||
    tequila.imageUrl === ''
  );
  
  const tequilasWithImages = allTequilas.filter(tequila => 
    tequila.imageUrl && 
    !tequila.imageUrl.includes('placeholder') &&
    !tequila.imageUrl.includes('unsplash') &&
    tequila.imageUrl !== ''
  );
  
  console.log(`\nTequila Image Status:`);
  console.log(`Tequilas with proper images: ${tequilasWithImages.length}`);
  console.log(`Tequilas needing images: ${tequilasNeedingImages.length}`);
  
  if (tequilasNeedingImages.length > 0) {
    console.log(`\nTequilas needing image fixes:`);
    tequilasNeedingImages.forEach((tequila, index) => {
      console.log(`${index + 1}. ${tequila.name} (${tequila.brand}) - Current: ${tequila.imageUrl || 'none'}`);
    });
  }
  
  // Priority brands to fix (alphabetical order after Avión)
  const priorityBrands = [
    "123 Organic", "1800", "Arette", "Casa Dragones", "Casa Noble", 
    "Casamigos", "Centinela", "Clase Azul", "Don Julio", "El Tesoro",
    "Espolòn", "Fortaleza", "G4", "Gran Centenario", "Herradura",
    "Hornitos", "Jose Cuervo", "Kah", "LALO", "Milagro",
    "Ocho", "Partida", "Patrón", "Riazul", "Sauza",
    "Siete Leguas", "Tapatio"
  ];
  
  console.log(`\nNext priority brands to fix (after Avión):`);
  priorityBrands.forEach((brandName, index) => {
    const brand = allBrands.find(b => b.name === brandName);
    if (brand) {
      const needsLogo = !brand.imageUrl || brand.imageUrl.includes('placeholder') || brand.imageUrl.includes('unsplash');
      const brandTequilas = allTequilas.filter(t => t.brand === brandName);
      const tequilasNeedingImages = brandTequilas.filter(t => 
        !t.imageUrl || t.imageUrl.includes('placeholder') || t.imageUrl.includes('unsplash')
      );
      
      console.log(`${index + 1}. ${brandName} - Logo: ${needsLogo ? 'NEEDS FIX' : 'OK'}, Tequila Images: ${tequilasNeedingImages.length}/${brandTequilas.length} need fixing`);
    }
  });
  
  process.exit(0);
}

checkAllBrandStatus().catch(console.error);