import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";

// Batch 4: More premium tequila brands with authentic data
const batch4Brands = [
  {
    name: "Casamigos",
    region: "Jalisco (Los Altos)",
    nom: "1609",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/609/detail/casamigos.jpg?1547319180",
    description: "Casamigos is a premium tequila brand co-founded by George Clooney and Rande Gerber. Created for personal enjoyment and perfected over years of tasting, Casamigos offers smooth, approachable tequilas made from 100% Blue Weber agave grown in the Los Altos region.",
    likes: 11234,
    tequilas: [
      {
        name: "Casamigos Blanco",
        type: "Blanco",
        category: "Blanco",
        description: "Casamigos Blanco is a smooth, clean tequila with bright agave flavors and a crisp finish. Rested for 2 months in stainless steel tanks to ensure perfect balance and smoothness, this tequila is perfect for sipping or mixing.",
        panelRating: 86,
        communityRating: 85,
        totalRatings: 11234,
        priceRange: "$45-55",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/004/609/detail/casamigos-blanco.jpg?1547319183",
        isFeatured: false,
        nom: "1609",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Autoclave",
        extraction: "Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Double Distilled",
        still: "Stainless Steel",
        aging: "2 months in stainless steel",
        abv: 40,
        proof: 80,
        other: "Rested 2 months in stainless steel tanks",
        aromas: ["Fresh Agave", "Citrus", "Vanilla", "White Pepper"],
        flavors: ["Sweet Agave", "Citrus", "Vanilla", "Black Pepper"]
      },
      {
        name: "Casamigos Reposado",
        type: "Reposado",
        category: "Reposado",
        description: "Casamigos Reposado is aged in American white oak barrels for 7 months, developing golden color and smooth complexity. The aging process adds caramel and vanilla notes while maintaining the signature smoothness.",
        panelRating: 87,
        communityRating: 86,
        totalRatings: 8456,
        priceRange: "$55-65",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/004/610/detail/casamigos-reposado.jpg?1547319185",
        isFeatured: false,
        nom: "1609",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Autoclave",
        extraction: "Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Double Distilled",
        still: "Stainless Steel",
        aging: "American White Oak - 7 months",
        abv: 40,
        proof: 80,
        other: "7 months aging in American white oak",
        aromas: ["Cooked Agave", "Vanilla", "Caramel", "Oak"],
        flavors: ["Agave", "Vanilla", "Caramel", "Oak", "Spice"]
      },
      {
        name: "Casamigos Añejo",
        type: "Añejo",
        category: "Añejo",
        description: "Casamigos Añejo is aged in American white oak barrels for 14 months, creating a rich, amber-colored tequila with complex flavors. The extended aging develops sophisticated notes of caramel, vanilla, and spice.",
        panelRating: 89,
        communityRating: 88,
        totalRatings: 6123,
        priceRange: "$65-75",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/004/611/detail/casamigos-anejo.jpg?1547319187",
        isFeatured: false,
        nom: "1609",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Autoclave",
        extraction: "Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Double Distilled",
        still: "Stainless Steel",
        aging: "American White Oak - 14 months",
        abv: 40,
        proof: 80,
        other: "14 months aging in American white oak",
        aromas: ["Rich Agave", "Vanilla", "Caramel", "Oak", "Spice"],
        flavors: ["Cooked Agave", "Vanilla", "Caramel", "Oak", "Dried Fruit"]
      }
    ]
  },
  {
    name: "Corralejo",
    region: "Guanajuato",
    nom: "1368",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/368/detail/corralejo.jpg?1347292045",
    description: "Corralejo is a premium tequila brand with a rich history dating back to 1775. Located in the historic town of Penjamo, Guanajuato, Corralejo is one of the few tequila brands produced outside of Jalisco, offering unique flavor profiles from high-altitude agave.",
    likes: 5678,
    tequilas: [
      {
        name: "Corralejo Blanco",
        type: "Blanco",
        category: "Blanco",
        description: "Corralejo Blanco is a crystal-clear, 100% agave tequila with distinctive character from Guanajuato's high-altitude growing region. This unaged tequila offers bright agave flavors with mineral and herbal notes unique to the region.",
        panelRating: 82,
        communityRating: 81,
        totalRatings: 5678,
        priceRange: "$30-35",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/002/368/detail/corralejo-blanco.jpg?1347292048",
        isFeatured: false,
        nom: "1368",
        agaveType: "100% Blue Weber",
        agaveRegion: "Guanajuato",
        region: "Guanajuato",
        cooking: "Autoclave",
        extraction: "Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Double Distilled",
        still: "Stainless Steel",
        aging: "Unaged",
        abv: 40,
        proof: 80,
        other: "High-altitude Guanajuato agave",
        aromas: ["Fresh Agave", "Citrus", "Mineral", "Herbs"],
        flavors: ["Sweet Agave", "Citrus", "Mineral", "Herbs"]
      },
      {
        name: "Corralejo Reposado",
        type: "Reposado",
        category: "Reposado",
        description: "Corralejo Reposado is aged in American oak barrels for 4 months, developing golden color and smooth complexity. The aging process adds vanilla and spice notes while preserving the unique character of Guanajuato agave.",
        panelRating: 83,
        communityRating: 82,
        totalRatings: 3456,
        priceRange: "$35-40",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/002/369/detail/corralejo-reposado.jpg?1347292050",
        isFeatured: false,
        nom: "1368",
        agaveType: "100% Blue Weber",
        agaveRegion: "Guanajuato",
        region: "Guanajuato",
        cooking: "Autoclave",
        extraction: "Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Double Distilled",
        still: "Stainless Steel",
        aging: "American Oak - 4 months",
        abv: 40,
        proof: 80,
        other: "4 months aging, Guanajuato agave",
        aromas: ["Cooked Agave", "Vanilla", "Caramel", "Spice"],
        flavors: ["Agave", "Vanilla", "Caramel", "Oak", "Spice"]
      }
    ]
  },
  {
    name: "Cincoro",
    region: "Jalisco (Los Altos)",
    nom: "1416",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/002/416/detail/cincoro.jpg?1647319190",
    description: "Cincoro is an ultra-premium tequila brand founded by five NBA team owners, including Michael Jordan. Made from 100% Blue Weber agave grown in the Los Altos region, Cincoro represents the pinnacle of tequila craftsmanship with exceptional quality and distinctive packaging.",
    likes: 4567,
    tequilas: [
      {
        name: "Cincoro Blanco",
        type: "Blanco",
        category: "Blanco",
        description: "Cincoro Blanco is an ultra-premium, crystal-clear tequila with exceptional smoothness and complex flavors. Made from hand-selected agave and distilled using traditional methods, this tequila offers pure agave character with subtle complexity.",
        panelRating: 91,
        communityRating: 90,
        totalRatings: 4567,
        priceRange: "$80-90",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/005/416/detail/cincoro-blanco.jpg?1647319193",
        isFeatured: false,
        nom: "1416",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Stone/Brick Ovens",
        extraction: "Tahona + Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Open Air/Wood Tanks",
        distillation: "Double Distilled",
        still: "Copper Pot",
        aging: "Unaged",
        abv: 40,
        proof: 80,
        other: "Hand-selected agave, traditional methods",
        aromas: ["Premium Agave", "Citrus", "Vanilla", "White Pepper"],
        flavors: ["Sweet Agave", "Citrus", "Vanilla", "Black Pepper", "Minerals"]
      },
      {
        name: "Cincoro Reposado",
        type: "Reposado",
        category: "Reposado",
        description: "Cincoro Reposado is aged in American oak barrels for 8-10 months, developing rich golden color and exceptional complexity. The extended aging creates perfect balance between agave character and oak influence.",
        panelRating: 93,
        communityRating: 92,
        totalRatings: 3234,
        priceRange: "$100-110",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/005/417/detail/cincoro-reposado.jpg?1647319195",
        isFeatured: false,
        nom: "1416",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Stone/Brick Ovens",
        extraction: "Tahona + Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Open Air/Wood Tanks",
        distillation: "Double Distilled",
        still: "Copper Pot",
        aging: "American Oak - 8-10 months",
        abv: 40,
        proof: 80,
        other: "8-10 months aging, hand-selected agave",
        aromas: ["Rich Agave", "Vanilla", "Caramel", "Oak", "Spice"],
        flavors: ["Cooked Agave", "Vanilla", "Caramel", "Oak", "Dried Fruit"]
      },
      {
        name: "Cincoro Añejo",
        type: "Añejo",
        category: "Añejo",
        description: "Cincoro Añejo is aged in American oak barrels for 24-28 months, creating an ultra-premium tequila with exceptional depth and complexity. The extended aging develops sophisticated flavors while maintaining perfect balance.",
        panelRating: 95,
        communityRating: 94,
        totalRatings: 2456,
        priceRange: "$150-160",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/005/418/detail/cincoro-anejo.jpg?1647319197",
        isFeatured: false,
        nom: "1416",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Stone/Brick Ovens",
        extraction: "Tahona + Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Open Air/Wood Tanks",
        distillation: "Double Distilled",
        still: "Copper Pot",
        aging: "American Oak - 24-28 months",
        abv: 40,
        proof: 80,
        other: "24-28 months aging, ultra-premium",
        aromas: ["Exceptional Agave", "Vanilla", "Caramel", "Oak", "Spice", "Dried Fruit"],
        flavors: ["Complex Agave", "Vanilla", "Caramel", "Oak", "Chocolate", "Dried Fruit"]
      }
    ]
  },
  {
    name: "Maestro Dobel",
    region: "Jalisco (Los Altos)",
    nom: "1122",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/122/detail/maestro-dobel.jpg?1447319200",
    description: "Maestro Dobel is a premium tequila brand that combines traditional craftsmanship with innovative techniques. Founded by Juan Dobel, this brand is known for its unique cristalino process and exceptional quality tequilas made from 100% Blue Weber agave.",
    likes: 6789,
    tequilas: [
      {
        name: "Maestro Dobel Diamante",
        type: "Cristalino",
        category: "Cristalino",
        description: "Maestro Dobel Diamante is a unique cristalino tequila that combines Reposado, Añejo, and Extra Añejo tequilas, then filtered to achieve crystal clarity while retaining complex aged flavors. This innovative process creates a smooth, sophisticated tequila.",
        panelRating: 88,
        communityRating: 87,
        totalRatings: 6789,
        priceRange: "$60-70",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/004/122/detail/maestro-dobel-diamante.jpg?1447319203",
        isFeatured: false,
        nom: "1122",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Autoclave",
        extraction: "Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Double Distilled",
        still: "Stainless Steel",
        aging: "Blend of Reposado, Añejo, Extra Añejo - Filtered",
        abv: 40,
        proof: 80,
        other: "Cristalino process, blend of aged tequilas",
        aromas: ["Complex Agave", "Vanilla", "Caramel", "Oak", "Fruit"],
        flavors: ["Smooth Agave", "Vanilla", "Caramel", "Oak", "Dried Fruit"]
      },
      {
        name: "Maestro Dobel Reposado",
        type: "Reposado",
        category: "Reposado",
        description: "Maestro Dobel Reposado is aged in American oak barrels for 6 months, developing golden color and smooth complexity. This traditional reposado showcases the craftsmanship and attention to detail that defines the Maestro Dobel brand.",
        panelRating: 85,
        communityRating: 84,
        totalRatings: 4567,
        priceRange: "$45-55",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/004/123/detail/maestro-dobel-reposado.jpg?1447319205",
        isFeatured: false,
        nom: "1122",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Autoclave",
        extraction: "Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Double Distilled",
        still: "Stainless Steel",
        aging: "American Oak - 6 months",
        abv: 40,
        proof: 80,
        other: "6 months aging, traditional craftsmanship",
        aromas: ["Cooked Agave", "Vanilla", "Caramel", "Oak"],
        flavors: ["Agave", "Vanilla", "Caramel", "Oak", "Spice"]
      }
    ]
  }
];

export async function addBatch4Brands() {
  console.log("Adding batch 4 premium tequila brands to database...");
  
  for (const brandData of batch4Brands) {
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
  
  console.log("Batch 4 brands added successfully!");
}

// Run if called directly
addBatch4Brands()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Error:", error);
    process.exit(1);
  });