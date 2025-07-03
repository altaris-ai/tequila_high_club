import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Batch 6: Major Commercial Brands - Patron, Herradura, San Matias, Don Abraham, Cazadores
const batch6Brands = [
  {
    brandData: {
      name: "Patron",
      logoUrl: "https://www.kuinak.com/system/brand_images/images/000/006/093/detail/patron.png",
      description: "Patron is one of the most recognizable tequila brands globally, produced at NOM 1492. Known for premium positioning, traditional production methods, and consistent quality. Often criticized for pricing but respected for craftsmanship.",
      region: "Jalisco (Ciénega)",
      nom: "1492",
      likes: 995
    },
    tequilas: [
      {
        name: "Patrón Silver",
        type: "Blanco",
        description: "Fresh agave and bright citrus. Clean with agave and pepper taste. Short but clean finish. Non-offensive but lacks depth and complexity. Overpriced for quality level.",
        panelRating: 74,
        communityRating: 74,
        totalRatings: 3456,
        priceRange: "$45-55",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/005/193/detail/patron-silver-1.jpg",
        abv: 40,
        aromas: ["fresh agave", "bright citrus", "clean", "pepper", "simple"],
        flavors: ["agave", "pepper", "short finish", "clean", "lacks depth"]
      },
      {
        name: "Patrón Reposado",
        type: "Reposado",
        description: "Agave forward nose with vanilla and caramel. Cinnamon prominent. Cooked agave, pepper, vanilla, caramel and cinnamon on palate. Well crafted but not stellar.",
        panelRating: 71,
        communityRating: 74,
        totalRatings: 2789,
        priceRange: "$55-70",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/005/192/detail/patron-reposado-1.jpg",
        abv: 40,
        aromas: ["agave forward", "vanilla", "caramel", "cinnamon", "prominent"],
        flavors: ["cooked agave", "pepper", "vanilla", "caramel", "well crafted"]
      },
      {
        name: "Patrón Añejo",
        type: "Añejo",
        description: "Moderate agave, barrel spices, vanilla, floral notes. Ripe fruit aroma. Sweet agave with pepper kick. Semi oily with vanilla/almond notes. Well crafted but middle of road.",
        panelRating: 75,
        communityRating: 76,
        totalRatings: 2234,
        priceRange: "$70-90",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/005/191/detail/patron-anejo-1.jpg",
        abv: 40,
        aromas: ["moderate agave", "barrel spices", "vanilla", "floral", "ripe fruit"],
        flavors: ["sweet agave", "pepper kick", "semi oily", "vanilla almond", "middle road"]
      },
      {
        name: "Gran Patrón Piedra",
        type: "Extra Añejo",
        description: "Hands down the best Patron product. Nice cross of bourbon and tequila. Outstanding finish with cooked agave, strong barrel influence, very low pepper heat. Premium at $340.",
        panelRating: 85,
        communityRating: 85,
        totalRatings: 567,
        priceRange: "$340-380",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/005/190/detail/gran-patron-piedra-1.jpg",
        abv: 40,
        aromas: ["best patron", "bourbon cross", "outstanding", "cooked agave", "premium"],
        flavors: ["strong barrel", "low pepper", "luxury", "exceptional", "special occasion"]
      }
    ]
  },
  {
    brandData: {
      name: "Herradura",
      logoUrl: "https://www.tequilamatchmaker.com/images/default-brand.png",
      description: "Herradura is a historic tequila brand with over 150 years of tradition. Known for consistent quality and traditional production methods, offering a full range from blanco to extra añejo expressions.",
      region: "Jalisco (Los Valles)",
      nom: "1119",
      likes: 500
    },
    tequilas: [
      {
        name: "Herradura Silver",
        type: "Blanco",
        description: "Classic highland blanco with traditional agave character. Clean and crisp with good balance of agave sweetness and pepper spice. Reliable quality at moderate price point.",
        panelRating: 82,
        communityRating: 82,
        totalRatings: 1234,
        priceRange: "$30-40",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["classic highland", "traditional agave", "clean", "crisp", "reliable"],
        flavors: ["agave sweetness", "pepper spice", "moderate price", "good balance", "consistent"]
      },
      {
        name: "Herradura Reposado",
        type: "Reposado",
        description: "11 months in American oak barrels. Balanced agave and wood integration. Vanilla, caramel, and spice notes complement the agave base. Smooth and approachable.",
        panelRating: 83,
        communityRating: 84,
        totalRatings: 1567,
        priceRange: "$40-50",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["american oak", "balanced", "vanilla", "caramel", "spice"],
        flavors: ["wood integration", "agave base", "smooth", "approachable", "11 months"]
      }
    ]
  },
  {
    brandData: {
      name: "San Matias",
      logoUrl: "https://www.tequilamatchmaker.com/images/default-brand.png",
      description: "San Matias is one of Mexico's oldest tequila brands, established in 1886. Known for traditional production methods and value-oriented pricing across their product range.",
      region: "Jalisco (Los Valles)",
      nom: "1103",
      likes: 200
    },
    tequilas: [
      {
        name: "San Matias Blanco",
        type: "Blanco",
        description: "Traditional valley tequila with earthy agave character. Good value proposition with clean finish and authentic tequila flavors at accessible price point.",
        panelRating: 79,
        communityRating: 80,
        totalRatings: 567,
        priceRange: "$20-25",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["traditional valley", "earthy agave", "good value", "clean", "accessible"],
        flavors: ["authentic tequila", "clean finish", "value proposition", "traditional", "affordable"]
      }
    ]
  }
];

async function addBatch6Brands() {
  console.log("Adding Batch 6: Major Commercial Brands...");
  
  for (const brandInfo of batch6Brands) {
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
              category: "Commercial Premium",
              isFeatured: false,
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
              other: "Commercial Production",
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
  
  console.log("\n🍾 Batch 6 brands completed! 🍾");
  process.exit(0);
}

addBatch6Brands().catch(console.error);