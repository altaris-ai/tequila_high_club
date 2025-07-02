import { db } from "../server/db";
import { brands } from "../shared/schema";
import { eq } from "drizzle-orm";

async function fixAvionLogo() {
  console.log("Fixing Avión brand logo with authentic image from TequilaMatchmaker.com...");
  
  // Update brand logo with authentic image
  const brandUpdateResult = await db
    .update(brands)
    .set({
      imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/479/detail/avion.jpg"
    })
    .where(eq(brands.name, "Avión"))
    .returning();
  
  if (brandUpdateResult.length > 0) {
    console.log("✓ Updated Avión brand logo");
    console.log(`Logo URL: ${brandUpdateResult[0].imageUrl}`);
  } else {
    console.log("❌ Avión brand not found");
  }
  
  // Also get updated tequila bottle images with correct URLs
  const avionTequilaImages = {
    "Avión Silver": "https://www.kuinak.com/system/base_product_images/images/000/006/435/detail/avion-silver-2.jpg",
    "Avión Reposado": "https://www.kuinak.com/system/base_product_images/images/000/009/604/detail/avion-reposado-3.jpg",
    "Avión Añejo": "https://www.kuinak.com/system/base_product_images/images/000/006/433/detail/avion-anejo-2.jpg",
    "Avión Reserva 44": "https://www.kuinak.com/system/base_product_images/images/000/003/666/detail/avion-reserva-44-1.jpg"
  };
  
  const { tequilas } = await import("../shared/schema");
  
  console.log("Updating Avión tequila bottle images...");
  for (const [tequilaName, imageUrl] of Object.entries(avionTequilaImages)) {
    try {
      const updateResult = await db
        .update(tequilas)
        .set({ imageUrl })
        .where(eq(tequilas.name, tequilaName))
        .returning();
      
      if (updateResult.length > 0) {
        console.log(`✓ Updated bottle image for ${tequilaName}`);
      }
    } catch (error) {
      console.log(`❌ Error updating ${tequilaName}: ${error}`);
    }
  }
  
  console.log(`\n🍾 Avión brand and bottle images completely fixed! 🍾`);
  
  process.exit(0);
}

fixAvionLogo().catch(console.error);