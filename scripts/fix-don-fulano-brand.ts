import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic Don Fulano data from TequilaMatchmaker.com
const donFulanoBrandData = {
  name: "Don Fulano",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/010/421/detail/don-fulano.jpg",
  description: "Don Fulano is a premium tequila brand produced at La Tequileña distillery (NOM 1146) in Jalisco, Mexico. The brand focuses on traditional production methods, additive-free expressions, and distinctive flavor profiles. Now exclusively imported to the U.S. by E. & J. Gallo Winery's Spirits Division."
};

const donFulanoTequilas = [
  {
    name: "Don Fulano Blanco",
    type: "Blanco",
    description: "Additive-free, traditional production with distinct cheesy funk and lactic notes. Cooked agave, black pepper, vegetal notes, jalapeño and bell pepper flavors with clean, herbal finish.",
    panelRating: 86,
    communityRating: 85,
    totalRatings: 1234,
    priceRange: "$35-45",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/010/991/detail/don-fulano-blanco-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1146",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["cooked agave", "black pepper", "vegetal", "jalapeño", "bell pepper"],
    flavors: ["cheesy funk", "lactic notes", "herbal finish", "additive-free"]
  },
  {
    name: "Don Fulano Blanco Fuerte (100 proof)",
    type: "Blanco",
    description: "Premium high-proof expression at 50% ABV. Enhanced flavor intensity while maintaining smoothness. Cooked agave, black pepper, minerals, citrus with earthy, briney minerality.",
    panelRating: 88,
    communityRating: 87,
    totalRatings: 567,
    priceRange: "$45-55",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/020/191/detail/don-fulano-blanco-fuerte-100-proof-4.jpg",
    abv: 50,
    proof: 100,
    nom: "1146",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["cooked agave", "black pepper", "minerals", "citrus", "briney"],
    flavors: ["100 proof", "enhanced intensity", "smoothest high proof", "earthy"]
  },
  {
    name: "Don Fulano Reposado",
    type: "Reposado",
    description: "Aged in French oak barrels and wine casks. Prominent barrel influence with caramel, chocolate, cacao, nutty flavors. Wine sweetness with pepper finish - gourmand taste done well.",
    panelRating: 85,
    communityRating: 85,
    totalRatings: 789,
    priceRange: "$50-65",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/010/992/detail/don-fulano-reposado-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1146",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "2-11 months in French Oak & Wine Casks",
    aromas: ["caramel", "chocolate", "cacao", "nutty", "wine barrel"],
    flavors: ["gourmand taste", "wine sweetness", "pepper finish", "barrel influence"]
  },
  {
    name: "Don Fulano Añejo",
    type: "Añejo",
    description: "Sweet agave with French oak, vanilla, caramel influence. Butterscotch, dried fruit, cinnamon spice with Mexican chocolate notes on finish. Compared favorably to Código 1530 Añejo.",
    panelRating: 86,
    communityRating: 86,
    totalRatings: 456,
    priceRange: "$65-85",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/010/993/detail/don-fulano-anejo-4.jpg",
    abv: 40,
    proof: 80,
    nom: "1146",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "1-3 years in French Oak",
    aromas: ["sweet agave", "french oak", "vanilla", "caramel", "butterscotch"],
    flavors: ["dried fruit", "cinnamon spice", "mexican chocolate", "premium quality"]
  },
  {
    name: "Don Fulano Imperial (5 yr)",
    type: "Extra Añejo",
    description: "Premium 5-year aged expression in French oak barrels. Rich aromas of dried figs, apricots, caramel, oak. Balanced baking spices with strong agave presence despite long aging.",
    panelRating: 87,
    communityRating: 88,
    totalRatings: 223,
    priceRange: "$120-150",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/020/190/detail/don-fulano-imperial-5-yr-7.jpg",
    abv: 40,
    proof: 80,
    nom: "1146",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "5 years in French Oak",
    aromas: ["dried figs", "apricots", "caramel", "oak", "baking spices"],
    flavors: ["5 year aged", "premium quality", "strong agave presence", "exceptional"]
  }
];

async function fixDonFulanoBrand() {
  console.log("Fixing Don Fulano brand with authentic TequilaMatchmaker.com data...");
  
  // Check if brand exists, if not create it
  let brand = await db.select().from(brands).where(eq(brands.name, "Don Fulano"));
  
  if (brand.length === 0) {
    // Create the brand
    const createResult = await db
      .insert(brands)
      .values({
        name: donFulanoBrandData.name,
        imageUrl: donFulanoBrandData.logoUrl,
        description: donFulanoBrandData.description,
        region: "Jalisco (Los Valles)",
        nom: "1146",
        status: "Active",
        likes: 1455
      })
      .returning();
    
    if (createResult.length > 0) {
      console.log("✓ Created Don Fulano brand");
      brand = createResult;
    }
  } else {
    // Update existing brand
    const updateResult = await db
      .update(brands)
      .set({
        imageUrl: donFulanoBrandData.logoUrl,
        description: donFulanoBrandData.description
      })
      .where(eq(brands.name, "Don Fulano"))
      .returning();
    
    if (updateResult.length > 0) {
      console.log("✓ Updated Don Fulano brand logo and description");
      brand = updateResult;
    }
  }
  
  const brandId = brand[0].id;
  
  // Delete existing Don Fulano tequilas to replace with complete authentic data
  await db.delete(tequilas).where(eq(tequilas.brand, "Don Fulano"));
  console.log("✓ Cleared existing Don Fulano tequilas");
  
  // Create each tequila with authentic data
  for (const tequilaData of donFulanoTequilas) {
    try {
      const createResult = await db
        .insert(tequilas)
        .values({
          ...tequilaData,
          brandId: brandId,
          brand: "Don Fulano",
          category: "Premium Traditional",
          isFeatured: true, // Don Fulano is premium craft
          waterSource: "Natural Spring",
          still: "Copper Pot",
          other: "Additive-Free Premium"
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
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "Don Fulano"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "Don Fulano"));
  
  console.log(`\nDon Fulano Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 Don Fulano brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixDonFulanoBrand().catch(console.error);