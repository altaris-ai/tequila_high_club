import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic Siembra Azul data from TequilaMatchmaker.com
const siembraAzulBrandData = {
  name: "Siembra Azul",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/000/356/detail/siembra-azul.jpg",
  description: "Siembra Azul is a premium highland tequila brand created by Master Distiller Sergio Cruz at NOM 1414 in Arandas, Jalisco. The brand emphasizes traditional production methods, rejects additives and shortcuts, and showcases highland agave character with transparency in production."
};

const siembraAzulTequilas = [
  {
    name: "Siembra Azul Blanco",
    type: "Blanco",
    description: "Highland-style with citrus and herbs, creamy mouthfeel. Cooked agave, earth, pit-smoke (almost mezcal-like), fresh mint, vegetal notes, delayed black pepper heat. Highly praised for being easy to drink and food-friendly.",
    panelRating: 86,
    communityRating: 86,
    totalRatings: 1345,
    priceRange: "$70-80",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/016/648/detail/siembra-azul-blanco-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1414",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos Southern",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["citrus", "herbs", "cooked agave", "earth", "pit smoke"],
    flavors: ["fresh mint", "vegetal", "black pepper", "highland style", "food friendly"]
  },
  {
    name: "Siembra Azul Reposado",
    type: "Reposado",
    description: "Oak-forward with significant barrel influence. Oak, caramel, vanilla, cinnamon, butterscotch, chocolate-covered cherries. Shows terroir differences across batches from different agave ranchos.",
    panelRating: 85,
    communityRating: 86,
    totalRatings: 789,
    priceRange: "$75-85",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/016/649/detail/siembra-azul-reposado-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1414",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos Southern",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "2-11 months in American Oak",
    aromas: ["oak", "caramel", "vanilla", "cinnamon", "butterscotch"],
    flavors: ["chocolate cherries", "terroir differences", "barrel influence", "batch variation"]
  },
  {
    name: "Siembra Azul Añejo",
    type: "Añejo",
    description: "Highland pepper-forward with sweet elements. Vanilla, caramel, sweet agave, oak, whiskey barrel influences, chocolate, predominant pepper notes. Complex with highland characteristics.",
    panelRating: 86,
    communityRating: 84,
    totalRatings: 456,
    priceRange: "$85-100",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/006/013/detail/siembra-azul-anejo-1.png",
    abv: 40,
    proof: 80,
    nom: "1414",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos Southern",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "1-3 years in American Oak",
    aromas: ["vanilla", "caramel", "sweet agave", "oak", "whiskey barrel"],
    flavors: ["chocolate", "pepper forward", "highland character", "complex"]
  },
  {
    name: "Siembra Azul Elisa Extra Añejo",
    type: "Extra Añejo",
    description: "Single barrel expression. Complex, nutty, with vanilla and caramel notes. Described as delicious and fantastic with superb finish. Unicorn quality extra añejo from Sergio Cruz.",
    panelRating: 89,
    communityRating: 90,
    totalRatings: 223,
    priceRange: "$95-120",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/006/014/detail/siembra-azul-elisa-extra-anejo-1.jpg",
    abv: 43.2,
    proof: 86,
    nom: "1414",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos Southern",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Single Barrel Extra Añejo",
    aromas: ["complex", "nutty", "vanilla", "caramel", "superb"],
    flavors: ["single barrel", "unicorn quality", "fantastic", "sergio cruz", "delicious"]
  },
  {
    name: "Siembra Azul Lidia Tequila Joven",
    type: "Joven",
    description: "Blend of aged and unaged tequila. Tropical fruit-forward with stone fruits, banana, bubble gum aromas. Sweet cooked agave, tropical fruits (pineapple, melon), floral notes, barrel spices.",
    panelRating: 87,
    communityRating: 88,
    totalRatings: 178,
    priceRange: "$80-95",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/024/799/detail/siembra-azul-lidia-tequila-joven-1.jpg",
    abv: 40,
    proof: 80,
    nom: "1414",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos Southern",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Blend of Aged and Unaged",
    aromas: ["tropical fruits", "stone fruits", "banana", "bubble gum", "floral"],
    flavors: ["sweet agave", "pineapple", "melon", "barrel spices", "complex blend"]
  }
];

async function fixSiembraAzulBrand() {
  console.log("Fixing Siembra Azul brand with authentic TequilaMatchmaker.com data...");
  
  // Check if brand exists, if not create it
  let brand = await db.select().from(brands).where(eq(brands.name, "Siembra Azul"));
  
  if (brand.length === 0) {
    // Create the brand
    const createResult = await db
      .insert(brands)
      .values({
        name: siembraAzulBrandData.name,
        imageUrl: siembraAzulBrandData.logoUrl,
        description: siembraAzulBrandData.description,
        region: "Jalisco (Los Altos Southern)",
        nom: "1414",
        status: "Active",
        likes: 300
      })
      .returning();
    
    if (createResult.length > 0) {
      console.log("✓ Created Siembra Azul brand");
      brand = createResult;
    }
  } else {
    // Update existing brand
    const updateResult = await db
      .update(brands)
      .set({
        imageUrl: siembraAzulBrandData.logoUrl,
        description: siembraAzulBrandData.description
      })
      .where(eq(brands.name, "Siembra Azul"))
      .returning();
    
    if (updateResult.length > 0) {
      console.log("✓ Updated Siembra Azul brand logo and description");
      brand = updateResult;
    }
  }
  
  const brandId = brand[0].id;
  
  // Delete existing Siembra Azul tequilas to replace with complete authentic data
  await db.delete(tequilas).where(eq(tequilas.brand, "Siembra Azul"));
  console.log("✓ Cleared existing Siembra Azul tequilas");
  
  // Create each tequila with authentic data
  for (const tequilaData of siembraAzulTequilas) {
    try {
      const createResult = await db
        .insert(tequilas)
        .values({
          ...tequilaData,
          brandId: brandId,
          brand: "Siembra Azul",
          category: "Highland Traditional Premium",
          isFeatured: true, // Siembra Azul is premium highland craft
          waterSource: "Natural Highland Water",
          still: "Copper Pot",
          other: "Sergio Cruz Traditional"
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
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "Siembra Azul"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "Siembra Azul"));
  
  console.log(`\nSiembra Azul Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 Siembra Azul brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixSiembraAzulBrand().catch(console.error);