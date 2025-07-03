import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Batch 8: Craft and Premium Brands - Jose Cuervo Reserva, Gran Dovejo, El Mayor, Komos, Don Julio 1942
const batch8Brands = [
  {
    brandData: {
      name: "Jose Cuervo Reserva de la Familia",
      logoUrl: "https://www.tequilamatchmaker.com/images/default-brand.png",
      description: "Jose Cuervo Reserva de la Familia is the premium line from the world's largest tequila producer. Features extra añejo expressions with luxury positioning and traditional craftsmanship.",
      region: "Jalisco (Los Valles)",
      nom: "1122",
      likes: 180
    },
    tequilas: [
      {
        name: "Jose Cuervo Reserva de la Familia Extra Añejo",
        type: "Extra Añejo",
        description: "Premium extra añejo from Cuervo's luxury line. Complex barrel aging with vanilla, caramel, and oak influences. Limited production with artisanal attention to detail.",
        panelRating: 84,
        communityRating: 85,
        totalRatings: 456,
        priceRange: "$180-220",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["premium", "luxury line", "complex barrel", "vanilla", "caramel"],
        flavors: ["oak influences", "limited production", "artisanal", "detailed", "craftsmanship"]
      }
    ]
  },
  {
    brandData: {
      name: "Gran Dovejo",
      logoUrl: "https://www.tequilamatchmaker.com/images/default-brand.png",
      description: "Gran Dovejo is a premium tequila brand known for high-quality expressions and traditional production methods. Focuses on authentic tequila character and craftsmanship.",
      region: "Jalisco (Los Altos)",
      nom: "1414",
      likes: 120
    },
    tequilas: [
      {
        name: "Gran Dovejo Blanco",
        type: "Blanco",
        description: "Highland blanco with authentic agave character. Traditional production methods with clean, bright flavor profile. Good representation of highland terroir.",
        panelRating: 82,
        communityRating: 83,
        totalRatings: 234,
        priceRange: "$45-55",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["highland", "authentic agave", "traditional", "clean", "bright"],
        flavors: ["highland terroir", "traditional methods", "authentic", "quality", "craftsmanship"]
      },
      {
        name: "Gran Dovejo Añejo",
        type: "Añejo",
        description: "Well-aged añejo with balanced oak and agave character. Traditional barrel aging with vanilla, spice, and maintained agave presence. Highland style with sophistication.",
        panelRating: 85,
        communityRating: 86,
        totalRatings: 189,
        priceRange: "$70-85",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["well aged", "balanced oak", "traditional barrel", "vanilla", "spice"],
        flavors: ["maintained agave", "highland style", "sophistication", "quality aging", "premium"]
      }
    ]
  },
  {
    brandData: {
      name: "El Mayor",
      logoUrl: "https://www.tequilamatchmaker.com/images/default-brand.png",
      description: "El Mayor is a traditional tequila brand with heritage and authentic production methods. Known for consistent quality and value-oriented premium expressions.",
      region: "Jalisco (Los Valles)",
      nom: "1533",
      likes: 150
    },
    tequilas: [
      {
        name: "El Mayor Blanco",
        type: "Blanco",
        description: "Traditional valley blanco with earthy agave character. Authentic production methods with good value proposition. Clean and accessible flavor profile.",
        panelRating: 80,
        communityRating: 81,
        totalRatings: 345,
        priceRange: "$25-35",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["traditional valley", "earthy agave", "authentic", "good value", "clean"],
        flavors: ["accessible", "traditional", "value oriented", "consistent", "heritage"]
      },
      {
        name: "El Mayor Añejo",
        type: "Añejo",
        description: "Traditional añejo with oak and agave balance. Value-oriented premium expression with vanilla, caramel, and spice notes. Good entry point for aged tequilas.",
        panelRating: 82,
        communityRating: 83,
        totalRatings: 267,
        priceRange: "$45-60",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["traditional", "oak agave", "value oriented", "vanilla", "caramel"],
        flavors: ["spice notes", "entry point", "aged tequilas", "balanced", "accessible"]
      }
    ]
  },
  {
    brandData: {
      name: "Komos",
      logoUrl: "https://www.tequilamatchmaker.com/images/default-brand.png",
      description: "Komos is a luxury tequila brand known for unique ceramic bottles and premium expressions. Focuses on artisanal presentation and high-end market positioning.",
      region: "Jalisco (Los Valles)",
      nom: "1102",
      likes: 200
    },
    tequilas: [
      {
        name: "Komos Reposado Rosa",
        type: "Reposado",
        description: "Wine barrel-aged reposado with unique rosa coloring. Premium positioning with luxury ceramic bottle. Complex flavors from wine barrel influence.",
        panelRating: 83,
        communityRating: 85,
        totalRatings: 234,
        priceRange: "$120-150",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["wine barrel", "rosa coloring", "premium", "luxury ceramic", "complex"],
        flavors: ["wine influence", "artisanal", "high end", "unique", "sophisticated"]
      },
      {
        name: "Komos Extra Añejo",
        type: "Extra Añejo",
        description: "Ultra-premium extra añejo in signature ceramic bottle. Extended aging with complex barrel influences and luxury market positioning. Artisanal craftsmanship focus.",
        panelRating: 86,
        communityRating: 87,
        totalRatings: 156,
        priceRange: "$300-400",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["ultra premium", "signature ceramic", "extended aging", "complex barrel", "luxury"],
        flavors: ["artisanal craftsmanship", "premium positioning", "collector", "sophisticated", "exclusive"]
      }
    ]
  },
  {
    brandData: {
      name: "Don Julio 1942",
      logoUrl: "https://www.tequilamatchmaker.com/images/default-brand.png",
      description: "Don Julio 1942 is the premium añejo expression from the Don Julio brand. Known for smooth character and luxury positioning in the ultra-premium tequila market.",
      region: "Jalisco (Los Altos)",
      nom: "1449",
      likes: 800
    },
    tequilas: [
      {
        name: "Don Julio 1942 Añejo",
        type: "Añejo",
        description: "Ultra-premium añejo with smooth, refined character. Complex aging process with vanilla, caramel, and subtle oak. Luxury positioning with exceptional smoothness.",
        panelRating: 87,
        communityRating: 88,
        totalRatings: 2345,
        priceRange: "$160-200",
        imageUrl: "https://www.tequilamatchmaker.com/images/default-bottle.png",
        abv: 40,
        aromas: ["ultra premium", "smooth", "refined", "complex aging", "vanilla"],
        flavors: ["caramel", "subtle oak", "luxury", "exceptional smoothness", "premium"]
      }
    ]
  }
];

async function addBatch8Brands() {
  console.log("Adding Batch 8: Craft and Premium Brands...");
  
  for (const brandInfo of batch8Brands) {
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
              category: "Premium Luxury",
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
              other: "Premium Craft Production",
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
  
  console.log("\n🍾 Batch 8 brands completed! 🍾");
  process.exit(0);
}

addBatch8Brands().catch(console.error);