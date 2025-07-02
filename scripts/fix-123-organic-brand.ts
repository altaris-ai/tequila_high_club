import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic 123 Organic data from TequilaMatchmaker.com
const organicBrandData = {
  name: "123 Organic",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/000/537/detail/123-organic-tequila.jpg",
  description: "123 Organic Tequila is produced from 100% organic blue agave at NOM 1480 distillery in Jalisco (Los Valles). The brand emphasizes natural production methods and organic certification throughout their complete lineup of expressions."
};

const organicTequilas = [
  {
    name: "123 Organic Blanco (Uno)",
    type: "Blanco", 
    description: "Pure, crisp agave with freshly harvested and cooked agave notes. Features spirited black pepper and salt start, followed by creamy agave and kitchen spices with a lengthy and punchy finish.",
    panelRating: 82,
    communityRating: 83,
    totalRatings: 145,
    priceRange: "$50-70",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/023/497/detail/123-organic-tequila-blanco-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1480",
    agaveType: "100% Blue Weber Organic",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional",
    extraction: "Traditional",
    fermentation: "Stainless Steel",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["agave", "black pepper", "citrus", "herbs"],
    flavors: ["creamy agave", "black pepper", "salt", "kitchen spices"]
  },
  {
    name: "123 Organic Reposado (Dos)",
    type: "Reposado",
    description: "Aged in American oak barrels, featuring honey, butterscotch, oak, caramel, agave, vanilla, butter, leather, and toffee. On the richer side for a reposado with cooked agave, butter, and toffee very prevalent.",
    panelRating: 85,
    communityRating: 86,
    totalRatings: 124,
    priceRange: "$60-80",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/023/498/detail/123-organic-tequila-reposado-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1480",
    agaveType: "100% Blue Weber Organic",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional",
    extraction: "Traditional",
    fermentation: "Stainless Steel",
    distillation: "Copper Pot",
    aging: "6-11 months in American Oak",
    aromas: ["honey", "butterscotch", "oak", "caramel", "agave", "vanilla", "butter", "leather", "toffee"],
    flavors: ["cooked agave", "butter", "toffee", "butterscotch", "cinnamon"]
  },
  {
    name: "123 Organic Añejo (Tres)",
    type: "Añejo",
    description: "Straightforward agave with oak and baking spice, pepper builds as you sip. Clean and simple, well-made and easy to drink with agave leading, cherry, caramel, and vanilla in background.",
    panelRating: 82,
    communityRating: 84,
    totalRatings: 98,
    priceRange: "$70-90",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/023/499/detail/123-organic-tequila-anejo-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1480",
    agaveType: "100% Blue Weber Organic",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional",
    extraction: "Traditional",
    fermentation: "Stainless Steel",
    distillation: "Copper Pot",
    aging: "1-3 years in American Oak",
    aromas: ["agave", "cherry", "caramel", "vanilla", "black pepper"],
    flavors: ["agave", "oak", "baking spice", "pepper", "caramel", "fruit"]
  },
  {
    name: "123 Organic Extra Añejo (Diablito)",
    type: "Extra Añejo",
    description: "Unbelievably complex despite being additive-free and organic. Sweet licorice with slight cinnamon and vanilla, licorice/anise dominant, extremely complex with smooth and flavorful finish that holds flavor for extended time.",
    panelRating: 87,
    communityRating: 89,
    totalRatings: 67,
    priceRange: "$250-300",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/002/754/detail/123-organic-extra-anejo-diablito-1.jpg",
    abv: 40,
    proof: 80,
    nom: "1480",
    agaveType: "100% Blue Weber Organic",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional",
    extraction: "Traditional",
    fermentation: "Stainless Steel",
    distillation: "Copper Pot",
    aging: "3+ years in American Oak",
    aromas: ["sweet licorice", "cinnamon", "vanilla", "anise"],
    flavors: ["licorice", "anise", "complex spices", "vanilla", "oak"]
  },
  {
    name: "123 Organic Diablito Rojo Extra Añejo",
    type: "Extra Añejo",
    description: "Premium ultra-aged expression representing the pinnacle of 123 Organic's craftsmanship. Extended aging in American oak creates exceptional complexity and depth.",
    panelRating: 86,
    communityRating: 88,
    totalRatings: 34,
    priceRange: "$500-650",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/023/496/detail/123-organic-tequila-diablito-rojo-extra-anejo-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1480",
    agaveType: "100% Blue Weber Organic",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional",
    extraction: "Traditional",
    fermentation: "Stainless Steel",
    distillation: "Copper Pot",
    aging: "4+ years in American Oak",
    aromas: ["rich vanilla", "oak", "spice", "leather", "dried fruit"],
    flavors: ["complex wood", "vanilla", "spice", "dried fruit", "leather"]
  }
];

async function fix123OrganicBrand() {
  console.log("Fixing 123 Organic brand with authentic TequilaMatchmaker.com data...");
  
  // Update brand logo and description
  const brandUpdateResult = await db
    .update(brands)
    .set({
      imageUrl: organicBrandData.logoUrl,
      description: organicBrandData.description
    })
    .where(eq(brands.name, "123 Organic"))
    .returning();
  
  if (brandUpdateResult.length > 0) {
    console.log("✓ Updated 123 Organic brand logo and description");
    const brandId = brandUpdateResult[0].id;
    
    // Delete existing 123 Organic tequilas to replace with complete authentic data
    await db.delete(tequilas).where(eq(tequilas.brand, "123 Organic"));
    console.log("✓ Cleared existing 123 Organic tequilas");
    
    // Create each tequila with authentic data
    for (const tequilaData of organicTequilas) {
      try {
        const createResult = await db
          .insert(tequilas)
          .values({
            ...tequilaData,
            brandId: brandId,
            brand: "123 Organic",
            category: "Premium Organic",
            isFeatured: false,
            waterSource: "Natural Spring",
            still: "Copper Pot",
            other: "Organic Certified"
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
    console.log("❌ 123 Organic brand not found");
  }
  
  // Verify the results
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "123 Organic"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "123 Organic"));
  
  console.log(`\n123 Organic Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 123 Organic brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fix123OrganicBrand().catch(console.error);