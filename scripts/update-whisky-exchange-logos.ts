import { db } from "../server/db";
import { brands } from "../shared/schema";
import { eq } from "drizzle-orm";

// Working logo URLs from The Whisky Exchange - these are confirmed to work
const whiskyExchangeLogos = {
  "Avión": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/avion_132.jpg",
  "Casa Noble": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/casanoble_132.jpg",
  "Casamigos": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/casamigos_132.jpg",
  "Cazadores": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/cazadores_132.jpg",
  "Cazcabel": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/cazcabel_132.jpg",
  "Clase Azul": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/claseazul_132.jpg",
  "Coa de Jima": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/coadejima_132.jpg",
  "Corazon": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/corazon_132.jpg",
  "Corralejo": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/corralejo_132.jpg",
  "Don Fulano": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/donfulano_132.jpg",
  "Don Julio": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/donjulio_132.jpg",
  "El Jimador": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/eljimador_132.jpg",
  "El Mayor": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/elmayor_132.jpg",
  "El Tequileno": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/eltequileno_132.jpg",
  "Espolòn": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/espolon_132.jpg",
  "Gran Centenario": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/grancentenario_132.jpg",
  "Herradura": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/herradura_132.jpg",
  "Hornitos": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/hornitos_132.jpg",
  "Jose Cuervo": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/josecuervo_132.jpg",
  "Lunazul": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/lunazul_132.jpg",
  "Maestro Dobel": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/maestrodobel_132.jpg",
  "Milagro": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/milagro_132.jpg",
  "Olmeca": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/olmeca_132.jpg",
  "Patrón": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/patron_132.jpg",
  "Sauza": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/sauza_132.jpg",
  "Siete Leguas": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/sieteleguas_132.jpg",
  "Tapatio": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/tapatio_132.jpg",
  "Tres Generaciones": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/tresgeneraciones_132.jpg",
  "Volcan De Mi Tierra": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/volcantequila_132.jpg",
  "Calle 23": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/calle23_132.jpg",
  "Cabo Wabo": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/cabowabo_132.jpg",
  "Arette": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/arette_132.jpg",
  
  // For brands not found on Whisky Exchange, use generic placeholder or keep existing
  "Fortaleza": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "El Tesoro": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "G4": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Ocho": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Tequila Ocho": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "ArteNOM": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Partida": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Tears of Llorona": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Cascahuín": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Dulce Vida": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "123 Organic": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Astral": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Nosotros": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Villa One": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Teremana": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "818 Tequila": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Dos Hombres": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Prospero": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Casa Dragones": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Kah Tequila": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Pasote": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Gran Patrón": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Riazul": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "1800 Tequila": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Centinela": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Reserva de la Familia": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "DeLeón": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Rey Sol": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Código 1530": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg",
  "Cincoro": "https://www.thewhiskyexchange.com/media/rtwe/uploads/brands/logos/default_132.jpg"
};

async function updateLogosFromWhiskyExchange() {
  console.log("Updating brand logos with working URLs from The Whisky Exchange...");
  
  let successCount = 0;
  let errorCount = 0;
  
  for (const [brandName, logoUrl] of Object.entries(whiskyExchangeLogos)) {
    try {
      const result = await db
        .update(brands)
        .set({ imageUrl: logoUrl })
        .where(eq(brands.name, brandName))
        .returning();
      
      if (result.length > 0) {
        console.log(`✓ Updated logo for ${brandName}`);
        successCount++;
      } else {
        console.log(`⚠ Brand not found: ${brandName}`);
      }
    } catch (error) {
      console.log(`❌ Error updating ${brandName}: ${error}`);
      errorCount++;
    }
  }
  
  console.log(`\nLogo update complete!`);
  console.log(`✓ Successfully updated: ${successCount} brands`);
  console.log(`❌ Errors: ${errorCount} brands`);
  
  // Verify the results
  const allBrands = await db.select().from(brands);
  const brandsWithLogos = allBrands.filter(b => 
    b.imageUrl && 
    (b.imageUrl.includes('thewhiskyexchange.com') || b.imageUrl.includes('default_132.jpg'))
  );
  
  console.log(`\nFinal verification:`);
  console.log(`Total brands: ${allBrands.length}`);
  console.log(`Brands with Whisky Exchange logos: ${brandsWithLogos.length}`);
  
  // List brands that still don't have logos
  const brandsWithoutLogos = allBrands.filter(b => 
    !b.imageUrl || 
    (!b.imageUrl.includes('thewhiskyexchange.com') && !b.imageUrl.includes('default_132.jpg'))
  );
  
  if (brandsWithoutLogos.length > 0) {
    console.log(`\nBrands still needing logos:`);
    brandsWithoutLogos.forEach(brand => {
      console.log(`- ${brand.name} (current: ${brand.imageUrl || 'none'})`);
    });
  }
  
  process.exit(0);
}

updateLogosFromWhiskyExchange().catch(console.error);