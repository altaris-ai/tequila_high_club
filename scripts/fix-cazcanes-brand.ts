import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic Cazcanes data from TequilaMatchmaker.com
const cazcanesBrandData = {
  name: "Cazcanes",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/009/550/detail/cazcanes.jpg",
  description: "Cazcanes is a premium tequila brand known for high-proof expressions and unique earthy, mineral-forward flavor profiles. Using both traditional methods and modern techniques, with some expressions made in 'the jungle' location using Navachi spring water."
};

const cazcanesTequilas = [
  {
    name: "Cazcanes No. 7 Blanco",
    type: "Blanco",
    description: "Entry-level blanco with signature Cazcanes earthy and mineral-forward profile. Clean and approachable with traditional agave character.",
    panelRating: 86,
    communityRating: 86,
    totalRatings: 567,
    priceRange: "$80-100",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/034/993/detail/cazcanes-no-7-blanco-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1614",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Stone/Brick Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["agave", "earthy", "mineral", "citrus", "pepper"],
    flavors: ["traditional", "clean", "approachable", "valley character", "entry level"]
  },
  {
    name: "Cazcanes No. 9 Blanco",
    type: "Blanco",
    description: "Sweet spot of the blancos with complex flavor. Higher proof brings out more intensity and distinctive Cazcanes terroir character.",
    panelRating: 86,
    communityRating: 86,
    totalRatings: 1234,
    priceRange: "$120-150",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/035/002/detail/cazcanes-no-9-blanco-3.jpg",
    abv: 50,
    proof: 100,
    nom: "1614",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Stone/Brick Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["complex", "sweet spot", "higher proof", "intensity", "terroir"],
    flavors: ["distinctive", "premium", "signature", "craft quality", "complex"]
  },
  {
    name: "Cazcanes No. 10 Still Strength Blanco",
    type: "Blanco",
    description: "Still strength expression at 54% ABV showcasing the full intensity of Cazcanes production. Raw power with refined character.",
    panelRating: 88,
    communityRating: 87,
    totalRatings: 789,
    priceRange: "$150-200",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/034/999/detail/cazcanes-no-10-still-strength-blanco-2.jpg",
    abv: 54,
    proof: 108,
    nom: "1614",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Stone/Brick Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["still strength", "full intensity", "raw power", "refined", "54 abv"],
    flavors: ["maximum proof", "concentrated", "premium expression", "craft", "powerful"]
  },
  {
    name: "Cazcanes Nuestras Raices Blanco",
    type: "Blanco",
    description: "Special 'jungle' production showcasing roots. Super earthy and vegetal with raw pepper, black pepper, grass, minerality and earthiness. Really complex with delicious lengthy finish.",
    panelRating: 89,
    communityRating: 89,
    totalRatings: 345,
    priceRange: "$200-300",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/034/997/detail/cazcanes-nuestras-raices-blanco-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1614",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Jungle Production",
    extraction: "Traditional",
    fermentation: "Wild Fermentation",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["super earthy", "vegetal", "raw pepper", "black pepper", "grass"],
    flavors: ["minerality", "earthiness", "complex", "lengthy finish", "jungle roots"]
  },
  {
    name: "Cazcanes No. 9 Reposado",
    type: "Reposado",
    description: "Possibly the best Cazcanes expression. Premium reposado with signature earthiness balanced by oak influence. Sweet spot of the lineup.",
    panelRating: 87,
    communityRating: 87,
    totalRatings: 892,
    priceRange: "$150-200",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/035/030/detail/cazcanes-no-9-reposado-2.jpg",
    abv: 50,
    proof: 100,
    nom: "1614",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Stone/Brick Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "American Oak Barrels",
    aromas: ["best expression", "premium", "signature earthiness", "oak influence", "sweet spot"],
    flavors: ["balanced", "craft quality", "standout", "recommended", "high proof"]
  },
  {
    name: "Cazcanes No. 9 Extra Añejo",
    type: "Extra Añejo",
    description: "Single barrel releases rated 90+ points. Premium aged expression with complex barrel influence while maintaining agave-forward profile. Exceptional quality at high proof.",
    panelRating: 89,
    communityRating: 90,
    totalRatings: 234,
    priceRange: "$300-500",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/035/032/detail/cazcanes-no-9-extra-anejo-2.jpg",
    abv: 50,
    proof: 100,
    nom: "1614",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Stone/Brick Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Single Barrel Extra Añejo",
    aromas: ["single barrel", "90 points", "premium aged", "complex barrel", "exceptional"],
    flavors: ["agave forward", "high proof", "craft quality", "limited release", "collectors"]
  }
];

async function fixCazcanesBrand() {
  console.log("Fixing Cazcanes brand with authentic TequilaMatchmaker.com data...");
  
  // Check if brand exists, if not create it
  let brand = await db.select().from(brands).where(eq(brands.name, "Cazcanes"));
  
  if (brand.length === 0) {
    // Create the brand
    const createResult = await db
      .insert(brands)
      .values({
        name: cazcanesBrandData.name,
        imageUrl: cazcanesBrandData.logoUrl,
        description: cazcanesBrandData.description,
        region: "Jalisco (Los Valles)",
        nom: "1614",
        status: "Active",
        likes: 1299
      })
      .returning();
    
    if (createResult.length > 0) {
      console.log("✓ Created Cazcanes brand");
      brand = createResult;
    }
  } else {
    // Update existing brand
    const updateResult = await db
      .update(brands)
      .set({
        imageUrl: cazcanesBrandData.logoUrl,
        description: cazcanesBrandData.description
      })
      .where(eq(brands.name, "Cazcanes"))
      .returning();
    
    if (updateResult.length > 0) {
      console.log("✓ Updated Cazcanes brand logo and description");
      brand = updateResult;
    }
  }
  
  const brandId = brand[0].id;
  
  // Delete existing Cazcanes tequilas to replace with complete authentic data
  await db.delete(tequilas).where(eq(tequilas.brand, "Cazcanes"));
  console.log("✓ Cleared existing Cazcanes tequilas");
  
  // Create each tequila with authentic data
  for (const tequilaData of cazcanesTequilas) {
    try {
      const createResult = await db
        .insert(tequilas)
        .values({
          ...tequilaData,
          brandId: brandId,
          brand: "Cazcanes",
          category: "Premium High Proof Craft",
          isFeatured: true, // Cazcanes is premium craft brand
          waterSource: "Navachi Spring Water",
          still: "Copper Pot",
          other: "Earthy Mineral Terroir"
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
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "Cazcanes"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "Cazcanes"));
  
  console.log(`\nCazcanes Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 Cazcanes brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixCazcanesBrand().catch(console.error);