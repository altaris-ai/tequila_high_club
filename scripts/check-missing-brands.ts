import { db } from "../server/db";
import { brands } from "../shared/schema";

const requiredBrands = [
  "Patrón",
  "Casamigos",
  "Don Julio",
  "Clase Azul",
  "Herradura",
  "Casa Noble",
  "Maestro Dobel",
  "Milagro",
  "Avión",
  "Código 1530",
  "Cazadores",
  "El Tesoro",
  "Espolòn",
  "Fortaleza",
  "G4",
  "Gran Centenario",
  "Ocho",
  "Tapatio",
  "Tres Generaciones",
  "Tequila Ocho",
  "ArteNOM",
  "Partida",
  "Volcan De Mi Tierra",
  "Tears of Llorona",
  "Siete Leguas",
  "Cascahuín",
  "El Jimador",
  "Dulce Vida",
  "123 Organic",
  "Corralejo",
  "Astral",
  "Nosotros",
  "Villa One",
  "Teremana",
  "818 Tequila",
  "Dos Hombres",
  "Prospero",
  "Casa Dragones",
  "Kah Tequila",
  "Pasote",
  "Gran Patrón",
  "Riazul",
  "1800 Tequila",
  "Jose Cuervo",
  "Sauza",
  "Hornitos",
  "Lunazul",
  "Centinela",
  "Reserva de la Familia",
  "DeLeón",
  "Rey Sol"
];

async function checkMissingBrands() {
  const existingBrands = await db.select().from(brands);
  const existingBrandNames = existingBrands.map(b => b.name.toLowerCase());
  
  console.log(`Total brands in database: ${existingBrands.length}`);
  console.log(`Required brands: ${requiredBrands.length}`);
  
  const missingBrands = requiredBrands.filter(brandName => 
    !existingBrandNames.includes(brandName.toLowerCase())
  );
  
  console.log(`\nMissing brands (${missingBrands.length}):`);
  missingBrands.forEach((brand, index) => {
    console.log(`${index + 1}. ${brand}`);
  });
  
  // Check for brands without images
  const brandsWithoutImages = existingBrands.filter(b => 
    !b.imageUrl || b.imageUrl.includes('placeholder') || b.imageUrl === ''
  );
  
  console.log(`\nBrands without images: ${brandsWithoutImages.length}`);
  if (brandsWithoutImages.length > 0) {
    console.log('Brands missing images:');
    brandsWithoutImages.forEach(b => console.log(`- ${b.name}`));
  }
}

checkMissingBrands()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Error:", error);
    process.exit(1);
  });