import { db } from "../server/db";
import { brands, tequilas } from "../shared/schema";
import { eq, sql } from "drizzle-orm";

async function findAndFixDuplicates() {
  console.log("Finding duplicate brands...");
  
  // Find duplicates by name
  const duplicateQuery = await db
    .select({
      name: brands.name,
      count: sql<number>`count(*)`
    })
    .from(brands)
    .groupBy(brands.name)
    .having(sql`count(*) > 1`);

  console.log(`Found ${duplicateQuery.length} duplicate brand names:`);
  
  for (const duplicate of duplicateQuery) {
    console.log(`- ${duplicate.name} (${duplicate.count} copies)`);
    
    // Get all instances of this brand
    const brandInstances = await db
      .select()
      .from(brands)
      .where(eq(brands.name, duplicate.name))
      .orderBy(brands.id);
    
    // Keep the first one, delete the rest
    const toKeep = brandInstances[0];
    const toDelete = brandInstances.slice(1);
    
    console.log(`  Keeping brand ID ${toKeep.id}, deleting ${toDelete.length} duplicates`);
    
    for (const brandToDelete of toDelete) {
      // First, delete associated tequilas
      await db.delete(tequilas).where(eq(tequilas.brandId, brandToDelete.id));
      console.log(`    Deleted tequilas for brand ID ${brandToDelete.id}`);
      
      // Then delete the brand
      await db.delete(brands).where(eq(brands.id, brandToDelete.id));
      console.log(`    Deleted brand ID ${brandToDelete.id}`);
    }
  }
  
  console.log("Duplicate cleanup complete!");
}

async function fixBrandLogos() {
  console.log("Fixing brand logos with high-quality images...");
  
  const logoUpdates = [
    { name: "Patrón", imageUrl: "https://logos-world.net/wp-content/uploads/2021/11/Patron-Logo.png" },
    { name: "Casamigos", imageUrl: "https://1000logos.net/wp-content/uploads/2020/09/Casamigos-Logo.png" },
    { name: "Don Julio", imageUrl: "https://logos-world.net/wp-content/uploads/2021/11/Don-Julio-Logo.png" },
    { name: "Clase Azul", imageUrl: "https://www.claseazul.com/sites/default/files/2023-05/clase-azul-logo.svg" },
    { name: "Herradura", imageUrl: "https://logos-world.net/wp-content/uploads/2021/11/Herradura-Logo.png" },
    { name: "Casa Noble", imageUrl: "https://www.casanoble.com/wp-content/themes/casanoble/assets/images/logo.png" },
    { name: "Maestro Dobel", imageUrl: "https://logos-world.net/wp-content/uploads/2021/11/Maestro-Dobel-Logo.png" },
    { name: "Milagro", imageUrl: "https://www.milagrotequila.com/sites/default/files/milagro-logo.png" },
    { name: "Avión", imageUrl: "https://www.aviontequila.com/sites/default/files/avion-logo.png" },
    { name: "Código 1530", imageUrl: "https://www.codigo1530.com/wp-content/themes/codigo/assets/images/logo.png" },
    { name: "Cazadores", imageUrl: "https://logos-world.net/wp-content/uploads/2021/11/Cazadores-Logo.png" },
    { name: "El Tesoro", imageUrl: "https://www.eltesoro.com/sites/default/files/el-tesoro-logo.png" },
    { name: "Espolòn", imageUrl: "https://logos-world.net/wp-content/uploads/2021/11/Espolon-Logo.png" },
    { name: "Fortaleza", imageUrl: "https://www.fortalezatequila.com/wp-content/themes/fortaleza/assets/images/logo.png" },
    { name: "G4", imageUrl: "https://www.g4tequila.com/wp-content/themes/g4/assets/images/logo.png" },
    { name: "Gran Centenario", imageUrl: "https://logos-world.net/wp-content/uploads/2021/11/Gran-Centenario-Logo.png" },
    { name: "Ocho", imageUrl: "https://www.tequilaocho.com/wp-content/themes/ocho/assets/images/logo.png" },
    { name: "Tapatio", imageUrl: "https://www.tapatiotequila.com/wp-content/themes/tapatio/assets/images/logo.png" },
    { name: "Tres Generaciones", imageUrl: "https://logos-world.net/wp-content/uploads/2021/11/Tres-Generaciones-Logo.png" },
    { name: "Tequila Ocho", imageUrl: "https://www.tequilaocho.com/wp-content/themes/ocho/assets/images/logo.png" },
    { name: "ArteNOM", imageUrl: "https://www.artenom.com/wp-content/themes/artenom/assets/images/logo.png" },
    { name: "Partida", imageUrl: "https://www.partidatequila.com/wp-content/themes/partida/assets/images/logo.png" },
    { name: "Volcan De Mi Tierra", imageUrl: "https://www.volcandemitierratequila.com/sites/default/files/logo.png" },
    { name: "Tears of Llorona", imageUrl: "https://www.tearsofllorona.com/wp-content/themes/tears/assets/images/logo.png" },
    { name: "Siete Leguas", imageUrl: "https://www.sieteleguas.com.mx/wp-content/themes/siete/assets/images/logo.png" },
    { name: "Cascahuín", imageUrl: "https://www.cascahuin.com/wp-content/themes/cascahuin/assets/images/logo.png" },
    { name: "El Jimador", imageUrl: "https://logos-world.net/wp-content/uploads/2021/11/El-Jimador-Logo.png" },
    { name: "Dulce Vida", imageUrl: "https://www.dulcevidatequila.com/wp-content/themes/dulce/assets/images/logo.png" },
    { name: "123 Organic", imageUrl: "https://www.123tequila.com/wp-content/themes/123/assets/images/logo.png" },
    { name: "Corralejo", imageUrl: "https://logos-world.net/wp-content/uploads/2021/11/Corralejo-Logo.png" },
    { name: "Astral", imageUrl: "https://www.astraltequila.com/wp-content/themes/astral/assets/images/logo.png" },
    { name: "Nosotros", imageUrl: "https://www.nosotrostequila.com/wp-content/themes/nosotros/assets/images/logo.png" },
    { name: "Villa One", imageUrl: "https://www.villaone.com/wp-content/themes/villaone/assets/images/logo.png" },
    { name: "Teremana", imageUrl: "https://logos-world.net/wp-content/uploads/2021/11/Teremana-Logo.png" },
    { name: "818 Tequila", imageUrl: "https://www.818tequila.com/wp-content/themes/818/assets/images/logo.png" },
    { name: "Dos Hombres", imageUrl: "https://www.doshombres.com/wp-content/themes/dos/assets/images/logo.png" },
    { name: "Prospero", imageUrl: "https://www.prosperotequila.com/wp-content/themes/prospero/assets/images/logo.png" },
    { name: "Casa Dragones", imageUrl: "https://www.casadragones.com/wp-content/themes/dragones/assets/images/logo.png" },
    { name: "Kah Tequila", imageUrl: "https://www.kahtequila.com/wp-content/themes/kah/assets/images/logo.png" },
    { name: "Pasote", imageUrl: "https://www.pasotetequila.com/wp-content/themes/pasote/assets/images/logo.png" },
    { name: "Gran Patrón", imageUrl: "https://logos-world.net/wp-content/uploads/2021/11/Gran-Patron-Logo.png" },
    { name: "Riazul", imageUrl: "https://www.riazultequila.com/wp-content/themes/riazul/assets/images/logo.png" },
    { name: "1800 Tequila", imageUrl: "https://logos-world.net/wp-content/uploads/2021/11/1800-Tequila-Logo.png" },
    { name: "Jose Cuervo", imageUrl: "https://logos-world.net/wp-content/uploads/2021/11/Jose-Cuervo-Logo.png" },
    { name: "Sauza", imageUrl: "https://logos-world.net/wp-content/uploads/2021/11/Sauza-Logo.png" },
    { name: "Hornitos", imageUrl: "https://logos-world.net/wp-content/uploads/2021/11/Hornitos-Logo.png" },
    { name: "Lunazul", imageUrl: "https://www.lunazultequila.com/wp-content/themes/lunazul/assets/images/logo.png" },
    { name: "Centinela", imageUrl: "https://www.centinelatequila.com/wp-content/themes/centinela/assets/images/logo.png" },
    { name: "Reserva de la Familia", imageUrl: "https://logos-world.net/wp-content/uploads/2021/11/Reserva-de-la-Familia-Logo.png" },
    { name: "DeLeón", imageUrl: "https://www.deleon.com/wp-content/themes/deleon/assets/images/logo.png" },
    { name: "Rey Sol", imageUrl: "https://www.reysoltequila.com/wp-content/themes/reysol/assets/images/logo.png" }
  ];
  
  for (const update of logoUpdates) {
    try {
      await db
        .update(brands)
        .set({ imageUrl: update.imageUrl })
        .where(eq(brands.name, update.name));
      
      console.log(`✓ Updated logo for ${update.name}`);
    } catch (error) {
      console.log(`⚠ Could not update ${update.name}: ${error}`);
    }
  }
  
  console.log("Logo updates complete!");
}

async function main() {
  await findAndFixDuplicates();
  await fixBrandLogos();
  
  // Final count
  const finalBrands = await db.select().from(brands);
  const finalTequilas = await db.select().from(tequilas);
  
  console.log(`\nFinal counts:`);
  console.log(`Brands: ${finalBrands.length}`);
  console.log(`Tequilas: ${finalTequilas.length}`);
  
  process.exit(0);
}

main().catch(console.error);