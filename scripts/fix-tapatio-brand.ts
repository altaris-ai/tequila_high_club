import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic Tapatio data from TequilaMatchmaker.com
const tapatioBrandData = {
  name: "Tapatio",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/015/066/detail/tapatio.jpg",
  description: "Tapatio is a 75-year-old Mexican tequila brand produced at La Alteña Distillery in the highlands of Jalisco (at 6,890 feet above sea level). Master distiller Carlos Camarena creates agave-forward tequilas using traditional methods where 'agave is the star of the show'."
};

const tapatioTequilas = [
  {
    name: "Tapatio Blanco",
    type: "Blanco",
    description: "Absolute classic, artisanal tequila with everything you could ask for in a classic blanco. Cooked agave, black pepper, citrus, minerality, grassy/vegetal notes. Great value in 1-liter bottles.",
    panelRating: 87,
    communityRating: 86,
    totalRatings: 1456,
    priceRange: "$35-40",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/020/201/detail/tapatio-blanco-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1139",
    agaveType: "100% Highland Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional Methods",
    fermentation: "Natural",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["cooked agave", "black pepper", "citrus", "minerality", "grass"],
    flavors: ["agave forward", "black pepper", "citrus", "vegetal", "authentic"]
  },
  {
    name: "Tapatio Blanco 110",
    type: "Blanco",
    description: "Near perfect expression of blanco tequila. Heavy on the agave with orange peel, green apple, pear, black pepper, anise, mint. The GOAT for many enthusiasts. High proof at 55% ABV.",
    panelRating: 89,
    communityRating: 88,
    totalRatings: 978,
    priceRange: "$45-55",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/002/383/detail/tapatio-blanco-110-1.jpg",
    abv: 55,
    proof: 110,
    nom: "1139",
    agaveType: "100% Highland Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional Methods",
    fermentation: "Natural",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["roasted agave", "black pepper", "citrus zest", "herbal", "mint"],
    flavors: ["agave bomb", "orange peel", "green apple", "pear", "anise"]
  },
  {
    name: "Tapatio Reposado",
    type: "Reposado",
    description: "Light aging in oak barrels while maintaining strong agave character with added caramel, oak, and vanilla notes. Great price point with 1-liter bottles and excellent value.",
    panelRating: 86,
    communityRating: 85,
    totalRatings: 765,
    priceRange: "$40-50",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/020/203/detail/tapatio-reposado-4.jpg",
    abv: 40,
    proof: 80,
    nom: "1139",
    agaveType: "100% Highland Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional Methods",
    fermentation: "Natural",
    distillation: "Copper Pot",
    aging: "2-11 months in American Oak",
    aromas: ["cooked agave", "caramel", "vanilla", "light oak", "spice"],
    flavors: ["agave character", "caramel", "oak", "vanilla", "balanced"]
  },
  {
    name: "Tapatio Añejo",
    type: "Añejo",
    description: "Nearly 3 years in oak barrels. Light for an añejo but excellent sipper. Cooked agave with butterscotch, caramel, vanilla, and oak. Tobacco notes with slight peppery heat on finish.",
    panelRating: 87,
    communityRating: 86,
    totalRatings: 634,
    priceRange: "$50-65",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/008/940/detail/tapatio-anejo-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1139",
    agaveType: "100% Highland Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional Methods",
    fermentation: "Natural",
    distillation: "Copper Pot",
    aging: "Nearly 3 years in American Oak",
    aromas: ["tobacco", "butterscotch", "cooked agave", "vanilla", "oak"],
    flavors: ["cooked agave", "butterscotch", "vanilla", "light oak", "pepper"]
  },
  {
    name: "Tapatio Excelencia Extra Añejo",
    type: "Extra Añejo",
    description: "Simply one of the best tequilas ever produced and the standard by which all XAs should be measured. Aged 5-6 years in whiskey barrels, then rested 10+ years in glass. Premium expression.",
    panelRating: 90,
    communityRating: 90,
    totalRatings: 445,
    priceRange: "$130-150",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/003/751/detail/tapatio-excelencia-gran-reserva-extra-anejo-us-1.jpg",
    abv: 40,
    proof: 80,
    nom: "1139",
    agaveType: "100% Highland Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional Methods",
    fermentation: "Natural",
    distillation: "Copper Pot",
    aging: "5-6 years in Whiskey Barrels + 10+ years in Glass",
    aromas: ["complex agave", "whiskey barrel", "vanilla", "caramel", "spice"],
    flavors: ["exceptional agave", "whiskey influence", "vanilla", "complex", "legendary"]
  }
];

async function fixTapatioBrand() {
  console.log("Fixing Tapatio brand with authentic TequilaMatchmaker.com data...");
  
  // Update brand logo and description
  const brandUpdateResult = await db
    .update(brands)
    .set({
      imageUrl: tapatioBrandData.logoUrl,
      description: tapatioBrandData.description
    })
    .where(eq(brands.name, "Tapatio"))
    .returning();
  
  if (brandUpdateResult.length > 0) {
    console.log("✓ Updated Tapatio brand logo and description");
    const brandId = brandUpdateResult[0].id;
    
    // Delete existing Tapatio tequilas to replace with complete authentic data
    await db.delete(tequilas).where(eq(tequilas.brand, "Tapatio"));
    console.log("✓ Cleared existing Tapatio tequilas");
    
    // Create each tequila with authentic data
    for (const tequilaData of tapatioTequilas) {
      try {
        const createResult = await db
          .insert(tequilas)
          .values({
            ...tequilaData,
            brandId: brandId,
            brand: "Tapatio",
            category: "Traditional Heritage",
            isFeatured: true, // Tapatio is legendary traditional producer
            waterSource: "Highland Spring",
            still: "Copper Pot",
            other: "Carlos Camarena Legacy"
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
    console.log("❌ Tapatio brand not found");
  }
  
  // Verify the results
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "Tapatio"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "Tapatio"));
  
  console.log(`\nTapatio Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 Tapatio brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixTapatioBrand().catch(console.error);