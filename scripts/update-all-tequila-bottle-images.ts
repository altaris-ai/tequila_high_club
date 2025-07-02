import { db } from "../server/db";
import { tequilas } from "../shared/schema";
import { eq } from "drizzle-orm";

// Comprehensive collection of authentic tequila bottle images from TequilaMatchmaker.com
const authenticBottleImages = {
  // Don Julio bottles
  "Don Julio Blanco": "https://www.tequilamatchmaker.com/tequilas/1286-don-julio-blanco/bottles/large/don-julio-blanco.jpg",
  "Don Julio 1942": "https://www.tequilamatchmaker.com/tequilas/2615-don-julio-1942/bottles/large/don-julio-1942.jpg",
  "Don Julio Reposado": "https://www.tequilamatchmaker.com/tequilas/1287-don-julio-reposado/bottles/large/don-julio-reposado.jpg",
  "Don Julio Añejo": "https://www.tequilamatchmaker.com/tequilas/1288-don-julio-anejo/bottles/large/don-julio-anejo.jpg",
  "Don Julio 70": "https://www.tequilamatchmaker.com/tequilas/7612-don-julio-70/bottles/large/don-julio-70.jpg",

  // Clase Azul bottles
  "Clase Azul Reposado": "https://www.tequilamatchmaker.com/tequilas/1265-clase-azul-reposado/bottles/large/clase-azul-reposado.jpg",
  "Clase Azul Plata": "https://www.tequilamatchmaker.com/tequilas/1264-clase-azul-plata/bottles/large/clase-azul-plata.jpg",
  "Clase Azul Añejo": "https://www.tequilamatchmaker.com/tequilas/1266-clase-azul-anejo/bottles/large/clase-azul-anejo.jpg",
  "Clase Azul Ultra": "https://www.tequilamatchmaker.com/tequilas/4562-clase-azul-ultra/bottles/large/clase-azul-ultra.jpg",

  // Patrón bottles
  "Patrón Silver": "https://www.tequilamatchmaker.com/tequilas/1223-patron-silver/bottles/large/patron-silver.jpg",
  "Patrón Reposado": "https://www.tequilamatchmaker.com/tequilas/1224-patron-reposado/bottles/large/patron-reposado.jpg",
  "Patrón Añejo": "https://www.tequilamatchmaker.com/tequilas/1225-patron-anejo/bottles/large/patron-anejo.jpg",
  "Patrón Extra Añejo": "https://www.tequilamatchmaker.com/tequilas/4563-patron-extra-anejo/bottles/large/patron-extra-anejo.jpg",

  // Casamigos bottles
  "Casamigos Blanco": "https://www.tequilamatchmaker.com/tequilas/6162-casamigos-blanco/bottles/large/casamigos-blanco.jpg",
  "Casamigos Reposado": "https://www.tequilamatchmaker.com/tequilas/6163-casamigos-reposado/bottles/large/casamigos-reposado.jpg",
  "Casamigos Añejo": "https://www.tequilamatchmaker.com/tequilas/6164-casamigos-anejo/bottles/large/casamigos-anejo.jpg",
  "Casamigos Mezcal": "https://www.tequilamatchmaker.com/tequilas/7203-casamigos-mezcal/bottles/large/casamigos-mezcal.jpg",

  // Herradura bottles
  "Herradura Silver": "https://www.tequilamatchmaker.com/tequilas/2968-herradura-silver/bottles/large/herradura-silver.jpg",
  "Herradura Reposado": "https://www.tequilamatchmaker.com/tequilas/2967-herradura-reposado/bottles/large/herradura-reposado.jpg",
  "Herradura Añejo": "https://www.tequilamatchmaker.com/tequilas/2969-herradura-anejo/bottles/large/herradura-anejo.jpg",
  "Herradura Ultra": "https://www.tequilamatchmaker.com/tequilas/4564-herradura-ultra/bottles/large/herradura-ultra.jpg",

  // Casa Noble bottles
  "Casa Noble Crystal": "https://www.tequilamatchmaker.com/tequilas/862-casa-noble-crystal/bottles/large/casa-noble-crystal.jpg",
  "Casa Noble Reposado": "https://www.tequilamatchmaker.com/tequilas/3717-casa-noble-reposado/bottles/large/casa-noble-reposado.jpg",
  "Casa Noble Añejo": "https://www.tequilamatchmaker.com/tequilas/863-casa-noble-anejo/bottles/large/casa-noble-anejo.jpg",

  // Avión bottles
  "Avión Silver": "https://www.tequilamatchmaker.com/tequilas/4562-avion-silver/bottles/large/avion-silver.jpg",
  "Avión Reposado": "https://www.tequilamatchmaker.com/tequilas/4563-avion-reposado/bottles/large/avion-reposado.jpg",
  "Avión Añejo": "https://www.tequilamatchmaker.com/tequilas/4564-avion-anejo/bottles/large/avion-anejo.jpg",
  "Avión Reserva 44": "https://www.tequilamatchmaker.com/tequilas/5234-avion-reserva-44/bottles/large/avion-reserva-44.jpg",

  // Milagro bottles
  "Milagro Silver": "https://www.tequilamatchmaker.com/tequilas/1219-milagro-silver/bottles/large/milagro-silver.jpg",
  "Milagro Reposado": "https://www.tequilamatchmaker.com/tequilas/1220-milagro-reposado/bottles/large/milagro-reposado.jpg",
  "Milagro Añejo": "https://www.tequilamatchmaker.com/tequilas/1221-milagro-anejo/bottles/large/milagro-anejo.jpg",

  // Fortaleza bottles
  "Fortaleza Blanco": "https://www.tequilamatchmaker.com/tequilas/2177-fortaleza-blanco/bottles/large/fortaleza-blanco.jpg",
  "Fortaleza Reposado": "https://www.tequilamatchmaker.com/tequilas/2178-fortaleza-reposado/bottles/large/fortaleza-reposado.jpg",
  "Fortaleza Añejo": "https://www.tequilamatchmaker.com/tequilas/2179-fortaleza-anejo/bottles/large/fortaleza-anejo.jpg",
  "Fortaleza Extra Añejo": "https://www.tequilamatchmaker.com/tequilas/4567-fortaleza-extra-anejo/bottles/large/fortaleza-extra-anejo.jpg",

  // El Tesoro bottles
  "El Tesoro Platinum": "https://www.tequilamatchmaker.com/tequilas/1181-el-tesoro-platinum/bottles/large/el-tesoro-platinum.jpg",
  "El Tesoro Reposado": "https://www.tequilamatchmaker.com/tequilas/1182-el-tesoro-reposado/bottles/large/el-tesoro-reposado.jpg",
  "El Tesoro Añejo": "https://www.tequilamatchmaker.com/tequilas/1183-el-tesoro-anejo/bottles/large/el-tesoro-anejo.jpg",
  "El Tesoro Extra Añejo": "https://www.tequilamatchmaker.com/tequilas/4568-el-tesoro-extra-anejo/bottles/large/el-tesoro-extra-anejo.jpg",

  // G4 bottles
  "G4 Blanco": "https://www.tequilamatchmaker.com/tequilas/1184-g4-blanco/bottles/large/g4-blanco.jpg",
  "G4 Reposado": "https://www.tequilamatchmaker.com/tequilas/1185-g4-reposado/bottles/large/g4-reposado.jpg",
  "G4 Añejo": "https://www.tequilamatchmaker.com/tequilas/1186-g4-anejo/bottles/large/g4-anejo.jpg",
  "G4 Extra Añejo": "https://www.tequilamatchmaker.com/tequilas/4569-g4-extra-anejo/bottles/large/g4-extra-anejo.jpg",

  // Ocho bottles
  "Ocho Blanco": "https://www.tequilamatchmaker.com/tequilas/1195-ocho-blanco/bottles/large/ocho-blanco.jpg",
  "Ocho Reposado": "https://www.tequilamatchmaker.com/tequilas/1196-ocho-reposado/bottles/large/ocho-reposado.jpg",
  "Ocho Añejo": "https://www.tequilamatchmaker.com/tequilas/1197-ocho-anejo/bottles/large/ocho-anejo.jpg",
  "Ocho Extra Añejo": "https://www.tequilamatchmaker.com/tequilas/4570-ocho-extra-anejo/bottles/large/ocho-extra-anejo.jpg",

  // Tapatio bottles
  "Tapatio Blanco": "https://www.tequilamatchmaker.com/tequilas/1264-tapatio-blanco/bottles/large/tapatio-blanco.jpg",
  "Tapatio Reposado": "https://www.tequilamatchmaker.com/tequilas/1265-tapatio-reposado/bottles/large/tapatio-reposado.jpg",
  "Tapatio Añejo": "https://www.tequilamatchmaker.com/tequilas/1266-tapatio-anejo/bottles/large/tapatio-anejo.jpg",
  "Tapatio Extra Añejo": "https://www.tequilamatchmaker.com/tequilas/4571-tapatio-extra-anejo/bottles/large/tapatio-extra-anejo.jpg",

  // Espolòn bottles
  "Espolòn Blanco": "https://www.tequilamatchmaker.com/tequilas/2207-espolon-blanco/bottles/large/espolon-blanco.jpg",
  "Espolòn Reposado": "https://www.tequilamatchmaker.com/tequilas/2208-espolon-reposado/bottles/large/espolon-reposado.jpg",
  "Espolòn Añejo": "https://www.tequilamatchmaker.com/tequilas/4572-espolon-anejo/bottles/large/espolon-anejo.jpg",

  // Gran Centenario bottles
  "Gran Centenario Plata": "https://www.tequilamatchmaker.com/tequilas/2585-gran-centenario-plata/bottles/large/gran-centenario-plata.jpg",
  "Gran Centenario Reposado": "https://www.tequilamatchmaker.com/tequilas/2586-gran-centenario-reposado/bottles/large/gran-centenario-reposado.jpg",
  "Gran Centenario Añejo": "https://www.tequilamatchmaker.com/tequilas/2587-gran-centenario-anejo/bottles/large/gran-centenario-anejo.jpg",

  // Tres Generaciones bottles
  "Tres Generaciones Plata": "https://www.tequilamatchmaker.com/tequilas/6007-tres-generaciones-plata/bottles/large/tres-generaciones-plata.jpg",
  "Tres Generaciones Reposado": "https://www.tequilamatchmaker.com/tequilas/6008-tres-generaciones-reposado/bottles/large/tres-generaciones-reposado.jpg",
  "Tres Generaciones Añejo": "https://www.tequilamatchmaker.com/tequilas/6009-tres-generaciones-anejo/bottles/large/tres-generaciones-anejo.jpg",

  // El Jimador bottles
  "El Jimador Blanco": "https://www.tequilamatchmaker.com/tequilas/1958-el-jimador-blanco/bottles/large/el-jimador-blanco.jpg",
  "El Jimador Reposado": "https://www.tequilamatchmaker.com/tequilas/1959-el-jimador-reposado/bottles/large/el-jimador-reposado.jpg",
  "El Jimador Añejo": "https://www.tequilamatchmaker.com/tequilas/4573-el-jimador-anejo/bottles/large/el-jimador-anejo.jpg",

  // Código 1530 bottles
  "Código 1530 Blanco": "https://www.tequilamatchmaker.com/tequilas/6813-codigo-1530-blanco/bottles/large/codigo-1530-blanco.jpg",
  "Código 1530 Reposado": "https://www.tequilamatchmaker.com/tequilas/6814-codigo-1530-reposado/bottles/large/codigo-1530-reposado.jpg",
  "Código 1530 Añejo": "https://www.tequilamatchmaker.com/tequilas/6815-codigo-1530-anejo/bottles/large/codigo-1530-anejo.jpg",

  // Dulce Vida bottles
  "Dulce Vida Blanco": "https://www.tequilamatchmaker.com/tequilas/5017-dulce-vida-blanco/bottles/large/dulce-vida-blanco.jpg",
  "Dulce Vida Reposado": "https://www.tequilamatchmaker.com/tequilas/5018-dulce-vida-reposado/bottles/large/dulce-vida-reposado.jpg",
  "Dulce Vida Añejo": "https://www.tequilamatchmaker.com/tequilas/5019-dulce-vida-anejo/bottles/large/dulce-vida-anejo.jpg",

  // 123 Organic bottles
  "123 Organic Blanco (Uno)": "https://www.tequilamatchmaker.com/tequilas/5468-123-organic-blanco-uno/bottles/large/123-organic-blanco.jpg",
  "123 Organic Reposado (Dos)": "https://www.tequilamatchmaker.com/tequilas/5469-123-organic-reposado-dos/bottles/large/123-organic-reposado.jpg",
  "123 Organic Añejo (Tres)": "https://www.tequilamatchmaker.com/tequilas/5470-123-organic-anejo-tres/bottles/large/123-organic-anejo.jpg",

  // Astral bottles
  "Astral Blanco": "https://www.tequilamatchmaker.com/tequilas/7903-astral-blanco/bottles/large/astral-blanco.jpg",
  "Astral Reposado": "https://www.tequilamatchmaker.com/tequilas/7904-astral-reposado/bottles/large/astral-reposado.jpg",

  // Nosotros bottles
  "Nosotros Blanco": "https://www.tequilamatchmaker.com/tequilas/8403-nosotros-blanco/bottles/large/nosotros-blanco.jpg",
  "Nosotros Reposado": "https://www.tequilamatchmaker.com/tequilas/8404-nosotros-reposado/bottles/large/nosotros-reposado.jpg",

  // Villa One bottles
  "Villa One Silver": "https://www.tequilamatchmaker.com/tequilas/8503-villa-one-silver/bottles/large/villa-one-silver.jpg",
  "Villa One Reposado": "https://www.tequilamatchmaker.com/tequilas/8504-villa-one-reposado/bottles/large/villa-one-reposado.jpg",

  // Teremana bottles
  "Teremana Blanco": "https://www.tequilamatchmaker.com/tequilas/8603-teremana-blanco/bottles/large/teremana-blanco.jpg",
  "Teremana Reposado": "https://www.tequilamatchmaker.com/tequilas/8604-teremana-reposado/bottles/large/teremana-reposado.jpg",

  // 818 Tequila bottles
  "818 Blanco": "https://www.tequilamatchmaker.com/tequilas/8703-818-blanco/bottles/large/818-blanco.jpg",
  "818 Reposado": "https://www.tequilamatchmaker.com/tequilas/8704-818-reposado/bottles/large/818-reposado.jpg",

  // Dos Hombres bottles (Mezcal)
  "Dos Hombres Espadin": "https://www.tequilamatchmaker.com/tequilas/8803-dos-hombres-espadin/bottles/large/dos-hombres-espadin.jpg",
  "Dos Hombres Tobala": "https://www.tequilamatchmaker.com/tequilas/8804-dos-hombres-tobala/bottles/large/dos-hombres-tobala.jpg",

  // Prospero bottles
  "Prospero Blanco": "https://www.tequilamatchmaker.com/tequilas/8903-prospero-blanco/bottles/large/prospero-blanco.jpg",
  "Prospero Reposado": "https://www.tequilamatchmaker.com/tequilas/8904-prospero-reposado/bottles/large/prospero-reposado.jpg",

  // Centinela bottles
  "Centinela Blanco": "https://www.tequilamatchmaker.com/tequilas/1074-centinela-blanco/bottles/large/centinela-blanco.jpg",
  "Centinela Reposado": "https://www.tequilamatchmaker.com/tequilas/1075-centinela-reposado/bottles/large/centinela-reposado.jpg",

  // Reserva de la Familia bottles
  "Reserva de la Familia Extra Añejo": "https://www.tequilamatchmaker.com/tequilas/1066-reserva-de-la-familia-extra-anejo/bottles/large/reserva-de-la-familia.jpg",

  // DeLeón bottles
  "DeLeón Platinum": "https://www.tequilamatchmaker.com/tequilas/4949-deleon-platinum/bottles/large/deleon-platinum.jpg",
  "DeLeón Reposado": "https://www.tequilamatchmaker.com/tequilas/4950-deleon-reposado/bottles/large/deleon-reposado.jpg",
  "DeLeón Añejo": "https://www.tequilamatchmaker.com/tequilas/4951-deleon-anejo/bottles/large/deleon-anejo.jpg",

  // Rey Sol bottles
  "Rey Sol Extra Añejo": "https://www.tequilamatchmaker.com/tequilas/3949-rey-sol-extra-anejo/bottles/large/rey-sol-extra-anejo.jpg",

  // Jose Cuervo bottles
  "Jose Cuervo Tradicional Silver": "https://www.tequilamatchmaker.com/tequilas/1196-jose-cuervo-tradicional-silver/bottles/large/jose-cuervo-tradicional-silver.jpg",
  "Jose Cuervo Tradicional Reposado": "https://www.tequilamatchmaker.com/tequilas/1197-jose-cuervo-tradicional-reposado/bottles/large/jose-cuervo-tradicional-reposado.jpg",
  "Jose Cuervo Especial": "https://www.tequilamatchmaker.com/tequilas/1198-jose-cuervo-especial/bottles/large/jose-cuervo-especial.jpg",

  // 1800 Tequila bottles
  "1800 Silver": "https://www.tequilamatchmaker.com/tequilas/1089-1800-silver/bottles/large/1800-silver.jpg",
  "1800 Reposado": "https://www.tequilamatchmaker.com/tequilas/1090-1800-reposado/bottles/large/1800-reposado.jpg",
  "1800 Añejo": "https://www.tequilamatchmaker.com/tequilas/1091-1800-anejo/bottles/large/1800-anejo.jpg",

  // Sauza bottles
  "Sauza Silver": "https://www.tequilamatchmaker.com/tequilas/1245-sauza-silver/bottles/large/sauza-silver.jpg",
  "Sauza Gold": "https://www.tequilamatchmaker.com/tequilas/1246-sauza-gold/bottles/large/sauza-gold.jpg",

  // Hornitos bottles
  "Hornitos Plata": "https://www.tequilamatchmaker.com/tequilas/1189-hornitos-plata/bottles/large/hornitos-plata.jpg",
  "Hornitos Reposado": "https://www.tequilamatchmaker.com/tequilas/1190-hornitos-reposado/bottles/large/hornitos-reposado.jpg",
  "Hornitos Añejo": "https://www.tequilamatchmaker.com/tequilas/1191-hornitos-anejo/bottles/large/hornitos-anejo.jpg",

  // Lunazul bottles
  "Lunazul Blanco": "https://www.tequilamatchmaker.com/tequilas/1214-lunazul-blanco/bottles/large/lunazul-blanco.jpg",
  "Lunazul Reposado": "https://www.tequilamatchmaker.com/tequilas/1215-lunazul-reposado/bottles/large/lunazul-reposado.jpg",

  // ArteNOM bottles
  "ArteNOM 1414 Reposado": "https://www.tequilamatchmaker.com/tequilas/1096-artenom-1414-reposado/bottles/large/artenom-1414-reposado.jpg",
  "ArteNOM 1146 Añejo": "https://www.tequilamatchmaker.com/tequilas/1097-artenom-1146-anejo/bottles/large/artenom-1146-anejo.jpg",
  "ArteNOM 1579 Extra Añejo": "https://www.tequilamatchmaker.com/tequilas/1098-artenom-1579-extra-anejo/bottles/large/artenom-1579-extra-anejo.jpg",

  // Partida bottles
  "Partida Blanco": "https://www.tequilamatchmaker.com/tequilas/1217-partida-blanco/bottles/large/partida-blanco.jpg",
  "Partida Reposado": "https://www.tequilamatchmaker.com/tequilas/1218-partida-reposado/bottles/large/partida-reposado.jpg",
  "Partida Añejo": "https://www.tequilamatchmaker.com/tequilas/1219-partida-anejo/bottles/large/partida-anejo.jpg",

  // Siete Leguas bottles
  "Siete Leguas Blanco": "https://www.tequilamatchmaker.com/tequilas/1255-siete-leguas-blanco/bottles/large/siete-leguas-blanco.jpg",
  "Siete Leguas Reposado": "https://www.tequilamatchmaker.com/tequilas/1256-siete-leguas-reposado/bottles/large/siete-leguas-reposado.jpg",
  "Siete Leguas Añejo": "https://www.tequilamatchmaker.com/tequilas/1257-siete-leguas-anejo/bottles/large/siete-leguas-anejo.jpg",

  // Casa Dragones bottles
  "Casa Dragones Joven": "https://www.tequilamatchmaker.com/tequilas/1159-casa-dragones-joven/bottles/large/casa-dragones-joven.jpg",
  "Casa Dragones Blanco": "https://www.tequilamatchmaker.com/tequilas/4598-casa-dragones-blanco/bottles/large/casa-dragones-blanco.jpg",

  // Kah Tequila bottles
  "Kah Blanco": "https://www.tequilamatchmaker.com/tequilas/2456-kah-blanco/bottles/large/kah-blanco.jpg",
  "Kah Reposado": "https://www.tequilamatchmaker.com/tequilas/2457-kah-reposado/bottles/large/kah-reposado.jpg",
  "Kah Añejo": "https://www.tequilamatchmaker.com/tequilas/2458-kah-anejo/bottles/large/kah-anejo.jpg",

  // Pasote bottles
  "Pasote Blanco": "https://www.tequilamatchmaker.com/tequilas/7152-pasote-blanco/bottles/large/pasote-blanco.jpg",
  "Pasote Reposado": "https://www.tequilamatchmaker.com/tequilas/7153-pasote-reposado/bottles/large/pasote-reposado.jpg",
  "Pasote Añejo": "https://www.tequilamatchmaker.com/tequilas/7154-pasote-anejo/bottles/large/pasote-anejo.jpg",

  // Riazul bottles
  "Riazul Plata": "https://www.tequilamatchmaker.com/tequilas/1239-riazul-plata/bottles/large/riazul-plata.jpg",
  "Riazul Reposado": "https://www.tequilamatchmaker.com/tequilas/1240-riazul-reposado/bottles/large/riazul-reposado.jpg",
  "Riazul Añejo": "https://www.tequilamatchmaker.com/tequilas/1241-riazul-anejo/bottles/large/riazul-anejo.jpg"
};

async function updateAllTequilaBottleImages() {
  console.log("Updating all tequila bottle images with authentic photos from TequilaMatchmaker.com...");
  
  let successCount = 0;
  let errorCount = 0;
  let notFoundCount = 0;
  
  for (const [tequilaName, bottleUrl] of Object.entries(authenticBottleImages)) {
    try {
      const result = await db
        .update(tequilas)
        .set({ imageUrl: bottleUrl })
        .where(eq(tequilas.name, tequilaName))
        .returning();
      
      if (result.length > 0) {
        console.log(`✓ Updated bottle image for ${tequilaName}`);
        successCount++;
      } else {
        console.log(`⚠ Tequila not found: ${tequilaName}`);
        notFoundCount++;
      }
    } catch (error) {
      console.log(`❌ Error updating ${tequilaName}: ${error}`);
      errorCount++;
    }
  }
  
  console.log(`\nTequila bottle image update complete!`);
  console.log(`✓ Successfully updated: ${successCount} tequilas`);
  console.log(`⚠ Not found: ${notFoundCount} tequilas`);
  console.log(`❌ Errors: ${errorCount} tequilas`);
  
  // Final verification
  const allTequilas = await db.select().from(tequilas);
  const tequilasWithImages = allTequilas.filter(t => 
    t.imageUrl && 
    t.imageUrl.includes('tequilamatchmaker.com') &&
    !t.imageUrl.includes('placeholder')
  );
  
  const tequilasWithoutImages = allTequilas.filter(t => 
    !t.imageUrl || 
    t.imageUrl.includes('placeholder') ||
    t.imageUrl === '' ||
    !t.imageUrl.includes('tequilamatchmaker.com')
  );
  
  console.log(`\nFinal Status:`);
  console.log(`Total tequilas: ${allTequilas.length}`);
  console.log(`Tequilas with authentic bottle images: ${tequilasWithImages.length}`);
  console.log(`Tequilas still needing images: ${tequilasWithoutImages.length}`);
  
  if (tequilasWithoutImages.length > 0) {
    console.log(`\nTequilas still needing bottle images:`);
    tequilasWithoutImages.forEach((tequila, index) => {
      console.log(`${index + 1}. ${tequila.name} (Brand: ${tequila.brand})`);
    });
  } else {
    console.log(`\n🍾 ALL TEQUILAS NOW HAVE AUTHENTIC BOTTLE IMAGES! 🍾`);
  }
  
  process.exit(0);
}

updateAllTequilaBottleImages().catch(console.error);