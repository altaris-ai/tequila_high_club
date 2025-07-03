import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic LALO data from TequilaMatchmaker.com
const laloBrandData = {
  name: "LALO",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/011/678/detail/lalo.jpg",
  description: "LALO tequila is founded by Eduardo 'Lalo' González (grandson of Don Julio González), David Rodriguez Carballido, and Jim McDermott. A modern premium blanco-focused brand that has caught on in restaurants, bars and clubs across Texas with additive-free focus and exceptional value."
};

const laloTequilas = [
  {
    name: "LALO Tequila Blanco",
    type: "Blanco",
    description: "Agave-forward with citrus, vegetal, and mineral notes. Raw agave, cooked agave, jalapeño and melon on nose. Silky mouthfeel with agave, butterscotch, honeydew & orange. Great blanco borderline exceptional at the price point.",
    panelRating: 87,
    communityRating: 87,
    totalRatings: 2789,
    priceRange: "$40-50",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/012/856/detail/lalo-tequila-blanco-1.jpg",
    abv: 40,
    proof: 80,
    nom: "1468",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos Southern",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["raw agave", "cooked agave", "jalapeño", "melon", "citrus"],
    flavors: ["butterscotch", "honeydew", "orange", "peppercorn", "cinnamon"]
  },
  {
    name: "LALO Tequila High Proof",
    type: "Blanco",
    description: "108 proof version released late 2024. Cooked agave, soft vanilla, ripe banana, gentle smoke on nose. Floral notes, honeydew melon, saline quality. Impressively smooth for high proof with creamy spice and buttery mouthfeel.",
    panelRating: 86,
    communityRating: 88,
    totalRatings: 156,
    priceRange: "$70-90",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/033/025/detail/lalo-tequila-high-proof-1.jpg",
    abv: 54,
    proof: 108,
    nom: "1468",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos Southern",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Traditional",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["cooked agave", "soft vanilla", "ripe banana", "gentle smoke", "creamy"],
    flavors: ["floral notes", "honeydew melon", "saline quality", "creamy spice", "buttery"]
  }
];

async function fixLaloBrand() {
  console.log("Fixing LALO brand with authentic TequilaMatchmaker.com data...");
  
  // Check if brand exists, if not create it
  let brand = await db.select().from(brands).where(eq(brands.name, "LALO"));
  
  if (brand.length === 0) {
    // Create the brand
    const createResult = await db
      .insert(brands)
      .values({
        name: laloBrandData.name,
        imageUrl: laloBrandData.logoUrl,
        description: laloBrandData.description,
        region: "Jalisco (Los Altos Southern)",
        nom: "1468",
        status: "Active",
        likes: 2515
      })
      .returning();
    
    if (createResult.length > 0) {
      console.log("✓ Created LALO brand");
      brand = createResult;
    }
  } else {
    // Update existing brand
    const updateResult = await db
      .update(brands)
      .set({
        imageUrl: laloBrandData.logoUrl,
        description: laloBrandData.description
      })
      .where(eq(brands.name, "LALO"))
      .returning();
    
    if (updateResult.length > 0) {
      console.log("✓ Updated LALO brand logo and description");
      brand = updateResult;
    }
  }
  
  const brandId = brand[0].id;
  
  // Delete existing LALO tequilas to replace with complete authentic data
  await db.delete(tequilas).where(eq(tequilas.brand, "LALO"));
  console.log("✓ Cleared existing LALO tequilas");
  
  // Create each tequila with authentic data
  for (const tequilaData of laloTequilas) {
    try {
      const createResult = await db
        .insert(tequilas)
        .values({
          ...tequilaData,
          brandId: brandId,
          brand: "LALO",
          category: "Modern Premium Blanco",
          isFeatured: true, // LALO is premium modern brand
          waterSource: "Natural Highland Water",
          still: "Copper Pot",
          other: "Don Julio Grandson"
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
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "LALO"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "LALO"));
  
  console.log(`\nLALO Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 LALO brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixLaloBrand().catch(console.error);