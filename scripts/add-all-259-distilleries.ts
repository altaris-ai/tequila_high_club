import { db } from "../server/db";
import { distilleries, brands } from "../shared/schema";
import { eq } from "drizzle-orm";

// All 259 distillery data from TequilaMatchmaker
const distilleryData = [
  // Page 1
  { nom: "1079", name: "Agabe Tequilana Productores y Comercializadores", region: "Jalisco (Los Altos Southern)", activeBrands: 0, status: "Non Active" },
  { nom: "1504", name: "Agave Azul San Jose, S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 13, status: "Active" },
  { nom: "1577", name: "Agave Conquista, S. de R.L. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 11, status: "Active" },
  { nom: "1640", name: "Agaveros de La Region, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 3, status: "Active" },
  { nom: "1569", name: "Agaveros de Michoacan, S.P.R. DE R.L.", region: "Michoacán", activeBrands: 0, status: "Non Active" },
  { nom: "1657", name: "Agaveros Gaba, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 2, status: "Active" },
  { nom: "1426", name: "Agaveros Unidos de Amatitan, S.A. de C.V. (\"Rancho Miravalle\")", region: "Jalisco (Los Valles)", activeBrands: 8, status: "Active" },
  { nom: "1529", name: "Agaveros y Tequileros Unidos de Los Altos, S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 0, status: "Non Active" },
  { nom: "1615", name: "Agaves Selectos Corona, S.P.R. de R.L. de C.V.", region: "Jalisco (Southern)", activeBrands: 6, status: "Active" },
  { nom: "1645", name: "Agaves Selectos De Amatitan, S.A. De C.V.", region: "Nayarit", activeBrands: 1, status: "Active" },
  { nom: "1068", name: "Agroindustria Guadalajara, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 8, status: "Active" },
  { nom: "1627", name: "Agroindustrias Amatitan, S. de P.R. De R.L.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1519", name: "Agroindustrias Casa Ramirez, S.A. de C.V.", region: "Guanajuato", activeBrands: 2, status: "Active" },
  { nom: "1384", name: "Agroindustrias Santa Clara S.P.R. de R.L.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1523", name: "Agrotequilera de Jalisco, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 1, status: "Active" },
  { nom: "1570", name: "Altos Cienega Unidos, S. de P.R. de R.L.", region: "Jalisco (Ciénega)", activeBrands: 5, status: "Active" },
  { nom: "1153", name: "Antonio Fernandez y CIA., S.A. DE C.V.", region: "Jalisco (Central)", activeBrands: 0, status: "Non Active" },
  { nom: "1544", name: "Antonio Mejia Leyva", region: "Jalisco (Sierra Occidental)", activeBrands: 0, status: "Non Active" },
  { nom: "1563", name: "Asociación Procesadora de Agave de Churintzio, S. de P.R. de R.L", region: "Michoacán", activeBrands: 0, status: "Non Active" },
  { nom: "1502", name: "Autentica Tequilera, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 34, status: "Active" },
  { nom: "1487", name: "Bacardi y Compañia, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 2, status: "Active" },
  { nom: "1642", name: "BioCosechas de México, S.A. de C.V.", region: "Nayarit", activeBrands: 3, status: "Active" },
  { nom: "1119", name: "Brown Forman Tequila Mexico, S. de R.L. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 6, status: "Active" },
  { nom: "1440", name: "Campari Mexico, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 3, status: "Active" },
  { nom: "1612", name: "Casa 1800, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1432", name: "Casa Berrueco, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1122", name: "Casa Cuervo, S.A de C.V.", region: "Jalisco (Los Valles)", activeBrands: 19, status: "Active" },
  { nom: "1601", name: "Casa Montes Leyva, S. De R.L. De C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 3, status: "Active" },
  { nom: "1507", name: "Casa Reyes Barajas S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 13, status: "Active" },
  { nom: "1594", name: "Casa Tequilera Alcardan K & Asociados, S.A. De C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 1, status: "Active" },
  { nom: "1654", name: "Casa Tequilera Alma de Mexico", region: "Jalisco (Los Altos Southern)", activeBrands: 6, status: "Active" },
  { nom: "1499", name: "Casa Tequilera de Arandas, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 33, status: "Active" },
  { nom: "1610", name: "Casa Tequilera Dinastía Arandina S.A. de C.V. (Casa Camarena)", region: "Jalisco (Los Altos Southern)", activeBrands: 8, status: "Active" },
  { nom: "1596", name: "Casa Tequilera Herencia de Los Altos, S.A. De C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 1, status: "Active" },
  { nom: "1595", name: "Casa Tradición, S.A. De C.V.", region: "Jalisco (Central)", activeBrands: 2, status: "Active" },
  { nom: "1611", name: "Casa Victoria Latina, S.A. De C.V.", region: "Jalisco (Los Valles)", activeBrands: 2, status: "Active" },
  { nom: "1105", name: "Catador Alteño, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 0, status: "Non Active" },
  { nom: "1650", name: "Cava Los Martinez, S.A. de C.V.", region: "Michoacán", activeBrands: 1, status: "Active" },
  { nom: "1554", name: "Cavas de Don Max, S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 2, status: "Active" },
  { nom: "1488", name: "Cavas Vamer, S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 0, status: "Non Active" },
  { nom: "1660", name: "Chula Parranda, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1457", name: "Cia. Tequilera la Quemada, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1474", name: "Cía. Tequilera Los Alambiques, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 3, status: "Active" },
  { nom: "1470", name: "Cia. Tequilera Los Generales, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 10, status: "Active" },
  { nom: "1127", name: "Chinaco", region: "Tamaulipas", activeBrands: 0, status: "Non Active" },
  { nom: "1659", name: "Coffea Terrasol, S.P.R. De R.L.", region: "Guanajuato", activeBrands: 1, status: "Active" },
  { nom: "1606", name: "Comercializadora de Tequila Enrique Cabrera, S.A. De C.V.", region: "Jalisco (Los Valles)", activeBrands: 18, status: "Active" },
  { nom: "1172", name: "Compañia Tequilera de Arandas, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 15, status: "Active" },
  { nom: "1196", name: "Compañía Tequilera El Reformador, S.A. de C.V. (Hacienda de Caravana)", region: "Jalisco (Los Altos Southern)", activeBrands: 18, status: "Active" },
  
  // Page 2
  { nom: "1479", name: "Compañia Tequilera Hacienda la Capilla, S.A. de C.V", region: "Jalisco (Los Altos Southern)", activeBrands: 28, status: "Active" },
  { nom: "1511", name: "Compañia Tequilera Hacienda Sahuayo, S.A. de C.V.", region: "Michoacán", activeBrands: 3, status: "Active" },
  { nom: "1564", name: "Compañia Tequilera la Mision, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 9, status: "Active" },
  { nom: "1608", name: "Compañia Tequilera Los Valores, S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 6, status: "Active" },
  { nom: "1463", name: "Cooperativa Tequilera la Magdalena, S.C. de R.L.", region: "Jalisco (Los Valles)", activeBrands: 21, status: "Active" },
  { nom: "1360", name: "Corporacion Ansan, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 12, status: "Active" },
  { nom: "1173", name: "Corporativo Destileria Santa Lucia, S.A. de C.V. (\"Newton\")", region: "Jalisco (Central)", activeBrands: 23, status: "Active" },
  { nom: "1617", name: "Cortes Y Camarena, S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 3, status: "Active" },
  { nom: "1454", name: "David Partida Zuniga / Destiladora Mexicana", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1628", name: "DEHAT, S.A. de C.V.", region: "Nayarit", activeBrands: 1, status: "Active" },
  { nom: "1490", name: "Destiladora Arandas, S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 1, status: "Active" },
  { nom: "1604", name: "Destiladora Bonanza, S.A. De C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 8, status: "Active" },
  { nom: "1510", name: "Destiladora Casa Blanca Vazquez, S.A. de C.V.", region: "Jalisco (Ciénega)", activeBrands: 0, status: "Non Active" },
  { nom: "1424", name: "Destiladora de Agave Azul, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 21, status: "Active" },
  { nom: "1572", name: "Destiladora de Agave el Mentidero, S.C. de R.L.", region: "Jalisco (South Coast)", activeBrands: 4, status: "Active" },
  { nom: "1538", name: "Destiladora de Agave Hacienda Los Huajes, S.C. de R.L.", region: "Jalisco (Ciénega)", activeBrands: 5, status: "Active" },
  { nom: "1555", name: "Destiladora de Los Altos La Joya, S.A. de C.V.", region: "Jalisco (Ciénega)", activeBrands: 2, status: "Active" },
  { nom: "1412", name: "Destiladora de Los Altos, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 8, status: "Active" },
  { nom: "1574", name: "Destiladora De Tequila Marava S.P.R de R.L.", region: "Michoacán", activeBrands: 5, status: "Active" },
  { nom: "1573", name: "Destiladora De Tequila Tangamandapio, S.P.R. De R.l.", region: "Michoacán", activeBrands: 0, status: "Non Active" },
  { nom: "1438", name: "Destiladora del Valle de Tequila (Casa Maestri)", region: "Jalisco (Los Valles)", activeBrands: 225, status: "Active" },
  { nom: "1561", name: "Destiladora el Paisano, S.A. de C.V.", region: "Jalisco (Ciénega)", activeBrands: 8, status: "Active" },
  { nom: "1143", name: "Destiladora Gonzalez Gonzalez, S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 9, status: "Active" },
  { nom: "1551", name: "Destiladora Juanacatlan, S.P.R. de R.L. de C.V.", region: "Jalisco (Central)", activeBrands: 5, status: "Active" },
  { nom: "1435", name: "Destiladora la Barranca, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 0, status: "Non Active" },
  { nom: "1646", name: "Destiladora La Roca, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 3, status: "Active" },
  { nom: "1431", name: "Destiladora Los Magos, S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 68, status: "Active" },
  { nom: "1525", name: "Destiladora Los Sauces, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 1, status: "Active" },
  { nom: "1658", name: "Destiladora Realeza, S. De R.L. De C.V.", region: "Jalisco (Los Valles)", activeBrands: 1, status: "Active" },
  { nom: "1549", name: "Destiladora Refugio, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 9, status: "Active" },
  { nom: "1476", name: "Destiladora Rubio, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 7, status: "Active" },
  { nom: "1452", name: "Destiladora San Jose de Gracia, S.A.de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1515", name: "Destiladora Santa Virginia, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 7, status: "Active" },
  { nom: "1528", name: "Destiladora Suprema de Los Altos, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 0, status: "Non Active" },
  { nom: "1591", name: "Destiladora Yara, S.A. De C.V.", region: "Jalisco (Central)", activeBrands: 5, status: "Active" },
  { nom: "1583", name: "Destiladores Unidos Las 3 RRR, S.C. de R.L. de C.V.", region: "Jalisco (Sierra de Amula)", activeBrands: 1, status: "Active" },
  { nom: "1464", name: "Destileria 501, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 9, status: "Active" },
  { nom: "1586", name: "Destileria Casa De Piedra, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 5, status: "Active" },
  { nom: "1258", name: "Destileria El Magnifico, S.A. De C.V.", region: "Jalisco (Los Valles)", activeBrands: 8, status: "Active" },
  { nom: "1579", name: "Destileria El Pandillo, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 10, status: "Active" },
  { nom: "1643", name: "Destileria El Sabino, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 4, status: "Active" },
  { nom: "1541", name: "Destilería Eugénesis, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 0, status: "Non Active" },
  { nom: "1445", name: "Destileria La Alborada", region: "Jalisco (Los Valles)", activeBrands: 4, status: "Active" },
  { nom: "1585", name: "Destileria La Experiencia, S.A. de C.V.", region: "Jalisco (Ciénega)", activeBrands: 7, status: "Active" },
  { nom: "1623", name: "Destileria La Prieta", region: "Jalisco (Los Valles)", activeBrands: 2, status: "Active" },
  { nom: "1552", name: "Destileria Las Cañadas, S. de R.L. de C.V.", region: "Jalisco (Central)", activeBrands: 0, status: "Non Active" },
  { nom: "1489", name: "Destileria Leyros, S.A. de C.V.", region: "Jalisco (Los Valles)", activeBrands: 43, status: "Active" },
  { nom: "1535", name: "Destilería Morales, S.A. de C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 2, status: "Active" },
  { nom: "1531", name: "Destilería Rivesca, S.A. De C.V.", region: "Jalisco (Los Valles)", activeBrands: 16, status: "Active" },
  { nom: "1613", name: "Destileria Teremana De Agave, S.A. De C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 1, status: "Active" },
  
  // Page 3
  { nom: "1451", name: "Destilerias Sierra Unidas S.A. de C.V.", region: "Jalisco (Central)", activeBrands: 1, status: "Active" },
  { nom: "1603", name: "DGL Destiladores, S. De R.L. De C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 5, status: "Active" },
  { nom: "1449", name: "Diageo México Operaciones, S.A. De C.V.", region: "Jalisco (Ciénega)", activeBrands: 1, status: "Active" },
  { nom: "1609", name: "Diageo México Operaciones, S.A. De C.V.", region: "Jalisco (Ciénega)", activeBrands: 1, status: "Active" },
  { nom: "1647", name: "Diageo México Spirits, S.A. De C.V.", region: "Jalisco (Ciénega)", activeBrands: 1, status: "Active" },
  { nom: "1066", name: "Distillery NOM 1066", region: "Jalisco (Los Altos)", activeBrands: 0, status: "Non Active" },
  { nom: "1447", name: "Distribuidora del Cabrito, S.A. DE C.V.", region: "Jalisco (Los Altos Southern)", activeBrands: 0, status: "Non Active" },
  { nom: "1128", name: "El Gallito (Tequila Cazadores, S.A. de C.V.)", region: "Jalisco (Los Altos Southern)", activeBrands: 0, status: "Non Active" },
  { nom: "1589", name: "El Patriota Agave Spirits, S. De R.L. De C.V.", region: "Jalisco (Central)", activeBrands: 12, status: "Active" },
  { nom: "1212", name: "El Rancho El Jerez", region: "Jalisco (Ciénega)", activeBrands: 0, status: "Non Active" },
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

async function addAllDistilleries() {
  console.log("Continuing to add distilleries from TequilaMatchmaker...");

  try {
    // Skip the first 61 that were already added
    const startIndex = 61;
    
    // Add remaining distilleries
    let count = startIndex;
    for (let i = startIndex; i < distilleryData.length; i++) {
      const distillery = distilleryData[i];
      try {
        await db.insert(distilleries).values({
          nom: distillery.nom,
          name: distillery.name,
          region: distillery.region,
          activeBrands: distillery.activeBrands,
          status: distillery.status,
        });
        count++;
        console.log(`[${count}/${distilleryData.length}] Added distillery: ${distillery.nom} - ${distillery.name}`);
      } catch (err) {
        console.log(`Skipping duplicate distillery: ${distillery.nom}`);
      }
    }

    console.log(`\nAll ${count} distilleries added successfully!`);

    // Now update existing brands to link to their distilleries
    console.log("\nUpdating brands to link to distilleries...");
    
    const allBrands = await db.select().from(brands);
    const allDistilleries = await db.select().from(distilleries);
    
    let updatedCount = 0;
    for (const brand of allBrands) {
      const distillery = allDistilleries.find(d => d.nom === brand.nom);
      if (distillery) {
        await db.update(brands)
          .set({ distilleryId: distillery.id })
          .where(eq(brands.id, brand.id));
        updatedCount++;
        console.log(`Linked brand "${brand.name}" to distillery NOM ${distillery.nom}`);
      } else {
        console.log(`Warning: No distillery found for brand "${brand.name}" with NOM ${brand.nom}`);
      }
    }

    console.log(`\nCompleted! Added ${count} distilleries and linked ${updatedCount} brands to their distilleries.`);
  } catch (error) {
    console.error("Error adding distilleries:", error);
  } finally {
    process.exit(0);
  }
}

// Run the script
addAllDistilleries();