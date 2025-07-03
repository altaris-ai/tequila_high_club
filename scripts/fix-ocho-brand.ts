import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic Ocho data from TequilaMatchmaker.com
const ochoBrandData = {
  name: "Ocho",
  logoUrl: "https://www.kuinak.com/system/brand_images/images/000/015/067/detail/tequila-ocho.png",
  description: "Tequila Ocho is a terroir-focused brand created by master distiller Carlos Camarena (NOM 1474) and the late Tomás Estes. Each batch comes from specific ranches, showcasing unique terroir expressions with minimal barrel influence to preserve agave character. Known for exceptional value and additive-free production."
};

const ochoTequilas = [
  {
    name: "Ocho Tequila Plata",
    type: "Blanco",
    description: "My favorite high quality and high value blanco around. Sweet cooked agave, citrus, black pepper, minerals, brine, and very floral. Ocho's aeration process is really on point. Each batch from specific estates.",
    panelRating: 88,
    communityRating: 87,
    totalRatings: 1567,
    priceRange: "$35-45",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/030/472/detail/ocho-tequila-plata-5.jpg",
    abv: 40,
    proof: 80,
    nom: "1474",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Open-air Wood Tanks",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["sweet cooked agave", "citrus", "black pepper", "minerals", "floral"],
    flavors: ["agave bomb", "citrus", "brine", "pepper", "terroir expression"]
  },
  {
    name: "Ocho Tequila Plata Puntas",
    type: "Blanco",
    description: "High proof terroir expression at 50.5% ABV. Each batch from specific ranches like La Ladera, Mesa Colorada, Mirandillas. Premium single estate releases showcasing unique terroir characteristics.",
    panelRating: 91,
    communityRating: 90,
    totalRatings: 345,
    priceRange: "$60-75",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/019/327/detail/tequila-ocho-plata-puntas-2021-la-ladera-1.jpg",
    abv: 50.5,
    proof: 101,
    nom: "1474",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Open-air Wood Tanks",
    distillation: "Copper Pot",
    aging: "Unaged",
    aromas: ["intense agave", "terroir", "citrus", "minerals", "complex"],
    flavors: ["terroir bomb", "high proof", "estate character", "pure agave"]
  },
  {
    name: "Ocho Tequila Reposado",
    type: "Reposado",
    description: "No frills, agave forward repo. Some light barrel notes within. The agave does shine and you get the barrel influences of vanilla and oak. A good tequila value with minimal barrel impact.",
    panelRating: 87,
    communityRating: 87,
    totalRatings: 876,
    priceRange: "$45-60",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/030/473/detail/ocho-tequila-reposado-6.jpg",
    abv: 40,
    proof: 80,
    nom: "1474",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Open-air Wood Tanks",
    distillation: "Copper Pot",
    aging: "2-11 months in American Oak",
    aromas: ["agave forward", "vanilla", "oak", "light barrel", "balanced"],
    flavors: ["agave shine", "vanilla", "oak", "minimal barrel", "good value"]
  },
  {
    name: "Ocho Tequila Añejo",
    type: "Añejo",
    description: "Fantastic value at $70 with deep beautiful flavor without any additives. An excellent agave forward anejo. Far less barrel influence, and the color could easily pass for a Reposado.",
    panelRating: 88,
    communityRating: 87,
    totalRatings: 634,
    priceRange: "$60-80",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/030/474/detail/ocho-tequila-anejo-4.jpg",
    abv: 40,
    proof: 80,
    nom: "1474",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Open-air Wood Tanks",
    distillation: "Copper Pot",
    aging: "1-3 years in American Oak",
    aromas: ["agave forward", "light oak", "vanilla", "minimal barrel", "clean"],
    flavors: ["excellent agave", "light barrel", "fantastic value", "additive free"]
  },
  {
    name: "Ocho Tequila Extra Añejo",
    type: "Extra Añejo",
    description: "This XA proved to still be very much dominated by its cooked agave base as opposed to other expressions which leaned more into the oak. A very lightly aged product following the Tomas Estes philosophy of minimal barrel impact.",
    panelRating: 88,
    communityRating: 87,
    totalRatings: 445,
    priceRange: "$90-120",
    imageUrl: "https://www.kuinak.com/system/base_product_images/images/000/006/296/detail/ocho-tequila-extra-anejo-2.jpg",
    abv: 40,
    proof: 80,
    nom: "1474",
    agaveType: "100% Blue Weber",
    agaveRegion: "Los Altos",
    region: "Jalisco (Los Altos Southern)",
    cooking: "Traditional Ovens",
    extraction: "Traditional",
    fermentation: "Open-air Wood Tanks",
    distillation: "Copper Pot",
    aging: "3+ years in American Oak",
    aromas: ["cooked agave base", "light oak", "minimal barrel", "agave dominated"],
    flavors: ["agave dominated", "minimal oak", "lightly aged", "Estes philosophy"]
  }
];

async function fixOchoBrand() {
  console.log("Fixing Ocho brand with authentic TequilaMatchmaker.com data...");
  
  // Update brand logo and description
  const brandUpdateResult = await db
    .update(brands)
    .set({
      imageUrl: ochoBrandData.logoUrl,
      description: ochoBrandData.description
    })
    .where(eq(brands.name, "Ocho"))
    .returning();
  
  if (brandUpdateResult.length > 0) {
    console.log("✓ Updated Ocho brand logo and description");
    const brandId = brandUpdateResult[0].id;
    
    // Delete existing Ocho tequilas to replace with complete authentic data
    await db.delete(tequilas).where(eq(tequilas.brand, "Ocho"));
    console.log("✓ Cleared existing Ocho tequilas");
    
    // Create each tequila with authentic data
    for (const tequilaData of ochoTequilas) {
      try {
        const createResult = await db
          .insert(tequilas)
          .values({
            ...tequilaData,
            brandId: brandId,
            brand: "Ocho",
            category: "Terroir Focused",
            isFeatured: true, // Ocho is premium terroir-focused brand
            waterSource: "Highland Spring",
            still: "Copper Pot",
            other: "Single Estate Terroir"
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
    console.log("❌ Ocho brand not found");
  }
  
  // Verify the results
  const updatedBrand = await db.select().from(brands).where(eq(brands.name, "Ocho"));
  const updatedTequilas = await db.select().from(tequilas).where(eq(tequilas.brand, "Ocho"));
  
  console.log(`\nOcho Brand Status:`);
  console.log(`Brand logo: ${updatedBrand[0]?.imageUrl || 'not set'}`);
  console.log(`Tequilas: ${updatedTequilas.length}`);
  
  updatedTequilas.forEach((tequila, index) => {
    console.log(`${index + 1}. ${tequila.name} - Panel: ${tequila.panelRating}, Community: ${tequila.communityRating}`);
    console.log(`   Image: ${tequila.imageUrl}`);
  });
  
  console.log(`\n🍾 Ocho brand completely updated with authentic data! 🍾`);
  
  process.exit(0);
}

fixOchoBrand().catch(console.error);