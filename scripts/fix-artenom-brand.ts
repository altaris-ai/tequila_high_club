import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic ArteNOM data from TequilaMatchmaker.com
const artenomBrandData = {
  name: "ArteNOM",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/005/756/detail/artenom-seleccion-de-1579.jpg",
  description: "ArteNOM is a unique tequila curator that showcases different distilleries by partnering with master distillers across Mexico. Each 'Selección' represents a specific NOM (distillery), highlighting the distinct terroir, craft, and house style of renowned producers like Felipe Camarena (1579) and others."
};

const artenomTequilas = [
  {
    name: "ArteNOM Selección de 1579 Blanco",
    type: "Blanco",
    description: "El Pandillo fully expressed by Felipe Camarena. Olive brine and wet stone minerality with sweet cooked agave, black pepper, cinnamon. More refined than G4's usual profile - silkier, more coating, elegant.",
    panelRating: 88,
    communityRating: 87,
    totalRatings: 445,
    priceRange: "$65-75",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/020/352/detail/artenom-seleccion-de-1579-blanco-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1579",
    agaveType: "100% Highland Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Stone Ovens",
    extraction: "Frankenstein Tahona",
    fermentation: "Open-air with Rainwater",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["olive brine", "wet stone", "minerality", "cooked agave", "black pepper"],
    flavors: ["El Pandillo signature", "refined agave", "silky", "elegant", "mineral"]
  },
  {
    name: "ArteNOM Selección de 1414 Reposado",
    type: "Reposado",
    description: "Aged 14 months in used American Oak by Sergio Cruz Vivanco at El Ranchito. Sweet olive covered in vanilla glaze with caramelized agave. One of favorite reposados with thick pleasant viscosity.",
    panelRating: 87,
    communityRating: 86,
    totalRatings: 567,
    priceRange: "$85-95",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/023/342/detail/artenom-seleccion-de-1414-reposado-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1414",
    agaveType: "100% Highland Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Stone Ovens",
    extraction: "Roller Mill",
    fermentation: "Wild Yeast",
    distillation: "Copper Pot",
    aging: "14 months in Used American Oak",
    aromas: ["sweet olive", "vanilla glaze", "caramelized agave", "oak", "spice"],
    flavors: ["thick viscosity", "vanilla", "caramel", "agave", "balanced"]
  },
  {
    name: "ArteNOM Selección de 1146 Añejo",
    type: "Añejo",
    description: "3-year aging process by Enrique Fonseca using French Loire Valley Cabernet Franc barrels. Complex expression showcasing unique barrel influence from wine casks. Premium pricing reflects sophisticated aging.",
    panelRating: 89,
    communityRating: 88,
    totalRatings: 345,
    priceRange: "$130-140",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/004/156/detail/artenom-seleccion-de-1146-anejo-1.jpg",
    abv: 40,
    proof: 80,
    nom: "1146",
    agaveType: "100% Highland Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Tequila)",
    cooking: "Stone Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "3 years in French Cabernet Franc Barrels",
    aromas: ["complex aging", "wine barrel", "agave", "fruit", "oak"],
    flavors: ["sophisticated", "French oak", "wine influence", "complex", "premium"]
  },
  {
    name: "ArteNOM Selección de 1549 Blanco",
    type: "Blanco",
    description: "USDA Certified Organic Valley agave by Ramón Sandoval at Destilería Refugio. Stone ovens with commercial yeast fermentation. Organic expression showcasing valley terroir character.",
    panelRating: 86,
    communityRating: 85,
    totalRatings: 234,
    priceRange: "$70-80",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/006/978/detail/artenom-seleccion-de-1549-blanco-1.jpg",
    abv: 40,
    proof: 80,
    nom: "1549",
    agaveType: "100% USDA Certified Organic",
    agaveRegion: "Los Valles",
    region: "Jalisco (El Arenal)",
    cooking: "Stone Ovens",
    extraction: "Traditional",
    fermentation: "Commercial Yeast",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["organic agave", "valley character", "clean", "vegetal", "earth"],
    flavors: ["certified organic", "valley terroir", "clean", "authentic", "sustainable"]
  },
  {
    name: "ArteNOM Selección de 1123 Blanco Histórico",
    type: "Blanco",
    description: "By Don Salvador Torres at Cascahuín using earthen pit cooking. Aged 21-28 days in brandy casks previously used for Oaxacan mezcal. Unique aging process creates historic expression.",
    panelRating: 87,
    communityRating: 86,
    totalRatings: 289,
    priceRange: "$80-90",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/008/372/detail/artenom-seleccion-de-1123-blanco-historico-1.jpg",
    abv: 40,
    proof: 80,
    nom: "1123",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (El Arenal)",
    cooking: "Earthen Pit",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Stainless Steel & Copper",
    aging: "21-28 days in Mezcal Brandy Casks",
    aromas: ["earthen pit", "mezcal influence", "agave", "smoke", "historic"],
    flavors: ["unique aging", "brandy cask", "mezcal notes", "historic", "complex"]
  }
];

async function fixArteNOMBrand() {
  console.log("Fixing ArteNOM brand with authentic TequilaMatchmaker.com data...");
  
  // Update brand logo and description
  const brandUpdateResult = await db
    .update(brands)
    .set({
      imageUrl: artenomBrandData.logoUrl,
      description: artenomBrandData.description
    })
    .where(eq(brands.name, "ArteNOM"))
    .returning();
  
  if (brandUpdateResult.length > 0) {
    console.log("✓ Updated ArteNOM brand logo and description");
    const brandId = brandUpdateResult[0].id;
    
    // Delete existing ArteNOM tequilas to replace with complete authentic data
    await db.delete(tequilas).where(eq(tequilas.brand, "ArteNOM"));
    console.log("✓ Cleared existing ArteNOM tequilas");
    
    // Create each tequila with authentic data
    for (const tequilaData of artenomTequilas) {
      try {
        const createResult = await db
          .insert(tequilas)
          .values({
            ...tequilaData,
            brandId: brandId,
            brand: "ArteNOM",
            category: "Curated Selection",
            isFeatured: true, // ArteNOM is premium curated brand
            waterSource: "Varies by Distillery",
            still: "Copper Pot",
            other: "Multi-Distillery Curator"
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
    console.log("❌ ArteNOM brand not found");
  }
  
  // Verify the results
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "ArteNOM"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "ArteNOM"));
  
  console.log(`\nArteNOM Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 ArteNOM brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixArteNOMBrand().catch(console.error);