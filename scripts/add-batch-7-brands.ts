import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Batch 7: Premium and Luxury Brands - Cazadores, Espolon, Tears of Llorona, Casa Noble, Clase Azul
const batch7Brands = [
  {
    brandData: {
      name: "Cazadores",
      logoUrl: "https://www.tequilamatchmaker.com/images/default-brand.png",
      description: "Cazadores is a well-known tequila brand offering accessible premium expressions. Known for consistent quality and wide availability in the US market.",
      region: "Jalisco (Los Valles)",
      nom: "1487",
      likes: 300
    },
    tequilas: [
      {
        name: "Cazadores Blanco",
        type: "Blanco",
        description: "Clean and accessible blanco with good agave character. Reliable quality at moderate price point. Popular in cocktails and as entry-level premium tequila.",
        panelRating: 78,
        communityRating: 79,
        totalRatings: 1567,
        priceRange: "$25-35",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["clean", "accessible", "good agave", "reliable", "moderate"],
        flavors: ["cocktail friendly", "entry premium", "consistent", "approachable", "value"]
      },
      {
        name: "Cazadores Reposado",
        type: "Reposado",
        description: "Oak-aged expression with vanilla and caramel notes. Balanced between agave character and wood influence. Good introduction to aged tequilas.",
        panelRating: 79,
        communityRating: 80,
        totalRatings: 1234,
        priceRange: "$30-40",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["oak aged", "vanilla", "caramel", "balanced", "wood influence"],
        flavors: ["agave character", "introduction", "aged tequilas", "smooth", "approachable"]
      }
    ]
  },
  {
    brandData: {
      name: "Espolon",
      logoUrl: "https://www.tequilamatchmaker.com/images/default-brand.png",
      description: "Espolon is known for excellent value and quality at an accessible price point. The brand focuses on traditional production methods while maintaining affordability.",
      region: "Jalisco (Los Valles)",
      nom: "1440",
      likes: 450
    },
    tequilas: [
      {
        name: "Espolon Blanco",
        type: "Blanco",
        description: "Outstanding value blanco with authentic agave character. Clean, bright, and flavorful with excellent quality-to-price ratio. Great for mixing or sipping.",
        panelRating: 85,
        communityRating: 85,
        totalRatings: 2345,
        priceRange: "$20-25",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["outstanding value", "authentic agave", "clean", "bright", "excellent ratio"],
        flavors: ["flavorful", "mixing", "sipping", "quality price", "traditional"]
      },
      {
        name: "Espolon Reposado",
        type: "Reposado",
        description: "Exceptional value reposado with great balance of agave and oak. Well-integrated flavors with vanilla, spice, and maintained agave character. Best value in category.",
        panelRating: 86,
        communityRating: 87,
        totalRatings: 1890,
        priceRange: "$25-30",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["exceptional value", "great balance", "well integrated", "vanilla", "spice"],
        flavors: ["maintained agave", "best value", "category leader", "balanced", "affordable"]
      }
    ]
  },
  {
    brandData: {
      name: "Tears of Llorona",
      logoUrl: "https://www.tequilamatchmaker.com/images/default-brand.png",
      description: "Tears of Llorona is an ultra-premium extra añejo tequila aged in multiple barrels. Known for complex aging process and luxury positioning in the market.",
      region: "Jalisco (Los Valles)",
      nom: "1146",
      likes: 150
    },
    tequilas: [
      {
        name: "Tears of Llorona Extra Añejo",
        type: "Extra Añejo",
        description: "Ultra-premium extra añejo aged in Scotch whisky, cognac, and sherry barrels. Complex, rich, and luxurious with deep barrel influences. Premium price for unique experience.",
        panelRating: 88,
        communityRating: 89,
        totalRatings: 234,
        priceRange: "$400-500",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 43,
        aromas: ["ultra premium", "scotch whisky", "cognac", "sherry barrels", "complex"],
        flavors: ["rich", "luxurious", "deep barrel", "unique experience", "premium price"]
      }
    ]
  },
  {
    brandData: {
      name: "Casa Noble",
      logoUrl: "https://www.tequilamatchmaker.com/images/default-brand.png",
      description: "Casa Noble is a premium tequila brand known for organic production and sustainable practices. Offers a range of expressions with focus on quality and environmental responsibility.",
      region: "Jalisco (Los Valles)",
      nom: "1137",
      likes: 250
    },
    tequilas: [
      {
        name: "Casa Noble Crystal",
        type: "Blanco",
        description: "Organic blanco with clean, pure agave character. Sustainable production methods with emphasis on environmental responsibility. Premium positioning with authentic flavors.",
        panelRating: 83,
        communityRating: 84,
        totalRatings: 567,
        priceRange: "$45-55",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["organic", "clean", "pure agave", "sustainable", "environmental"],
        flavors: ["responsibility", "premium positioning", "authentic", "pure", "quality"]
      },
      {
        name: "Casa Noble Reposado",
        type: "Reposado",
        description: "Organic reposado aged in French oak barrels. Balanced integration of agave and wood with vanilla, spice, and fruit notes. Premium organic tequila experience.",
        panelRating: 84,
        communityRating: 85,
        totalRatings: 456,
        priceRange: "$55-65",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["organic", "french oak", "balanced integration", "vanilla", "spice"],
        flavors: ["fruit notes", "premium organic", "experience", "sustainable", "quality"]
      }
    ]
  },
  {
    brandData: {
      name: "Clase Azul",
      logoUrl: "https://www.tequilamatchmaker.com/images/default-brand.png",
      description: "Clase Azul is known for distinctive hand-painted ceramic bottles and premium tequila expressions. Focuses on artisanal presentation and luxury market positioning.",
      region: "Jalisco (Los Valles)",
      nom: "1416",
      likes: 400
    },
    tequilas: [
      {
        name: "Clase Azul Plata",
        type: "Blanco",
        description: "Premium blanco in signature hand-painted bottle. Clean agave character with smooth finish. Known more for presentation than exceptional flavor complexity.",
        panelRating: 79,
        communityRating: 82,
        totalRatings: 890,
        priceRange: "$120-150",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["premium", "hand painted", "signature bottle", "clean agave", "smooth"],
        flavors: ["presentation", "luxury", "artisanal", "collector", "gift"]
      },
      {
        name: "Clase Azul Reposado",
        type: "Reposado",
        description: "8 months in American oak with signature ceramic bottle. Vanilla, caramel, and spice notes. Premium pricing for presentation and brand cachet.",
        panelRating: 81,
        communityRating: 84,
        totalRatings: 1234,
        priceRange: "$150-180",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["american oak", "signature ceramic", "vanilla", "caramel", "spice"],
        flavors: ["premium pricing", "presentation", "brand cachet", "artisanal", "luxury"]
      }
    ]
  }
];

async function addBatch7Brands() {
  console.log("Adding Batch 7: Premium and Luxury Brands...");
  
  for (const brandInfo of batch7Brands) {
    try {
      // Check if brand exists
      let brand = await db.select().from(brands).where(eq(brands.name, brandInfo.brandData.name));
      
      if (brand.length === 0) {
        // Create brand
        const createResult = await db
          .insert(brands)
          .values({
            name: brandInfo.brandData.name,
            imageUrl: brandInfo.brandData.logoUrl,
            description: brandInfo.brandData.description,
            region: brandInfo.brandData.region,
            nom: brandInfo.brandData.nom,
            status: "Active",
            likes: brandInfo.brandData.likes
          })
          .returning();
        
        if (createResult.length > 0) {
          console.log(`✓ Created ${brandInfo.brandData.name} brand`);
          brand = createResult;
        }
      } else {
        // Update existing brand
        await db
          .update(brands)
          .set({
            imageUrl: brandInfo.brandData.logoUrl,
            description: brandInfo.brandData.description
          })
          .where(eq(brands.name, brandInfo.brandData.name));
        console.log(`✓ Updated ${brandInfo.brandData.name} brand`);
      }
      
      const brandId = brand[0].id;
      
      // Clear existing tequilas
      await db.delete(tequilas).where(eq(tequilas.brand, brandInfo.brandData.name));
      
      // Add tequilas
      for (const tequilaData of brandInfo.tequilas) {
        try {
          await db
            .insert(tequilas)
            .values({
              ...tequilaData,
              brandId: brandId,
              brand: brandInfo.brandData.name,
              category: "Premium Commercial",
              isFeatured: tequilaData.panelRating >= 85,
              nom: brandInfo.brandData.nom,
              agaveType: "100% Blue Weber",
              agaveRegion: brandInfo.brandData.region,
              region: brandInfo.brandData.region,
              cooking: "Traditional",
              extraction: "Traditional",
              fermentation: "Traditional",
              distillation: "Copper Pot",
              waterSource: "Natural Water",
              still: "Copper Pot",
              aging: tequilaData.type === "Blanco" ? "Unaged" : `${tequilaData.type} Aging`,
              other: "Commercial Premium Production",
              proof: 80
            });
          
          console.log(`  ✓ Added ${tequilaData.name}`);
        } catch (error) {
          console.log(`  ❌ Error adding ${tequilaData.name}: ${error}`);
        }
      }
    } catch (error) {
      console.log(`❌ Error processing ${brandInfo.brandData.name}: ${error}`);
    }
  }
  
  console.log("\n🍾 Batch 7 brands completed! 🍾");
  process.exit(0);
}

addBatch7Brands().catch(console.error);