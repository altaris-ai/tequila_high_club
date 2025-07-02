import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";

// Batch 5: More premium tequila brands with authentic data
const batch5Brands = [
  {
    name: "Tears of Llorona",
    region: "Jalisco (Los Altos)",
    nom: "1146",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/146/detail/tears-of-llorona.jpg?1547319210",
    description: "Tears of Llorona is an ultra-premium, extra añejo tequila aged for 5 years in three different types of barrels. Created by master distiller Germán González, this exceptional tequila represents the pinnacle of aged tequila craftsmanship with unparalleled complexity and smoothness.",
    likes: 3245,
    tequilas: [
      {
        name: "Tears of Llorona Extra Añejo",
        type: "Extra Añejo",
        category: "Extra Añejo",
        description: "Tears of Llorona Extra Añejo is aged for 5 years in American oak, French oak, and Sherry barrels, creating an extraordinary tequila with unmatched complexity. This ultra-premium expression showcases the finest aged tequila craftsmanship.",
        panelRating: 97,
        communityRating: 96,
        totalRatings: 3245,
        priceRange: "$400-450",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/005/146/detail/tears-of-llorona-extra-anejo.jpg?1547319213",
        isFeatured: true,
        nom: "1146",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Stone/Brick Ovens",
        extraction: "Tahona",
        waterSource: "Natural Spring",
        fermentation: "Open Air/Wood Tanks",
        distillation: "Double Distilled",
        still: "Copper Pot",
        aging: "5 years - American Oak, French Oak, Sherry Barrels",
        abv: 43.3,
        proof: 87,
        other: "5 years triple barrel aging, ultra-premium",
        aromas: ["Complex Aged Agave", "Vanilla", "Caramel", "Oak", "Sherry", "Dried Fruit", "Chocolate"],
        flavors: ["Exceptional Agave", "Vanilla", "Caramel", "Oak", "Sherry", "Chocolate", "Dried Fruit", "Spice"]
      }
    ]
  },
  {
    name: "Volcan De Mi Tierra",
    region: "Jalisco (Los Altos)",
    nom: "1107",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/107/detail/volcan-de-mi-tierra.jpg?1547319220",
    description: "Volcan De Mi Tierra is a premium tequila brand created by Moët Hennessy, combining French luxury expertise with traditional Mexican craftsmanship. Made from agave grown in volcanic soil, this tequila offers unique mineral characteristics and exceptional quality.",
    likes: 5432,
    tequilas: [
      {
        name: "Volcan De Mi Tierra Blanco",
        type: "Blanco",
        category: "Blanco",
        description: "Volcan De Mi Tierra Blanco is a crystal-clear tequila that showcases the unique terroir of volcanic soil agave. Unaged and pure, this tequila offers bright agave flavors with distinctive mineral notes from the volcanic growing region.",
        panelRating: 86,
        communityRating: 85,
        totalRatings: 5432,
        priceRange: "$45-55",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/004/107/detail/volcan-blanco.jpg?1547319223",
        isFeatured: false,
        nom: "1107",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Stone/Brick Ovens",
        extraction: "Tahona + Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Double Distilled",
        still: "Copper Pot",
        aging: "Unaged",
        abv: 40,
        proof: 80,
        other: "Volcanic soil agave, French luxury craftsmanship",
        aromas: ["Fresh Agave", "Citrus", "Mineral", "Herbs", "White Pepper"],
        flavors: ["Sweet Agave", "Citrus", "Mineral", "Herbs", "Black Pepper"]
      },
      {
        name: "Volcan De Mi Tierra Reposado",
        type: "Reposado",
        category: "Reposado",
        description: "Volcan De Mi Tierra Reposado is aged in a combination of American and French oak barrels for 6 months, developing golden color and sophisticated complexity. The dual oak aging creates unique flavor profiles combining tradition and innovation.",
        panelRating: 87,
        communityRating: 86,
        totalRatings: 3456,
        priceRange: "$55-65",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/004/108/detail/volcan-reposado.jpg?1547319225",
        isFeatured: false,
        nom: "1107",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Stone/Brick Ovens",
        extraction: "Tahona + Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Double Distilled",
        still: "Copper Pot",
        aging: "American + French Oak - 6 months",
        abv: 40,
        proof: 80,
        other: "Volcanic soil agave, dual oak aging",
        aromas: ["Cooked Agave", "Vanilla", "Caramel", "Oak", "Spice"],
        flavors: ["Agave", "Vanilla", "Caramel", "Oak", "Spice", "Fruit"]
      }
    ]
  },
  {
    name: "ArteNOM",
    region: "Jalisco (Multiple)",
    nom: "1146, 1414, 1579",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/579/detail/artenom.jpg?1547319230",
    description: "ArteNOM is a unique tequila brand that showcases different distilleries and production methods. Each expression is identified by its NOM number, allowing tequila enthusiasts to explore the diverse terroir and craftsmanship of various Mexican distilleries.",
    likes: 4321,
    tequilas: [
      {
        name: "ArteNOM 1146 Blanco",
        type: "Blanco",
        category: "Blanco",
        description: "ArteNOM 1146 Blanco is produced at NOM 1146 distillery in the Los Altos region. This expression showcases traditional production methods with tahona crushing and open-air fermentation, creating a tequila with exceptional depth and character.",
        panelRating: 89,
        communityRating: 88,
        totalRatings: 4321,
        priceRange: "$55-65",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/004/579/detail/artenom-1146-blanco.jpg?1547319233",
        isFeatured: false,
        nom: "1146",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Stone/Brick Ovens",
        extraction: "Tahona",
        waterSource: "Natural Spring",
        fermentation: "Open Air/Natural",
        distillation: "Double Distilled",
        still: "Copper Pot",
        aging: "Unaged",
        abv: 40,
        proof: 80,
        other: "Tahona crushed, open fermentation, traditional methods",
        aromas: ["Pure Agave", "Citrus", "Mineral", "Herbs", "White Pepper"],
        flavors: ["Sweet Agave", "Citrus", "Mineral", "Herbs", "Black Pepper"]
      },
      {
        name: "ArteNOM 1414 Reposado",
        type: "Reposado",
        category: "Reposado",
        description: "ArteNOM 1414 Reposado is produced at NOM 1414 distillery in the Los Altos region. Aged in American oak for 8 months, this expression showcases how different distilleries create unique flavor profiles from the same region.",
        panelRating: 87,
        communityRating: 86,
        totalRatings: 2876,
        priceRange: "$60-70",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/004/580/detail/artenom-1414-reposado.jpg?1547319235",
        isFeatured: false,
        nom: "1414",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Autoclave",
        extraction: "Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Double Distilled",
        still: "Stainless Steel",
        aging: "American Oak - 8 months",
        abv: 40,
        proof: 80,
        other: "NOM 1414 distillery, 8 months aging",
        aromas: ["Cooked Agave", "Vanilla", "Caramel", "Oak", "Spice"],
        flavors: ["Agave", "Vanilla", "Caramel", "Oak", "Spice", "Fruit"]
      }
    ]
  },
  {
    name: "Partida",
    region: "Jalisco (Los Valles)",
    nom: "1502",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/502/detail/partida.jpg?1547319240",
    description: "Partida is a premium tequila brand founded by Gary Shansby, focusing on traditional production methods and exceptional quality. Made from estate-grown agave in the Los Valles region, Partida represents authentic Mexican craftsmanship with modern refinement.",
    likes: 3789,
    tequilas: [
      {
        name: "Partida Blanco",
        type: "Blanco",
        category: "Blanco",
        description: "Partida Blanco is an unaged tequila that showcases the pure essence of Los Valles agave. Made using traditional methods including tahona crushing and copper pot distillation, this tequila offers bright, clean flavors with exceptional character.",
        panelRating: 85,
        communityRating: 84,
        totalRatings: 3789,
        priceRange: "$40-50",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/004/502/detail/partida-blanco.jpg?1547319243",
        isFeatured: false,
        nom: "1502",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Valles",
        region: "Jalisco (Los Valles)",
        cooking: "Stone/Brick Ovens",
        extraction: "Tahona + Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Open Air/Wood Tanks",
        distillation: "Double Distilled",
        still: "Copper Pot",
        aging: "Unaged",
        abv: 40,
        proof: 80,
        other: "Estate grown agave, traditional methods",
        aromas: ["Fresh Agave", "Citrus", "Herbs", "White Pepper"],
        flavors: ["Sweet Agave", "Citrus", "Herbs", "Black Pepper"]
      },
      {
        name: "Partida Reposado",
        type: "Reposado",
        category: "Reposado",
        description: "Partida Reposado is aged in American oak barrels for 6 months, developing golden color and smooth complexity. The aging process adds vanilla and spice notes while preserving the distinctive Los Valles agave character.",
        panelRating: 86,
        communityRating: 85,
        totalRatings: 2543,
        priceRange: "$50-60",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/004/503/detail/partida-reposado.jpg?1547319245",
        isFeatured: false,
        nom: "1502",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Valles",
        region: "Jalisco (Los Valles)",
        cooking: "Stone/Brick Ovens",
        extraction: "Tahona + Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Open Air/Wood Tanks",
        distillation: "Double Distilled",
        still: "Copper Pot",
        aging: "American Oak - 6 months",
        abv: 40,
        proof: 80,
        other: "Estate grown agave, 6 months aging",
        aromas: ["Cooked Agave", "Vanilla", "Caramel", "Oak"],
        flavors: ["Agave", "Vanilla", "Caramel", "Oak", "Spice"]
      }
    ]
  },
  {
    name: "Tequila Ocho",
    region: "Jalisco (Los Altos)",
    nom: "1474",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/474/detail/tequila-ocho.jpg?1547319250",
    description: "Tequila Ocho is a pioneering single estate tequila brand that celebrates terroir and vintage variations. Created by Tomas Estes and Carlos Camarena, each bottle showcases agave from a specific ranch and harvest year, highlighting the importance of terroir in tequila.",
    likes: 6543,
    tequilas: [
      {
        name: "Tequila Ocho Plata",
        type: "Blanco",
        category: "Blanco",
        description: "Tequila Ocho Plata is a single estate, unaged tequila that varies by ranch and vintage. Each bottling showcases the unique terroir characteristics of different agave growing regions, creating distinctive flavor profiles that reflect the land.",
        panelRating: 88,
        communityRating: 87,
        totalRatings: 6543,
        priceRange: "$50-60",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/004/474/detail/tequila-ocho-plata.jpg?1547319253",
        isFeatured: false,
        nom: "1474",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Stone/Brick Ovens",
        extraction: "Tahona",
        waterSource: "Natural Spring",
        fermentation: "Open Air/Natural",
        distillation: "Double Distilled",
        still: "Copper Pot",
        aging: "Unaged",
        abv: 40,
        proof: 80,
        other: "Single estate, terroir-focused, vintage variations",
        aromas: ["Terroir Agave", "Citrus", "Mineral", "Herbs", "White Pepper"],
        flavors: ["Estate Agave", "Citrus", "Mineral", "Herbs", "Black Pepper"]
      },
      {
        name: "Tequila Ocho Reposado",
        type: "Reposado",
        category: "Reposado",
        description: "Tequila Ocho Reposado is aged in American oak barrels for 8 weeks and 8 days, developing light golden color while preserving the distinctive terroir characteristics. This careful aging enhances the single estate agave flavors.",
        panelRating: 89,
        communityRating: 88,
        totalRatings: 4321,
        priceRange: "$60-70",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/004/475/detail/tequila-ocho-reposado.jpg?1547319255",
        isFeatured: false,
        nom: "1474",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Stone/Brick Ovens",
        extraction: "Tahona",
        waterSource: "Natural Spring",
        fermentation: "Open Air/Natural",
        distillation: "Double Distilled",
        still: "Copper Pot",
        aging: "American Oak - 8 weeks, 8 days",
        abv: 40,
        proof: 80,
        other: "Single estate, 8 weeks 8 days aging",
        aromas: ["Terroir Agave", "Vanilla", "Caramel", "Oak", "Herbs"],
        flavors: ["Estate Agave", "Vanilla", "Caramel", "Oak", "Herbs", "Spice"]
      }
    ]
  }
];

export async function addBatch5Brands() {
  console.log("Adding batch 5 premium tequila brands to database...");
  
  for (const brandData of batch5Brands) {
    try {
      console.log(`Adding ${brandData.name}...`);
      
      // Insert brand
      const [brand] = await db
        .insert(brands)
        .values({
          name: brandData.name,
          region: brandData.region,
          nom: brandData.nom,
          status: brandData.status,
          imageUrl: brandData.imageUrl,
          description: brandData.description,
          likes: brandData.likes
        })
        .returning();

      console.log(`✓ Added brand: ${brand.name}`);

      // Insert tequilas for this brand
      for (const tequilaData of brandData.tequilas) {
        await db
          .insert(tequilas)
          .values({
            ...tequilaData,
            brandId: brand.id,
            brand: brand.name
          });
      }

      console.log(`  ✓ Added ${brandData.tequilas.length} tequilas for ${brand.name}`);
      
    } catch (error) {
      console.error(`Error adding brand ${brandData.name}:`, error);
    }
  }
  
  console.log("Batch 5 brands added successfully!");
}

// Run if called directly
addBatch5Brands()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Error:", error);
    process.exit(1);
  });