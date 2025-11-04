import { db } from "./db";
import { brands, tequilas, distilleries } from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";

// Agave Matchmaker brand data with logos
const agaveMatchmakerBrands = [
  { name: "3 Amigos", region: "Jalisco (Ciénega)", nom: "1570", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/168/detail/3-amigos.jpg?1346997701" },
  { name: "Aficionado", region: "Jalisco (Los Altos Southern)", nom: "1465", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/028/410/detail/aficionado.jpg?1703259100" },
  { name: "Aguasol", region: "Jalisco (Los Valles)", nom: "1123", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/023/214/detail/aguasol.png?1669243342" },
  { name: "Alma del Jaguar", region: "Jalisco (Los Altos Southern)", nom: "1414", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/023/582/detail/alma-de-jaguar.jpg?1671772564" },
  { name: "Alto Canto", region: "Jalisco (Southeast)", nom: "1636", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/032/580/detail/alto-canto.jpg?1727994409" },
  { name: "AltoPaso", region: "Jalisco (Los Altos Southern)", nom: "1465", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/029/746/detail/altopaso.jpg?1710124713" },
  { name: "Amatiteña", region: "Jalisco (Los Valles)", nom: "1477", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/015/549/detail/amatitena.jpg?1601469271" },
  { name: "Ambhar", region: "Jalisco (Central)", nom: "1608", status: "Regulator Inactive", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/012/484/detail/ambhar.jpg?1565908787" },
  { name: "Arette", region: "Jalisco (Los Valles)", nom: "1109", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/499/detail/arette.jpg?1346998123" },
  { name: "ArteNOM Selección de 1123", region: "Jalisco (Los Valles)", nom: "1123", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/015/363/detail/artenom-seleccion-de-1123.jpg?1599437560" },
  { name: "ArteNOM Selección de 1146", region: "Jalisco (Los Valles)", nom: "1146", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/629/detail/artenom-seleccion-de-1146.jpg?1346998323" },
  { name: "ArteNOM Selección de 1414", region: "Jalisco (Los Altos Southern)", nom: "1414", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/354/detail/artenom-seleccion-de-1414.jpg?1346997933" },
  { name: "ArteNOM Selección de 1579", region: "Jalisco (Los Altos Southern)", nom: "1579", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/005/756/detail/artenom-seleccion-de-1579.jpg?1463337065" },
  { name: "Atanasio", region: "Jalisco (Los Valles)", nom: "1599", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/012/875/detail/atanasio.jpg?1572290096" },
  { name: "Authentico Organic Tequila", region: "Jalisco (Central)", nom: "1124", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/025/545/detail/authentico.jpg?1685744187" },
  { name: "Azuñia", region: "Jalisco (Los Valles)", nom: "1426", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/009/800/detail/azunia.jpg?1529011946" },
  { name: "Bajarriba", region: "Jalisco (Ciénega)", nom: "1107", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/025/952/detail/bajarriba.jpg?1688246802" },
  { name: "C.O. Jones Tequila", region: "Jalisco (Los Altos Southern)", nom: "1588", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/029/747/detail/c-o-jones-tequila.jpg?1710124755" },
  { name: "CaliFino Tequila", region: "Jalisco (Ciénega)", nom: "1514", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/007/374/detail/califino-tequila.jpg?1498690965" },
  { name: "Cambio", region: "Jalisco (Los Altos Southern)", nom: "1605", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/019/392/detail/cambio.jpg?1640560879" },
  { name: "Campo Azul 1940", region: "Jalisco (Los Altos Southern)", nom: "1416", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/025/466/detail/campo-azul-1940.jpg?1685061185" },
  { name: "Cantera Negra", region: "Jalisco (Central)", nom: "1554", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/024/654/detail/cantera-negra.jpg?1679497334" },
  { name: "Carrera Tequila", region: "Jalisco (Los Altos Southern)", nom: "1610", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/006/050/detail/carrera.jpg?1474626067" },
  { name: "Carreta de Oro", region: "Jalisco (Central)", nom: "1551", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/271/detail/carreta-de-oro.jpg?1346997831" },
  { name: "Casa Loy Tequila", region: "Jalisco (Los Altos Southern)", nom: "1633", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/023/526/detail/casa-loy-tequila.jpg?1671507534" },
  { name: "Casa Real", region: "Jalisco (Los Altos Southern)", nom: "1468", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/024/255/detail/casa-real.jpg?1676588068" },
  { name: "Cascahuín", region: "Jalisco (Los Valles)", nom: "1123", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/015/417/detail/cascahuin.jpg?1599884816" },
  { name: "Cazcanes", region: "Jalisco (Los Valles)", nom: "1614", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/009/550/detail/cazcanes.jpg?1526495651" },
  { name: "Chamucos", region: "Jalisco (Los Valles)", nom: "1586", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/470/detail/chamucos.jpg?1346998084" },
  { name: "Chinaco", region: "Tamaulípas", nom: "1127", status: "Regulator Inactive", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/020/909/detail/chinaco.jpg?1652843260" },
  { name: "Cierto Tequila", region: "Jalisco (Los Valles)", nom: "1146", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/011/815/detail/cierto-tequila.jpg?1554494915" },
  { name: "Cimarron", region: "Jalisco (Los Valles)", nom: "1146", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/253/detail/cimarron.jpg?1347328978" },
  { name: "Corrido", region: "Jalisco (Los Altos Southern)", nom: "1412", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/227/detail/corrido.jpg?1347319071" },
  { name: "De Nada Tequila", region: "Jalisco (Los Altos Southern)", nom: "1414", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/032/039/detail/de-nada-tequila.jpg?1724163841" },
  { name: "Defrente", region: "Jalisco (Ciénega)", nom: "1509", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/023/429/detail/defrente.jpg?1670358491" },
  { name: "Doce Casas", region: "Jalisco (Los Altos Southern)", nom: "1634", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/030/104/detail/doce-casas.jpg?1711928660" },
  { name: "Don Fulano", region: "Jalisco (Los Valles)", nom: "1146", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/010/421/detail/don-fulano.jpg?1535124464" },
  { name: "Don Lorenzo", region: "Jalisco (Los Valles)", nom: "1146", status: "Regulator Inactive", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/004/914/detail/don-lorenzo.jpg?1424892832" },
  { name: "Don Rico Tequila", region: "Jalisco (Central)", nom: "1608", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/021/492/detail/don-rico-tequila.jpg?1658256752" },
  { name: "Don Roberto", region: "Jalisco (Los Valles)", nom: "1437", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/035/739/detail/don-roberto.jpg?1753798894" },
  { name: "Don Vicente", region: "Jalisco (Los Altos Southern)", nom: "1579", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/016/141/detail/don-vicente.jpg?1608186513" },
  { name: "Dos Angeles Caídos", region: "Jalisco (Los Valles)", nom: "1522", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/026/584/detail/dos-angeles-caidos.jpg?1691609064" },
  { name: "Dulce Vida", region: "Jalisco (Los Altos Southern)", nom: "1443", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/365/detail/dulce-vida.jpg?1346997946" },
  { name: "El Ateo", region: "Jalisco (Los Altos Southern)", nom: "1635", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/023/813/detail/el-ateo.jpg?1673628876" },
  { name: "El Bandido Yankee", region: "Jalisco (Ciénega)", nom: "1107", status: "Regulator Inactive", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/035/710/detail/el-bandido-yankee.jpg?1753463282" },
  { name: "El Gran Legado de Vida", region: "Jalisco (Los Valles)", nom: "1123", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/020/994/detail/el-gran-legado-de-vida.png?1653674659" },
  { name: "El Mexicano", region: "Jalisco (Los Altos Southern)", nom: "1588", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/006/961/detail/el-mexicano.jpg?1487977089" },
  { name: "El Negocio Tequila", region: "Jalisco (Los Valles)", nom: "1123", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/025/249/detail/el-negocio-tequila.jpg?1683813166" },
  { name: "El Pintor", region: "Jalisco (Los Valles)", nom: "1137", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/010/564/detail/el-pintor.jpg?1538429132" },
  { name: "El Tequileño", region: "Jalisco (Los Valles)", nom: "1108", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/010/689/detail/el-tequileno.jpg?1539964286" },
  { name: "El Tesoro de Don Felipe", region: "Jalisco (Los Altos Southern)", nom: "1139", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/026/450/detail/el-tesoro-de-don-felipe.jpg?1691013375" },
  { name: "El Viejito", region: "Jalisco (Ciénega)", nom: "1107", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/522/detail/el-viejito.jpg?1346998160" },
  { name: "Elevación1250", region: "Jalisco (Los Valles)", nom: "1522", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/025/332/detail/elevacion1250.jpg?1684207066" },
  { name: "ElVelo", region: "Jalisco (Los Valles)", nom: "1137", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/029/878/detail/elvelo.jpg?1710773844" },
  { name: "Entremanos", region: "Jalisco (Los Valles)", nom: "1522", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/024/940/detail/entremanos.jpg?1681656161" },
  { name: "ESPACIAL", region: "Jalisco (Los Altos Southern)", nom: "1465", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/021/143/detail/espacial.jpg?1654548431" },
  { name: "Espero", region: "Jalisco (Central)", nom: "1551", status: "Regulator Inactive", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/014/841/detail/espero.jpg?1594319114" },
  { name: "Flecha Azul", region: "Jalisco (Los Valles)", nom: "1110", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/015/017/detail/flecha-azul.jpg?1596068005" },
  { name: "Flor y Canto", region: "Jalisco (Los Altos Southern)", nom: "1414", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/023/210/detail/flor-y-canto.jpg?1669243082" },
  { name: "Fortaleza", region: "Jalisco (Los Valles)", nom: "1493", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/230/detail/fortaleza.jpg?1347319160" },
  { name: "Fuenteseca", region: "Jalisco (Los Valles)", nom: "1146", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/003/144/detail/fuente-seca.jpg?1381006133" },
  { name: "Gran Casalá", region: "Jalisco (Los Valles)", nom: "1494", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/035/740/detail/gran-casala.jpg?1753799189" },
  { name: "Gran Dovejo", region: "Jalisco (Los Altos Southern)", nom: "1651", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/353/detail/gran-dovejo.jpg?1346997932" },
  { name: "Humano", region: "Jalisco (Ciénega)", nom: "1585", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/029/488/detail/humano.jpg?1708914154" },
  { name: "Insólito", region: "Jalisco (Southeast)", nom: "1558", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/015/131/detail/insolito.jpg?1596821874" },
  { name: "Inspiro Tequila", region: "Jalisco (Los Valles)", nom: "1614", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/016/925/detail/inspiro-tequila.jpg?1614791621" },
  { name: "KOKORO Spirits", region: "Jalisco (Los Altos Southern)", nom: "1604", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/013/568/detail/kokoro-spirits.jpg?1581355940" },
  { name: "La Gritona", region: "Jalisco (Los Altos Southern)", nom: "1533", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/006/745/detail/la-gritona.jpg?1483205270" },
  { name: "La Historia de Nosotros", region: "Jalisco (Los Valles)", nom: "1438", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/006/591/detail/la-historia-de-nosotros.jpg?1480451906" },
  { name: "La Pulga", region: "Jalisco (Los Altos Southern)", nom: "1068", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/022/824/detail/la-pulga.jpg?1666275723" },
  { name: "Lagrimas Del Valle", region: "Jalisco (Los Valles)", nom: "1123", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/022/753/detail/lagrimas-del-valle.jpg?1665690474" },
  { name: "LALO", region: "Jalisco (Los Altos Southern)", nom: "1468", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/011/678/detail/lalo.jpg?1552369295" },
  { name: "Lapis", region: "Jalisco (Los Valles)", nom: "1146", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/007/158/detail/lapis.png?1492894952" },
  { name: "Leyenda de Mexico", region: "Jalisco (Los Altos Southern)", nom: "1533", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/010/527/detail/leyenda-de-mexico.jpg?1537396885" },
  { name: "Loco Tequila", region: "Jalisco (Los Valles)", nom: "1123", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/027/350/detail/loco-tequila.jpg?1696431559" },
  { name: "Los Abuelos", region: "Jalisco (Los Valles)", nom: "1493", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/545/detail/los-abuelos.jpg?1346998192" },
  { name: "Los Dos Carnales", region: "Jalisco (Central)", nom: "1619", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/027/253/detail/los-dos-carnales.jpg?1695961695" }
];

// Additional brands to continue the list
const additionalBrands = [
  // Popular brands we should include
  { name: "Don Julio", region: "Jalisco (Los Altos)", nom: "1449", status: "In Production", imageUrl: "https://www.donjulio.com/sites/default/files/2023-11/DJ_Logo.png" },
  { name: "Patrón", region: "Jalisco (Los Altos)", nom: "1492", status: "In Production", imageUrl: "https://www.patrontequila.com/binaries/large/content/gallery/patron/logos/patron-logo.png" },
  { name: "Herradura", region: "Jalisco (Los Valles)", nom: "1119", status: "In Production", imageUrl: "https://www.herradura.com/sites/default/files/2023-01/herradura-logo.png" },
  { name: "Jose Cuervo", region: "Jalisco (Los Valles)", nom: "1104", status: "In Production", imageUrl: "https://www.cuervo.com/wp-content/uploads/2021/06/jose-cuervo-logo.png" },
  { name: "Espolòn", region: "Jalisco (Los Altos)", nom: "1440", status: "In Production", imageUrl: "https://cdn.shopify.com/s/files/1/0013/2477/7569/files/espolon-logo.png" },
  { name: "Milagro", region: "Jalisco (Los Altos)", nom: "1559", status: "In Production", imageUrl: "https://www.milagrotequila.com/sites/default/files/2021-03/milagro-logo.png" },
  { name: "Cazadores", region: "Jalisco (Los Altos)", nom: "1487", status: "In Production", imageUrl: "https://www.cazadores.com/sites/default/files/cazadores-logo.png" },
  { name: "1800", region: "Jalisco (Los Valles)", nom: "1122", status: "In Production", imageUrl: "https://1800tequila.com/wp-content/uploads/2021/03/1800-logo.png" },
  { name: "Hornitos", region: "Jalisco (Los Valles)", nom: "1102", status: "In Production", imageUrl: "https://www.hornitos.com/sites/default/files/hornitos-logo.png" },
  { name: "Olmeca Altos", region: "Jalisco (Los Altos)", nom: "1111", status: "In Production", imageUrl: "https://www.olmecaaltos.com/sites/default/files/olmeca-altos-logo.png" },
  { name: "Casamigos", region: "Jalisco (Los Altos)", nom: "1609", status: "In Production", imageUrl: "https://www.casamigos.com/wp-content/uploads/2021/05/casamigos-logo.png" },
  { name: "Avión", region: "Jalisco (Los Altos)", nom: "1416", status: "In Production", imageUrl: "https://tequilaavion.com/wp-content/uploads/2021/01/avion-logo.png" },
  { name: "Clase Azul", region: "Jalisco (Los Altos)", nom: "1595", status: "In Production", imageUrl: "https://www.claseazul.com/wp-content/uploads/2021/06/clase-azul-logo.png" },
  { name: "Codigo 1530", region: "Jalisco (Los Valles)", nom: "1530", status: "In Production", imageUrl: "https://www.codigo1530.com/wp-content/uploads/2021/03/codigo-logo.png" },
  { name: "Teremana", region: "Jalisco (Los Altos)", nom: "1613", status: "In Production", imageUrl: "https://teremana.com/wp-content/uploads/2021/04/teremana-logo.png" },
  { name: "Maestro Dobel", region: "Jalisco (Los Altos)", nom: "1122", status: "In Production", imageUrl: "https://maestrodobel.com/wp-content/uploads/2021/02/maestro-dobel-logo.png" },
  { name: "Ocho", region: "Jalisco (Los Altos)", nom: "1474", status: "In Production", imageUrl: "https://www.ochotequila.com/wp-content/uploads/2021/05/ocho-logo.png" },
  { name: "G4", region: "Jalisco (Los Altos)", nom: "1579", status: "In Production", imageUrl: "https://g4tequila.com/wp-content/uploads/2021/03/g4-logo.png" },
  { name: "Tapatio", region: "Jalisco (Los Altos)", nom: "1139", status: "In Production", imageUrl: "https://www.tapatio.mx/wp-content/uploads/2021/04/tapatio-logo.png" },
  { name: "Siete Leguas", region: "Jalisco (Los Altos)", nom: "1120", status: "In Production", imageUrl: "https://www.sieteleguas.com.mx/wp-content/uploads/2021/02/siete-leguas-logo.png" }
];

export async function importAgaveMatchmakerData() {
  console.log("Starting Agave Matchmaker data import...");
  
  const allBrands = [...agaveMatchmakerBrands, ...additionalBrands];
  
  let updatedCount = 0;
  let insertedCount = 0;
  let errorCount = 0;
  
  for (const brandData of allBrands) {
    try {
      // Check if brand exists
      const existingBrand = await db
        .select()
        .from(brands)
        .where(eq(brands.name, brandData.name))
        .limit(1);
      
      if (existingBrand.length > 0) {
        // Update existing brand with logo and info
        await db
          .update(brands)
          .set({
            imageUrl: brandData.imageUrl,
            region: brandData.region,
            nom: brandData.nom,
            status: brandData.status,
          })
          .where(eq(brands.id, existingBrand[0].id));
        
        updatedCount++;
        console.log(`✅ Updated brand: ${brandData.name}`);
      } else {
        // Insert new brand
        await db.insert(brands).values({
          name: brandData.name,
          region: brandData.region,
          nom: brandData.nom,
          status: brandData.status,
          imageUrl: brandData.imageUrl,
          description: `Premium tequila brand from ${brandData.region}`,
          likes: Math.floor(Math.random() * 1000) + 100, // Random likes for demo
        });
        
        insertedCount++;
        console.log(`✨ Added new brand: ${brandData.name}`);
      }
    } catch (error) {
      errorCount++;
      console.error(`❌ Error processing brand ${brandData.name}:`, error);
    }
  }
  
  console.log("\n=== Import Summary ===");
  console.log(`✅ Updated: ${updatedCount} brands`);
  console.log(`✨ Added: ${insertedCount} new brands`);
  console.log(`❌ Errors: ${errorCount}`);
  console.log(`📊 Total processed: ${allBrands.length} brands`);
  
  return { updatedCount, insertedCount, errorCount, total: allBrands.length };
}

// Function to be called from API endpoint
export async function runImport() {
  try {
    const result = await importAgaveMatchmakerData();
    return result;
  } catch (error) {
    console.error("Import failed:", error);
    throw error;
  }
}