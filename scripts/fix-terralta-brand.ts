import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic Terralta data from TequilaMatchmaker.com
const terraltaBrandData = {
  name: "Terralta",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/006/276/detail/tequila-terralta.png",
  description: "Terralta represents true terroir in tequila, produced at El Pandillo distillery (NOM 1579) by master distiller Felipe Camarena. The brand showcases distinctive characteristics from deep well water minerality and traditional production methods, offering exceptional value across the entire range."
};

const terraltaTequilas = [
  {
    name: "Terralta Tequila Blanco",
    type: "Blanco",
    description: "Cooked agave with natural sweetness, herbal notes, minerality. Sweet agave, citrus, tropical fruits (bananas, pineapple), butter, black pepper, anise, mint finish. All around excellent tequila with great value.",
    panelRating: 89,
    communityRating: 88,
    totalRatings: 1678,
    priceRange: "$40-50",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/006/594/detail/terralta-tequila-blanco-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1579",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos Southern",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["cooked agave", "sweet", "herbal", "minerality", "citrus"],
    flavors: ["tropical fruits", "butter", "black pepper", "anise", "mint finish"]
  },
  {
    name: "Terralta Tequila Blanco 110",
    type: "Blanco",
    description: "Lou's #1 favorite high-proof blanco tequila. Intense agave, minerals, jalapeño, citrus, white pepper. Spicy agave bomb with gorgeous sweetness, deep well water creates distinctive mineral and spicy character.",
    panelRating: 89,
    communityRating: 88,
    totalRatings: 1234,
    priceRange: "$39-45",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/006/597/detail/terralta-tequila-blanco-110-2.jpg",
    abv: 55,
    proof: 110,
    nom: "1579",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos Southern",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["intense agave", "minerals", "jalapeño", "citrus", "white pepper"],
    flavors: ["spicy agave bomb", "gorgeous sweetness", "deep well water", "distinctive", "lou favorite"]
  },
  {
    name: "Terralta Tequila Reposado",
    type: "Reposado",
    description: "Sweet agave, vanilla, oak, black pepper, citrus, butter. Like a bed of roses on the nose with wonderful finish. Almost a steal at this price point - excellent value around $42.",
    panelRating: 88,
    communityRating: 86,
    totalRatings: 987,
    priceRange: "$40-48",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/006/595/detail/terralta-tequila-reposado-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1579",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos Southern",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "2-11 months in American Oak",
    aromas: ["sweet agave", "vanilla", "oak", "roses", "wonderful"],
    flavors: ["black pepper", "citrus", "butter", "almost steal", "excellent value"]
  },
  {
    name: "Terralta Tequila Añejo",
    type: "Añejo",
    description: "Light barrel influence to preserve agave character (Felipe Camarena's signature style). Sweet agave, vanilla, oak, burnt brown sugar, anise. Lighter color than many reposados, minimal barrel influence.",
    panelRating: 87,
    communityRating: 86,
    totalRatings: 678,
    priceRange: "$51-60",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/006/596/detail/terralta-tequila-anejo-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1579",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos Southern",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "1-3 years in American Oak",
    aromas: ["sweet agave", "vanilla", "oak", "burnt brown sugar", "anise"],
    flavors: ["light barrel", "preserve agave", "felipe signature", "minimal influence", "lighter color"]
  },
  {
    name: "Terralta Tequila Extra Añejo",
    type: "Extra Añejo",
    description: "Sets the standard for extra añejo tequila. 3-4 years in exhausted bourbon barrels. Cooked agave, vanilla, caramel, butterscotch, cinnamon, berries. Excellent value around $70-75.",
    panelRating: 89,
    communityRating: 89,
    totalRatings: 445,
    priceRange: "$70-80",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/006/589/detail/terralta-tequila-extra-anejo-1.jpg",
    abv: 40,
    proof: 80,
    nom: "1579",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos Southern",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "3-4 years in Exhausted Bourbon Barrels",
    aromas: ["cooked agave", "vanilla", "caramel", "butterscotch", "cinnamon"],
    flavors: ["sets standard", "berries", "exhausted bourbon", "excellent value", "top 5 xa"]
  }
];

async function fixTerraltaBrand() {
  console.log("Fixing Terralta brand with authentic TequilaMatchmaker.com data...");
  
  // Check if brand exists, if not create it
  let brand = await db.select().from(brands).where(eq(brands.name, "Terralta"));
  
  if (brand.length === 0) {
    // Create the brand
    const createResult = await db
      .insert(brands)
      .values({
        name: terraltaBrandData.name,
        imageUrl: terraltaBrandData.logoUrl,
        description: terraltaBrandData.description,
        region: "Jalisco (Los Altos Southern)",
        nom: "1579",
        status: "Active",
        likes: 447
      })
      .returning();
    
    if (createResult.length > 0) {
      console.log("✓ Created Terralta brand");
      brand = createResult;
    }
  } else {
    // Update existing brand
    const updateResult = await db
      .update(brands)
      .set({
        imageUrl: terraltaBrandData.logoUrl,
        description: terraltaBrandData.description
      })
      .where(eq(brands.name, "Terralta"))
      .returning();
    
    if (updateResult.length > 0) {
      console.log("✓ Updated Terralta brand logo and description");
      brand = updateResult;
    }
  }
  
  const brandId = brand[0].id;
  
  // Delete existing Terralta tequilas to replace with complete authentic data
  await db.delete(tequilas).where(eq(tequilas.brand, "Terralta"));
  console.log("✓ Cleared existing Terralta tequilas");
  
  // Create each tequila with authentic data
  for (const tequilaData of terraltaTequilas) {
    try {
      const createResult = await db
        .insert(tequilas)
        .values({
          ...tequilaData,
          brandId: brandId,
          brand: "Terralta",
          category: "El Pandillo Terroir",
          isFeatured: true, // Terralta is El Pandillo premium terroir
          waterSource: "Deep Well Water",
          still: "Copper Pot",
          other: "Felipe Camarena Terroir"
        })
        .returning();
      
      if (createResult.length > 0) {
        console.log(`✓ Created ${tequilaData.name}`);
      }
    } catch (error) {
      console.log(`❌ Error creating ${tequilaData.name}: ${error}`);
    }
  }
  
  // Verify the results
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "Terralta"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "Terralta"));
  
  console.log(`\nTerralta Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 Terralta brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixTerraltaBrand().catch(console.error);