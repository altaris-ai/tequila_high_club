import { db } from "../server/db";
import { tequilas } from "../shared/schema";

async function checkTequilaImages() {
  console.log("Checking tequila bottle images...");
  
  const allTequilas = await db.select().from(tequilas);
  
  const tequilasWithImages = allTequilas.filter(t => 
    t.imageUrl && 
    t.imageUrl.includes('tequilamatchmaker.com') &&
    !t.imageUrl.includes('placeholder') &&
    !t.imageUrl.includes('unsplash')
  );
  
  const tequilasWithoutImages = allTequilas.filter(t => 
    !t.imageUrl || 
    t.imageUrl.includes('placeholder') ||
    t.imageUrl.includes('unsplash') ||
    t.imageUrl === ''
  );
  
  console.log(`\nTequila Image Status:`);
  console.log(`Total tequilas: ${allTequilas.length}`);
  console.log(`Tequilas with authentic images: ${tequilasWithImages.length}`);
  console.log(`Tequilas missing images: ${tequilasWithoutImages.length}`);
  
  if (tequilasWithoutImages.length > 0) {
    console.log(`\nTequilas needing bottle images:`);
    tequilasWithoutImages.forEach((tequila, index) => {
      console.log(`${index + 1}. ${tequila.name} (Brand: ${tequila.brand}) - Current: ${tequila.imageUrl || 'none'}`);
    });
  }
  
  if (tequilasWithImages.length > 0) {
    console.log(`\nTequilas with working images (sample):`);
    tequilasWithImages.slice(0, 10).forEach((tequila, index) => {
      console.log(`${index + 1}. ${tequila.name} - ${tequila.imageUrl}`);
    });
  }
  
  process.exit(0);
}

checkTequilaImages().catch(console.error);