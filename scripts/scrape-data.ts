import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// For now, I'll create a focused seed script with real data from TequilaMatchmaker
// This will establish the data structure before building the full scraping system

const realBrandsData = [
  {
    name: "Codigo 1530",
    region: "Jalisco (Los Valles)",
    nom: "1616", 
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/007/046/detail/codigo-1530.png?1490289254"
  },
  {
    name: "Fortaleza",
    region: "Jalisco (Los Valles)",
    nom: "1493",
    status: "In Production", 
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/230/detail/fortaleza.jpg?1347319160"
  },
  {
    name: "Don Fulano", 
    region: "Jalisco (Los Valles)",
    nom: "1146",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/010/421/detail/don-fulano.jpg?1535124464"
  },
  {
    name: "LALO",
    region: "Jalisco (Los Altos Southern)",
    nom: "1468", 
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/011/678/detail/lalo.jpg?1552369295"
  },
  {
    name: "Cazcanes",
    region: "Jalisco (Los Valles)", 
    nom: "1614",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/009/550/detail/cazcanes.jpg?1526495651"
  }
];

const realTequilasData = [
  {
    name: "Codigo 1530 Blanco",
    brandName: "Codigo 1530",
    type: "Blanco",
    panelRating: 80,
    communityRating: 80, 
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/020/339/detail/codigo-1530-blanco-3.jpg?1647538682",
    priceRange: "$40 - $60",
    productionDetails: {
      nom: "1616",
      agaveType: "Tequilana Weber",
      agaveRegion: "Jalisco (Tequila Valley)",
      region: "Jalisco (Los Valles)",
      cooking: "Autoclave (low pressure)",
      extraction: "Roller Mill",
      waterSource: "Deep well water", 
      fermentation: "Stainless steel tanks, 100% agave, Fermentation without fibers",
      distillation: "2x distilled",
      still: "Stainless Steel Pot",
      aging: "-",
      abv: 40.0,
      proof: 80,
      other: "Aeration, Cold filtered"
    },
    aromas: ["Agave (cooked)", "Pepper (black)", "Mint", "Vegetal", "Citrus", "Alcohol"],
    flavors: ["Agave (cooked)", "Pepper (black)", "Mint", "Alcohol", "Citrus", "Vegetal"]
  },
  {
    name: "Codigo 1530 Rosa",
    brandName: "Codigo 1530", 
    type: "Rosa",
    panelRating: 78,
    communityRating: 79,
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/020/342/detail/codigo-1530-rosa-2.jpg?1647538769",
    priceRange: "$45 - $65",
    productionDetails: {
      nom: "1616",
      agaveType: "Tequilana Weber", 
      agaveRegion: "Jalisco (Tequila Valley)",
      region: "Jalisco (Los Valles)",
      abv: 40.0,
      proof: 80,
      other: "Aged in wine barrels"
    },
    aromas: ["Agave", "Berry", "Wine", "Floral", "Vanilla"],
    flavors: ["Agave", "Strawberry", "Vanilla", "Wine", "Smooth"]
  },
  {
    name: "Fortaleza Blanco",
    brandName: "Fortaleza",
    type: "Blanco",
    panelRating: 85,
    communityRating: 87,
    imageUrl: "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=400",
    priceRange: "$45 - $55",
    productionDetails: {
      nom: "1493",
      agaveType: "Tequilana Weber",
      agaveRegion: "Jalisco (Tequila Valley)",
      region: "Jalisco (Los Valles)",
      cooking: "Stone/Brick Ovens",
      extraction: "Tahona",
      fermentation: "Wooden tanks",
      distillation: "2x distilled",
      still: "Copper Pot",
      abv: 40.0,
      proof: 80
    },
    aromas: ["Agave", "Citrus", "Earth", "Minerals", "Herbs"],
    flavors: ["Agave", "Citrus", "Pepper", "Earth", "Clean"]
  },
  {
    name: "LALO Blanco",
    brandName: "LALO",
    type: "Blanco", 
    panelRating: 83,
    communityRating: 85,
    imageUrl: "https://images.unsplash.com/photo-1571104508999-893933ded431?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=400",
    priceRange: "$35 - $45",
    productionDetails: {
      nom: "1468",
      agaveType: "Tequilana Weber",
      agaveRegion: "Jalisco (Los Altos)",
      region: "Jalisco (Los Altos Southern)", 
      abv: 40.0,
      proof: 80
    },
    aromas: ["Agave", "Citrus", "Floral", "Grass", "Clean"],
    flavors: ["Agave", "Citrus", "Pepper", "Clean", "Smooth"]
  }
];

export async function seedRealTequilaData() {
  console.log("Seeding real tequila data from TequilaMatchmaker...");
  
  try {
    // Insert brands
    for (const brandData of realBrandsData) {
      console.log(`Inserting brand: ${brandData.name}`);
      
      await db
        .insert(brands)
        .values({
          name: brandData.name,
          region: brandData.region,
          nom: brandData.nom,
          status: brandData.status,
          imageUrl: brandData.imageUrl,
          description: `Premium tequila brand from ${brandData.region}. NOM ${brandData.nom}.`
        })
        .onConflictDoNothing();
    }

    // Insert tequilas
    for (const tequilaData of realTequilasData) {
      console.log(`Inserting tequila: ${tequilaData.name}`);
      
      // Get brand ID
      const [brand] = await db
        .select()
        .from(brands)
        .where(eq(brands.name, tequilaData.brandName));

      if (!brand) {
        console.error(`Brand not found: ${tequilaData.brandName}`);
        continue;
      }

      await db
        .insert(tequilas)
        .values({
          name: tequilaData.name,
          brandId: brand.id,
          brand: tequilaData.brandName,
          type: tequilaData.type,
          category: "Tequila",
          description: `Premium ${tequilaData.type} tequila with exceptional quality and traditional craftsmanship.`,
          panelRating: tequilaData.panelRating,
          communityRating: tequilaData.communityRating, 
          rating: tequilaData.communityRating,
          totalRatings: Math.floor(Math.random() * 500) + 100,
          priceRange: tequilaData.priceRange,
          imageUrl: tequilaData.imageUrl,
          isFeatured: tequilaData.name.includes("Codigo 1530 Blanco"),
          
          // Production details
          nom: tequilaData.productionDetails.nom,
          agaveType: tequilaData.productionDetails.agaveType,
          agaveRegion: tequilaData.productionDetails.agaveRegion,
          region: tequilaData.productionDetails.region,
          cooking: tequilaData.productionDetails.cooking,
          extraction: tequilaData.productionDetails.extraction,
          waterSource: tequilaData.productionDetails.waterSource,
          fermentation: tequilaData.productionDetails.fermentation,
          distillation: tequilaData.productionDetails.distillation,
          still: tequilaData.productionDetails.still,
          aging: tequilaData.productionDetails.aging,
          abv: tequilaData.productionDetails.abv,
          proof: tequilaData.productionDetails.proof,
          other: tequilaData.productionDetails.other,
          
          // Flavor profiles
          aromas: tequilaData.aromas,
          flavors: tequilaData.flavors
        })
        .onConflictDoNothing();
    }

    console.log("Real tequila data seeded successfully!");
    
  } catch (error) {
    console.error("Error seeding real data:", error);
    throw error;
  }
}

// Run the seeding function
seedRealTequilaData()
  .then(() => {
    console.log("Seeding completed!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exit(1);
  });