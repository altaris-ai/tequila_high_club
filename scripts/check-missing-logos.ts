import { db } from "../server/db";
import { brands } from "../shared/schema";

async function checkMissingLogos() {
  console.log("Checking for brands with missing or broken logos...");
  
  const allBrands = await db.select().from(brands);
  
  const brandsWithoutLogos = allBrands.filter(b => 
    !b.imageUrl || 
    b.imageUrl.includes('default_132.jpg') ||
    b.imageUrl === '' ||
    b.imageUrl.includes('placeholder')
  );
  
  const brandsWithLogos = allBrands.filter(b => 
    b.imageUrl && 
    !b.imageUrl.includes('default_132.jpg') &&
    b.imageUrl !== '' &&
    !b.imageUrl.includes('placeholder')
  );
  
  console.log(`\nBrand Logo Status:`);
  console.log(`Total brands: ${allBrands.length}`);
  console.log(`Brands with logos: ${brandsWithLogos.length}`);
  console.log(`Brands missing logos: ${brandsWithoutLogos.length}`);
  
  if (brandsWithoutLogos.length > 0) {
    console.log(`\nBrands needing logos:`);
    brandsWithoutLogos.forEach((brand, index) => {
      console.log(`${index + 1}. ${brand.name} (current: ${brand.imageUrl || 'none'})`);
    });
  }
  
  console.log(`\nBrands with working logos:`);
  brandsWithLogos.forEach((brand, index) => {
    console.log(`${index + 1}. ${brand.name}`);
  });
  
  process.exit(0);
}

checkMissingLogos().catch(console.error);