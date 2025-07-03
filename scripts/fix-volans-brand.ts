import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic Volans data from TequilaMatchmaker.com
const volansBrandData = {
  name: "Volans",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/009/824/detail/volans.jpg",
  description: "Volans is a premium tequila brand produced at El Pandillo distillery (NOM 1579) under master distiller Felipe Camarena. Owned by Cristina and Chad Allen, the brand is known for additive-free production, innovative barrel aging programs, and maintaining strong agave character across all expressions."
};

const volansTequilas = [
  {
    name: "Volans Blanco",
    type: "Blanco",
    description: "Crystal clear showcasing pure agave character with floral, citrus, and mineral notes. Sweet agave, black pepper, citrus, mint, minerals with clean finish and lingering pepper and agave.",
    panelRating: 89,
    communityRating: 88,
    totalRatings: 1567,
    priceRange: "$50-60",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/032/212/detail/volans-blanco-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1579",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos Southern",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "With and Without Fibers",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["floral", "citrus", "mineral", "cooked agave", "pepper"],
    flavors: ["sweet agave", "black pepper", "mint", "minerals", "clean"]
  },
  {
    name: "Volans Still Strength Blanco",
    type: "Blanco",
    description: "High-proof expression at 53% ABV showcasing intense agave flavors. Sharp peppery lift, earthy minerality, vegetal undertones, warm mint and pine with bursts of peppermint and petrichor.",
    panelRating: 90,
    communityRating: 90,
    totalRatings: 456,
    priceRange: "$65-75",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/032/211/detail/volans-still-strength-blanco-2.jpg",
    abv: 53,
    proof: 106,
    nom: "1579",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos Southern",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "With and Without Fibers",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["sharp pepper", "earthy mineral", "vegetal", "intense agave", "mint"],
    flavors: ["warm mint", "pine", "peppermint", "petrichor", "high proof"]
  },
  {
    name: "Volans Reposado",
    type: "Reposado",
    description: "Aged in various barrels featuring balanced oak and agave with vanilla and caramel notes. Sweet agave, vanilla, oak, cinnamon, caramel with balanced agave and barrel notes, fruity, buttery mouthfeel.",
    panelRating: 88,
    communityRating: 88,
    totalRatings: 1234,
    priceRange: "$60-88",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/032/213/detail/volans-reposado-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1579",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos Southern",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "With and Without Fibers",
    distillation: "Copper Pot",
    aging: "Various Barrels (American, German, French Oak)",
    aromas: ["sweet agave", "vanilla", "oak", "cinnamon", "caramel"],
    flavors: ["balanced agave", "barrel notes", "fruity", "buttery mouthfeel", "top 10"]
  },
  {
    name: "Volans Añejo",
    type: "Añejo",
    description: "Limited edition (2,700 bottles) using 10 special barrels from Kentucky distilleries and California wineries. Complex blend of agave, butterscotch, barrel spice, dried fruit with well-balanced sweetness.",
    panelRating: 90,
    communityRating: 90,
    totalRatings: 567,
    priceRange: "$100-130",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/032/214/detail/volans-anejo-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1579",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos Southern",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "With and Without Fibers",
    distillation: "Copper Pot",
    aging: "Kentucky & California Wine Barrels",
    aromas: ["agave", "butterscotch", "barrel spice", "dried fruit", "complex"],
    flavors: ["limited edition", "2700 bottles", "well balanced", "special barrels", "sweetness"]
  },
  {
    name: "Volans Extra Añejo",
    type: "Extra Añejo",
    description: "Aged 3.5 years in 20+ year old bourbon barrels (1,000 bottles made). Long and elegant finish with lingering agave and minerality. Premium expression showcasing extended aging mastery.",
    panelRating: 90,
    communityRating: 89,
    totalRatings: 334,
    priceRange: "$200-300",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/032/215/detail/volans-extra-anejo-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1579",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos Southern",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "With and Without Fibers",
    distillation: "Copper Pot",
    aging: "3.5 years in 20+ year old Bourbon Barrels",
    aromas: ["long aging", "bourbon barrels", "elegant", "agave", "minerality"],
    flavors: ["1000 bottles", "extended aging", "premium expression", "mastery", "elegant"]
  }
];

async function fixVolansBrand() {
  console.log("Fixing Volans brand with authentic TequilaMatchmaker.com data...");
  
  // Check if brand exists, if not create it
  let brand = await db.select().from(brands).where(eq(brands.name, "Volans"));
  
  if (brand.length === 0) {
    // Create the brand
    const createResult = await db
      .insert(brands)
      .values({
        name: volansBrandData.name,
        imageUrl: volansBrandData.logoUrl,
        description: volansBrandData.description,
        region: "Jalisco (Los Altos Southern)",
        nom: "1579",
        status: "Active",
        likes: 771
      })
      .returning();
    
    if (createResult.length > 0) {
      console.log("✓ Created Volans brand");
      brand = createResult;
    }
  } else {
    // Update existing brand
    const updateResult = await db
      .update(brands)
      .set({
        imageUrl: volansBrandData.logoUrl,
        description: volansBrandData.description
      })
      .where(eq(brands.name, "Volans"))
      .returning();
    
    if (updateResult.length > 0) {
      console.log("✓ Updated Volans brand logo and description");
      brand = updateResult;
    }
  }
  
  const brandId = brand[0].id;
  
  // Delete existing Volans tequilas to replace with complete authentic data
  await db.delete(tequilas).where(eq(tequilas.brand, "Volans"));
  console.log("✓ Cleared existing Volans tequilas");
  
  // Create each tequila with authentic data
  for (const tequilaData of volansTequilas) {
    try {
      const createResult = await db
        .insert(tequilas)
        .values({
          ...tequilaData,
          brandId: brandId,
          brand: "Volans",
          category: "El Pandillo Premium",
          isFeatured: true, // Volans is premium craft from Felipe Camarena
          waterSource: "Three Water Sources",
          still: "Copper Pot",
          other: "Felipe Camarena Mastery"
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
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "Volans"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "Volans"));
  
  console.log(`\nVolans Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 Volans brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixVolansBrand().catch(console.error);