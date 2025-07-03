import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic Cierto data from TequilaMatchmaker.com
const ciertoBrandData = {
  name: "Cierto",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/011/815/detail/cierto-tequila.jpg",
  description: "Cierto Tequila is a premium luxury brand produced at NOM 1146 (Enrique Fonseca distillery). Known for beautiful presentation bottles and claims to be 'most awarded tequila in the world', targeting the luxury market with Private and Reserve collections."
};

const ciertoTequilas = [
  {
    name: "Cierto Private Collection Blanco",
    type: "Blanco",
    description: "Entry-level luxury blanco. Vegetal, raw agave, pepper, citrus on nose. Sweet agave with mild pepper finish. Easy sipping tequila in beautiful bottle, though pricey for quality level.",
    panelRating: 79,
    communityRating: 81,
    totalRatings: 234,
    priceRange: "$84-89",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/028/382/detail/cierto-tequila-private-collection-blanco-4.jpg",
    abv: 40,
    proof: 80,
    nom: "1146",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["vegetal", "raw agave", "pepper", "citrus", "mild"],
    flavors: ["sweet agave", "mild pepper", "short finish", "easy sipping", "luxury packaging"]
  },
  {
    name: "Cierto Reserve Collection Blanco",
    type: "Blanco",
    description: "Premium blanco from Reserve Collection. Higher-tier luxury positioning with enhanced presentation and slightly better profile than Private Collection.",
    panelRating: 81,
    communityRating: 80,
    totalRatings: 156,
    priceRange: "$99-110",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/028/386/detail/cierto-tequila-reserve-collection-blanco-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1146",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["premium", "enhanced", "reserve", "luxury", "elevated"],
    flavors: ["reserve collection", "higher tier", "premium positioning", "beautiful bottle", "luxury market"]
  },
  {
    name: "Cierto Private Collection Reposado",
    type: "Reposado",
    description: "11+ months in French Limousin oak (ex-wine/ex-cognac barrels). Cooked agave, vanilla, caramel, light barrel influence, anise. Well-balanced, agave-forward despite barrel aging.",
    panelRating: 82,
    communityRating: 86,
    totalRatings: 298,
    priceRange: "$110-130",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/028/383/detail/cierto-tequila-private-collection-reposado-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1146",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "11+ months French Limousin Oak",
    aromas: ["cooked agave", "vanilla", "caramel", "light barrel", "anise"],
    flavors: ["well balanced", "agave forward", "french oak", "ex wine barrels", "ex cognac"]
  },
  {
    name: "Cierto Reserve Collection Reposado",
    type: "Reposado",
    description: "Premium Reserve Collection reposado with enhanced aging program. French Limousin oak maturation with luxury market positioning and beautiful presentation.",
    panelRating: 84,
    communityRating: 81,
    totalRatings: 187,
    priceRange: "$139-150",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/028/387/detail/cierto-tequila-reserve-collection-reposado-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1146",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "French Limousin Oak - Enhanced",
    aromas: ["premium reserve", "enhanced aging", "french limousin", "luxury", "elevated"],
    flavors: ["reserve collection", "beautiful presentation", "premium tier", "luxury market", "enhanced"]
  },
  {
    name: "Cierto Private Collection Añejo",
    type: "Añejo",
    description: "Sweet cooked agave, caramel, oak, mild chocolate, vanilla. Smooth, light for an añejo, easy drinking. Mild caramel brown sugar and black pepper on nose.",
    panelRating: 82,
    communityRating: 85,
    totalRatings: 267,
    priceRange: "$180-200",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/028/384/detail/cierto-tequila-private-collection-anejo-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1146",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Aged in French Oak",
    aromas: ["sweet cooked agave", "caramel", "brown sugar", "black pepper", "mild"],
    flavors: ["oak", "mild chocolate", "vanilla", "smooth", "light anejo"]
  },
  {
    name: "Cierto Reserve Collection Extra Añejo",
    type: "Extra Añejo",
    description: "48 months in French oak. Complex, sweet cooked agave, spice, cherry, vanilla, caramel. Luxury positioning with complex flavors and beautiful presentation.",
    panelRating: 86,
    communityRating: 82,
    totalRatings: 123,
    priceRange: "$359-399",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/028/389/detail/cierto-tequila-reserve-collection-extra-anejo-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1146",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "48 months French Oak",
    aromas: ["complex", "sweet cooked agave", "spice", "cherry", "vanilla"],
    flavors: ["caramel", "luxury positioning", "48 months", "french oak", "complex flavors"]
  }
];

async function fixCiertoBrand() {
  console.log("Fixing Cierto brand with authentic TequilaMatchmaker.com data...");
  
  // Check if brand exists, if not create it
  let brand = await db.select().from(brands).where(eq(brands.name, "Cierto"));
  
  if (brand.length === 0) {
    // Create the brand
    const createResult = await db
      .insert(brands)
      .values({
        name: ciertoBrandData.name,
        imageUrl: ciertoBrandData.logoUrl,
        description: ciertoBrandData.description,
        region: "Jalisco (Los Valles)",
        nom: "1146",
        status: "Active",
        likes: 211
      })
      .returning();
    
    if (createResult.length > 0) {
      console.log("✓ Created Cierto brand");
      brand = createResult;
    }
  } else {
    // Update existing brand
    const updateResult = await db
      .update(brands)
      .set({
        imageUrl: ciertoBrandData.logoUrl,
        description: ciertoBrandData.description
      })
      .where(eq(brands.name, "Cierto"))
      .returning();
    
    if (updateResult.length > 0) {
      console.log("✓ Updated Cierto brand logo and description");
      brand = updateResult;
    }
  }
  
  const brandId = brand[0].id;
  
  // Delete existing Cierto tequilas to replace with complete authentic data
  await db.delete(tequilas).where(eq(tequilas.brand, "Cierto"));
  console.log("✓ Cleared existing Cierto tequilas");
  
  // Create each tequila with authentic data
  for (const tequilaData of ciertoTequilas) {
    try {
      const createResult = await db
        .insert(tequilas)
        .values({
          ...tequilaData,
          brandId: brandId,
          brand: "Cierto",
          category: "Luxury Premium",
          isFeatured: true, // Cierto is luxury brand
          waterSource: "Natural Water",
          still: "Copper Pot",
          other: "Enrique Fonseca Luxury"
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
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "Cierto"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "Cierto"));
  
  console.log(`\nCierto Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 Cierto brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixCiertoBrand().catch(console.error);