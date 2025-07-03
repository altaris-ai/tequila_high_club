import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic El Tequileño data from TequilaMatchmaker.com
const elTequilenoBrandData = {
  name: "El Tequileño",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/010/689/detail/el-tequileno.jpg",
  description: "El Tequileño is a traditional Mexican tequila brand from NOM 1108, known for maintaining authentic production methods and offering exceptional value across their range. The brand combines traditional techniques with signature volcanic water character."
};

const elTequilenoTequilas = [
  {
    name: "El Tequileño Platino Blanco",
    type: "Blanco",
    description: "Premium 100% blue agave blanco with lime, agave, light citrus, basil, herbal finish. Clean, balanced profile perfect for sipping. Most popular expression from the brand.",
    panelRating: 85,
    communityRating: 84,
    totalRatings: 1245,
    priceRange: "$45-55",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/010/866/detail/el-tequileno-platino-blanco-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1108",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["lime", "agave", "light citrus", "basil", "herbal"],
    flavors: ["clean profile", "balanced", "premium sipping", "most popular"]
  },
  {
    name: "El Tequileño Still Strength Blanco",
    type: "Blanco",
    description: "High-proof bottling (still strength) with alcohol-forward character, minerals, lime, cinnamon, anise. For experienced drinkers, showcases pure agave intensity at natural proof.",
    panelRating: 84,
    communityRating: 85,
    totalRatings: 567,
    priceRange: "$55-70",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/032/133/detail/el-tequileno-still-strength-blanco-2.jpg",
    abv: 47,
    proof: 94,
    nom: "1108",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["alcohol forward", "minerals", "lime", "cinnamon", "anise"],
    flavors: ["still strength", "pure agave", "experienced drinkers", "intense"]
  },
  {
    name: "El Tequileño Reposado Gran Reserva",
    type: "Reposado",
    description: "Premium reposado aged in mix of bourbon and Chardonnay barrels. Sweet agave, vanilla, oak, caramel, honey. Recent recipe change in 2023 enhanced the profile significantly.",
    panelRating: 87,
    communityRating: 86,
    totalRatings: 789,
    priceRange: "$50-65",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/010/869/detail/el-tequileno-reposado-gran-reserva-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1108",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Bourbon & Chardonnay Barrels",
    aromas: ["sweet agave", "vanilla", "oak", "caramel", "honey"],
    flavors: ["premium reposado", "enhanced 2023", "bourbon barrels", "chardonnay"]
  },
  {
    name: "El Tequileño Reposado Rare",
    type: "Reposado",
    description: "Unique 6-year aged expression in 25,000L pipon (massive barrel). Cooked agave, caramel, vanilla, dried fruits, cinnamon. Technically reposado but drinks like extra añejo due to special aging.",
    panelRating: 89,
    communityRating: 89,
    totalRatings: 456,
    priceRange: "$80-100",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/012/001/detail/el-tequileno-reposado-rare-1.jpg",
    abv: 40,
    proof: 80,
    nom: "1108",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "6 years in 25,000L Pipon",
    aromas: ["cooked agave", "caramel", "vanilla", "dried fruits", "cinnamon"],
    flavors: ["6 year aged", "massive barrel", "extra anejo character", "rare"]
  },
  {
    name: "El Tequileño Añejo Gran Reserva",
    type: "Añejo",
    description: "Premium añejo with rich amber color, French butter, crème brûlée, toasted oak character. Traditional aging brings out complex dessert-like qualities while maintaining agave core.",
    panelRating: 88,
    communityRating: 86,
    totalRatings: 334,
    priceRange: "$65-85",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/015/342/detail/el-tequileno-anejo-1.jpg",
    abv: 40,
    proof: 80,
    nom: "1108",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "1-3 years in American Oak",
    aromas: ["french butter", "crème brûlée", "toasted oak", "rich amber", "dessert"],
    flavors: ["complex dessert", "premium anejo", "traditional aging", "agave core"]
  }
];

async function fixElTequilenoBrand() {
  console.log("Fixing El Tequileño brand with authentic TequilaMatchmaker.com data...");
  
  // Check if brand exists, if not create it
  let brand = await db.select().from(brands).where(eq(brands.name, "El Tequileño"));
  
  if (brand.length === 0) {
    // Create the brand
    const createResult = await db
      .insert(brands)
      .values({
        name: elTequilenoBrandData.name,
        imageUrl: elTequilenoBrandData.logoUrl,
        description: elTequilenoBrandData.description,
        region: "Jalisco (Los Valles)",
        nom: "1108",
        status: "Active",
        likes: 1688
      })
      .returning();
    
    if (createResult.length > 0) {
      console.log("✓ Created El Tequileño brand");
      brand = createResult;
    }
  } else {
    // Update existing brand
    const updateResult = await db
      .update(brands)
      .set({
        imageUrl: elTequilenoBrandData.logoUrl,
        description: elTequilenoBrandData.description
      })
      .where(eq(brands.name, "El Tequileño"))
      .returning();
    
    if (updateResult.length > 0) {
      console.log("✓ Updated El Tequileño brand logo and description");
      brand = updateResult;
    }
  }
  
  const brandId = brand[0].id;
  
  // Delete existing El Tequileño tequilas to replace with complete authentic data
  await db.delete(tequilas).where(eq(tequilas.brand, "El Tequileño"));
  console.log("✓ Cleared existing El Tequileño tequilas");
  
  // Create each tequila with authentic data
  for (const tequilaData of elTequilenoTequilas) {
    try {
      const createResult = await db
        .insert(tequilas)
        .values({
          ...tequilaData,
          brandId: brandId,
          brand: "El Tequileño",
          category: "Traditional Value Premium",
          isFeatured: true, // El Tequileño offers exceptional value
          waterSource: "Volcanic Water",
          still: "Copper Pot",
          other: "Additive-Free Verified"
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
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "El Tequileño"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "El Tequileño"));
  
  console.log(`\nEl Tequileño Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 El Tequileño brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixElTequilenoBrand().catch(console.error);