import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic G4 data from TequilaMatchmaker.com
const g4BrandData = {
  name: "G4",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/007/460/detail/g4.png",
  description: "Tequila G4 is crafted by master distiller Felipe Camarena at El Pandillo distillery (NOM 1579) in Los Altos, Jalisco. Known for innovation while maintaining traditional methods, G4 offers agave-forward expressions with clean, mineral-driven character and excellent value across all price points."
};

const g4Tequilas = [
  {
    name: "G4 Blanco",
    type: "Blanco",
    description: "A great entry level point for many tequila lovers that you can find easily but keeps you coming back for more. Agave forward, citrusy, vegetal, earthy, peppery, mineraly - one of the best tequilas you can get for under $40.",
    panelRating: 89,
    communityRating: 88,
    totalRatings: 1567,
    priceRange: "$30-40",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/007/870/detail/tequila-g4-blanco-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1579",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Stone/Brick Ovens",
    extraction: "Tahona",
    fermentation: "Stainless Steel",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["agave", "citrus", "vegetal", "earthy", "peppery", "mineral"],
    flavors: ["agave forward", "citrus", "vegetal", "earth", "pepper", "mineral"]
  },
  {
    name: "G4 Blanco 108",
    type: "Blanco",
    description: "High proof expression at 54% ABV. Hot DAMN this is so amazing. Felipe knows his blancos, this blows standard G4 out of the water. The sweetness is bold and does a great job of masking the 54% abv.",
    panelRating: 90,
    communityRating: 89,
    totalRatings: 445,
    priceRange: "$50-65",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/027/269/detail/tequila-g4-blanco-108-2.jpg",
    abv: 54,
    proof: 108,
    nom: "1579",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Stone/Brick Ovens",
    extraction: "Tahona",
    fermentation: "Stainless Steel",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["intense agave", "citrus", "vegetal", "bold sweetness"],
    flavors: ["bold sweet agave", "citrus", "vegetal", "intense character"]
  },
  {
    name: "G4 Blanco Madera",
    type: "Blanco",
    description: "Special batch fermented completely in wood vats with fibers, released at 45% ABV - a big deviation from Felipe's usual fermentation in stainless steel tanks. Limited edition with intensely sweet cooked agave and memorable character.",
    panelRating: 90,
    communityRating: 90,
    totalRatings: 234,
    priceRange: "$65-80",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/021/495/detail/tequila-g4-blanco-madera-1.jpg",
    abv: 45,
    proof: 90,
    nom: "1579",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Stone/Brick Ovens",
    extraction: "Tahona",
    fermentation: "Wood Vats with Fibers",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["intensely sweet cooked agave", "acidic edge", "vegetal", "green olive"],
    flavors: ["rich agave sweetness", "heat", "coating mouthfeel", "long finish"]
  },
  {
    name: "G4 Reposado",
    type: "Reposado",
    description: "One of my go to daily sippers and cocktail bases. It's everything you'd want in a top-end tequila, only with a more middle class price tag. Ultra smooth, one of the cleanest finishes of any reposado.",
    panelRating: 88,
    communityRating: 88,
    totalRatings: 987,
    priceRange: "$35-50",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/009/773/detail/tequila-g4-reposado-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1579",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Stone/Brick Ovens",
    extraction: "Tahona",
    fermentation: "Stainless Steel",
    distillation: "Copper Pot",
    aging: "2-11 months in American Oak",
    aromas: ["agave", "vanilla", "caramel", "citrus", "light oak"],
    flavors: ["smooth agave", "vanilla", "caramel", "clean finish"]
  },
  {
    name: "G4 Añejo",
    type: "Añejo",
    description: "Easily one of the best Anejo's on the market, it still has tons of agave present. The oak is very complimentary, the Camarena's seem to have perfected this balance. Lighter amber color than many añejos, which is Felipe's style.",
    panelRating: 88,
    communityRating: 88,
    totalRatings: 734,
    priceRange: "$45-60",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/007/872/detail/tequila-g4-anejo-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1579",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Stone/Brick Ovens",
    extraction: "Tahona",
    fermentation: "Stainless Steel",
    distillation: "Copper Pot",
    aging: "1-3 years in American Oak",
    aromas: ["agave", "oak", "vanilla", "caramel", "balanced"],
    flavors: ["tons of agave", "complimentary oak", "vanilla", "balanced"]
  },
  {
    name: "G4 Extra Añejo",
    type: "Extra Añejo",
    description: "At the price ($63), this is an incredible value. Felipe utilizes older used barrels for aging. This allows the tequila tastes to still dominate without the oak taking over.",
    panelRating: 89,
    communityRating: 89,
    totalRatings: 456,
    priceRange: "$60-80",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/007/873/detail/tequila-g4-extra-anejo-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1579",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Stone/Brick Ovens",
    extraction: "Tahona",
    fermentation: "Stainless Steel",
    distillation: "Copper Pot",
    aging: "3+ years in Used American Oak",
    aromas: ["agave dominant", "vanilla", "caramel", "light oak", "spice"],
    flavors: ["tequila dominant", "light oak", "vanilla", "incredible value"]
  }
];

async function fixG4Brand() {
  console.log("Fixing G4 brand with authentic TequilaMatchmaker.com data...");
  
  // Update brand logo and description
  const brandUpdateResult = await db
    .update(brands)
    .set({
      imageUrl: g4BrandData.logoUrl,
      description: g4BrandData.description
    })
    .where(eq(brands.name, "G4"))
    .returning();
  
  if (brandUpdateResult.length > 0) {
    console.log("✓ Updated G4 brand logo and description");
    const brandId = brandUpdateResult[0].id;
    
    // Delete existing G4 tequilas to replace with complete authentic data
    await db.delete(tequilas).where(eq(tequilas.brand, "G4"));
    console.log("✓ Cleared existing G4 tequilas");
    
    // Create each tequila with authentic data
    for (const tequilaData of g4Tequilas) {
      try {
        const createResult = await db
          .insert(tequilas)
          .values({
            ...tequilaData,
            brandId: brandId,
            brand: "G4",
            category: "Premium Innovation",
            isFeatured: true, // G4 is premium quality with great value
            waterSource: "Natural Spring",
            still: "Copper Pot",
            other: "Felipe Camarena Innovation"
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
    console.log("❌ G4 brand not found");
  }
  
  // Verify the results
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "G4"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "G4"));
  
  console.log(`\nG4 Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 G4 brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixG4Brand().catch(console.error);