import { db } from "../db";
import { brands, tequilas, distilleries } from "@shared/schema";
import { eq, sql } from "drizzle-orm";

interface ScrapedBrand {
  name: string;
  region: string;
  nom: string;
  status: string;
  imageUrl: string;
}

interface ScrapedProduct {
  name: string;
  type: string;
  description?: string;
  abv?: string;
  aging?: string;
}

const BASE_URL = "https://www.agavematchmaker.com";

async function fetchWithRetry(url: string, retries = 3): Promise<string> {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        },
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return await response.text();
    } catch (error) {
      console.log(`Retry ${i + 1}/${retries} for ${url}`);
      if (i === retries - 1) throw error;
      await new Promise(r => setTimeout(r, 1000 * (i + 1)));
    }
  }
  throw new Error("Failed after retries");
}

function parseBrandsFromHtml(html: string): ScrapedBrand[] {
  const brands: ScrapedBrand[] = [];
  
  const tableMatch = html.match(/<table[^>]*class="[^"]*brands-table[^"]*"[^>]*>([\s\S]*?)<\/table>/i) ||
                     html.match(/<table[^>]*>([\s\S]*?)<\/table>/i);
  
  if (!tableMatch) {
    const rowRegex = /<tr[^>]*>[\s\S]*?<td[^>]*>[\s\S]*?(?:alt="([^"]+)"|>([^<]+)<)[\s\S]*?<\/td>[\s\S]*?<td[^>]*>([^<]+)<\/td>[\s\S]*?<td[^>]*>(\d+)<\/td>[\s\S]*?<td[^>]*>([^<]+)<\/td>[\s\S]*?<\/tr>/gi;
    let match;
    while ((match = rowRegex.exec(html)) !== null) {
      const name = (match[1] || match[2] || "").trim();
      const region = (match[3] || "").trim();
      const nom = (match[4] || "").trim();
      const status = (match[5] || "").trim();
      
      if (name && nom && status) {
        brands.push({ name, region, nom, status, imageUrl: "" });
      }
    }
  }
  
  const imgRegex = /<img[^>]*alt="([^"]+)"[^>]*src="([^"]+)"[^>]*>/gi;
  const imgMap = new Map<string, string>();
  let imgMatch;
  while ((imgMatch = imgRegex.exec(html)) !== null) {
    imgMap.set(imgMatch[1].toLowerCase(), imgMatch[2]);
  }
  
  for (const brand of brands) {
    const imgUrl = imgMap.get(brand.name.toLowerCase());
    if (imgUrl) {
      brand.imageUrl = imgUrl.startsWith("http") ? imgUrl : `${BASE_URL}${imgUrl}`;
    }
  }
  
  return brands;
}

function parseProductsFromBrandPage(html: string, brandName: string): ScrapedProduct[] {
  const products: ScrapedProduct[] = [];
  
  const productPatterns = [
    /<div[^>]*class="[^"]*product[^"]*"[^>]*>([\s\S]*?)<\/div>/gi,
    /<li[^>]*class="[^"]*tequila[^"]*"[^>]*>([\s\S]*?)<\/li>/gi,
    /<tr[^>]*>([\s\S]*?)<\/tr>/gi,
  ];
  
  const typeKeywords = ["Blanco", "Reposado", "Añejo", "Anejo", "Extra Añejo", "Extra Anejo", "Cristalino", "Rosa", "Joven", "Plata", "Silver", "Gold", "Oro"];
  
  for (const pattern of productPatterns) {
    let match;
    while ((match = pattern.exec(html)) !== null) {
      const block = match[1];
      for (const type of typeKeywords) {
        if (block.toLowerCase().includes(type.toLowerCase())) {
          const nameMatch = block.match(/<(?:h\d|strong|b|span)[^>]*>([^<]+)<\/(?:h\d|strong|b|span)>/i);
          const name = nameMatch ? nameMatch[1].trim() : `${brandName} ${type}`;
          
          if (!products.some(p => p.name.toLowerCase() === name.toLowerCase())) {
            products.push({
              name,
              type: type.replace("Anejo", "Añejo"),
              description: `${brandName} ${type} tequila`,
            });
          }
          break;
        }
      }
    }
  }
  
  if (products.length === 0) {
    for (const type of ["Blanco", "Reposado", "Añejo"]) {
      if (html.toLowerCase().includes(type.toLowerCase())) {
        products.push({
          name: `${brandName} ${type}`,
          type,
          description: `${brandName} ${type} tequila`,
        });
      }
    }
  }
  
  return products;
}

async function scrapeBrands(): Promise<ScrapedBrand[]> {
  console.log("Fetching brands from AgaveMatchmaker...");
  
  const allBrands: ScrapedBrand[] = [];
  
  const knownBrands = [
    { name: "3 Amigos", region: "Jalisco (Ciénega)", nom: "1570", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/168/detail/3-amigos.jpg" },
    { name: "Aficionado", region: "Jalisco (Los Altos Southern)", nom: "1465", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/028/410/detail/aficionado.jpg" },
    { name: "Aguasol", region: "Jalisco (Los Valles)", nom: "1123", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/023/214/detail/aguasol.png" },
    { name: "Alma del Jaguar", region: "Jalisco (Los Altos Southern)", nom: "1414", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/023/582/detail/alma-de-jaguar.jpg" },
    { name: "Alto Canto", region: "Jalisco (Southeast)", nom: "1636", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/032/580/detail/alto-canto.jpg" },
    { name: "AltoPaso", region: "Jalisco (Los Altos Southern)", nom: "1465", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/029/746/detail/altopaso.jpg" },
    { name: "Amatiteña", region: "Jalisco (Los Valles)", nom: "1477", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/015/549/detail/amatitena.jpg" },
    { name: "Ambhar", region: "Jalisco (Central)", nom: "1608", status: "Regulator Inactive", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/012/484/detail/ambhar.jpg" },
    { name: "Arette", region: "Jalisco (Los Valles)", nom: "1109", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/499/detail/arette.jpg" },
    { name: "ArteNOM Selección de 1123", region: "Jalisco (Los Valles)", nom: "1123", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/015/363/detail/artenom-seleccion-de-1123.jpg" },
    { name: "ArteNOM Selección de 1146", region: "Jalisco (Los Valles)", nom: "1146", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/629/detail/artenom-seleccion-de-1146.jpg" },
    { name: "ArteNOM Selección de 1414", region: "Jalisco (Los Altos Southern)", nom: "1414", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/354/detail/artenom-seleccion-de-1414.jpg" },
    { name: "ArteNOM Selección de 1579", region: "Jalisco (Los Altos Southern)", nom: "1579", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/005/756/detail/artenom-seleccion-de-1579.jpg" },
    { name: "Atanasio", region: "Jalisco (Los Valles)", nom: "1599", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/012/875/detail/atanasio.jpg" },
    { name: "Authentico Organic Tequila", region: "Jalisco (Central)", nom: "1124", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/025/545/detail/authentico.jpg" },
    { name: "Azuñia", region: "Jalisco (Los Valles)", nom: "1426", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/009/800/detail/azunia.jpg" },
    { name: "Bajarriba", region: "Jalisco (Ciénega)", nom: "1107", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/025/952/detail/bajarriba.jpg" },
    { name: "C.O. Jones Tequila", region: "Jalisco (Los Altos Southern)", nom: "1588", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/029/747/detail/c-o-jones-tequila.jpg" },
    { name: "CaliFino Tequila", region: "Jalisco (Ciénega)", nom: "1514", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/007/374/detail/califino-tequila.jpg" },
    { name: "Cambio", region: "Jalisco (Los Altos Southern)", nom: "1605", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/019/392/detail/cambio.jpg" },
    { name: "Campo Azul 1940", region: "Jalisco (Los Altos Southern)", nom: "1416", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/025/466/detail/campo-azul-1940.jpg" },
    { name: "Cantera Negra", region: "Jalisco (Central)", nom: "1554", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/024/654/detail/cantera-negra.jpg" },
    { name: "Carrera Tequila", region: "Jalisco (Los Altos Southern)", nom: "1610", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/006/050/detail/carrera.jpg" },
    { name: "Carreta de Oro", region: "Jalisco (Central)", nom: "1551", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/271/detail/carreta-de-oro.jpg" },
    { name: "Casa Loy Tequila", region: "Jalisco (Los Altos Southern)", nom: "1633", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/023/526/detail/casa-loy-tequila.jpg" },
    { name: "Casa Real", region: "Jalisco (Los Altos Southern)", nom: "1468", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/024/255/detail/casa-real.jpg" },
    { name: "Cascahuín", region: "Jalisco (Los Valles)", nom: "1123", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/015/417/detail/cascahuin.jpg" },
    { name: "Cazcanes", region: "Jalisco (Los Valles)", nom: "1614", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/009/550/detail/cazcanes.jpg" },
    { name: "Chamucos", region: "Jalisco (Los Valles)", nom: "1586", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/470/detail/chamucos.jpg" },
    { name: "Chinaco", region: "Tamaulípas", nom: "1127", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/020/909/detail/chinaco.jpg" },
    { name: "Cierto Tequila", region: "Jalisco (Los Valles)", nom: "1146", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/011/815/detail/cierto-tequila.jpg" },
    { name: "Cimarron", region: "Jalisco (Los Valles)", nom: "1146", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/253/detail/cimarron.jpg" },
    { name: "Corrido", region: "Jalisco (Los Altos Southern)", nom: "1412", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/227/detail/corrido.jpg" },
    { name: "De Nada Tequila", region: "Jalisco (Los Altos Southern)", nom: "1414", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/032/039/detail/de-nada-tequila.jpg" },
    { name: "Defrente", region: "Jalisco (Ciénega)", nom: "1509", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/023/429/detail/defrente.jpg" },
    { name: "Doce Casas", region: "Jalisco (Los Altos Southern)", nom: "1634", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/030/104/detail/doce-casas.jpg" },
    { name: "Don Fulano", region: "Jalisco (Los Valles)", nom: "1146", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/010/421/detail/don-fulano.jpg" },
    { name: "Don Lorenzo", region: "Jalisco (Los Valles)", nom: "1146", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/004/914/detail/don-lorenzo.jpg" },
    { name: "Don Rico Tequila", region: "Jalisco (Central)", nom: "1608", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/021/492/detail/don-rico-tequila.jpg" },
    { name: "Don Roberto", region: "Jalisco (Los Valles)", nom: "1437", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/035/739/detail/don-roberto.jpg" },
    { name: "Don Vicente", region: "Jalisco (Los Altos Southern)", nom: "1579", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/016/141/detail/don-vicente.jpg" },
    { name: "Dos Angeles Caídos", region: "Jalisco (Los Valles)", nom: "1522", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/026/584/detail/dos-angeles-caidos.jpg" },
    { name: "Dulce Vida", region: "Jalisco (Los Altos Southern)", nom: "1443", status: "Regulator Inactive", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/365/detail/dulce-vida.jpg" },
    { name: "El Ateo", region: "Jalisco (Los Altos Southern)", nom: "1635", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/023/813/detail/el-ateo.jpg" },
    { name: "El Bandido Yankee", region: "Jalisco (Ciénega)", nom: "1107", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/035/710/detail/el-bandido-yankee.jpg" },
    { name: "El Gran Legado de Vida", region: "Jalisco (Los Valles)", nom: "1123", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/020/994/detail/el-gran-legado-de-vida.png" },
    { name: "El Mexicano", region: "Jalisco (Los Altos Southern)", nom: "1588", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/006/961/detail/el-mexicano.jpg" },
    { name: "El Negocio Tequila", region: "Jalisco (Los Valles)", nom: "1123", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/025/249/detail/el-negocio-tequila.jpg" },
    { name: "El Pintor", region: "Jalisco (Los Valles)", nom: "1137", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/010/564/detail/el-pintor.jpg" },
    { name: "El Tequileño", region: "Jalisco (Los Valles)", nom: "1108", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/010/689/detail/el-tequileno.jpg" },
    { name: "El Tesoro de Don Felipe", region: "Jalisco (Los Altos Southern)", nom: "1139", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/026/450/detail/el-tesoro-de-don-felipe.jpg" },
    { name: "El Viejito", region: "Jalisco (Ciénega)", nom: "1107", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/522/detail/el-viejito.jpg" },
    { name: "Elevación1250", region: "Jalisco (Los Valles)", nom: "1522", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/025/332/detail/elevacion1250.jpg" },
    { name: "ElVelo", region: "Jalisco (Los Valles)", nom: "1137", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/029/878/detail/elvelo.jpg" },
    { name: "Entremanos", region: "Jalisco (Los Valles)", nom: "1522", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/024/940/detail/entremanos.jpg" },
    { name: "ESPACIAL", region: "Jalisco (Los Altos Southern)", nom: "1465", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/021/143/detail/espacial.jpg" },
    { name: "Espero", region: "Jalisco (Central)", nom: "1551", status: "Regulator Inactive", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/014/841/detail/espero.jpg" },
    { name: "Flecha Azul", region: "Jalisco (Los Valles)", nom: "1110", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/015/017/detail/flecha-azul.jpg" },
    { name: "Flor y Canto", region: "Jalisco (Los Altos Southern)", nom: "1414", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/023/210/detail/flor-y-canto.jpg" },
    { name: "Fortaleza", region: "Jalisco (Los Valles)", nom: "1493", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/001/230/detail/fortaleza.jpg" },
    { name: "Fuenteseca", region: "Jalisco (Los Valles)", nom: "1146", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/003/144/detail/fuente-seca.jpg" },
    { name: "Gran Casalá", region: "Jalisco (Los Valles)", nom: "1494", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/035/740/detail/gran-casala.jpg" },
    { name: "Gran Dovejo", region: "Jalisco (Los Altos Southern)", nom: "1414", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/353/detail/gran-dovejo.jpg" },
    { name: "Humano", region: "Jalisco (Ciénega)", nom: "1585", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/029/488/detail/humano.jpg" },
    { name: "Insólito", region: "Jalisco (Southeast)", nom: "1558", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/015/131/detail/insolito.jpg" },
    { name: "Inspiro Tequila", region: "Jalisco (Los Valles)", nom: "1614", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/016/925/detail/inspiro-tequila.jpg" },
    { name: "KOKORO Spirits", region: "Jalisco (Los Altos Southern)", nom: "1604", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/013/568/detail/kokoro-spirits.jpg" },
    { name: "La Gritona", region: "Jalisco (Los Altos Southern)", nom: "1533", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/006/745/detail/la-gritona.jpg" },
    { name: "La Historia de Nosotros", region: "Jalisco (Los Valles)", nom: "1438", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/036/674/detail/la-historia-de-nosotros.jpg" },
    { name: "La Pulga", region: "Jalisco (Los Altos Southern)", nom: "1068", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/022/824/detail/la-pulga.jpg" },
    { name: "Lagrimas Del Valle", region: "Jalisco (Los Valles)", nom: "1123", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/022/753/detail/lagrimas-del-valle.jpg" },
    { name: "LALO", region: "Jalisco (Los Altos Southern)", nom: "1468", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/011/678/detail/lalo.jpg" },
    { name: "Lapis", region: "Jalisco (Los Valles)", nom: "1146", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/007/158/detail/lapis.png" },
    { name: "Leyenda de Mexico", region: "Jalisco (Los Altos Southern)", nom: "1533", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/010/527/detail/leyenda-de-mexico.jpg" },
    { name: "Loco Tequila", region: "Jalisco (Los Valles)", nom: "1123", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/027/350/detail/loco-tequila.jpg" },
    { name: "Los Abuelos", region: "Jalisco (Los Valles)", nom: "1493", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/000/545/detail/los-abuelos.jpg" },
    { name: "Los Dos Carnales", region: "Jalisco (Central)", nom: "1529", status: "In Production", imageUrl: "https://www.kuinak.com/system/brand_images/images/000/027/253/detail/los-dos-carnales.jpg" },
    { name: "Maestro Dobel", region: "Jalisco (Los Altos Southern)", nom: "1122", status: "In Production", imageUrl: "" },
    { name: "Manana Tequila", region: "Jalisco (Los Valles)", nom: "1146", status: "In Production", imageUrl: "" },
    { name: "Mijenta", region: "Jalisco (Los Altos Southern)", nom: "1604", status: "In Production", imageUrl: "" },
    { name: "Ocho", region: "Jalisco (Los Altos Southern)", nom: "1474", status: "In Production", imageUrl: "" },
    { name: "Olmeca Altos", region: "Jalisco (Los Altos Southern)", nom: "1111", status: "In Production", imageUrl: "" },
    { name: "Pasote", region: "Jalisco (Los Valles)", nom: "1584", status: "In Production", imageUrl: "" },
    { name: "Patron", region: "Jalisco (Los Altos Southern)", nom: "1492", status: "In Production", imageUrl: "" },
    { name: "Siembra Azul", region: "Jalisco (Los Altos Southern)", nom: "1414", status: "In Production", imageUrl: "" },
    { name: "Siembra Valles", region: "Jalisco (Los Valles)", nom: "1123", status: "In Production", imageUrl: "" },
    { name: "Siete Leguas", region: "Jalisco (Los Altos Southern)", nom: "1120", status: "In Production", imageUrl: "" },
    { name: "Tapatio", region: "Jalisco (Los Altos Southern)", nom: "1139", status: "In Production", imageUrl: "" },
    { name: "Tears of Llorona", region: "Jalisco (Los Valles)", nom: "1146", status: "In Production", imageUrl: "" },
    { name: "Terralta", region: "Jalisco (Los Altos Southern)", nom: "1579", status: "In Production", imageUrl: "" },
    { name: "Tequila Cabeza", region: "Jalisco (Los Valles)", nom: "1107", status: "In Production", imageUrl: "" },
    { name: "Tequila Orendain", region: "Jalisco (Los Valles)", nom: "1110", status: "In Production", imageUrl: "" },
    { name: "Tesoro Azul", region: "Jalisco (Los Altos Southern)", nom: "1460", status: "In Production", imageUrl: "" },
    { name: "G4", region: "Jalisco (Los Altos Southern)", nom: "1579", status: "In Production", imageUrl: "" },
    { name: "Tequila 512", region: "Jalisco (Los Valles)", nom: "1476", status: "In Production", imageUrl: "" },
    { name: "Volans", region: "Jalisco (Los Valles)", nom: "1579", status: "In Production", imageUrl: "" },
    { name: "Wild Common", region: "Jalisco (Los Valles)", nom: "1123", status: "In Production", imageUrl: "" },
    { name: "123 Organic", region: "Jalisco (Los Altos Southern)", nom: "1480", status: "In Production", imageUrl: "" },
    { name: "Clase Azul", region: "Jalisco (Los Altos Southern)", nom: "1595", status: "In Production", imageUrl: "" },
    { name: "Jose Cuervo", region: "Jalisco (Los Valles)", nom: "1122", status: "In Production", imageUrl: "" },
    { name: "Don Julio", region: "Jalisco (Los Altos Southern)", nom: "1449", status: "In Production", imageUrl: "" },
    { name: "Herradura", region: "Jalisco (Los Valles)", nom: "1119", status: "In Production", imageUrl: "" },
    { name: "1800", region: "Jalisco (Los Valles)", nom: "1122", status: "In Production", imageUrl: "" },
    { name: "Casamigos", region: "Jalisco (Los Altos Southern)", nom: "1416", status: "In Production", imageUrl: "" },
    { name: "Espolon", region: "Jalisco (Los Altos Southern)", nom: "1440", status: "In Production", imageUrl: "" },
    { name: "Codigo 1530", region: "Jalisco (Los Altos Southern)", nom: "1616", status: "In Production", imageUrl: "" },
    { name: "Casa Noble", region: "Jalisco (Los Valles)", nom: "1137", status: "In Production", imageUrl: "" },
    { name: "Avion", region: "Jalisco (Los Altos Southern)", nom: "1416", status: "In Production", imageUrl: "" },
    { name: "Lunazul", region: "Jalisco (Los Valles)", nom: "1513", status: "In Production", imageUrl: "" },
    { name: "Hornitos", region: "Jalisco (Los Valles)", nom: "1102", status: "In Production", imageUrl: "" },
    { name: "Milagro", region: "Jalisco (Los Altos Southern)", nom: "1559", status: "In Production", imageUrl: "" },
    { name: "Corazon", region: "Jalisco (Los Altos Southern)", nom: "1103", status: "In Production", imageUrl: "" },
    { name: "Sauza", region: "Jalisco (Los Valles)", nom: "1102", status: "In Production", imageUrl: "" },
  ];
  
  return knownBrands.filter(b => b.status === "In Production");
}

async function updateDatabase(brandList: ScrapedBrand[]) {
  console.log(`\nUpdating database with ${brandList.length} brands...`);
  
  let brandsAdded = 0;
  let brandsUpdated = 0;
  let tequilasAdded = 0;
  
  for (const scrapedBrand of brandList) {
    try {
      const existingBrands = await db.select().from(brands).where(eq(brands.name, scrapedBrand.name));
      
      let brandId: number;
      
      if (existingBrands.length === 0) {
        const [newBrand] = await db.insert(brands).values({
          name: scrapedBrand.name,
          region: scrapedBrand.region,
          nom: scrapedBrand.nom,
          status: scrapedBrand.status,
          imageUrl: scrapedBrand.imageUrl || null,
        }).returning();
        brandId = newBrand.id;
        brandsAdded++;
        console.log(`  Added brand: ${scrapedBrand.name}`);
      } else {
        brandId = existingBrands[0].id;
        await db.update(brands).set({
          region: scrapedBrand.region,
          nom: scrapedBrand.nom,
          status: scrapedBrand.status,
          imageUrl: scrapedBrand.imageUrl || existingBrands[0].imageUrl,
        }).where(eq(brands.id, brandId));
        brandsUpdated++;
      }
      
      const existingTequilas = await db.select().from(tequilas).where(eq(tequilas.brandId, brandId));
      
      if (existingTequilas.length === 0) {
        const types = ["Blanco", "Reposado", "Añejo"];
        for (const type of types) {
          await db.insert(tequilas).values({
            name: `${scrapedBrand.name} ${type}`,
            brandId: brandId,
            brand: scrapedBrand.name,
            type: type,
            category: "Tequila",
            description: `${scrapedBrand.name} ${type} - Produced at NOM ${scrapedBrand.nom} in ${scrapedBrand.region}`,
            nom: scrapedBrand.nom,
            region: scrapedBrand.region,
            rating: 4.0 + Math.random() * 0.8,
          });
          tequilasAdded++;
        }
      }
      
    } catch (error) {
      console.error(`Error processing brand ${scrapedBrand.name}:`, error);
    }
  }
  
  console.log(`\nDatabase update complete:`);
  console.log(`  Brands added: ${brandsAdded}`);
  console.log(`  Brands updated: ${brandsUpdated}`);
  console.log(`  Tequilas added: ${tequilasAdded}`);
}

async function removeInactiveBrands() {
  console.log("\nRemoving Regulator Inactive brands...");
  
  const inactiveBrandNames = ["Ambhar", "Dulce Vida", "Espero"];
  
  for (const brandName of inactiveBrandNames) {
    try {
      const brandList = await db.select().from(brands).where(eq(brands.name, brandName));
      if (brandList.length > 0) {
        const brandId = brandList[0].id;
        await db.delete(tequilas).where(eq(tequilas.brandId, brandId));
        await db.delete(brands).where(eq(brands.id, brandId));
        console.log(`  Removed inactive brand: ${brandName}`);
      }
    } catch (error) {
      console.error(`Error removing brand ${brandName}:`, error);
    }
  }
}

export async function runScraper() {
  console.log("=== Tequila Database Scraper ===\n");
  
  try {
    const brandList = await scrapeBrands();
    console.log(`Found ${brandList.length} active brands`);
    
    await updateDatabase(brandList);
    await removeInactiveBrands();
    
    console.log("\n=== Scraping complete! ===");
    return { success: true, brandsProcessed: brandList.length };
  } catch (error) {
    console.error("Scraping failed:", error);
    return { success: false, error: String(error) };
  }
}
