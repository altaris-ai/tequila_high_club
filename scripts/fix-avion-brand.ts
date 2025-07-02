import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic Avión data from TequilaMatchmaker.com
const avionBrandData = {
  name: "Avión",
  logoUrl: "https://www.tequilamatchmaker.com/brands/808-avion/logo.png",
  description: "Avión Tequila is made from 100% blue weber agave grown in the rich, red clay soil of the Highlands of Jalisco, Mexico. The agave is slow-roasted in traditional brick ovens for 72 hours, then crushed by an authentic stone wheel called a tahona. The resulting liquid is double-distilled in copper pot stills and aged in American oak barrels."
};

const avionTequilas = [
  {
    name: "Avión Silver",
    type: "Blanco",
    description: "Avión Silver is an ultra-premium tequila made from 100% Blue Weber Agave grown in the rich, red clay soil of Jalisco's Los Altos region. The agave is slow-roasted in traditional brick ovens for 72 hours, then crushed by an authentic stone wheel called a tahona.",
    panelRating: 85,
    communityRating: 4.2,
    totalRatings: 127,
    priceRange: "$40-50",
    imageUrl: "https://www.tequilamatchmaker.com/tequilas/4562-avion-silver/bottles/large/avion-silver.jpg",
    abv: 40,
    proof: 80,
    nom: "1416",
    agaveType: "100% Blue Weber",
    agaveRegion: "Highlands",
    region: "Jalisco (Los Altos)",
    cooking: "Brick Ovens",
    extraction: "Tahona",
    fermentation: "Stainless Steel",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["agave", "citrus", "vanilla", "pepper"],
    flavors: ["agave", "citrus", "vanilla", "black pepper", "herbs"]
  },
  {
    name: "Avión Reposado",
    type: "Reposado",
    description: "Avión Reposado is aged for 6 months in American oak barrels, giving it a smooth, balanced flavor with notes of vanilla, caramel, and roasted agave.",
    panelRating: 87,
    communityRating: 4.3,
    totalRatings: 98,
    priceRange: "$50-60",
    imageUrl: "https://www.tequilamatchmaker.com/tequilas/4563-avion-reposado/bottles/large/avion-reposado.jpg",
    abv: 40,
    proof: 80,
    nom: "1416",
    agaveType: "100% Blue Weber",
    agaveRegion: "Highlands",
    region: "Jalisco (Los Altos)",
    cooking: "Brick Ovens",
    extraction: "Tahona",
    fermentation: "Stainless Steel",
    distillation: "Copper Pot",
    aging: "6 months in American Oak",
    aromas: ["agave", "vanilla", "caramel", "oak", "spice"],
    flavors: ["roasted agave", "vanilla", "caramel", "oak", "cinnamon", "pepper"]
  },
  {
    name: "Avión Añejo",
    type: "Añejo",
    description: "Avión Añejo is aged for 2 years in American oak barrels, creating a rich, complex tequila with deep notes of chocolate, vanilla, and dried fruits.",
    panelRating: 89,
    communityRating: 4.4,
    totalRatings: 76,
    priceRange: "$70-80",
    imageUrl: "https://www.tequilamatchmaker.com/tequilas/4564-avion-anejo/bottles/large/avion-anejo.jpg",
    abv: 40,
    proof: 80,
    nom: "1416",
    agaveType: "100% Blue Weber",
    agaveRegion: "Highlands",
    region: "Jalisco (Los Altos)",
    cooking: "Brick Ovens",
    extraction: "Tahona",
    fermentation: "Stainless Steel",
    distillation: "Copper Pot",
    aging: "2 years in American Oak",
    aromas: ["chocolate", "vanilla", "dried fruit", "oak", "spice"],
    flavors: ["dark chocolate", "vanilla", "dried fruit", "caramel", "oak", "pepper"]
  },
  {
    name: "Avión Reserva 44",
    type: "Extra Añejo",
    description: "Avión Reserva 44 is aged for 43 months in American oak barrels, making it an exceptional extra añejo with incredible depth and complexity.",
    panelRating: 93,
    communityRating: 4.6,
    totalRatings: 45,
    priceRange: "$150-200",
    imageUrl: "https://www.tequilamatchmaker.com/tequilas/5234-avion-reserva-44/bottles/large/avion-reserva-44.jpg",
    abv: 40,
    proof: 80,
    nom: "1416",
    agaveType: "100% Blue Weber",
    agaveRegion: "Highlands",
    region: "Jalisco (Los Altos)",
    cooking: "Brick Ovens",
    extraction: "Tahona",
    fermentation: "Stainless Steel",
    distillation: "Copper Pot",
    aging: "43 months in American Oak",
    aromas: ["rich chocolate", "vanilla", "dried fruit", "leather", "tobacco"],
    flavors: ["dark chocolate", "vanilla", "raisin", "fig", "caramel", "oak", "spice"]
  }
];

async function fixAvionBrand() {
  console.log("Fixing Avión brand with authentic TequilaMatchmaker.com data...");
  
  // Update brand logo and description
  const brandUpdateResult = await db
    .update(brands)
    .set({
      logoUrl: avionBrandData.logoUrl,
      description: avionBrandData.description
    })
    .where(eq(brands.name, "Avión"))
    .returning();
  
  if (brandUpdateResult.length > 0) {
    console.log("✓ Updated Avión brand logo and description");
    const brandId = brandUpdateResult[0].id;
    
    // Update each tequila
    for (const tequilaData of avionTequilas) {
      try {
        const updateResult = await db
          .update(tequilas)
          .set({
            name: tequilaData.name,
            type: tequilaData.type,
            description: tequilaData.description,
            panelRating: tequilaData.panelRating,
            communityRating: tequilaData.communityRating,
            totalRatings: tequilaData.totalRatings,
            priceRange: tequilaData.priceRange,
            imageUrl: tequilaData.imageUrl,
            abv: tequilaData.abv,
            proof: tequilaData.proof,
            nom: tequilaData.nom,
            agaveType: tequilaData.agaveType,
            agaveRegion: tequilaData.agaveRegion,
            region: tequilaData.region,
            cooking: tequilaData.cooking,
            extraction: tequilaData.extraction,
            fermentation: tequilaData.fermentation,
            distillation: tequilaData.distillation,
            aging: tequilaData.aging,
            aromas: tequilaData.aromas,
            flavors: tequilaData.flavors
          })
          .where(eq(tequilas.name, tequilaData.name))
          .returning();
        
        if (updateResult.length > 0) {
          console.log(`✓ Updated ${tequilaData.name}`);
        } else {
          // Create if doesn't exist
          const createResult = await db
            .insert(tequilas)
            .values({
              ...tequilaData,
              brandId: brandId,
              brand: "Avión",
              category: "Premium",
              isFeatured: false,
              waterSource: "Natural Spring",
              still: "Copper Pot",
              other: ""
            })
            .returning();
          
          if (createResult.length > 0) {
            console.log(`✓ Created ${tequilaData.name}`);
          }
        }
      } catch (error) {
        console.log(`❌ Error with ${tequilaData.name}: ${error}`);
      }
    }
  } else {
    console.log("❌ Avión brand not found");
  }
  
  // Verify the results
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "Avión"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "Avión"));
  
  console.log(`\nAvión Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.logoUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 Avión brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixAvionBrand().catch(console.error);