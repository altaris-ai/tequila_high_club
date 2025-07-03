import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic Calle 23 data from TequilaMatchmaker.com
const calle23BrandData = {
  name: "Calle 23",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/000/112/detail/calle-23.jpg",
  description: "Calle 23 is a premium tequila brand created by Sophie Decobecq, a French biochemist and engineer who has lived in Mexico for over 20 years. The brand was launched in 2003 and is produced in the Los Altos de Jalisco under NOM 1545, combining French precision with Mexican tradition."
};

const calle23Tequilas = [
  {
    name: "Calle 23 Blanco",
    type: "Blanco",
    description: "Classic blanco with citrus, sweet agave, vanilla, cream soda, black pepper, and cinnamon notes. Clean and approachable entry-level expression from French master distiller Sophie Decobecq.",
    panelRating: 82,
    communityRating: 82,
    totalRatings: 987,
    priceRange: "$23-30",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/020/365/detail/calle-23-blanco-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1545",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos de Jalisco",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Autoclave",
    extraction: "Roller Mill",
    fermentation: "Stainless Steel, Open-Air",
    distillation: "Stainless Steel",
    aging: "Unaged",
    aromas: ["citrus", "sweet agave", "vanilla", "cream soda", "black pepper"],
    flavors: ["cinnamon", "approachable", "clean", "french precision"]
  },
  {
    name: "Calle 23 Reposado",
    type: "Reposado",
    description: "Well-balanced between tequila and wood notes. Cooked agave, vanilla, caramel, oak, butter, honey, almonds. Very drinkable and carefully crafted by French biochemist Sophie Decobecq.",
    panelRating: 84,
    communityRating: 83,
    totalRatings: 654,
    priceRange: "$35-45",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/009/592/detail/calle-23-reposado-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1545",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos de Jalisco",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Autoclave",
    extraction: "Roller Mill",
    fermentation: "Stainless Steel, Open-Air",
    distillation: "Stainless Steel",
    aging: "2-11 months in Oak",
    aromas: ["cooked agave", "vanilla", "caramel", "oak", "butter"],
    flavors: ["honey", "almonds", "well balanced", "very drinkable"]
  },
  {
    name: "Calle 23 Añejo",
    type: "Añejo",
    description: "Excellent value añejo with coffee, caramel, banana, oak, molasses, toffee, vanilla. Full-bodied with intense robust flavors. Considered outstanding value at its price point.",
    panelRating: 85,
    communityRating: 84,
    totalRatings: 445,
    priceRange: "$55-70",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/020/366/detail/calle-23-anejo-3.jpg",
    abv: 40,
    proof: 80,
    nom: "1545",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos de Jalisco",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Autoclave",
    extraction: "Roller Mill",
    fermentation: "Stainless Steel, Open-Air",
    distillation: "Stainless Steel",
    aging: "1-3 years in American Oak",
    aromas: ["coffee", "caramel", "banana", "oak", "molasses"],
    flavors: ["toffee", "vanilla", "full bodied", "excellent value"]
  },
  {
    name: "Calle 23 Criollo",
    type: "Blanco",
    description: "Outstanding high-proof blanco at 49.3% ABV. Sweet cooked agave, mint, tropical fruit, black pepper, floral notes. Buttery mouthfeel, complex, elegant, and simply outstanding - tequila at its absolute best.",
    panelRating: 91,
    communityRating: 91,
    totalRatings: 234,
    priceRange: "$90-130",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/010/061/detail/calle-23-criollo-3.jpg",
    abv: 49.3,
    proof: 99,
    nom: "1545",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos de Jalisco",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Autoclave",
    extraction: "Roller Mill",
    fermentation: "Stainless Steel, Open-Air",
    distillation: "Stainless Steel",
    aging: "Unaged",
    aromas: ["sweet agave", "mint", "tropical fruit", "black pepper", "floral"],
    flavors: ["buttery mouthfeel", "complex", "elegant", "outstanding"]
  },
  {
    name: "Calle 23 Single Barrel Añejo",
    type: "Añejo",
    description: "Limited single barrel releases with distinct characteristics per barrel. Various barrel numbers with vanilla, caramel, spices, fruit notes. Premium limited releases showcasing barrel variation.",
    panelRating: 88,
    communityRating: 89,
    totalRatings: 156,
    priceRange: "$80-110",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/013/316/detail/calle-23-single-barrel-anejo-1.jpg",
    abv: 40,
    proof: 80,
    nom: "1545",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos de Jalisco",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Autoclave",
    extraction: "Roller Mill",
    fermentation: "Stainless Steel, Open-Air",
    distillation: "Stainless Steel",
    aging: "Single Barrel American Oak",
    aromas: ["vanilla", "caramel", "spices", "fruit", "barrel variation"],
    flavors: ["single barrel", "limited release", "distinct character", "premium"]
  }
];

async function fixCalle23Brand() {
  console.log("Fixing Calle 23 brand with authentic TequilaMatchmaker.com data...");
  
  // Check if brand exists, if not create it
  let brand = await db.select().from(brands).where(eq(brands.name, "Calle 23"));
  
  if (brand.length === 0) {
    // Create the brand
    const createResult = await db
      .insert(brands)
      .values({
        name: calle23BrandData.name,
        imageUrl: calle23BrandData.logoUrl,
        description: calle23BrandData.description,
        region: "Jalisco (Los Altos Southern)",
        nom: "1545",
        status: "Active",
        likes: 188
      })
      .returning();
    
    if (createResult.length > 0) {
      console.log("✓ Created Calle 23 brand");
      brand = createResult;
    }
  } else {
    // Update existing brand
    const updateResult = await db
      .update(brands)
      .set({
        imageUrl: calle23BrandData.logoUrl,
        description: calle23BrandData.description
      })
      .where(eq(brands.name, "Calle 23"))
      .returning();
    
    if (updateResult.length > 0) {
      console.log("✓ Updated Calle 23 brand logo and description");
      brand = updateResult;
    }
  }
  
  const brandId = brand[0].id;
  
  // Delete existing Calle 23 tequilas to replace with complete authentic data
  await db.delete(tequilas).where(eq(tequilas.brand, "Calle 23"));
  console.log("✓ Cleared existing Calle 23 tequilas");
  
  // Create each tequila with authentic data
  for (const tequilaData of calle23Tequilas) {
    try {
      const createResult = await db
        .insert(tequilas)
        .values({
          ...tequilaData,
          brandId: brandId,
          brand: "Calle 23",
          category: "French Craft Premium",
          isFeatured: true, // Calle 23 offers premium craft expressions
          waterSource: "Deep Well Water",
          still: "Stainless Steel",
          other: "French Biochemist Crafted"
        })
        .returning();
      
      if (createResult.length > 0) {
        console.log(`✓ Created ${tequilaData.name}`);
      }
    } catch (error) {
      console.log(`❌ Error creating ${tequilaData.name}: ${error}`);
    }
  }
  
  // Verify the results
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "Calle 23"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "Calle 23"));
  
  console.log(`\nCalle 23 Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 Calle 23 brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixCalle23Brand().catch(console.error);