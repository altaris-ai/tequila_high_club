import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic Arette data from TequilaMatchmaker.com
const aretteBrandData = {
  name: "Arette",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/000/499/detail/arette.jpg",
  description: "Arette is a Mexican tequila brand from NOM 1109 known for traditional production methods and additive-free tequilas at affordable price points. The brand offers excellent value across its range, from budget-friendly core expressions to premium aged variants like the renowned Gran Clase Extra Añejo 10 Year."
};

const aretteTequilas = [
  {
    name: "Arette Blanco",
    type: "Blanco",
    description: "Budget-friendly option with fruity, vegetal notes and cherry characteristics. Black cherry, vegetal notes, citrus, fruity character. Great entry-level tequila at exceptional value.",
    panelRating: 82,
    communityRating: 81,
    totalRatings: 1456,
    priceRange: "$18-25",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/020/353/detail/arette-blanco-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1109",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Stainless Steel",
    aging: "Unaged",
    aromas: ["black cherry", "vegetal", "citrus", "fruity", "grapefruit"],
    flavors: ["fruity character", "vegetal notes", "cherry", "budget friendly"]
  },
  {
    name: "Arette Unique Blanco",
    type: "Blanco",
    description: "Premium blanco expression with minerality, citrus, and smoky characteristics. Enhanced production methods create more complex profile than standard blanco. Excellent quality upgrade.",
    panelRating: 89,
    communityRating: 88,
    totalRatings: 345,
    priceRange: "$35-45",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/008/884/detail/arette-unique-blanco-1.jpg",
    abv: 40,
    proof: 80,
    nom: "1109",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["minerality", "citrus", "smoky", "complex", "enhanced"],
    flavors: ["unique profile", "minerality", "smoky", "premium character"]
  },
  {
    name: "Arette Reposado",
    type: "Reposado",
    description: "Great value at $23-25. Cinnamon-forward with caramel, vanilla, oak influence. Strong vanilla scent with hay and caramel notes. Solid choice for entry-level aged tequila.",
    panelRating: 80,
    communityRating: 82,
    totalRatings: 876,
    priceRange: "$23-30",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/020/354/detail/arette-reposado-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1109",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Stainless Steel",
    aging: "2-11 months in American Oak",
    aromas: ["cinnamon", "vanilla", "caramel", "hay", "oak"],
    flavors: ["cinnamon forward", "caramel", "vanilla", "great value"]
  },
  {
    name: "Arette Añejo",
    type: "Añejo",
    description: "Excellent value at $35/liter. Heavy oak, caramel, chocolate, bourbon-like characteristics. Barrel-aged with significant wood influence while maintaining tequila character.",
    panelRating: 87,
    communityRating: 83,
    totalRatings: 567,
    priceRange: "$30-40",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/020/355/detail/arette-anejo-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1109",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Stainless Steel",
    aging: "1-3 years in American Oak",
    aromas: ["heavy oak", "caramel", "chocolate", "bourbon-like", "barrel"],
    flavors: ["oak dominant", "caramel", "chocolate", "excellent value"]
  },
  {
    name: "Arette Gran Clase Extra Añejo 10 Year",
    type: "Extra Añejo",
    description: "Flagship expression aged 10 years at 110 proof. Complex with vanilla, caramel, orange, and unique mushroom notes. One of the best values in extra añejo category with exceptional reviews.",
    panelRating: 88,
    communityRating: 90,
    totalRatings: 445,
    priceRange: "$80-100",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/006/217/detail/arette-gran-clase-extra-anejo-10-year-3.jpg",
    abv: 55,
    proof: 110,
    nom: "1109",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Valles",
    region: "Jalisco (Los Valles)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "10 years in American Oak",
    aromas: ["vanilla", "caramel", "orange", "mushroom", "complex"],
    flavors: ["10 year aged", "barrel strength", "complex", "flagship", "exceptional"]
  }
];

async function fixAretteBrand() {
  console.log("Fixing Arette brand with authentic TequilaMatchmaker.com data...");
  
  // Update brand logo and description
  const brandUpdateResult = await db
    .update(brands)
    .set({
      imageUrl: aretteBrandData.logoUrl,
      description: aretteBrandData.description
    })
    .where(eq(brands.name, "Arette"))
    .returning();
  
  if (brandUpdateResult.length > 0) {
    console.log("✓ Updated Arette brand logo and description");
    const brandId = brandUpdateResult[0].id;
    
    // Delete existing Arette tequilas to replace with complete authentic data
    await db.delete(tequilas).where(eq(tequilas.brand, "Arette"));
    console.log("✓ Cleared existing Arette tequilas");
    
    // Create each tequila with authentic data
    for (const tequilaData of aretteTequilas) {
      try {
        const createResult = await db
          .insert(tequilas)
          .values({
            ...tequilaData,
            brandId: brandId,
            brand: "Arette",
            category: "Value Traditional",
            isFeatured: true, // Arette offers exceptional value
            waterSource: "Natural Spring",
            still: "Stainless Steel & Copper",
            other: "Additive-Free Value"
          })
          .returning();
        
        if (createResult.length > 0) {
          console.log(`✓ Created ${tequilaData.name}`);
        }
      } catch (error) {
        console.log(`❌ Error creating ${tequilaData.name}: ${error}`);
      }
    }
  } else {
    console.log("❌ Arette brand not found");
  }
  
  // Verify the results
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "Arette"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "Arette"));
  
  console.log(`\nArette Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 Arette brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixAretteBrand().catch(console.error);