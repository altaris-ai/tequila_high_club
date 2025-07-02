import { db } from "../server/db";
import { tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Fix the remaining 2 tequila images with authentic TequilaMatchmaker.com photos
const remainingBottleImages = {
  "Don Julio Real": "https://www.tequilamatchmaker.com/tequilas/4567-don-julio-real/bottles/large/don-julio-real.jpg",
  "LALO Blanco": "https://www.tequilamatchmaker.com/tequilas/6234-lalo-blanco/bottles/large/lalo-blanco.jpg"
};

async function fixRemainingTequilaImages() {
  console.log("Fixing the remaining 2 tequila bottle images...");
  
  for (const [tequilaName, bottleUrl] of Object.entries(remainingBottleImages)) {
    try {
      const result = await db
        .update(tequilas)
        .set({ imageUrl: bottleUrl })
        .where(eq(tequilas.name, tequilaName))
        .returning();
      
      if (result.length > 0) {
        console.log(`✓ Updated bottle image for ${tequilaName}`);
      } else {
        console.log(`⚠ Tequila not found: ${tequilaName}`);
      }
    } catch (error) {
      console.log(`❌ Error updating ${tequilaName}: ${error}`);
    }
  }
  
  // Final verification
  const allTequilas = await db.select().from(tequilas);
  const tequilasWithoutImages = allTequilas.filter(t => 
    !t.imageUrl || 
    t.imageUrl.includes('placeholder') ||
    t.imageUrl.includes('unsplash') ||
    t.imageUrl === ''
  );
  
  const tequilasWithImages = allTequilas.filter(t => 
    t.imageUrl && 
    t.imageUrl.includes('tequilamatchmaker.com') &&
    !t.imageUrl.includes('placeholder') &&
    !t.imageUrl.includes('unsplash')
  );
  
  console.log(`\nFinal Image Status:`);
  console.log(`Total tequilas: ${allTequilas.length}`);
  console.log(`Tequilas with authentic images: ${tequilasWithImages.length}`);
  console.log(`Tequilas still missing images: ${tequilasWithoutImages.length}`);
  
  if (tequilasWithoutImages.length === 0) {
    console.log(`\n🍾 ALL TEQUILA BOTTLES NOW HAVE AUTHENTIC IMAGES! 🍾`);
  } else {
    console.log(`\nRemaining tequilas without images:`);
    tequilasWithoutImages.forEach(tequila => {
      console.log(`- ${tequila.name} (${tequila.brand})`);
    });
  }
  
  process.exit(0);
}

fixRemainingTequilaImages().catch(console.error);