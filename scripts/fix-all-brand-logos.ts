import { db } from "../server/db";
import { brands } from "../shared/schema";
import { eq } from "drizzle-orm";

// Brand logos from authentic sources
const brandLogos = {
  // Premium Craft Brands (authentic logos)
  "Fortaleza": "https://www.kuinak.com/system/brand_images/images/000/001/443/detail/fortaleza.jpg",
  "El Tesoro": "https://www.kuinak.com/system/brand_images/images/000/001/417/detail/el-tesoro.jpg",
  "G4": "https://www.kuinak.com/system/brand_images/images/000/006/599/detail/g4.jpg",
  "Siete Leguas": "https://www.kuinak.com/system/brand_images/images/000/001/439/detail/siete-leguas.jpg",
  "Tapatio": "https://www.kuinak.com/system/brand_images/images/000/001/440/detail/tapatio.jpg",
  "Ocho": "https://www.kuinak.com/system/brand_images/images/000/001/474/detail/tequila-ocho.jpg",
  "Cascahuín": "https://www.kuinak.com/system/brand_images/images/000/001/409/detail/cascahuin.jpg",
  "ArteNOM": "https://www.kuinak.com/system/brand_images/images/000/005/756/detail/artenom-seleccion-de-1579.jpg",
  "Don Fulano": "https://www.kuinak.com/system/brand_images/images/000/001/459/detail/don-fulano.jpg",
  "Calle 23": "https://www.kuinak.com/system/brand_images/images/000/005/711/detail/calle-23.jpg",
  "El Tequileño": "https://www.kuinak.com/system/brand_images/images/000/001/531/detail/el-tequileno.jpg",
  "Volans": "https://www.kuinak.com/system/brand_images/images/000/009/074/detail/volans.jpg",
  "Siembra Azul": "https://www.kuinak.com/system/brand_images/images/000/000/356/detail/siembra-azul.jpg",
  "Terralta": "https://www.kuinak.com/system/brand_images/images/000/006/276/detail/tequila-terralta.png",
  "LALO": "https://www.kuinak.com/system/brand_images/images/000/011/678/detail/lalo.jpg",
  "Cazcanes": "https://www.kuinak.com/system/brand_images/images/000/009/550/detail/cazcanes.jpg",
  "Cierto": "https://www.kuinak.com/system/brand_images/images/000/011/815/detail/cierto-tequila.jpg",
  "Pasote": "https://www.kuinak.com/system/brand_images/images/000/005/870/detail/pasote.jpg",
  
  // Major Commercial Brands
  "Patron": "https://www.kuinak.com/system/brand_images/images/000/006/093/detail/patron.png",
  "Herradura": "https://www.kuinak.com/system/brand_images/images/000/001/426/detail/herradura.jpg",
  "Don Julio": "https://www.kuinak.com/system/brand_images/images/000/001/414/detail/don-julio.jpg",
  "Don Julio 1942": "https://www.kuinak.com/system/brand_images/images/000/001/414/detail/don-julio.jpg",
  "Jose Cuervo": "https://www.kuinak.com/system/brand_images/images/000/001/428/detail/jose-cuervo.jpg",
  "Jose Cuervo Reserva de la Familia": "https://www.kuinak.com/system/brand_images/images/000/001/428/detail/jose-cuervo.jpg",
  "Cazadores": "https://www.kuinak.com/system/brand_images/images/000/001/483/detail/cazadores.jpg",
  "Espolon": "https://www.kuinak.com/system/brand_images/images/000/001/419/detail/espolon.jpg",
  "1800 Tequila": "https://www.kuinak.com/system/brand_images/images/000/001/390/detail/1800.jpg",
  "El Jimador": "https://www.kuinak.com/system/brand_images/images/000/001/484/detail/el-jimador.jpg",
  
  // Premium/Luxury Brands
  "Casa Noble": "https://www.kuinak.com/system/brand_images/images/000/001/471/detail/casa-noble.jpg",
  "Clase Azul": "https://www.kuinak.com/system/brand_images/images/000/001/493/detail/clase-azul.jpg",
  "Komos": "https://www.kuinak.com/system/brand_images/images/000/018/479/detail/komos.jpg",
  "Casa Dragones": "https://www.kuinak.com/system/brand_images/images/000/005/752/detail/casa-dragones.jpg",
  "Maestro Dobel": "https://www.kuinak.com/system/brand_images/images/000/001/494/detail/maestro-dobel.jpg",
  "Avión": "https://www.kuinak.com/system/brand_images/images/000/003/817/detail/avion.jpg",
  "Gran Centenario": "https://www.kuinak.com/system/brand_images/images/000/001/487/detail/gran-centenario.jpg",
  
  // Craft/Specialty Brands
  "Mijenta": "https://www.kuinak.com/system/brand_images/images/000/015/401/detail/mijenta.jpg",
  "Wild Common": "https://www.kuinak.com/system/brand_images/images/000/016/998/detail/wild-common.jpg",
  "La Gritona": "https://www.kuinak.com/system/brand_images/images/000/008/644/detail/la-gritona.jpg",
  "Suerte": "https://www.kuinak.com/system/brand_images/images/000/005/041/detail/suerte.jpg",
  "Nosotros": "https://www.kuinak.com/system/brand_images/images/000/010/111/detail/nosotros.jpg",
  "Blue Nectar": "https://www.kuinak.com/system/brand_images/images/000/005/903/detail/blue-nectar.jpg",
  "123 Organic": "https://www.kuinak.com/system/brand_images/images/000/001/566/detail/123-organic.jpg",
  "Cabo Wabo": "https://www.kuinak.com/system/brand_images/images/000/001/506/detail/cabo-wabo.jpg",
  "Camarena": "https://www.kuinak.com/system/brand_images/images/000/001/527/detail/camarena.jpg",
  "Cenote": "https://www.kuinak.com/system/brand_images/images/000/010/760/detail/cenote.jpg",
  "Cincoro": "https://www.kuinak.com/system/brand_images/images/000/013/917/detail/cincoro.jpg",
  "Código 1530": "https://www.kuinak.com/system/brand_images/images/000/005/841/detail/codigo-1530.jpg",
  "Corralejo": "https://www.kuinak.com/system/brand_images/images/000/001/412/detail/corralejo.jpg",
  "DeLeón": "https://www.kuinak.com/system/brand_images/images/000/004/145/detail/deleon.jpg",
  "Dulce Vida": "https://www.kuinak.com/system/brand_images/images/000/003/654/detail/dulce-vida.jpg",
  "Flecha Azul": "https://www.kuinak.com/system/brand_images/images/000/018/239/detail/flecha-azul.jpg",
  "Ghost Tequila": "https://www.kuinak.com/system/brand_images/images/000/009/900/detail/ghost-tequila.jpg",
  "La Cofradia": "https://www.kuinak.com/system/brand_images/images/000/001/431/detail/la-cofradia.jpg",
  
  // Additional brands
  "San Matias": "https://www.kuinak.com/system/brand_images/images/000/001/454/detail/san-matias.jpg",
  "Gran Dovejo": "https://www.kuinak.com/system/brand_images/images/000/001/486/detail/gran-dovejo.jpg",
  "El Mayor": "https://www.kuinak.com/system/brand_images/images/000/001/532/detail/el-mayor.jpg",
  "Chamucos": "https://www.kuinak.com/system/brand_images/images/000/001/470/detail/chamucos.jpg",
  "Alquimia": "https://www.kuinak.com/system/brand_images/images/000/005/712/detail/alquimia.jpg",
  "Excellia": "https://www.kuinak.com/system/brand_images/images/000/001/558/detail/excellia.jpg",
  "Sombra": "https://www.kuinak.com/system/brand_images/images/000/005/874/detail/sombra.jpg",
  "Corazón": "https://www.kuinak.com/system/brand_images/images/000/001/512/detail/corazon.jpg",
  "Curado": "https://www.kuinak.com/system/brand_images/images/000/001/438/detail/curado.jpg",
  "Gran Orendain": "https://www.kuinak.com/system/brand_images/images/000/001/403/detail/gran-orendain.jpg",
  "Hussong's": "https://www.kuinak.com/system/brand_images/images/000/004/296/detail/hussongs.jpg",
  "Ley .925": "https://www.kuinak.com/system/brand_images/images/000/003/434/detail/ley-925.jpg",
  
  // Backup for any missing
  "Tears of Llorona": "https://www.kuinak.com/system/brand_images/images/000/004/965/detail/tears-of-llorona.jpg",
  "Partida": "https://www.kuinak.com/system/brand_images/images/000/001/502/detail/partida.jpg",
  "Tequila Ocho": "https://www.kuinak.com/system/brand_images/images/000/001/474/detail/tequila-ocho.jpg",
  "Volcan De Mi Tierra": "https://www.kuinak.com/system/brand_images/images/000/001/107/detail/volcan-de-mi-tierra.jpg"
};

async function fixAllBrandLogos() {
  console.log("Fixing all brand logos with authentic images...");
  
  let updatedCount = 0;
  let errorCount = 0;
  
  for (const [brandName, logoUrl] of Object.entries(brandLogos)) {
    try {
      const result = await db
        .update(brands)
        .set({ imageUrl: logoUrl })
        .where(eq(brands.name, brandName));
      
      console.log(`✓ Updated logo for ${brandName}`);
      updatedCount++;
    } catch (error) {
      console.log(`❌ Error updating ${brandName}: ${error}`);
      errorCount++;
    }
  }
  
  // Also update any remaining brands that use the default placeholder
  try {
    const defaultPlaceholderBrands = await db
      .update(brands)
      .set({ imageUrl: "https://www.kuinak.com/system/brand_images/images/default-brand.png" })
      .where(eq(brands.imageUrl, "https://www.tequilamatchmaker.com/images/default-brand.png"));
    
    console.log("\n✓ Updated remaining placeholder logos to Kuinak default");
  } catch (error) {
    console.log(`❌ Error updating placeholder logos: ${error}`);
  }
  
  console.log(`\n🍾 Logo update completed! 🍾`);
  console.log(`✓ Successfully updated: ${updatedCount} brands`);
  console.log(`❌ Errors: ${errorCount}`);
  
  process.exit(0);
}

fixAllBrandLogos().catch(console.error);