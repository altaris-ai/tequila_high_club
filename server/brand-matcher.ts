/**
 * World-class brand matching system for tequila bottle scanning
 * Uses fuzzy matching, aliases, and common misspellings
 */

import { storage } from './storage';

// Common brand aliases and misspellings
const BRAND_ALIASES: Record<string, string[]> = {
  'Patrón': ['Patron', 'PATRON', 'Patrón', 'PATRÓN', 'El Patron'],
  'Don Julio': ['Donjulio', 'DONJULIO', 'Don julio', 'DON JULIO', 'D. Julio'],
  'Código 1530': ['Codigo 1530', 'CODIGO 1530', 'Codigo', 'Código', 'CODIGO'],
  'Clase Azul': ['Claseazul', 'CLASE AZUL', 'Clase azul', 'ClaseAzul'],
  'Casamigos': ['CASAMIGOS', 'Casa Amigos', 'Casamigo'],
  'Casa Noble': ['CASA NOBLE', 'Casanoble'],
  'Herradura': ['HERRADURA', 'Harradura', 'Heradura'],
  'El Tesoro': ['ELTESORO', 'EL TESORO', 'Tesoro'],
  'Fortaleza': ['FORTALEZA', 'Forteleza'],
  'G4': ['G-4', 'G 4'],
  'Siete Leguas': ['7 Leguas', 'SIETE LEGUAS', '7Leguas'],
  'Tequila Ocho': ['Ocho', 'OCHO', 'TEQUILA OCHO'],
  'Espolón': ['Espolon', 'ESPOLON', 'ESPOLÓN'],
  'Hornitos': ['HORNITOS', 'Hornito'],
  '1800': ['1800 Tequila', 'EIGHTEEN HUNDRED', 'Mil Ochocientos'],
  'Jose Cuervo': ['Cuervo', 'JOSE CUERVO', 'CUERVO', 'J. Cuervo'],
  'Cazadores': ['CAZADORES', 'Casadores'],
  'Milagro': ['MILAGRO', 'Milagros'],
  'Corralejo': ['CORRALEJO', 'Coralejo'],
  'Avión': ['Avion', 'AVION', 'AVIÓN'],
  'DeLeón': ['De Leon', 'DELEON', 'DE LEON'],
  'Cincoro': ['CINCORO', 'Cinco Oro'],
  'Lobos 1707': ['Lobos', 'LOBOS 1707', 'LOBOS'],
  'Komos': ['KOMOS', 'Cosmos'],
  'Tears of Llorona': ['Llorona', 'TEARS OF LLORONA'],
  'Fuenteseca': ['FUENTESECA', 'Fuente Seca'],
  'ArteNOM': ['ARTENOM', 'Arte NOM', 'Arte Nom'],
  'Volans': ['VOLANS', 'Volan'],
  'Terralta': ['TERRALTA', 'Terra Alta'],
  'Cascahuin': ['CASCAHUIN', 'Cascahuin'],
  'Tapatio': ['Tapatío', 'TAPATIO', 'TAPATÍO'],
  'Pasote': ['PASOTE'],
  'Calle 23': ['CALLE 23', 'Calle23'],
  'Gran Centenario': ['GRAN CENTENARIO', 'Centenario'],
  'Altos': ['ALTOS', 'Olmeca Altos'],
  'Maestro Dobel': ['Dobel', 'MAESTRO DOBEL', 'DOBEL'],
  'Casa Dragones': ['CASA DRAGONES', 'Dragones'],
  'El Mayor': ['ELMAYOR', 'EL MAYOR'],
  'Partida': ['PARTIDA'],
  'Tres Agaves': ['TRES AGAVES', '3 Agaves'],
  'Sauza': ['SAUZA', 'Souza'],
  'El Jimador': ['ELJIMADOR', 'EL JIMADOR', 'Jimador'],
  'Lunazul': ['LUNAZUL', 'Luna Azul'],
  'Dulce Vida': ['DULCE VIDA', 'DulceVida'],
};

// Build reverse lookup map
const ALIAS_TO_CANONICAL: Map<string, string> = new Map();
for (const [canonical, aliases] of Object.entries(BRAND_ALIASES)) {
  ALIAS_TO_CANONICAL.set(canonical.toLowerCase(), canonical);
  for (const alias of aliases) {
    ALIAS_TO_CANONICAL.set(alias.toLowerCase(), canonical);
  }
}

/**
 * Normalize text for comparison
 */
function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Calculate Levenshtein distance between two strings
 */
function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[b.length][a.length];
}

/**
 * Calculate similarity score (0-1) between two strings
 */
function calculateSimilarity(a: string, b: string): number {
  const normA = normalizeText(a);
  const normB = normalizeText(b);
  
  if (normA === normB) return 1.0;
  if (normA.includes(normB) || normB.includes(normA)) return 0.95;
  
  const maxLen = Math.max(normA.length, normB.length);
  if (maxLen === 0) return 0;
  
  const distance = levenshteinDistance(normA, normB);
  const similarity = 1 - (distance / maxLen);
  
  // Boost score for word overlap
  const wordsA = normA.split(' ').filter(w => w.length > 2);
  const wordsB = normB.split(' ').filter(w => w.length > 2);
  let wordOverlap = 0;
  for (const wordA of wordsA) {
    for (const wordB of wordsB) {
      if (wordA === wordB || wordA.includes(wordB) || wordB.includes(wordA)) {
        wordOverlap++;
        break;
      }
    }
  }
  
  const overlapBoost = wordOverlap > 0 ? 0.1 * Math.min(wordOverlap, 3) : 0;
  
  return Math.min(1, similarity + overlapBoost);
}

/**
 * Find best matching brand from database
 */
export async function findBestBrandMatch(
  detectedBrand: string,
  detectedProduct: string | null,
  ocrTexts: string[]
): Promise<{
  brand: any | null;
  tequila: any | null;
  confidence: number;
  matchMethod: string;
  alternatives: any[];
}> {
  const allBrands = await storage.getBrands();
  const allTequilas = await storage.getTequilas();
  
  // First, try direct alias lookup
  const canonicalName = ALIAS_TO_CANONICAL.get(detectedBrand.toLowerCase());
  if (canonicalName) {
    const exactMatch = allBrands.find(b => 
      normalizeText(b.name) === normalizeText(canonicalName)
    );
    if (exactMatch) {
      const matchedTequila = findBestTequilaMatch(exactMatch.id, detectedProduct, allTequilas);
      return {
        brand: exactMatch,
        tequila: matchedTequila,
        confidence: 98,
        matchMethod: 'alias_exact_match',
        alternatives: []
      };
    }
  }
  
  // Build search terms from detected info and OCR
  const searchTerms = [
    detectedBrand,
    detectedProduct,
    ...ocrTexts.slice(0, 20)
  ].filter(Boolean).map(t => normalizeText(t as string));
  
  // Score each brand
  const scoredBrands: Array<{
    brand: any;
    score: number;
    matchedTerm: string;
  }> = [];
  
  for (const brand of allBrands) {
    const brandNameNorm = normalizeText(brand.name);
    let bestScore = 0;
    let matchedTerm = '';
    
    // Check against aliases first
    const aliases = BRAND_ALIASES[brand.name] || [];
    const allNames = [brand.name, ...aliases];
    
    for (const term of searchTerms) {
      for (const name of allNames) {
        const nameNorm = normalizeText(name);
        
        // Exact match
        if (term === nameNorm) {
          bestScore = Math.max(bestScore, 1.0);
          matchedTerm = term;
        }
        // Contains match
        else if (term.includes(nameNorm) || nameNorm.includes(term)) {
          bestScore = Math.max(bestScore, 0.95);
          matchedTerm = term;
        }
        // Fuzzy match
        else {
          const similarity = calculateSimilarity(term, nameNorm);
          if (similarity > bestScore) {
            bestScore = similarity;
            matchedTerm = term;
          }
        }
      }
    }
    
    if (bestScore > 0.5) {
      scoredBrands.push({ brand, score: bestScore, matchedTerm });
    }
  }
  
  // Sort by score
  scoredBrands.sort((a, b) => b.score - a.score);
  
  if (scoredBrands.length === 0) {
    return {
      brand: null,
      tequila: null,
      confidence: 0,
      matchMethod: 'no_match',
      alternatives: []
    };
  }
  
  const bestMatch = scoredBrands[0];
  const matchedTequila = findBestTequilaMatch(
    bestMatch.brand.id, 
    detectedProduct, 
    allTequilas
  );
  
  // Get top 5 alternatives
  const alternatives = scoredBrands.slice(1, 6).map(m => ({
    brand: m.brand,
    tequila: findBestTequilaMatch(m.brand.id, detectedProduct, allTequilas),
    confidence: Math.round(m.score * 100),
    matchMethod: 'fuzzy_match'
  }));
  
  return {
    brand: bestMatch.brand,
    tequila: matchedTequila,
    confidence: Math.round(bestMatch.score * 100),
    matchMethod: bestMatch.score >= 0.95 ? 'high_confidence_match' : 'fuzzy_match',
    alternatives
  };
}

/**
 * Find best matching tequila product within a brand
 */
function findBestTequilaMatch(
  brandId: number,
  productName: string | null,
  allTequilas: any[]
): any | null {
  const brandTequilas = allTequilas.filter((t: any) => t.brandId === brandId);
  
  if (brandTequilas.length === 0) return null;
  if (brandTequilas.length === 1) return brandTequilas[0];
  if (!productName) return brandTequilas[0];
  
  const productNorm = normalizeText(productName);
  
  // Type keywords for matching
  const typeKeywords: Record<string, string[]> = {
    'blanco': ['blanco', 'silver', 'plata', 'cristal', 'crystal'],
    'reposado': ['reposado', 'repo', 'rested'],
    'anejo': ['anejo', 'aged', 'añejo'],
    'extra anejo': ['extra anejo', 'extra añejo', 'ultra', 'xtra'],
    'cristalino': ['cristalino', 'crystal'],
    'rosa': ['rosa', 'pink', 'rose'],
    'joven': ['joven', 'gold', 'oro']
  };
  
  // Try to match by type
  for (const [type, keywords] of Object.entries(typeKeywords)) {
    if (keywords.some(k => productNorm.includes(k))) {
      const typeMatch = brandTequilas.find((t: any) => {
        const tType = normalizeText(t.type || '');
        return keywords.some(k => tType.includes(k));
      });
      if (typeMatch) return typeMatch;
    }
  }
  
  // Fuzzy match on product name
  let bestMatch = brandTequilas[0];
  let bestScore = 0;
  
  for (const tequila of brandTequilas) {
    const tequilaName = normalizeText(tequila.name || '');
    const similarity = calculateSimilarity(productNorm, tequilaName);
    if (similarity > bestScore) {
      bestScore = similarity;
      bestMatch = tequila;
    }
  }
  
  return bestMatch;
}

/**
 * Add new learned alias from user feedback
 */
export async function learnBrandAlias(
  detectedText: string,
  correctBrandId: number
): Promise<void> {
  // Log for manual review - in production this would update a learning database
  console.log(`LEARN: "${detectedText}" should map to brand ID ${correctBrandId}`);
  
  // Add to runtime cache for current session
  const brand = (await storage.getBrands()).find(b => b.id === correctBrandId);
  if (brand) {
    ALIAS_TO_CANONICAL.set(detectedText.toLowerCase(), brand.name);
    console.log(`Added runtime alias: "${detectedText}" -> "${brand.name}"`);
  }
}
