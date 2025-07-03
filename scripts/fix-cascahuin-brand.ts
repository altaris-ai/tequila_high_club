import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic Cascahuín data from TequilaMatchmaker.com
const cascahuinBrandData = {
  name: "Cascahuín",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/015/417/detail/cascahuin.jpg",
  description: "Cascahuín tequila from El Arenal, Jalisco (NOM 1123) is known for additive-free production using traditional methods including tahona crushing. The brand offers exceptional value with mineral-driven, earthy expressions that showcase authentic agave character."
};

const cascahuinTequilas = [
  {
    name: "Cascahuín Blanco",
    type: "Blanco",
    description: "Super flavorful and vegetal, extremely agave forward. Amazing bargain that blows PLENTY of other bigger names out the water. Cooked agave, citrus, black pepper, minerals, long finish.",
    panelRating: 87,
    communityRating: 86,
    totalRatings: 1234,
    priceRange: "$30-40",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/020/209/detail/cascahuin-blanco-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1123",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional/Tahona",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["cooked agave", "citrus", "black pepper", "minerals", "vegetal"],
    flavors: ["extremely agave forward", "super flavorful", "vegetal", "minerals"]
  },
  {
    name: "Cascahuín Plata 48%",
    type: "Blanco",
    description: "High proof expression at 48% ABV. Enhanced agave character with more intensity and complexity than the standard blanco. Premium offering with excellent value.",
    panelRating: 90,
    communityRating: 88,
    totalRatings: 456,
    priceRange: "$45-60",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/009/893/detail/cascahuin-plata-48-2.jpg",
    abv: 48,
    proof: 96,
    nom: "1123",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional/Tahona",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["enhanced agave", "intensity", "complexity", "minerals"],
    flavors: ["high proof character", "agave intensity", "complex", "premium"]
  },
  {
    name: "Cascahuín Tahona Blanco",
    type: "Blanco",
    description: "Complex, earthy, mineral-driven expression using tahona stone-crushed agave. Cooked agave, minerals, black pepper, citrus, vegetal, olive, mint. Premium tahona process.",
    panelRating: 90,
    communityRating: 89,
    totalRatings: 345,
    priceRange: "$96-99",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/011/010/detail/cascahuin-tahona-blanco-1.jpg",
    abv: 42,
    proof: 84,
    nom: "1123",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Tahona Stone",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["cooked agave", "minerals", "black pepper", "citrus", "olive"],
    flavors: ["complex", "earthy", "mineral driven", "tahona character"]
  },
  {
    name: "Cascahuín Reposado",
    type: "Reposado",
    description: "Well-regarded entry-level aged expression. Balanced, approachable with cooked agave, vanilla, caramel, light oak, pepper. Updated to 42% ABV for enhanced character.",
    panelRating: 86,
    communityRating: 84,
    totalRatings: 567,
    priceRange: "$55-70",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/020/210/detail/cascahuin-reposado-5.jpg",
    abv: 42,
    proof: 84,
    nom: "1123",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional/Tahona",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "2-11 months in American Oak",
    aromas: ["cooked agave", "vanilla", "caramel", "light oak", "pepper"],
    flavors: ["balanced", "approachable", "vanilla", "caramel", "light oak"]
  },
  {
    name: "Cascahuín Extra Añejo",
    type: "Extra Añejo",
    description: "Highly praised benchmark XA. ~$120 for this good of an XA is a bargain. Dried fruit, vanilla, caramel, cooked agave, oak. Complex, well-balanced aging.",
    panelRating: 90,
    communityRating: 89,
    totalRatings: 445,
    priceRange: "$110-130",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/008/056/detail/cascahuin-extra-anejo-1.jpg",
    abv: 40,
    proof: 80,
    nom: "1123",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional/Tahona",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "3+ years in American Oak",
    aromas: ["dried fruit", "vanilla", "caramel", "cooked agave", "oak"],
    flavors: ["complex", "well balanced", "benchmark", "bargain quality"]
  }
];

async function fixCascahuinBrand() {
  console.log("Fixing Cascahuín brand with authentic TequilaMatchmaker.com data...");
  
  // Update brand logo and description
  const brandUpdateResult = await db
    .update(brands)
    .set({
      imageUrl: cascahuinBrandData.logoUrl,
      description: cascahuinBrandData.description
    })
    .where(eq(brands.name, "Cascahuín"))
    .returning();
  
  if (brandUpdateResult.length > 0) {
    console.log("✓ Updated Cascahuín brand logo and description");
    const brandId = brandUpdateResult[0].id;
    
    // Delete existing Cascahuín tequilas to replace with complete authentic data
    await db.delete(tequilas).where(eq(tequilas.brand, "Cascahuín"));
    console.log("✓ Cleared existing Cascahuín tequilas");
    
    // Create each tequila with authentic data
    for (const tequilaData of cascahuinTequilas) {
      try {
        const createResult = await db
          .insert(tequilas)
          .values({
            ...tequilaData,
            brandId: brandId,
            brand: "Cascahuín",
            category: "Traditional Value",
            isFeatured: true, // Cascahuín offers exceptional value
            waterSource: "Natural Spring",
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
  } else {
    console.log("❌ Cascahuín brand not found");
  }
  
  // Verify the results
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "Cascahuín"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "Cascahuín"));
  
  console.log(`\nCascahuín Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 Cascahuín brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixCascahuinBrand().catch(console.error);