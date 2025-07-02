import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";

// Ultra-premium and prestigious tequila brands
const ultraPremiumBrands = [
  {
    name: "Casa Dragones",
    region: "Jalisco (Los Altos)",
    nom: "1489",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/489/detail/casa-dragones.jpg?1547319400",
    description: "Casa Dragones is an ultra-premium tequila brand founded by MTV co-founder Robert W. Pittman and Bertha González Nieves, the first female Maestra Tequilera certified by the Academia Mexicana de Catadores de Tequila. Known for exceptional quality and craftsmanship.",
    likes: 6789,
    tequilas: [
      {
        name: "Casa Dragones Joven",
        type: "Joven",
        category: "Joven",
        description: "Casa Dragones Joven is a 100% Blue Agave silver tequila, small-batch crafted using traditional methods. This crystal-clear, smooth tequila is perfect for sipping, offering complex flavors with a clean, crisp finish.",
        panelRating: 92,
        communityRating: 91,
        totalRatings: 6789,
        priceRange: "$275-300",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/006/489/detail/casa-dragones-joven.jpg?1547319403",
        isFeatured: true,
        nom: "1489",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Stone/Brick Ovens",
        extraction: "Tahona",
        waterSource: "Natural Spring",
        fermentation: "Open Air/Natural",
        distillation: "Double Distilled",
        still: "Copper Pot",
        aging: "Small batch blend",
        abv: 40,
        proof: 80,
        other: "Small batch, traditional methods, ultra-premium",
        aromas: ["Premium Agave", "Citrus", "Vanilla", "White Pepper", "Herbs"],
        flavors: ["Complex Agave", "Citrus", "Vanilla", "Black Pepper", "Minerals"]
      }
    ]
  },
  {
    name: "Kah Tequila",
    region: "Jalisco (Los Altos)",
    nom: "1472",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/472/detail/kah-tequila.jpg?1547319410",
    description: "Kah Tequila is a premium brand known for its distinctive hand-painted ceramic skull bottles inspired by the Day of the Dead tradition. Each bottle is a unique piece of art, while the tequila inside represents exceptional quality and traditional craftsmanship.",
    likes: 5432,
    tequilas: [
      {
        name: "Kah Blanco",
        type: "Blanco",
        category: "Blanco",
        description: "Kah Blanco is housed in a white ceramic skull bottle hand-painted by Mexican artisans. This 100% agave tequila offers pure, clean flavors with bright agave character and smooth finish.",
        panelRating: 85,
        communityRating: 84,
        totalRatings: 5432,
        priceRange: "$60-70",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/005/472/detail/kah-blanco.jpg?1547319413",
        isFeatured: false,
        nom: "1472",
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
        other: "Hand-painted ceramic skull bottle, artisan crafted",
        aromas: ["Fresh Agave", "Citrus", "Herbs", "White Pepper"],
        flavors: ["Sweet Agave", "Citrus", "Herbs", "Black Pepper"]
      },
      {
        name: "Kah Reposado",
        type: "Reposado",
        category: "Reposado",
        description: "Kah Reposado is aged in American oak barrels for 10 months and presented in an amber ceramic skull bottle. This tequila develops golden color and complex flavors while maintaining artistic presentation.",
        panelRating: 86,
        communityRating: 85,
        totalRatings: 3456,
        priceRange: "$70-80",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/005/473/detail/kah-reposado.jpg?1547319415",
        isFeatured: false,
        nom: "1472",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Autoclave",
        extraction: "Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Double Distilled",
        still: "Stainless Steel",
        aging: "American Oak - 10 months",
        abv: 40,
        proof: 80,
        other: "Hand-painted amber skull bottle, 10 months aging",
        aromas: ["Cooked Agave", "Vanilla", "Caramel", "Oak", "Spice"],
        flavors: ["Agave", "Vanilla", "Caramel", "Oak", "Spice", "Fruit"]
      }
    ]
  },
  {
    name: "Pasote",
    region: "Jalisco (Los Altos)",
    nom: "1579",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/579/detail/pasote.jpg?1547319420",
    description: "Pasote is a premium tequila brand created by master distiller Felipe Camarena at El Pandillo distillery. Known for traditional production methods including tahona crushing and open fermentation, Pasote represents authentic artisanal tequila craftsmanship.",
    likes: 4321,
    tequilas: [
      {
        name: "Pasote Blanco",
        type: "Blanco",
        category: "Blanco",
        description: "Pasote Blanco is made using traditional methods including tahona crushing and natural fermentation. This unaged tequila showcases pure agave character with exceptional depth and complexity from traditional production.",
        panelRating: 90,
        communityRating: 89,
        totalRatings: 4321,
        priceRange: "$45-55",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/005/579/detail/pasote-blanco.jpg?1547319423",
        isFeatured: false,
        nom: "1579",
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
        other: "Tahona crushed, natural fermentation, artisanal",
        aromas: ["Pure Agave", "Citrus", "Mineral", "Herbs", "White Pepper"],
        flavors: ["Complex Agave", "Citrus", "Mineral", "Herbs", "Black Pepper"]
      },
      {
        name: "Pasote Reposado",
        type: "Reposado",
        category: "Reposado",
        description: "Pasote Reposado is aged in used American whiskey barrels for 6-9 months. The traditional production methods combined with careful aging create a tequila with exceptional balance and complexity.",
        panelRating: 91,
        communityRating: 90,
        totalRatings: 2876,
        priceRange: "$55-65",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/005/580/detail/pasote-reposado.jpg?1547319425",
        isFeatured: false,
        nom: "1579",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Stone/Brick Ovens",
        extraction: "Tahona",
        waterSource: "Natural Spring",
        fermentation: "Open Air/Natural",
        distillation: "Double Distilled",
        still: "Copper Pot",
        aging: "Used American Whiskey Barrels - 6-9 months",
        abv: 40,
        proof: 80,
        other: "Tahona crushed, whiskey barrel aging, 6-9 months",
        aromas: ["Rich Agave", "Vanilla", "Caramel", "Oak", "Spice"],
        flavors: ["Complex Agave", "Vanilla", "Caramel", "Oak", "Spice", "Fruit"]
      }
    ]
  },
  {
    name: "Gran Patrón",
    region: "Jalisco (Los Altos)",
    nom: "1492",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/002/492/detail/gran-patron.jpg?1547319430",
    description: "Gran Patrón represents the pinnacle of Patrón's tequila craftsmanship. These ultra-premium expressions showcase the finest agave and most traditional production methods, creating exceptional tequilas for the most discerning connoisseurs.",
    likes: 3456,
    tequilas: [
      {
        name: "Gran Patrón Platinum",
        type: "Blanco",
        category: "Blanco",
        description: "Gran Patrón Platinum is triple-distilled and filtered through charcoal for exceptional purity. This ultra-premium silver tequila represents the pinnacle of blanco tequila craftsmanship with unparalleled smoothness.",
        panelRating: 93,
        communityRating: 92,
        totalRatings: 3456,
        priceRange: "$180-200",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/006/492/detail/gran-patron-platinum.jpg?1547319433",
        isFeatured: false,
        nom: "1492",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Stone/Brick Ovens",
        extraction: "Tahona",
        waterSource: "Natural Spring",
        fermentation: "Open Air/Wood Tanks",
        distillation: "Triple Distilled",
        still: "Copper Pot",
        aging: "Unaged",
        abv: 40,
        proof: 80,
        other: "Triple distilled, charcoal filtered, ultra-premium",
        aromas: ["Premium Agave", "Citrus", "Vanilla", "White Pepper", "Herbs"],
        flavors: ["Exceptional Agave", "Citrus", "Vanilla", "Black Pepper", "Minerals"]
      },
      {
        name: "Gran Patrón Burdeos",
        type: "Añejo",
        category: "Añejo",
        description: "Gran Patrón Burdeos is aged in new French oak barrels and finished in vintage Bordeaux wine barrels. This innovative aging process creates a unique tequila with wine barrel influences and exceptional complexity.",
        panelRating: 95,
        communityRating: 94,
        totalRatings: 2345,
        priceRange: "$450-500",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/006/493/detail/gran-patron-burdeos.jpg?1547319435",
        isFeatured: true,
        nom: "1492",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Stone/Brick Ovens",
        extraction: "Tahona",
        waterSource: "Natural Spring",
        fermentation: "Open Air/Wood Tanks",
        distillation: "Double Distilled",
        still: "Copper Pot",
        aging: "French Oak + Bordeaux Wine Barrels",
        abv: 40,
        proof: 80,
        other: "French oak + Bordeaux wine barrel finish, ultra-premium",
        aromas: ["Complex Agave", "Wine", "Vanilla", "Oak", "Dark Fruit", "Spice"],
        flavors: ["Exceptional Agave", "Wine", "Vanilla", "Oak", "Dark Fruit", "Chocolate", "Spice"]
      }
    ]
  },
  {
    name: "Riazul",
    region: "Jalisco (Los Altos)",
    nom: "1459",
    status: "In Production",
    imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/459/detail/riazul.jpg?1547319440",
    description: "Riazul is a premium tequila brand known for its distinctive blue ceramic bottles and high-quality tequilas. Made from 100% Blue Weber agave grown in the Los Altos highlands, Riazul offers exceptional taste with artistic presentation.",
    likes: 4567,
    tequilas: [
      {
        name: "Riazul Plata",
        type: "Blanco",
        category: "Blanco",
        description: "Riazul Plata is a crystal-clear, 100% agave tequila with bright, clean flavors. Housed in a distinctive hand-blown blue bottle, this tequila offers pure agave character with citrus and herbal notes.",
        panelRating: 84,
        communityRating: 83,
        totalRatings: 4567,
        priceRange: "$40-50",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/005/459/detail/riazul-plata.jpg?1547319443",
        isFeatured: false,
        nom: "1459",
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
        other: "Hand-blown blue bottle, highland agave",
        aromas: ["Fresh Agave", "Citrus", "Herbs", "White Pepper"],
        flavors: ["Sweet Agave", "Citrus", "Herbs", "Black Pepper"]
      },
      {
        name: "Riazul Reposado",
        type: "Reposado",
        category: "Reposado",
        description: "Riazul Reposado is aged in American oak barrels for 9 months, developing golden color and smooth complexity. The extended aging creates perfect balance between agave character and oak influence.",
        panelRating: 85,
        communityRating: 84,
        totalRatings: 3234,
        priceRange: "$50-60",
        imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/005/460/detail/riazul-reposado.jpg?1547319445",
        isFeatured: false,
        nom: "1459",
        agaveType: "100% Blue Weber",
        agaveRegion: "Los Altos",
        region: "Jalisco (Los Altos)",
        cooking: "Autoclave",
        extraction: "Roller Mill",
        waterSource: "Natural Spring",
        fermentation: "Stainless Steel Tanks",
        distillation: "Double Distilled",
        still: "Stainless Steel",
        aging: "American Oak - 9 months",
        abv: 40,
        proof: 80,
        other: "Hand-blown blue bottle, 9 months aging",
        aromas: ["Cooked Agave", "Vanilla", "Caramel", "Oak", "Spice"],
        flavors: ["Agave", "Vanilla", "Caramel", "Oak", "Spice", "Fruit"]
      }
    ]
  }
];

export async function addUltraPremiumBrands() {
  console.log("Adding ultra-premium tequila brands to database...");
  
  for (const brandData of ultraPremiumBrands) {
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
  
  console.log("Ultra-premium brands added successfully!");
}

// Run if called directly
addUltraPremiumBrands()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Error:", error);
    process.exit(1);
  });