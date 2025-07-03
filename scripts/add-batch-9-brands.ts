import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Batch 9: Modern Craft and Emerging Brands - Avión, Gran Centenario, 123 Organic, Maestro Dobel, Casa Dragones
const batch9Brands = [
  {
    brandData: {
      name: "Avión",
      logoUrl: "https://www.tequilamatchmaker.com/images/default-brand.png",
      description: "Avión is a premium tequila brand known for high-altitude production and smooth character. Founded with focus on quality and luxury positioning in the market.",
      region: "Jalisco (Los Altos)",
      nom: "1416",
      likes: 350
    },
    tequilas: [
      {
        name: "Avión Silver",
        type: "Blanco",
        description: "High-altitude blanco with clean, smooth character. Premium positioning with accessible flavor profile. Known for smoothness and mixability.",
        panelRating: 78,
        communityRating: 80,
        totalRatings: 1234,
        priceRange: "$40-50",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["high altitude", "clean", "smooth", "premium", "accessible"],
        flavors: ["mixability", "smoothness", "quality", "modern", "refined"]
      },
      {
        name: "Avión Reposado",
        type: "Reposado",
        description: "Smooth reposado with vanilla and caramel notes. 6 months aging in American oak barrels. Premium brand positioning with consistent quality.",
        panelRating: 80,
        communityRating: 82,
        totalRatings: 890,
        priceRange: "$50-65",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["smooth", "vanilla", "caramel", "american oak", "6 months"],
        flavors: ["premium brand", "consistent quality", "balanced", "accessible", "refined"]
      }
    ]
  },
  {
    brandData: {
      name: "Gran Centenario",
      logoUrl: "https://www.tequilamatchmaker.com/images/default-brand.png",
      description: "Gran Centenario is a historic tequila brand with traditional production methods. Known for consistent quality and value across their expression range.",
      region: "Jalisco (Los Valles)",
      nom: "1111",
      likes: 200
    },
    tequilas: [
      {
        name: "Gran Centenario Plata",
        type: "Blanco",
        description: "Traditional valley blanco with authentic agave character. Good value proposition with clean finish and reliable quality. Accessible price point.",
        panelRating: 79,
        communityRating: 80,
        totalRatings: 567,
        priceRange: "$25-35",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["traditional valley", "authentic agave", "good value", "clean", "reliable"],
        flavors: ["accessible price", "consistent", "traditional", "value", "quality"]
      },
      {
        name: "Gran Centenario Reposado",
        type: "Reposado",
        description: "Traditional reposado with oak and agave balance. Value-oriented premium expression with vanilla, spice, and maintained agave character.",
        panelRating: 81,
        communityRating: 82,
        totalRatings: 456,
        priceRange: "$35-45",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["traditional", "oak agave", "value oriented", "vanilla", "spice"],
        flavors: ["maintained agave", "balanced", "consistent", "heritage", "accessible"]
      }
    ]
  },
  {
    brandData: {
      name: "123 Organic",
      logoUrl: "https://www.tequilamatchmaker.com/images/default-brand.png",
      description: "123 Organic is focused on organic and sustainable tequila production. Known for environmental consciousness and clean, pure agave expressions.",
      region: "Jalisco (Los Altos)",
      nom: "1502",
      likes: 150
    },
    tequilas: [
      {
        name: "123 Organic Blanco (Uno)",
        type: "Blanco",
        description: "Certified organic blanco with pure agave character. Sustainable production methods with clean, natural flavor profile. Environmental focus with quality.",
        panelRating: 82,
        communityRating: 83,
        totalRatings: 345,
        priceRange: "$45-55",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["certified organic", "pure agave", "sustainable", "clean", "natural"],
        flavors: ["environmental focus", "quality", "organic", "pure", "conscious"]
      },
      {
        name: "123 Organic Reposado (Dos)",
        type: "Reposado",
        description: "Organic reposado aged in American oak. Sustainable production with vanilla, caramel, and maintained organic agave character. Environmental responsibility focus.",
        panelRating: 83,
        communityRating: 84,
        totalRatings: 267,
        priceRange: "$55-70",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["organic", "american oak", "sustainable", "vanilla", "caramel"],
        flavors: ["organic agave", "environmental responsibility", "quality", "conscious", "pure"]
      }
    ]
  },
  {
    brandData: {
      name: "Maestro Dobel",
      logoUrl: "https://www.tequilamatchmaker.com/images/default-brand.png",
      description: "Maestro Dobel is known for innovative cristalino expressions and blending techniques. Focuses on smooth, filtered tequilas with modern appeal.",
      region: "Jalisco (Los Valles)",
      nom: "1122",
      likes: 250
    },
    tequilas: [
      {
        name: "Maestro Dobel Diamante",
        type: "Cristalino",
        description: "Innovative cristalino blend of aged tequilas filtered to crystal clarity. Smooth, modern profile with subtle barrel influences. Pioneer in cristalino category.",
        panelRating: 80,
        communityRating: 82,
        totalRatings: 789,
        priceRange: "$50-65",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["innovative", "cristalino", "filtered", "crystal clarity", "smooth"],
        flavors: ["modern profile", "subtle barrel", "pioneer", "blended", "sophisticated"]
      },
      {
        name: "Maestro Dobel 50",
        type: "Extra Añejo",
        description: "Ultra-premium extra añejo aged 50 years. Limited production with exceptional aging and luxury positioning. Complex barrel influences with sophistication.",
        panelRating: 87,
        communityRating: 88,
        totalRatings: 123,
        priceRange: "$500-700",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["ultra premium", "50 years", "limited production", "exceptional", "luxury"],
        flavors: ["complex barrel", "sophistication", "aged", "exclusive", "collector"]
      }
    ]
  },
  {
    brandData: {
      name: "Casa Dragones",
      logoUrl: "https://www.tequilamatchmaker.com/images/default-brand.png",
      description: "Casa Dragones is an ultra-premium tequila brand known for luxury positioning and smooth, refined expressions. Focus on sipping tequilas and elegant presentation.",
      region: "Jalisco (Los Valles)",
      nom: "1489",
      likes: 180
    },
    tequilas: [
      {
        name: "Casa Dragones Joven",
        type: "Joven",
        description: "Ultra-premium joven blend of silver and aged tequilas. Smooth, refined character with luxury positioning. Focus on sipping experience and elegance.",
        panelRating: 84,
        communityRating: 86,
        totalRatings: 234,
        priceRange: "$275-325",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["ultra premium", "joven blend", "silver aged", "smooth", "refined"],
        flavors: ["luxury positioning", "sipping experience", "elegance", "sophisticated", "exclusive"]
      },
      {
        name: "Casa Dragones Barrel Blend",
        type: "Añejo",
        description: "Premium barrel blend añejo with complex aging. Smooth, sophisticated profile with vanilla, caramel, and oak influences. Ultra-luxury market positioning.",
        panelRating: 85,
        communityRating: 87,
        totalRatings: 156,
        priceRange: "$350-400",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["premium barrel", "complex aging", "smooth", "sophisticated", "vanilla"],
        flavors: ["caramel", "oak influences", "ultra luxury", "refined", "exclusive"]
      }
    ]
  }
];

async function addBatch9Brands() {
  console.log("Adding Batch 9: Modern Craft and Emerging Brands...");
  
  for (const brandInfo of batch9Brands) {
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
              category: "Modern Premium",
              isFeatured: tequilaData.panelRating >= 84,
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
              other: "Modern Craft Production",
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
  
  console.log("\n🍾 Batch 9 brands completed! 🍾");
  process.exit(0);
}

addBatch9Brands().catch(console.error);