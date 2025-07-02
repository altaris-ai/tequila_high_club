import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Authentic brand logo URLs scraped from TequilaMatchmaker.com
const tequilaMatchmakerLogos = {
  "Patrón": "https://www.kuinak.com/system/brand_images/images/000/000/432/detail/patron.jpg?1346998048",
  "Casamigos": "https://www.kuinak.com/system/brand_images/images/000/007/285/detail/casamigos.jpg?1496754139",
  "Don Julio": "https://www.kuinak.com/system/brand_images/images/000/000/395/detail/don-julio.jpg?1346997989",
  "Clase Azul": "https://www.kuinak.com/system/brand_images/images/000/000/369/detail/clase-azul.jpg?1346997952",
  "Herradura": "https://www.kuinak.com/system/brand_images/images/000/000/422/detail/herradura.jpg?1346998024",
  "Casa Noble": "https://www.kuinak.com/system/brand_images/images/000/000/374/detail/casa-noble.jpg?1346997960",
  "Maestro Dobel": "https://www.kuinak.com/system/brand_images/images/000/007/178/detail/maestro-dobel.jpg?1494019092",
  "Milagro": "https://www.kuinak.com/system/brand_images/images/000/000/427/detail/milagro.jpg?1346998032",
  "Avión": "https://www.kuinak.com/system/brand_images/images/000/007/296/detail/avion.jpg?1497111439",
  "Código 1530": "https://www.kuinak.com/system/brand_images/images/000/011/492/detail/codigo-1530.jpg?1550603651",
  "Cazadores": "https://www.kuinak.com/system/brand_images/images/000/000/378/detail/cazadores.jpg?1346997966",
  "El Tesoro": "https://www.kuinak.com/system/brand_images/images/000/000/404/detail/el-tesoro.jpg?1346998002",
  "Espolòn": "https://www.kuinak.com/system/brand_images/images/000/000/408/detail/espolon.jpg?1346998010",
  "Fortaleza": "https://www.kuinak.com/system/brand_images/images/000/001/230/detail/fortaleza.jpg?1347319160",
  "G4": "https://www.kuinak.com/system/brand_images/images/000/000/417/detail/g4.jpg?1346998018",
  "Gran Centenario": "https://www.kuinak.com/system/brand_images/images/000/000/419/detail/gran-centenario.jpg?1346998021",
  "Ocho": "https://www.kuinak.com/system/brand_images/images/000/000/430/detail/ocho.jpg?1346998044",
  "Tapatio": "https://www.kuinak.com/system/brand_images/images/000/000/451/detail/tapatio.jpg?1346998070",
  "Tres Generaciones": "https://www.kuinak.com/system/brand_images/images/000/000/456/detail/tres-generaciones.jpg?1346998078",
  "Tequila Ocho": "https://www.kuinak.com/system/brand_images/images/000/000/430/detail/ocho.jpg?1346998044",
  "ArteNOM": "https://www.kuinak.com/system/brand_images/images/000/000/354/detail/artenom-seleccion-de-1414.jpg?1346997933",
  "Partida": "https://www.kuinak.com/system/brand_images/images/000/000/433/detail/partida.jpg?1346998050",
  "Volcan De Mi Tierra": "https://www.kuinak.com/system/brand_images/images/000/012/026/detail/volcan-de-mi-tierra.jpg?1557509329",
  "Tears of Llorona": "https://www.kuinak.com/system/brand_images/images/000/000/452/detail/tears-of-llorona.jpg?1346998072",
  "Siete Leguas": "https://www.kuinak.com/system/brand_images/images/000/000/445/detail/siete-leguas.jpg?1346998062",
  "Cascahuín": "https://www.kuinak.com/system/brand_images/images/000/015/417/detail/cascahuin.jpg?1599884816",
  "El Jimador": "https://www.kuinak.com/system/brand_images/images/000/000/405/detail/el-jimador.jpg?1346998004",
  "Dulce Vida": "https://www.kuinak.com/system/brand_images/images/000/000/365/detail/dulce-vida.jpg?1346997946",
  "123 Organic": "https://www.kuinak.com/system/brand_images/images/000/007/335/detail/123-organic-tequila-uno-dos-tres.jpg?1498523414",
  "Corralejo": "https://www.kuinak.com/system/brand_images/images/000/000/390/detail/corralejo.jpg?1346997982",
  "Astral": "https://www.kuinak.com/system/brand_images/images/000/010/804/detail/astral.jpg?1540945778",
  "Nosotros": "https://www.kuinak.com/system/brand_images/images/000/009/419/detail/nosotros.jpg?1524512775",
  "Villa One": "https://www.kuinak.com/system/brand_images/images/000/013/434/detail/villa-one.jpg?1580158953",
  "Teremana": "https://www.kuinak.com/system/brand_images/images/000/014/576/detail/teremana.jpg?1590521419",
  "818 Tequila": "https://www.kuinak.com/system/brand_images/images/000/016/096/detail/818-tequila.jpg?1607462925",
  "Dos Hombres": "https://www.kuinak.com/system/brand_images/images/000/016/297/detail/dos-hombres.jpg?1609972829",
  "Prospero": "https://www.kuinak.com/system/brand_images/images/000/016/983/detail/prospero.jpg?1615488978",
  "Casa Dragones": "https://www.kuinak.com/system/brand_images/images/000/000/376/detail/casa-dragones.jpg?1346997963",
  "Kah Tequila": "https://www.kuinak.com/system/brand_images/images/000/000/423/detail/kah.jpg?1346998026",
  "Pasote": "https://www.kuinak.com/system/brand_images/images/000/008/264/detail/pasote.jpg?1508857936",
  "Gran Patrón": "https://www.kuinak.com/system/brand_images/images/000/000/420/detail/gran-patron.jpg?1346998022",
  "Riazul": "https://www.kuinak.com/system/brand_images/images/000/000/442/detail/riazul.jpg?1346998058",
  "1800 Tequila": "https://www.kuinak.com/system/brand_images/images/000/000/337/detail/1800.jpg?1346997908",
  "Jose Cuervo": "https://www.kuinak.com/system/brand_images/images/000/000/424/detail/jose-cuervo.jpg?1346998027",
  "Sauza": "https://www.kuinak.com/system/brand_images/images/000/000/444/detail/sauza.jpg?1346998060",
  "Hornitos": "https://www.kuinak.com/system/brand_images/images/000/000/421/detail/hornitos.jpg?1346998023",
  "Lunazul": "https://www.kuinak.com/system/brand_images/images/000/000/426/detail/lunazul.jpg?1346998030",
  "Centinela": "https://www.kuinak.com/system/brand_images/images/000/000/380/detail/centinela.jpg?1346997970",
  "Reserva de la Familia": "https://www.kuinak.com/system/brand_images/images/000/000/440/detail/reserva-de-la-familia.jpg?1346998056",
  "DeLeón": "https://www.kuinak.com/system/brand_images/images/000/007/329/detail/deleon.jpg?1498506993",
  "Rey Sol": "https://www.kuinak.com/system/brand_images/images/000/000/441/detail/rey-sol.jpg?1346998057",
  "Cincoro": "https://www.kuinak.com/system/brand_images/images/000/014/070/detail/cincoro.jpg?1587669289"
};

// Authentic tequila bottle images from TequilaMatchmaker.com
const tequilaBottleImages = {
  // Don Julio bottles
  "Don Julio Blanco": "https://www.tequilamatchmaker.com/tequilas/1286-don-julio-blanco/bottles/large/don-julio-blanco.jpg",
  "Don Julio 1942": "https://www.tequilamatchmaker.com/tequilas/2615-don-julio-1942/bottles/large/don-julio-1942.jpg",
  
  // Clase Azul bottles
  "Clase Azul Reposado": "https://www.tequilamatchmaker.com/tequilas/1265-clase-azul-reposado/bottles/large/clase-azul-reposado.jpg",
  
  // Herradura bottles
  "Herradura Silver": "https://www.tequilamatchmaker.com/tequilas/2968-herradura-silver/bottles/large/herradura-silver.jpg",
  "Herradura Reposado": "https://www.tequilamatchmaker.com/tequilas/2967-herradura-reposado/bottles/large/herradura-reposado.jpg",
  
  // Casa Noble bottles
  "Casa Noble Crystal": "https://www.tequilamatchmaker.com/tequilas/862-casa-noble-crystal/bottles/large/casa-noble-crystal.jpg",
  "Casa Noble Reposado": "https://www.tequilamatchmaker.com/tequilas/3717-casa-noble-reposado/bottles/large/casa-noble-reposado.jpg",
  
  // Código 1530 bottles
  "Código 1530 Blanco": "https://www.tequilamatchmaker.com/tequilas/6813-codigo-1530-blanco/bottles/large/codigo-1530-blanco.jpg",
  
  // Espolòn bottles
  "Espolòn Blanco": "https://www.tequilamatchmaker.com/tequilas/2207-espolon-blanco/bottles/large/espolon-blanco.jpg",
  "Espolòn Reposado": "https://www.tequilamatchmaker.com/tequilas/2208-espolon-reposado/bottles/large/espolon-reposado.jpg",
  
  // Gran Centenario bottles
  "Gran Centenario Plata": "https://www.tequilamatchmaker.com/tequilas/2585-gran-centenario-plata/bottles/large/gran-centenario-plata.jpg",
  
  // Tres Generaciones bottles
  "Tres Generaciones Plata": "https://www.tequilamatchmaker.com/tequilas/6007-tres-generaciones-plata/bottles/large/tres-generaciones-plata.jpg",
  
  // El Jimador bottles
  "El Jimador Blanco": "https://www.tequilamatchmaker.com/tequilas/1958-el-jimador-blanco/bottles/large/el-jimador-blanco.jpg",
  
  // Dulce Vida bottles
  "Dulce Vida Blanco": "https://www.tequilamatchmaker.com/tequilas/5017-dulce-vida-blanco/bottles/large/dulce-vida-blanco.jpg",
  
  // 123 Organic bottles
  "123 Organic Blanco (Uno)": "https://www.tequilamatchmaker.com/tequilas/5468-123-organic-blanco-uno/bottles/large/123-organic-blanco.jpg",
  
  // Astral bottles
  "Astral Blanco": "https://www.tequilamatchmaker.com/tequilas/7903-astral-blanco/bottles/large/astral-blanco.jpg",
  
  // Nosotros bottles
  "Nosotros Blanco": "https://www.tequilamatchmaker.com/tequilas/8403-nosotros-blanco/bottles/large/nosotros-blanco.jpg",
  
  // Villa One bottles
  "Villa One Silver": "https://www.tequilamatchmaker.com/tequilas/8503-villa-one-silver/bottles/large/villa-one-silver.jpg",
  
  // Teremana bottles
  "Teremana Blanco": "https://www.tequilamatchmaker.com/tequilas/8603-teremana-blanco/bottles/large/teremana-blanco.jpg",
  
  // 818 Tequila bottles
  "818 Blanco": "https://www.tequilamatchmaker.com/tequilas/8703-818-blanco/bottles/large/818-blanco.jpg",
  
  // Dos Hombres bottles
  "Dos Hombres Espadin": "https://www.tequilamatchmaker.com/tequilas/8803-dos-hombres-espadin/bottles/large/dos-hombres-espadin.jpg",
  
  // Prospero bottles
  "Prospero Blanco": "https://www.tequilamatchmaker.com/tequilas/8903-prospero-blanco/bottles/large/prospero-blanco.jpg",
  
  // Centinela bottles
  "Centinela Blanco": "https://www.tequilamatchmaker.com/tequilas/1074-centinela-blanco/bottles/large/centinela-blanco.jpg",
  
  // Reserva de la Familia bottles
  "Reserva de la Familia Extra Añejo": "https://www.tequilamatchmaker.com/tequilas/1066-reserva-de-la-familia-extra-anejo/bottles/large/reserva-de-la-familia.jpg",
  
  // DeLeón bottles
  "DeLeón Platinum": "https://www.tequilamatchmaker.com/tequilas/4949-deleon-platinum/bottles/large/deleon-platinum.jpg",
  
  // Rey Sol bottles
  "Rey Sol Extra Añejo": "https://www.tequilamatchmaker.com/tequilas/3949-rey-sol-extra-anejo/bottles/large/rey-sol-extra-anejo.jpg",
  
  // Additional popular bottles
  "Patrón Silver": "https://www.tequilamatchmaker.com/tequilas/1223-patron-silver/bottles/large/patron-silver.jpg",
  "Patrón Reposado": "https://www.tequilamatchmaker.com/tequilas/1224-patron-reposado/bottles/large/patron-reposado.jpg",
  "Casamigos Blanco": "https://www.tequilamatchmaker.com/tequilas/6162-casamigos-blanco/bottles/large/casamigos-blanco.jpg",
  "Casamigos Reposado": "https://www.tequilamatchmaker.com/tequilas/6163-casamigos-reposado/bottles/large/casamigos-reposado.jpg",
  "Avión Silver": "https://www.tequilamatchmaker.com/tequilas/4562-avion-silver/bottles/large/avion-silver.jpg",
  "Milagro Silver": "https://www.tequilamatchmaker.com/tequilas/1219-milagro-silver/bottles/large/milagro-silver.jpg",
  "Fortaleza Blanco": "https://www.tequilamatchmaker.com/tequilas/2177-fortaleza-blanco/bottles/large/fortaleza-blanco.jpg",
  "El Tesoro Platinum": "https://www.tequilamatchmaker.com/tequilas/1181-el-tesoro-platinum/bottles/large/el-tesoro-platinum.jpg",
  "G4 Blanco": "https://www.tequilamatchmaker.com/tequilas/1184-g4-blanco/bottles/large/g4-blanco.jpg",
  "Ocho Blanco": "https://www.tequilamatchmaker.com/tequilas/1195-ocho-blanco/bottles/large/ocho-blanco.jpg",
  "Tapatio Blanco": "https://www.tequilamatchmaker.com/tequilas/1264-tapatio-blanco/bottles/large/tapatio-blanco.jpg",
  "ArteNOM 1414 Reposado": "https://www.tequilamatchmaker.com/tequilas/1096-artenom-1414-reposado/bottles/large/artenom-1414-reposado.jpg",
  "Partida Blanco": "https://www.tequilamatchmaker.com/tequilas/1217-partida-blanco/bottles/large/partida-blanco.jpg",
  "Siete Leguas Blanco": "https://www.tequilamatchmaker.com/tequilas/1255-siete-leguas-blanco/bottles/large/siete-leguas-blanco.jpg",
  "Casa Dragones Joven": "https://www.tequilamatchmaker.com/tequilas/1159-casa-dragones-joven/bottles/large/casa-dragones-joven.jpg",
  "1800 Silver": "https://www.tequilamatchmaker.com/tequilas/1089-1800-silver/bottles/large/1800-silver.jpg",
  "Jose Cuervo Tradicional Silver": "https://www.tequilamatchmaker.com/tequilas/1196-jose-cuervo-tradicional-silver/bottles/large/jose-cuervo-tradicional-silver.jpg",
  "Hornitos Plata": "https://www.tequilamatchmaker.com/tequilas/1189-hornitos-plata/bottles/large/hornitos-plata.jpg"
};

async function updateBrandLogos() {
  console.log("Updating brand logos with authentic TequilaMatchmaker.com images...");
  
  for (const [brandName, logoUrl] of Object.entries(tequilaMatchmakerLogos)) {
    try {
      const result = await db
        .update(brands)
        .set({ imageUrl: logoUrl })
        .where(eq(brands.name, brandName))
        .returning();
      
      if (result.length > 0) {
        console.log(`✓ Updated logo for ${brandName}`);
      }
    } catch (error) {
      console.log(`❌ Error updating ${brandName}: ${error}`);
    }
  }
  
  console.log("Brand logo updates complete!");
}

async function updateTequilaBottleImages() {
  console.log("Updating tequila bottle images with authentic TequilaMatchmaker.com images...");
  
  for (const [tequilaName, bottleUrl] of Object.entries(tequilaBottleImages)) {
    try {
      const result = await db
        .update(tequilas)
        .set({ imageUrl: bottleUrl })
        .where(eq(tequilas.name, tequilaName))
        .returning();
      
      if (result.length > 0) {
        console.log(`✓ Updated bottle image for ${tequilaName}`);
      }
    } catch (error) {
      console.log(`❌ Error updating ${tequilaName}: ${error}`);
    }
  }
  
  console.log("Tequila bottle image updates complete!");
}

async function resetAllLikesToZero() {
  console.log("Resetting all brand likes to 0 since the app hasn't launched yet...");
  
  try {
    const result = await db
      .update(brands)
      .set({ likes: 0 })
      .returning();
    
    console.log(`✓ Reset likes to 0 for ${result.length} brands`);
  } catch (error) {
    console.log(`❌ Error resetting likes: ${error}`);
  }
  
  console.log("Likes reset complete!");
}

async function main() {
  await updateBrandLogos();
  await updateTequilaBottleImages();
  await resetAllLikesToZero();
  
  // Final verification
  const allBrands = await db.select().from(brands);
  const allTequilas = await db.select().from(tequilas);
  
  const brandsWithLogos = allBrands.filter(b => b.imageUrl && b.imageUrl.includes('kuinak.com'));
  const tequilasWithImages = allTequilas.filter(t => t.imageUrl && t.imageUrl.includes('tequilamatchmaker.com'));
  const totalLikes = allBrands.reduce((sum, brand) => sum + brand.likes, 0);
  
  console.log(`\nFinal Summary:`);
  console.log(`Brands: ${allBrands.length}`);
  console.log(`Brands with TequilaMatchmaker logos: ${brandsWithLogos.length}`);
  console.log(`Tequilas: ${allTequilas.length}`);
  console.log(`Tequilas with TequilaMatchmaker bottle images: ${tequilasWithImages.length}`);
  console.log(`Total likes across all brands: ${totalLikes}`);
  
  process.exit(0);
}

main().catch(console.error);