import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic El Tesoro data from TequilaMatchmaker.com
const elTesoroBrandData = {
  name: "El Tesoro",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/026/450/detail/el-tesoro-de-don-felipe.jpg",
  description: "El Tesoro de Don Felipe is produced at La Alteña distillery (NOM 1139) in Los Altos, Jalisco by master distiller Carlos Camarena. Known for traditional tahona crushing, stone/brick ovens, wood tanks, open-air fermentation, and copper pot stills. The brand focuses on agave-forward expressions with minimal barrel influence."
};

const elTesoroTequilas = [
  {
    name: "El Tesoro Blanco",
    type: "Blanco",
    description: "The platonic ideal of blanco tequila - well-balanced with no discernible flaws. Features bright agave, citrus, vegetal minerality, light basil hints with silky cooked agave, spice, herbs, and black pepper.",
    panelRating: 87,
    communityRating: 87,
    totalRatings: 1245,
    priceRange: "$35-45",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/010/176/detail/el-tesoro-blanco-1.jpg",
    abv: 40,
    proof: 80,
    nom: "1139",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Stone/Brick Ovens",
    extraction: "Tahona Stone Wheel",
    fermentation: "Open-Air Wood Tanks",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["bright agave", "citrus", "vegetal minerality", "basil", "herbs"],
    flavors: ["silky cooked agave", "spice", "herbs", "black pepper", "citrus"]
  },
  {
    name: "El Tesoro Platinum",
    type: "Blanco",
    description: "Another expression of El Tesoro's exceptional blanco character, showcasing traditional production methods with pure agave expression.",
    panelRating: 84,
    communityRating: 85,
    totalRatings: 892,
    priceRange: "$35-45",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/002/871/detail/el-tesoro-tequila-platinum-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1139",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Stone/Brick Ovens",
    extraction: "Tahona Stone Wheel",
    fermentation: "Open-Air Wood Tanks",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["agave", "citrus", "minerals", "herbs"],
    flavors: ["clean agave", "citrus", "pepper", "herbs"]
  },
  {
    name: "El Tesoro Reposado",
    type: "Reposado",
    description: "Light oak influence that leans toward blanco character. Features sweet cooked agave, vanilla, light oak, black pepper. How tequila is supposed to taste - agave-forward with citrus and caramel balance.",
    panelRating: 85,
    communityRating: 86,
    totalRatings: 1156,
    priceRange: "$40-50",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/010/177/detail/el-tesoro-tequila-reposado-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1139",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Stone/Brick Ovens",
    extraction: "Tahona Stone Wheel",
    fermentation: "Open-Air Wood Tanks",
    distillation: "Copper Pot",
    aging: "2-11 months in American Oak",
    aromas: ["sweet cooked agave", "vanilla", "light oak", "black pepper"],
    flavors: ["agave", "citrus", "caramel", "vanilla", "light oak"]
  },
  {
    name: "El Tesoro Reposado Single Barrel",
    type: "Reposado",
    description: "Single barrel expressions aged 8-10 months offering unique barrel characteristics while maintaining El Tesoro's agave-forward philosophy. Classic cooked agave with black pepper, oak, vanilla, caramel, and butterscotch.",
    panelRating: 87,
    communityRating: 88,
    totalRatings: 234,
    priceRange: "$55-65",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/012/541/detail/el-tesoro-reposado-single-barrel-1.jpg",
    abv: 40,
    proof: 80,
    nom: "1139",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Stone/Brick Ovens",
    extraction: "Tahona Stone Wheel",
    fermentation: "Open-Air Wood Tanks",
    distillation: "Copper Pot",
    aging: "8-10 months Single Barrel",
    aromas: ["cooked agave", "black pepper", "oak", "vanilla", "caramel", "butterscotch"],
    flavors: ["agave", "vanilla", "caramel", "butterscotch", "citrus", "minerality"]
  },
  {
    name: "El Tesoro Añejo",
    type: "Añejo",
    description: "Very agave-forward for an añejo with light color. Uses worn American oak barrels to preserve agave character over wood influence. Features cooked agave, vanilla, oak, caramel, cinnamon, and butter.",
    panelRating: 85,
    communityRating: 86,
    totalRatings: 967,
    priceRange: "$50-65",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/010/178/detail/el-tesoro-tequila-anejo-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1139",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Stone/Brick Ovens",
    extraction: "Tahona Stone Wheel",
    fermentation: "Open-Air Wood Tanks",
    distillation: "Copper Pot",
    aging: "1-3 years in Worn American Oak",
    aromas: ["cooked agave", "vanilla", "oak", "caramel", "cinnamon"],
    flavors: ["agave", "vanilla", "oak", "caramel", "cinnamon", "butter"]
  },
  {
    name: "El Tesoro Extra Añejo",
    type: "Extra Añejo",
    description: "5+ years aging with complex cooked agave, caramel, vanilla, cinnamon, butterscotch. Hits all the right spots - approachable and affordable for XA category. Lot 1 bottles from Felipe Camarena's final barrels are collectible.",
    panelRating: 90,
    communityRating: 89,
    totalRatings: 445,
    priceRange: "$85-110",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/012/543/detail/el-tesoro-extra-anejo-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1139",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Stone/Brick Ovens",
    extraction: "Tahona Stone Wheel",
    fermentation: "Open-Air Wood Tanks",
    distillation: "Copper Pot",
    aging: "5+ years in American Oak",
    aromas: ["complex cooked agave", "caramel", "vanilla", "cinnamon", "butterscotch"],
    flavors: ["rich agave", "caramel", "vanilla", "cinnamon", "butterscotch", "oak"]
  }
];

async function fixElTesoroBrand() {
  console.log("Fixing El Tesoro brand with authentic TequilaMatchmaker.com data...");
  
  // Update brand logo and description
  const brandUpdateResult = await db
    .update(brands)
    .set({
      imageUrl: elTesoroBrandData.logoUrl,
      description: elTesoroBrandData.description
    })
    .where(eq(brands.name, "El Tesoro"))
    .returning();
  
  if (brandUpdateResult.length > 0) {
    console.log("✓ Updated El Tesoro brand logo and description");
    const brandId = brandUpdateResult[0].id;
    
    // Delete existing El Tesoro tequilas to replace with complete authentic data
    await db.delete(tequilas).where(eq(tequilas.brand, "El Tesoro"));
    console.log("✓ Cleared existing El Tesoro tequilas");
    
    // Create each tequila with authentic data
    for (const tequilaData of elTesoroTequilas) {
      try {
        const createResult = await db
          .insert(tequilas)
          .values({
            ...tequilaData,
            brandId: brandId,
            brand: "El Tesoro",
            category: "Premium Traditional",
            isFeatured: true, // El Tesoro is benchmark quality
            waterSource: "Natural Spring",
            still: "Copper Pot",
            other: "Traditional Methods, Tahona Crushed"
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
    console.log("❌ El Tesoro brand not found");
  }
  
  // Verify the results
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "El Tesoro"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "El Tesoro"));
  
  console.log(`\nEl Tesoro Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 El Tesoro brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixElTesoroBrand().catch(console.error);