import { db } from "../server/db";
import { distilleries, brands } from "../shared/schema";
import { eq } from "drizzle-orm";

// Remaining distilleries (from 128 onwards)
const remainingDistilleries = [
  // Page 3 continued
  { nom: "1524", name: "Elaboracion de Bebidas Destiladas de Agave, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 4, status: "Active" },
  { nom: "1141", name: "Elaboradora y Procesado de Agaves y sus Derivados", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1441", name: "Empresa Ecologica en Tequilas S.A. de C.V.", region: "Jalisco (Sierra Occidental)", activeBrands: 0, status: "Non Active" },
  { nom: "1503", name: "Empresa Ejidal Tequilera de Amatitan, S.P.R. de R.L. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1121", name: "Empressa Ejidal Tequjilera Amatitán, S.A.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1592", name: "Envasadora De Productos Lideres, S.A. De C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 9, status: "Active" },
  { nom: "1333", name: "Fabrica de Aguardientes de Agave la Mexicana, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 4, status: "Active" },
  { nom: "1508", name: "Fabrica de Tequila Don Nacho, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 2, status: "Active" },
  { nom: "1465", name: "Fabrica de Tequila el Eden, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 19, status: "Active" },
  { nom: "1455", name: "Fabrica de Tequila el Nacimiento, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 8, status: "Active" },
  { nom: "1482", name: "Fabrica de Tequila Tlaquepaque, S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 0, status: "Non Active" },
  { nom: "1472", name: "Fabrica de Tequilas Finos, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 11, status: "Active" },
  { nom: "1599", name: "Familia Landeros S.C. de R.L. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 3, status: "Active" },
  { nom: "1414", name: "Feliciano Vivanco y Asociados, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 41, status: "Active" },
  { nom: "1581", name: "FTPSA, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 7, status: "Active" },
  { nom: "1637", name: "Fusion Agroindustrial, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 5, status: "Active" },
  { nom: "1653", name: "Gildardo Partida Hermosillo", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1512", name: "Grupo Familiar Don Crispin, S.A. de C.V.", region: "Jalisco (North Coast)", activeBrands: 0, status: "Non Active" },
  { nom: "1655", name: "Grupo IKAM, S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 3, status: "Active" },
  { nom: "1443", name: "Grupo Industrial Tequilero de Los Altos de Jalisco, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 8, status: "Active" },
  { nom: "1471", name: "Grupo Internacional de Exportacion, S.A de C.V.", region: "Jalisco (Central)", activeBrands: 3, status: "Active" },
  { nom: "1639", name: "Grupo Peña Blanca De Los Altos, S. De R.L. De C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 3, status: "Active" },
  { nom: "1607", name: "Grupo Solave, SA de CV", region: "Jalisco (Los Valles)", activeBrands: 8, status: "Active" },
  { nom: "1548", name: "Grupo Tequilero de Los Altos, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 15, status: "Active" },
  { nom: "1468", name: "Grupo Tequilero Mexico, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 14, status: "Active" },
  { nom: "1578", name: "Grupo Tequilero Weber, S.A.P.I de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1545", name: "Hacienda Capellania, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 18, status: "Active" },
  { nom: "1621", name: "Hacienda Casa Macías, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 7, status: "Active" },
  { nom: "1522", name: "Hacienda de Oro, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 36, status: "Active" },
  { nom: "1580", name: "Hacienda El Olvido, S.A. De C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 7, status: "Active" },
  { nom: "1648", name: "Herencia De Agaves, S.A. De C.V.", region: "Jalisco (Los Valles)", activeBrands: 2, status: "Active" },
  { nom: "1539", name: "Herlindo Luna García", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1598", name: "IBEV Casa Tequilera, S.A. De C.V.", region: "Jalisco (Los Valles)", activeBrands: 15, status: "Active" },
  { nom: "1467", name: "Impulsora Rombo, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 8, status: "Active" },
  { nom: "1644", name: "Industria De Bebidas Espirituosas, S.A. De C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1420", name: "Industrializadora de Agave San Isidro, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 0, status: "Non Active" },
  { nom: "1661", name: "Industrializadora De Fructanos Tierra Blanca, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 0, status: "Non Active" },
  { nom: "1417", name: "Industrializadora Integral del Agave, S.A.P.I. de C.V.", region: "Jalisco (Central)", activeBrands: 16, status: "Active" },
  { nom: "1462", name: "Inmobiliaria Mast, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1547", name: "Integradora San Agustin, S.A. de C.V.", region: "Jalisco (Ciénega)", activeBrands: 18, status: "Active" },
  
  // Page 4
  { nom: "1605", name: "Inulina y Miel de Agave, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 14, status: "Active" },
  { nom: "1618", name: "Jarabes Y Destilados De Jalisco, S.A. De C.V.", region: "Jalisco (Central)", activeBrands: 2, status: "Active" },
  { nom: "1600", name: "Joaquin Robles Robles", region: "Jalisco (Los Valles)", activeBrands: 1, status: "Active" },
  { nom: "1108", name: "Jorge Salles Cuervo y Sucesores, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 1, status: "Active" },
  { nom: "1104", name: "Jose Cuervo - \"Los Camichines\" Distillery", region: "Jalisco (Central)", activeBrands: 0, status: "Non Active" },
  { nom: "1651", name: "JP&VC Spirit Co, S.A. De C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 5, status: "Active" },
  { nom: "1520", name: "Juan Angel Rivera Partida", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1137", name: "La Cofradia, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 59, status: "Active" },
  { nom: "1142", name: "La Madrileña, S.A. de C.V.", region: "Jalisco (Ciénega)", activeBrands: 8, status: "Active" },
  { nom: "1543", name: "Lucio Rivera de Aro", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1450", name: "Marco Antonio Jauregui Huerta", region: "Jalisco (Los Valles)", activeBrands: 6, status: "Active" },
  { nom: "1630", name: "Materia Prima Spirits, S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 4, status: "Active" },
  { nom: "1602", name: "Max World Trading, S.A. de S.V.", region: "Jalisco (Ciénega)", activeBrands: 0, status: "Non Active" },
  { nom: "1419", name: "Metlalli, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 7, status: "Active" },
  { nom: "1622", name: "Mujeres Amigas Del Tequila, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 7, status: "Active" },
  { nom: "0", name: "No Number Listed", region: "Jalisco (Central)", activeBrands: 0, status: "Non Active" },
  { nom: "1415", name: "NOM 1415", region: "Jalisco (Central)", activeBrands: 0, status: "Non Active" },
  { nom: "1492", name: "Patrón Spirits Mexico, S.A. de C.V.", region: "Jalisco (Ciénega)", activeBrands: 1, status: "Active" },
  { nom: "1111", name: "Pernod Ricard Mexico, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 4, status: "Active" },
  { nom: "1635", name: "Plantaciones Tequilana, S.P.R. de R.L. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 1, status: "Active" },
  { nom: "1558", name: "Premium de Jalisco, S.A. de C.V.", region: "Jalisco (Southeast)", activeBrands: 6, status: "Active" },
  { nom: "1506", name: "Premium Tequilas, S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 0, status: "Non Active" },
  { nom: "1434", name: "Procesadora de Agave Penjamo, S.A. de C.V.", region: "Guanajuato", activeBrands: 2, status: "Active" },
  { nom: "1514", name: "Productores de Agave y Derivados de Degollado, S.P.R. de R.L.", region: "Jalisco (Ciénega)", activeBrands: 7, status: "Active" },
  { nom: "1505", name: "Productores de Tequila de Arandas (Casa Goytia)", region: "Jalisco (Los Altos Southern)", activeBrands: 0, status: "Non Active" },
  { nom: "1619", name: "Productos de Jalisco, S. de R.L. de C.V.", region: "Jalisco (Central)", activeBrands: 9, status: "Active" },
  { nom: "1416", name: "Productos Finos de Agave, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 21, status: "Active" },
  { nom: "1526", name: "Productos Regionales de Atotonilco, S.A. de C.V.", region: "Jalisco (Ciénega)", activeBrands: 0, status: "Non Active" },
  { nom: "1566", name: "Productos Selectos de Agave, S.P.R. de R.L. de C.V.", region: "Michoacán", activeBrands: 2, status: "Active" },
  { nom: "1641", name: "Productos Unicos de Agave, S.P.R. de R.L.", region: "Jalisco (Los Valles)", activeBrands: 4, status: "Active" },
  { nom: "1576", name: "Promotora Agro Industrial Milenium, S.A. De C.V.", region: "Guanajuato", activeBrands: 0, status: "Non Active" },
  { nom: "1439", name: "Proveedora y Procesadora de Agave Tres Hermanos, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 50, status: "Active" },
  { nom: "1620", name: "Rancho Convivencia Tequilera", region: "Jalisco (Los Valles)", activeBrands: 1, status: "Active" },
  { nom: "1430", name: "Ruth Ledesma Macias", region: "Jalisco (Central)", activeBrands: 0, status: "Non Active" },
  { nom: "1593", name: "Socios Agaveros De Huanimaro, S.P.R. De R.L. De C.V.", region: "Guanajuato", activeBrands: 2, status: "Active" },
  { nom: "1114", name: "TCC de Amatitan, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1527", name: "Tecnoagave, S.A. de C.V.", region: "Michoacán", activeBrands: 0, status: "Non Active" },
  { nom: "1556", name: "Tequila 3 Reales de Jalisco, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1109", name: "Tequila Arette de Jalisco, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 5, status: "Active" },
  { nom: "1436", name: "Tequila Artesanal de Los Altos de Jalisco, S.A. de C.V.", region: "Jalisco (Ciénega)", activeBrands: 5, status: "Active" },
  { nom: "1518", name: "Tequila Casa de Los Gonzalez, S.A. de C.V.", region: "Jalisco (Ciénega)", activeBrands: 17, status: "Active" },
  { nom: "1123", name: "Tequila Cascahuin, S.A.", region: "Jalisco (Los Valles)", activeBrands: 18, status: "Active" },
  { nom: "1140", name: "Tequila Centinela, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 5, status: "Active" },
  { nom: "1656", name: "Tequila Cuadra S. de R.L. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 0, status: "Non Active" },
  { nom: "1484", name: "Tequila de Don Jesus, S.A. de C.V", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1540", name: "Tequila Doña Engracia, S.A. de C.V.", region: "Jalisco (North Coast)", activeBrands: 0, status: "Non Active" },
  { nom: "1423", name: "Tequila D'Reyes S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1636", name: "Tequila El Rocio, S.A. de C.V.", region: "Jalisco (Southeast)", activeBrands: 1, status: "Active" },
  { nom: "1584", name: "Tequila El Tepozan, S.A. De C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 8, status: "Active" },
  { nom: "1107", name: "Tequila el Viejito, S.A. de C.V.", region: "Jalisco (Ciénega)", activeBrands: 17, status: "Active" },
  
  // Page 5
  { nom: "1509", name: "Tequila Embajador, S.A. de C.V.", region: "Jalisco (Ciénega)", activeBrands: 6, status: "Active" },
  { nom: "1113", name: "Tequila Eucario González, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1517", name: "Tequila Galindo, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 16, status: "Active" },
  { nom: "1483", name: "Tequila Jornalero, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1115", name: "Tequila la Parreñita, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1480", name: "Tequila Las Americas, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 41, status: "Active" },
  { nom: "1493", name: "Tequila Los Abuelos, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 2, status: "Active" },
  { nom: "1110", name: "Tequila Orendain de Jalisco, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 16, status: "Active" },
  { nom: "1433", name: "Tequila Quiote, S.A. de C.V.", region: "Jalisco (Ciénega)", activeBrands: 6, status: "Active" },
  { nom: "1567", name: "Tequila Rubio, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 11, status: "Active" },
  { nom: "1103", name: "Tequila San Matias de Jalisco, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 9, status: "Active" },
  { nom: "1112", name: "Tequila Santa Fe, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1102", name: "Tequila Sauza, S. de R.L. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 5, status: "Active" },
  { nom: "1459", name: "Tequila Selecto de Amatitan, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 76, status: "Active" },
  { nom: "1298", name: "Tequila Sierra Brava, S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 0, status: "Non Active" },
  { nom: "1120", name: "Tequila Siete Leguas, S.A. de C.V.", region: "Jalisco (Ciénega)", activeBrands: 1, status: "Active" },
  { nom: "1456", name: "Tequila Supremo, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 0, status: "Non Active" },
  { nom: "1139", name: "Tequila Tapatio, S.A. de C.V. (La Alteña)", region: "Jalisco (Los Altos Southern)", activeBrands: 4, status: "Active" },
  { nom: "1118", name: "Tequila Tres Magueyes S.A. de C.V.", region: "Jalisco (Ciénega)", activeBrands: 0, status: "Non Active" },
  { nom: "1466", name: "Tequila Tres Mujeres, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 22, status: "Active" },
  { nom: "1571", name: "Tequila Zapotlán del Rey, S.A. de C.V.", region: "Jalisco (Ciénega)", activeBrands: 0, status: "Non Active" },
  { nom: "1652", name: "Tequilas De Autor, S.P.R. De R.L. De C.V.", region: "Jalisco (Southern)", activeBrands: 2, status: "Active" },
  { nom: "1124", name: "Tequilas del Señor, S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 20, status: "Active" },
  { nom: "1588", name: "Tequilas El Mexicano, S.A. De C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 13, status: "Active" },
  { nom: "1536", name: "Tequilas Garcia, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 0, status: "Non Active" },
  { nom: "1560", name: "Tequilas Gonzalez Lara, S.A. de C.V. (Casa Marengo)", region: "Jalisco (Los Valles)", activeBrands: 16, status: "Active" },
  { nom: "1146", name: "Tequileña, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 11, status: "Active" },
  { nom: "1587", name: "Tequilera 8 Mesas, S.A. De C.V.", region: "Tamaulipas", activeBrands: 0, status: "Non Active" },
  { nom: "1629", name: "Tequilera BSC, S.A.P.I. de C.V.", region: "Jalisco (Central)", activeBrands: 1, status: "Active" },
  { nom: "1575", name: "Tequilera Casa Real Gusto, S.A. de C.V.", region: "Jalisco (Southern)", activeBrands: 0, status: "Non Active" },
  { nom: "1368", name: "Tequilera Corralejo, S.A. de C.V.", region: "Guanajuato", activeBrands: 4, status: "Active" },
  { nom: "1473", name: "Tequilera de la Barranca de Amatitan, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 7, status: "Active" },
  { nom: "1633", name: "Tequilera De Los Altos Casa Loy, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 8, status: "Active" },
  { nom: "1442", name: "Tequilera del Salto, S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 0, status: "Non Active" },
  { nom: "1437", name: "Tequilera Don Roberto, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 23, status: "Active" },
  { nom: "1501", name: "Tequilera el Triangulo, S.A. de C.V.", region: "Jalisco (Southern)", activeBrands: 7, status: "Active" },
  { nom: "1568", name: "Tequilera Fonseca, S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 0, status: "Non Active" },
  { nom: "1532", name: "Tequilera Gonzalez, S.A.", region: "Jalisco (Southern)", activeBrands: 0, status: "Non Active" },
  { nom: "1127", name: "Tequilera la Gonzaleña, S.A. de C.V.", region: "Tamaulipas", activeBrands: 1, status: "Active" },
  { nom: "1590", name: "Tequilera La Herencia, S. De R.L. De C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 5, status: "Active" },
  { nom: "1537", name: "Tequilera la Lupita, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1494", name: "Tequilera la Noria, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 7, status: "Active" },
  { nom: "1498", name: "Tequilera la Perla, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1458", name: "Tequilera la Primavera, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 1, status: "Active" },
  { nom: "1500", name: "Tequilera Las Juntas, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 7, status: "Active" },
  { nom: "1559", name: "Tequilera Milagro, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 2, status: "Active" },
  { nom: "1477", name: "Tequilera Puerta de Hierro (Leticia Hermosillo Ravelero)", region: "Jalisco (Los Valles)", activeBrands: 30, status: "Active" },
  { nom: "1631", name: "Tequilera Punto Azul, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 5, status: "Active" },
  { nom: "1626", name: "Tequilera Rios, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 10, status: "Active" },
  { nom: "1235", name: "Tequilera Rustica de Arandas, S.A. DE C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 0, status: "Non Active" },
  
  // Page 6
  { nom: "1624", name: "Tequilera Santa Teresa, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 17, status: "Active" },
  { nom: "1530", name: "Tequilera Simbolo, S.A. de C.V.", region: "Jalisco (Ciénega)", activeBrands: 1, status: "Active" },
  { nom: "1614", name: "Tequilera Tap, S. De R.L. De C.V.", region: "Jalisco (Los Valles)", activeBrands: 7, status: "Active" },
  { nom: "1632", name: "Tequilera Tateposco, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 12, status: "Active" },
  { nom: "1634", name: "Tequileria Trujillo, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 7, status: "Active" },
  { nom: "1513", name: "Tierra de Agaves, S. de R.L. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 2, status: "Active" },
  { nom: "1616", name: "Varo Destileria, S. De R.L. De C.V.", region: "Jalisco (Los Valles)", activeBrands: 1, status: "Active" },
  { nom: "1625", name: "Vinicola Jaliciense, S. de R.L. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 5, status: "Active" },
  { nom: "1533", name: "Vinos y Licores Azteca, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 8, status: "Active" },
];

async function addRemainingDistilleries() {
  console.log(`Adding remaining ${remainingDistilleries.length} distilleries...`);
  
  try {
    // Insert all distilleries in a single transaction for efficiency
    await db.transaction(async (tx) => {
      for (const distillery of remainingDistilleries) {
        try {
          await tx.insert(distilleries).values({
            nom: distillery.nom,
            name: distillery.name,
            region: distillery.region,
            activeBrands: distillery.activeBrands,
            status: distillery.status,
          });
          console.log(`Added: ${distillery.nom} - ${distillery.name}`);
        } catch (err) {
          console.log(`Skipping duplicate: ${distillery.nom}`);
        }
      }
    });
    
    const total = await db.select().from(distilleries);
    console.log(`\nTotal distilleries in database: ${total.length}`);
    
    // Update brands to link to distilleries
    console.log("\nLinking brands to distilleries...");
    const allBrands = await db.select().from(brands);
    const allDistilleries = await db.select().from(distilleries);
    
    let linked = 0;
    for (const brand of allBrands) {
      const distillery = allDistilleries.find(d => d.nom === brand.nom);
      if (distillery && !brand.distilleryId) {
        await db.update(brands)
          .set({ distilleryId: distillery.id })
          .where(eq(brands.id, brand.id));
        linked++;
      }
    }
    
    console.log(`\nLinked ${linked} brands to their distilleries`);
    console.log("Done!");
    
  } catch (error) {
    console.error("Error:", error);
  } finally {
    process.exit(0);
  }
}

// Run the script
addRemainingDistilleries();