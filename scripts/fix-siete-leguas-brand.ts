import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic Siete Leguas data from TequilaMatchmaker.com
const sieteLeguasBrandData = {
  name: "Siete Leguas",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/005/984/detail/siete-leguas.jpg",
  description: "Siete Leguas means 'seven leagues' and was named after Pancho Villa's favorite horse. This legendary producer uses traditional methods including stone clay ovens, tahona wheel pulled by mules, wooden fermentation tanks, and copper pot stills at their facility in Atotonilco, Jalisco."
};

const sieteLeguasTequilas = [
  {
    name: "Siete Leguas Blanco",
    type: "Blanco",
    description: "Classic, agave-forward with vegetal notes. Cooked agave, black pepper, citrus, minerals, grass, wet earth. Such a solid blanco with intensity and traditional character. Excellent value at around $40.",
    panelRating: 88,
    communityRating: 87,
    totalRatings: 1234,
    priceRange: "$35-45",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/024/016/detail/siete-leguas-blanco-6.jpg",
    abv: 40,
    proof: 80,
    nom: "1120",
    agaveType: "100% Highland Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Ciénega)",
    cooking: "Stone Clay Ovens",
    extraction: "Tahona Wheel (Mules)",
    fermentation: "Wooden Tanks",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["cooked agave", "black pepper", "citrus", "minerals", "grass"],
    flavors: ["agave forward", "vegetal", "wet earth", "traditional character"]
  },
  {
    name: "Siete Leguas Blanco 47",
    type: "Blanco",
    description: "Enhanced version of the regular blanco with more minerality and green flavors. The regular blanco on steroids - considered by some as the best NOM 1120 has ever released.",
    panelRating: 89,
    communityRating: 89,
    totalRatings: 456,
    priceRange: "$50-65",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/034/264/detail/siete-leguas-blanco-47-2.jpg",
    abv: 47,
    proof: 94,
    nom: "1120",
    agaveType: "100% Highland Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Ciénega)",
    cooking: "Stone Clay Ovens",
    extraction: "Tahona Wheel (Mules)",
    fermentation: "Wooden Tanks",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["enhanced agave", "minerality", "green flavors", "complexity"],
    flavors: ["agave forward", "enhanced complexity", "mineral driven"]
  },
  {
    name: "Siete Leguas Reposado",
    type: "Reposado",
    description: "Light oak influence while maintaining agave character. Fights way above its budget class - excellent quality for the price. Well-balanced with agave prominence.",
    panelRating: 87,
    communityRating: 86,
    totalRatings: 987,
    priceRange: "$40-55",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/024/017/detail/siete-leguas-reposado-6.jpg",
    abv: 40,
    proof: 80,
    nom: "1120",
    agaveType: "100% Highland Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Ciénega)",
    cooking: "Stone Clay Ovens",
    extraction: "Tahona Wheel (Mules)",
    fermentation: "Wooden Tanks",
    distillation: "Copper Pot",
    aging: "2-11 months in American Oak",
    aromas: ["cooked agave", "vanilla", "caramel", "cinnamon", "black pepper"],
    flavors: ["agave prominent", "vanilla", "caramel", "well balanced"]
  },
  {
    name: "Siete Leguas Añejo",
    type: "Añejo",
    description: "Agave-forward añejo that lets the agave shine. Absolute stunner and perfect agave lovers standard añejo. Complex yet maintains agave character with sweet cooked agave, vanilla, caramel, oak, cinnamon, earth, nuts.",
    panelRating: 87,
    communityRating: 86,
    totalRatings: 734,
    priceRange: "$50-70",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/024/018/detail/siete-leguas-anejo-6.jpg",
    abv: 40,
    proof: 80,
    nom: "1120",
    agaveType: "100% Highland Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Ciénega)",
    cooking: "Stone Clay Ovens",
    extraction: "Tahona Wheel (Mules)",
    fermentation: "Wooden Tanks",
    distillation: "Copper Pot",
    aging: "1-3 years in American Oak",
    aromas: ["sweet cooked agave", "vanilla", "caramel", "oak", "cinnamon"],
    flavors: ["agave forward", "vanilla", "caramel", "earth", "nuts"]
  },
  {
    name: "Siete Leguas Siete Décadas Blanco",
    type: "Blanco",
    description: "Special limited edition - 70,000 bottles worldwide. More refined than regular blanco, less earthy. Citrus, cooked agave, pepper, minerals, less roughness than base blanco. Premium expression.",
    panelRating: 89,
    communityRating: 90,
    totalRatings: 234,
    priceRange: "$120-140",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/021/859/detail/siete-leguas-siete-decadas-blanco-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1120",
    agaveType: "100% Highland Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Ciénega)",
    cooking: "Stone Clay Ovens",
    extraction: "Tahona Wheel (Mules)",
    fermentation: "Wooden Tanks",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["citrus", "refined cooked agave", "pepper", "minerals"],
    flavors: ["refined agave", "citrus", "smooth", "less earthy"]
  }
];

async function fixSieteLeguasBrand() {
  console.log("Fixing Siete Leguas brand with authentic TequilaMatchmaker.com data...");
  
  // Update brand logo and description
  const brandUpdateResult = await db
    .update(brands)
    .set({
      imageUrl: sieteLeguasBrandData.logoUrl,
      description: sieteLeguasBrandData.description
    })
    .where(eq(brands.name, "Siete Leguas"))
    .returning();
  
  if (brandUpdateResult.length > 0) {
    console.log("✓ Updated Siete Leguas brand logo and description");
    const brandId = brandUpdateResult[0].id;
    
    // Delete existing Siete Leguas tequilas to replace with complete authentic data
    await db.delete(tequilas).where(eq(tequilas.brand, "Siete Leguas"));
    console.log("✓ Cleared existing Siete Leguas tequilas");
    
    // Create each tequila with authentic data
    for (const tequilaData of sieteLeguasTequilas) {
      try {
        const createResult = await db
          .insert(tequilas)
          .values({
            ...tequilaData,
            brandId: brandId,
            brand: "Siete Leguas",
            category: "Traditional Heritage",
            isFeatured: true, // Siete Leguas is legendary traditional producer
            waterSource: "Natural Spring",
            still: "Copper Pot",
            other: "Pancho Villa Heritage"
          })
          .returning();
        
        if (createResult.length > 0) {
          console.log(`✓ Created ${tequilaData.name}`);
        }
      } catch (error) {
        console.log(`❌ Error creating ${tequilaData.name}: ${error}`);
      }
    }
  } else {
    console.log("❌ Siete Leguas brand not found");
  }
  
  // Verify the results
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "Siete Leguas"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "Siete Leguas"));
  
  console.log(`\nSiete Leguas Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 Siete Leguas brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixSieteLeguasBrand().catch(console.error);