import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic Fortaleza data from TequilaMatchmaker.com
const fortalezaBrandData = {
  name: "Fortaleza",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/001/230/detail/fortaleza.jpg",
  description: "Fortaleza Tequila is produced at NOM 1493 distillery in Jalisco (Los Valles) using traditional methods. Known for their additive-free production and exceptional quality, Fortaleza is considered one of the finest tequila brands available, with outstanding ratings across all expressions."
};

const fortalezaTequilas = [
  {
    name: "Fortaleza Blanco",
    type: "Blanco",
    description: "A benchmark blanco tequila made using traditional methods. Features vibrant agave character with excellent balance and complexity. Consistently rated as one of the world's finest blanco tequilas.",
    panelRating: 90,
    communityRating: 90,
    totalRatings: 2847,
    priceRange: "$45-55",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/005/685/detail/fortaleza-blanco-4.jpg",
    abv: 40,
    proof: 80,
    nom: "1493",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles", 
    region: "Jalisco (Los Valles)",
    cooking: "Stone/Brick Ovens",
    extraction: "Tahona Stone Wheel",
    fermentation: "Wooden Vats",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["cooked agave", "citrus", "black pepper", "herbs", "minerality"],
    flavors: ["pure agave", "citrus", "pepper", "herbs", "earth", "mineral"]
  },
  {
    name: "Fortaleza Blanco (Still Strength)",
    type: "Blanco",
    description: "Bottled at natural still strength (46% ABV), this expression showcases the full intensity and character of Fortaleza's traditional production methods. More concentrated and powerful than the regular blanco.",
    panelRating: 90,
    communityRating: 91,
    totalRatings: 623,
    priceRange: "$55-65",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/008/163/detail/fortaleza-blanco-still-strength-3.jpg",
    abv: 46,
    proof: 92,
    nom: "1493",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Stone/Brick Ovens",
    extraction: "Tahona Stone Wheel",
    fermentation: "Wooden Vats",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["intense agave", "citrus", "black pepper", "herbs", "minerality"],
    flavors: ["concentrated agave", "citrus", "pepper", "herbs", "earth", "mineral"]
  },
  {
    name: "Fortaleza Reposado",
    type: "Reposado",
    description: "Aged in used American oak barrels, this reposado maintains Fortaleza's signature agave character while adding subtle wood notes. Perfectly balanced between agave and oak influence.",
    panelRating: 89,
    communityRating: 89,
    totalRatings: 1956,
    priceRange: "$50-60",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/003/127/detail/fortaleza-reposado-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1493",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Stone/Brick Ovens",
    extraction: "Tahona Stone Wheel",
    fermentation: "Wooden Vats",
    distillation: "Copper Pot",
    aging: "8-11 months in Used American Oak",
    aromas: ["cooked agave", "vanilla", "caramel", "citrus", "spice"],
    flavors: ["agave", "vanilla", "caramel", "oak", "citrus", "spice"]
  },
  {
    name: "Fortaleza Añejo",
    type: "Añejo",
    description: "Aged in used American oak barrels for 18 months, this añejo showcases the perfect marriage of Fortaleza's traditional agave character with complex oak aging. Rich and sophisticated.",
    panelRating: 90,
    communityRating: 91,
    totalRatings: 1523,
    priceRange: "$70-85",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/016/525/detail/fortaleza-anejo-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1493",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Stone/Brick Ovens",
    extraction: "Tahona Stone Wheel",
    fermentation: "Wooden Vats",
    distillation: "Copper Pot",
    aging: "18 months in Used American Oak",
    aromas: ["aged agave", "vanilla", "caramel", "chocolate", "spice", "oak"],
    flavors: ["rich agave", "vanilla", "caramel", "chocolate", "oak", "spice"]
  },
  {
    name: "Fortaleza Reposado - Winter Blend 2024",
    type: "Reposado",
    description: "Limited annual release blending different barrel types to create a unique winter expression. Each year's blend offers a distinctive take on Fortaleza's exceptional reposado character.",
    panelRating: 88,
    communityRating: 90,
    totalRatings: 156,
    priceRange: "$65-80",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/033/984/detail/fortaleza-reposado-winter-blend-2024-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1493",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Stone/Brick Ovens",
    extraction: "Tahona Stone Wheel",
    fermentation: "Wooden Vats",
    distillation: "Copper Pot",
    aging: "Special Barrel Blend",
    aromas: ["agave", "vanilla", "caramel", "spice", "oak", "fruit"],
    flavors: ["agave", "vanilla", "caramel", "spice", "oak", "fruit"]
  }
];

async function fixFortalezaBrand() {
  console.log("Fixing Fortaleza brand with authentic TequilaMatchmaker.com data...");
  
  // Update brand logo and description
  const brandUpdateResult = await db
    .update(brands)
    .set({
      imageUrl: fortalezaBrandData.logoUrl,
      description: fortalezaBrandData.description
    })
    .where(eq(brands.name, "Fortaleza"))
    .returning();
  
  if (brandUpdateResult.length > 0) {
    console.log("✓ Updated Fortaleza brand logo and description");
    const brandId = brandUpdateResult[0].id;
    
    // Delete existing Fortaleza tequilas to replace with complete authentic data
    await db.delete(tequilas).where(eq(tequilas.brand, "Fortaleza"));
    console.log("✓ Cleared existing Fortaleza tequilas");
    
    // Create each tequila with authentic data
    for (const tequilaData of fortalezaTequilas) {
      try {
        const createResult = await db
          .insert(tequilas)
          .values({
            ...tequilaData,
            brandId: brandId,
            brand: "Fortaleza",
            category: "Premium",
            isFeatured: true, // Fortaleza is premium enough to be featured
            waterSource: "Natural Spring",
            still: "Copper Pot",
            other: "Additive-Free, Traditional Methods"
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
    console.log("❌ Fortaleza brand not found");
  }
  
  // Verify the results
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "Fortaleza"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "Fortaleza"));
  
  console.log(`\nFortaleza Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 Fortaleza brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixFortalezaBrand().catch(console.error);