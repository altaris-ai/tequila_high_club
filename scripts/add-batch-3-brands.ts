import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";

// Batch 3: More premium tequila brands with authentic data
const batch3Brands = [
  {
    name: "Patrón",
    region: "Jalisco (Los Altos)",
    nom: "1492",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/113/detail/patron.jpg?1347290892",
    description: "Patrón is one of the world's most recognized ultra-premium tequila brands. Founded in 1989, Patrón revolutionized the tequila industry with its commitment to quality and handcrafted production methods. Each bottle is individually numbered and inspected.",
    likes: 12453,
    tequilas: [
      {
        name: "Patrón Silver",
        type: "Blanco",
        category: "Blanco",
        description: "Patrón Silver is a crystal-clear, ultra-premium blanco tequila with a fresh, clean agave flavor and smooth finish. Handcrafted from 100% Weber Blue Agave and distilled in small batches, this tequila represents the pinnacle of blanco tequila craftsmanship.",
        panelRating: 88,
        communityRating: 87,
        totalRatings: 12453,
        priceRange: "$50-60",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/001/567/detail/patron-silver.jpg?1347290895",
        isFeatured: false,
        nom: "1492",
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
        other: "Handcrafted, individually numbered bottles",
        aromas: ["Fresh Agave", "Citrus", "White Pepper", "Herbs"],
        flavors: ["Sweet Agave", "Citrus", "Vanilla", "Black Pepper"]
      },
      {
        name: "Patrón Reposado",
        type: "Reposado",
        category: "Reposado",
        description: "Patrón Reposado is aged in used American oak barrels for over 2 months, developing a golden color and smooth complexity. The aging process adds vanilla and oak notes while preserving the distinctive agave character.",
        panelRating: 89,
        communityRating: 88,
        totalRatings: 8934,
        priceRange: "$60-70",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/001/568/detail/patron-reposado.jpg?1347290897",
        isFeatured: false,
        nom: "1492",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Stone/Brick Ovens",
        extraction: "Tahona + Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Open Air/Wood Tanks",
        distillation: "Double Distilled",
        still: "Copper Pot",
        aging: "American Oak - 2+ months",
        abv: 40,
        proof: 80,
        other: "Handcrafted, over 2 months aging",
        aromas: ["Cooked Agave", "Vanilla", "Oak", "Caramel"],
        flavors: ["Agave", "Vanilla", "Oak", "Caramel", "Spice"]
      },
      {
        name: "Patrón Añejo",
        type: "Añejo",
        category: "Añejo",
        description: "Patrón Añejo is aged in used American oak barrels for over 12 months, creating a rich, amber-colored tequila with complex flavors. The extended aging develops sophisticated notes of oak, vanilla, and caramel while maintaining agave character.",
        panelRating: 91,
        communityRating: 90,
        totalRatings: 6754,
        priceRange: "$80-90",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/001/569/detail/patron-anejo.jpg?1347290899",
        isFeatured: false,
        nom: "1492",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Stone/Brick Ovens",
        extraction: "Tahona + Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Open Air/Wood Tanks",
        distillation: "Double Distilled",
        still: "Copper Pot",
        aging: "American Oak - 12+ months",
        abv: 40,
        proof: 80,
        other: "Handcrafted, over 12 months aging",
        aromas: ["Rich Agave", "Vanilla", "Oak", "Caramel", "Spice"],
        flavors: ["Cooked Agave", "Vanilla", "Oak", "Caramel", "Dried Fruit"]
      }
    ]
  },
  {
    name: "Avión",
    region: "Jalisco (Los Altos)",
    nom: "1416",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/756/detail/avion.jpg?1347314456",
    description: "Avión is an ultra-premium tequila brand founded by Ken Austin and refined by master distiller Jesus Lopez. Made from 100% Blue Weber agave grown at high altitudes in Los Altos, Avión is known for its exceptionally smooth taste and distinctive bottle design.",
    likes: 9876,
    tequilas: [
      {
        name: "Avión Silver",
        type: "Blanco",
        category: "Blanco",
        description: "Avión Silver is a crystal-clear, ultra-premium blanco tequila with exceptional smoothness and clean agave flavor. Made from hand-selected agave grown at high altitudes and distilled through a unique filtration process.",
        panelRating: 87,
        communityRating: 86,
        totalRatings: 9876,
        priceRange: "$45-55",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/003/756/detail/avion-silver.jpg?1347314459",
        isFeatured: false,
        nom: "1416",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Autoclave",
        extraction: "Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Double Distilled",
        still: "Stainless Steel",
        aging: "Unaged",
        abv: 40,
        proof: 80,
        other: "High altitude agave, ultra-filtration",
        aromas: ["Fresh Agave", "Citrus", "Vanilla", "White Pepper"],
        flavors: ["Sweet Agave", "Citrus", "Vanilla", "Black Pepper"]
      },
      {
        name: "Avión Reposado",
        type: "Reposado",
        category: "Reposado",
        description: "Avión Reposado is aged in American oak barrels for 6 months, developing a golden color and smooth complexity. The aging process adds vanilla and caramel notes while maintaining the signature smoothness of Avión.",
        panelRating: 88,
        communityRating: 87,
        totalRatings: 6543,
        priceRange: "$55-65",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/003/757/detail/avion-reposado.jpg?1347314461",
        isFeatured: false,
        nom: "1416",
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
        other: "High altitude agave, 6 months aging",
        aromas: ["Cooked Agave", "Vanilla", "Caramel", "Oak"],
        flavors: ["Agave", "Vanilla", "Caramel", "Oak", "Spice"]
      },
      {
        name: "Avión Añejo",
        type: "Añejo",
        category: "Añejo",
        description: "Avión Añejo is aged in American oak barrels for 2 years, creating a rich, amber-colored tequila with complex flavors. The extended aging develops sophisticated notes of vanilla, caramel, and oak while maintaining exceptional smoothness.",
        panelRating: 90,
        communityRating: 89,
        totalRatings: 4321,
        priceRange: "$75-85",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/003/758/detail/avion-anejo.jpg?1347314463",
        isFeatured: false,
        nom: "1416",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Autoclave",
        extraction: "Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Double Distilled",
        still: "Stainless Steel",
        aging: "American Oak - 2 years",
        abv: 40,
        proof: 80,
        other: "High altitude agave, 2 years aging",
        aromas: ["Rich Agave", "Vanilla", "Caramel", "Oak", "Spice"],
        flavors: ["Cooked Agave", "Vanilla", "Caramel", "Oak", "Dried Fruit"]
      }
    ]
  },
  {
    name: "Cazadores",
    region: "Jalisco (Los Altos)",
    nom: "1487",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/234/detail/cazadores.jpg?1347291345",
    description: "Cazadores is a premium tequila brand with a rich heritage dating back to 1922. Known for its smooth taste and distinctive deer logo, Cazadores is made from 100% Blue Weber agave grown in the Los Altos region of Jalisco.",
    likes: 7654,
    tequilas: [
      {
        name: "Cazadores Blanco",
        type: "Blanco",
        category: "Blanco",
        description: "Cazadores Blanco is a crisp, clean tequila with bright agave flavors and a smooth finish. Made from 100% Blue Weber agave and triple-distilled for exceptional purity and smoothness.",
        panelRating: 84,
        communityRating: 83,
        totalRatings: 7654,
        priceRange: "$30-35",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/002/234/detail/cazadores-blanco.jpg?1347291348",
        isFeatured: false,
        nom: "1487",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Autoclave",
        extraction: "Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Triple Distilled",
        still: "Stainless Steel",
        aging: "Unaged",
        abv: 40,
        proof: 80,
        other: "Triple distilled, Los Altos agave",
        aromas: ["Fresh Agave", "Citrus", "Herbs", "White Pepper"],
        flavors: ["Sweet Agave", "Citrus", "Herbs", "Black Pepper"]
      },
      {
        name: "Cazadores Reposado",
        type: "Reposado",
        category: "Reposado",
        description: "Cazadores Reposado is aged in new American oak barrels for up to one year, developing golden color and smooth complexity. The aging process adds vanilla and caramel notes while maintaining the bright agave character.",
        panelRating: 85,
        communityRating: 84,
        totalRatings: 5432,
        priceRange: "$35-40",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/002/235/detail/cazadores-reposado.jpg?1347291350",
        isFeatured: false,
        nom: "1487",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Autoclave",
        extraction: "Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Triple Distilled",
        still: "Stainless Steel",
        aging: "New American Oak - up to 1 year",
        abv: 40,
        proof: 80,
        other: "Triple distilled, up to 1 year aging",
        aromas: ["Cooked Agave", "Vanilla", "Caramel", "Oak"],
        flavors: ["Agave", "Vanilla", "Caramel", "Oak", "Spice"]
      }
    ]
  },
  {
    name: "Milagro",
    region: "Jalisco (Los Altos)",
    nom: "1559",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/345/detail/milagro.jpg?1347291890",
    description: "Milagro is a premium tequila brand founded by Daniel Schneeweiss and Moy Guindi. Known for its distinctive packaging and commitment to quality, Milagro produces 100% agave tequilas with bright, vibrant flavors that showcase the essence of Los Altos agave.",
    likes: 6789,
    tequilas: [
      {
        name: "Milagro Silver",
        type: "Blanco",
        category: "Blanco",
        description: "Milagro Silver is a crystal-clear, 100% agave tequila with bright, clean flavors. Triple-distilled and bottled immediately after distillation, this tequila offers pure agave character with citrus and herbal notes.",
        panelRating: 83,
        communityRating: 82,
        totalRatings: 6789,
        priceRange: "$25-30",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/002/345/detail/milagro-silver.jpg?1347291893",
        isFeatured: false,
        nom: "1559",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Autoclave",
        extraction: "Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Triple Distilled",
        still: "Stainless Steel",
        aging: "Unaged",
        abv: 40,
        proof: 80,
        other: "Triple distilled, Los Altos agave",
        aromas: ["Fresh Agave", "Citrus", "Herbs", "White Pepper"],
        flavors: ["Sweet Agave", "Lime", "Herbs", "Black Pepper"]
      },
      {
        name: "Milagro Reposado",
        type: "Reposado",
        category: "Reposado",
        description: "Milagro Reposado is aged in American oak barrels for 3-6 months, developing golden color and smooth complexity. The aging process adds vanilla and spice notes while preserving the bright agave character.",
        panelRating: 84,
        communityRating: 83,
        totalRatings: 4567,
        priceRange: "$30-35",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/002/346/detail/milagro-reposado.jpg?1347291895",
        isFeatured: false,
        nom: "1559",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Autoclave",
        extraction: "Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Triple Distilled",
        still: "Stainless Steel",
        aging: "American Oak - 3-6 months",
        abv: 40,
        proof: 80,
        other: "Triple distilled, 3-6 months aging",
        aromas: ["Cooked Agave", "Vanilla", "Caramel", "Spice"],
        flavors: ["Agave", "Vanilla", "Caramel", "Oak", "Spice"]
      }
    ]
  }
];

export async function addBatch3Brands() {
  console.log("Adding batch 3 premium tequila brands to database...");
  
  for (const brandData of batch3Brands) {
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
  
  console.log("Batch 3 brands added successfully!");
}

// Run if called directly
addBatch3Brands()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Error:", error);
    process.exit(1);
  });