import { db } from "./db";
import { brands, tequilas } from "@shared/schema";
import { sql, ilike, or } from "drizzle-orm";

export interface ScanMatchResult {
  found: boolean;
  confidence: number;
  brand?: {
    id: number;
    name: string;
    nom: string;
    region: string;
    imageUrl: string | null;
  };
  tequila?: {
    id: number;
    name: string;
    type: string;
    brand: string;
    rating?: number;
    imageUrl?: string | null;
    description?: string | null;
    abv?: number | null;
    priceRange?: string | null;
  };
  matchDetails: {
    brandNameMatch: number;
    productNameMatch: number;
    nomMatch: number;
    detectedTexts: string[];
    normalizedTexts: string[];
  };
  message: string;
}

function normalizeText(text: string): string {
  return text
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshteinDistance(a: string, b: string): number {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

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

function similarityScore(str1: string, str2: string): number {
  const s1 = normalizeText(str1);
  const s2 = normalizeText(str2);
  
  if (s1 === s2) return 100;
  if (s1.length === 0 || s2.length === 0) return 0;
  
  if (s1.includes(s2) || s2.includes(s1)) {
    const shorter = Math.min(s1.length, s2.length);
    const longer = Math.max(s1.length, s2.length);
    return Math.round((shorter / longer) * 95);
  }
  
  const distance = levenshteinDistance(s1, s2);
  const maxLen = Math.max(s1.length, s2.length);
  return Math.round((1 - distance / maxLen) * 100);
}

function extractNOM(texts: string[]): string | null {
  const nomPatterns = [
    /NOM[\s\-\.:]?\s*(\d{3,4})/i,
    /N\.?O\.?M\.?[\s\-\.:]?\s*(\d{3,4})/i,
    /(\d{4})\s*NOM/i,
  ];
  
  for (const text of texts) {
    for (const pattern of nomPatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[1];
      }
    }
  }
  return null;
}

const BRAND_ALIASES: Record<string, string[]> = {
  'PATRON': ['PATRON', 'PATRÓN', 'PATRONE'],
  'DON JULIO': ['DON JULIO', 'DONJULIO', 'DJ', 'DON J'],
  'JOSE CUERVO': ['JOSE CUERVO', 'CUERVO', 'J CUERVO', 'JOSE QUERVO'],
  'HERRADURA': ['HERRADURA', 'HERADURA', 'CASA HERRADURA'],
  'CLASE AZUL': ['CLASE AZUL', 'CLASEAZUL', 'CLASE ASUL'],
  'CASAMIGOS': ['CASAMIGOS', 'CASA AMIGOS', 'CASAAMIGOS'],
  'ESPOLON': ['ESPOLON', 'ESPOLÓN', 'EL ESPOLON'],
  'FORTALEZA': ['FORTALEZA', 'TEQUILA FORTALEZA'],
  'AVION': ['AVION', 'AVIÓN', 'TEQUILA AVION'],
  'OCHO': ['OCHO', 'TEQUILA OCHO', 'OCHO TEQUILA'],
  'TAPATIO': ['TAPATIO', 'TAPATÍO', 'EL TAPATIO'],
  'SIETE LEGUAS': ['SIETE LEGUAS', '7 LEGUAS', 'SEVEN LEGUAS'],
  'CENTENARIO': ['CENTENARIO', 'GRAN CENTENARIO'],
  'CAZADORES': ['CAZADORES', 'TEQUILA CAZADORES'],
  'HORNITOS': ['HORNITOS', 'SAUZA HORNITOS'],
  'EL TESORO': ['EL TESORO', 'TESORO', 'ELTESORO'],
  'MILAGRO': ['MILAGRO', 'TEQUILA MILAGRO'],
  'CORRALEJO': ['CORRALEJO', 'TEQUILA CORRALEJO'],
  'OLMECA': ['OLMECA', 'OLMECA ALTOS', 'ALTOS'],
  '1800': ['1800', 'CUERVO 1800', 'RESERVA 1800'],
  'TRES GENERACIONES': ['TRES GENERACIONES', '3 GENERACIONES', 'THREE GENERATIONS'],
  'CODIGO 1530': ['CODIGO 1530', 'CODIGO', 'CÓDIGO 1530'],
  'MAESTRO DOBEL': ['MAESTRO DOBEL', 'DOBEL', 'MAESTRODOBEL'],
  'TERRALTA': ['TERRALTA', 'TEQUILA TERRALTA'],
  'G4': ['G4', 'G4 TEQUILA', 'G 4'],
  'PASOTE': ['PASOTE', 'TEQUILA PASOTE'],
  'ARETTE': ['ARETTE', 'TEQUILA ARETTE'],
  'PARTIDA': ['PARTIDA', 'TEQUILA PARTIDA'],
  'AZUNIA': ['AZUNIA', 'TEQUILA AZUNIA'],
  'KAH': ['KAH', 'KAH TEQUILA', 'TEQUILA KAH'],
  'RIAZUL': ['RIAZUL', 'RIA ZUL', 'TEQUILA RIAZUL'],
  'VOLCÁN': ['VOLCAN', 'VOLCÁN', 'VOLCAN DE MI TIERRA'],
  'CHINACO': ['CHINACO', 'TEQUILA CHINACO'],
  'CASA NOBLE': ['CASA NOBLE', 'CASANOBLE'],
  'LUNAZUL': ['LUNAZUL', 'LUNA AZUL', 'LUNA ZUL'],
  'CABEZA': ['CABEZA', 'TEQUILA CABEZA'],
  'DON ABRAHAM': ['DON ABRAHAM', 'ABRAHAM', 'DON ABRAHM'],
  'ASTRAL': ['ASTRAL', 'TEQUILA ASTRAL'],
  'CINCORO': ['CINCORO', 'CINCO ORO', 'CINCOORO'],
};

function getBrandAliases(brandName: string): string[] {
  const normalized = normalizeText(brandName);
  for (const [canonical, aliases] of Object.entries(BRAND_ALIASES)) {
    if (aliases.some(a => normalizeText(a) === normalized)) {
      return aliases.map(a => normalizeText(a));
    }
  }
  return [normalized];
}

function findBrandKeywords(texts: string[]): string[] {
  const keywords: string[] = [];
  const normalized = texts.map(t => normalizeText(t));
  
  const stopWords = new Set([
    'TEQUILA', 'MEXICO', 'HECHO', 'EN', 'DE', 'LA', 'EL', 'LOS', 'LAS',
    'AND', 'THE', 'WITH', 'MADE', 'IN', '100', 'AGAVE', 'BLUE', 'WEBER',
    'PREMIUM', 'RESERVA', 'ESPECIAL', 'SELECTION', 'ML', 'VOL', 'ALC',
    'BLANCO', 'PLATA', 'SILVER', 'REPOSADO', 'ANEJO', 'EXTRA', 'AGED',
    'PRODUCT', 'OF', 'IMPORTED', 'BY', 'BOTTLED', 'DISTILLED'
  ]);
  
  for (const text of normalized) {
    const words = text.split(' ').filter(w => w.length > 1);
    for (const word of words) {
      if (!stopWords.has(word) && !keywords.includes(word)) {
        keywords.push(word);
      }
    }
  }
  
  return keywords;
}

function detectProductType(texts: string[]): string | null {
  const normalized = texts.map(t => normalizeText(t)).join(' ');
  
  const productTypes: Record<string, string[]> = {
    'XO CAFE': ['XO CAFE', 'XO COFFEE', 'CAFE', 'COFFEE LIQUEUR'],
    'BLANCO': ['BLANCO', 'PLATA', 'SILVER', 'WHITE', 'CRYSTAL', 'CRISTALINO'],
    'REPOSADO': ['REPOSADO', 'RESTED', 'GOLD'],
    'ANEJO': ['ANEJO', 'AGED'],
    'EXTRA ANEJO': ['EXTRA ANEJO', 'ULTRA AGED', 'XA'],
    'CRISTALINO': ['CRISTALINO', 'CRYSTAL CLEAR'],
  };
  
  for (const [type, variations] of Object.entries(productTypes)) {
    for (const variation of variations) {
      if (normalized.includes(variation)) {
        return type;
      }
    }
  }
  
  return null;
}

export async function intelligentBrandMatch(
  ocrTexts: string[],
  fullText: string
): Promise<ScanMatchResult> {
  const normalizedTexts = ocrTexts.map(t => normalizeText(t));
  const combinedText = normalizedTexts.join(' ');
  const keywords = findBrandKeywords(ocrTexts);
  const detectedNOM = extractNOM(ocrTexts);
  const productType = detectProductType(ocrTexts);
  
  console.log('=== Intelligent Scanner Debug ===');
  console.log('Original texts:', ocrTexts.slice(0, 20));
  console.log('Normalized:', normalizedTexts.slice(0, 20));
  console.log('Keywords:', keywords);
  console.log('Detected NOM:', detectedNOM);
  console.log('Detected product type:', productType);
  
  const allBrands = await db.select().from(brands).where(
    sql`status = 'In Production'`
  );
  
  console.log('Searching against', allBrands.length, 'brands');
  
  interface BrandScore {
    brand: typeof allBrands[0];
    score: number;
    nameScore: number;
    nomScore: number;
    keywordScore: number;
  }
  
  const scoredBrands: BrandScore[] = [];
  
  for (const brand of allBrands) {
    let totalScore = 0;
    let nameScore = 0;
    let nomScore = 0;
    let keywordScore = 0;
    
    const brandNameNorm = normalizeText(brand.name);
    const brandWords = brandNameNorm.split(' ').filter(w => w.length > 1);
    const brandAliases = getBrandAliases(brand.name);
    
    // Check for EXACT word match first (highest priority)
    // This prevents "AMATITAN" from matching "TITA"
    // Also check against all known aliases
    const hasExactWordMatch = normalizedTexts.some(t => {
      const words = t.split(' ');
      // Check main brand name
      if (words.includes(brandNameNorm) || 
          (brandWords.length > 1 && brandWords.every(bw => words.includes(bw)))) {
        return true;
      }
      // Check all known aliases
      for (const alias of brandAliases) {
        if (words.includes(alias) || t.includes(alias)) {
          return true;
        }
      }
      return false;
    });
    
    if (hasExactWordMatch) {
      nameScore = 100;
    } else if (combinedText.includes(brandNameNorm) && brandNameNorm.length >= 6) {
      // Only allow substring match for longer brand names (6+ chars) to avoid false positives
      nameScore = 95;
    } else {
      // Check similarity scores
      for (const text of normalizedTexts) {
        const sim = similarityScore(text, brandNameNorm);
        if (sim > nameScore) nameScore = sim;
      }
      
      for (const keyword of keywords) {
        const sim = similarityScore(keyword, brandNameNorm);
        // Penalize short substring matches (like TITA in AMATITAN)
        if (keyword.includes(brandNameNorm) && brandNameNorm.length < keyword.length - 2) {
          // This is likely a false positive - brand name is substring of a longer word
          continue;
        }
        if (sim > nameScore) nameScore = sim;
      }
    }
    
    if (detectedNOM && brand.nom) {
      if (brand.nom === detectedNOM) {
        nomScore = 100;
      } else if (brand.nom.includes(detectedNOM) || detectedNOM.includes(brand.nom)) {
        nomScore = 80;
      }
    }
    
    let matchedWords = 0;
    for (const brandWord of brandWords) {
      if (brandWord.length > 2) {
        for (const keyword of keywords) {
          // Require exact match for keywords, not substring
          if (keyword === brandWord || brandWord === keyword) {
            matchedWords++;
            break;
          }
        }
      }
    }
    if (brandWords.length > 0) {
      keywordScore = Math.round((matchedWords / brandWords.length) * 100);
    }
    
    // CRITICAL: If brand name is a PERFECT match (100%), that's a definitive identification
    // Popular brands like Patron, Don Julio, Herradura should be immediately recognized
    // BUT penalize very short brand names (<=3 chars) that can match accidentally
    const brandNameLength = brandNameNorm.length;
    const shortNamePenalty = brandNameLength <= 2 ? 30 : (brandNameLength <= 3 ? 15 : 0);
    
    if (nameScore === 100) {
      // Perfect brand name match = high confidence even without NOM
      // But give bonus to longer brand names to prefer "Codigo 1530" over "AD"
      totalScore = 95 - shortNamePenalty;
      // Give bonus for keyword matches (helps longer brand names win)
      if (keywordScore > 0) totalScore = Math.min(99, totalScore + Math.round(keywordScore / 10));
      if (nomScore === 100) totalScore = 99;
    } else if (nameScore >= 90) {
      // Near-perfect match (like "Patron" vs "Patrón")
      totalScore = 90;
      if (nomScore === 100) totalScore = 97;
    } else if (nameScore >= 80) {
      // Strong match
      totalScore = Math.round(
        (nameScore * 0.60) + 
        (nomScore * 0.25) + 
        (keywordScore * 0.15)
      );
    } else {
      // Weaker match - use original formula
      totalScore = Math.round(
        (nameScore * 0.50) + 
        (nomScore * 0.35) + 
        (keywordScore * 0.15)
      );
    }
    
    // Boost if NOM matches and name is decent
    if (nomScore === 100 && nameScore >= 70) {
      totalScore = Math.min(99, totalScore + 10);
    }
    
    if (totalScore >= 40) {
      scoredBrands.push({
        brand,
        score: totalScore,
        nameScore,
        nomScore,
        keywordScore
      });
    }
  }
  
  scoredBrands.sort((a, b) => b.score - a.score);
  
  console.log('Top matches:');
  scoredBrands.slice(0, 5).forEach((s, i) => {
    console.log(`${i + 1}. ${s.brand.name} - Score: ${s.score} (name: ${s.nameScore}, nom: ${s.nomScore}, kw: ${s.keywordScore})`);
  });
  
  const MIN_CONFIDENCE = 70;
  
  if (scoredBrands.length === 0 || scoredBrands[0].score < MIN_CONFIDENCE) {
    return {
      found: false,
      confidence: scoredBrands.length > 0 ? scoredBrands[0].score : 0,
      matchDetails: {
        brandNameMatch: scoredBrands.length > 0 ? scoredBrands[0].nameScore : 0,
        productNameMatch: 0,
        nomMatch: scoredBrands.length > 0 ? scoredBrands[0].nomScore : 0,
        detectedTexts: ocrTexts.slice(0, 10),
        normalizedTexts: normalizedTexts.slice(0, 10)
      },
      message: scoredBrands.length > 0 
        ? `Unable to confidently identify this bottle. Best guess: ${scoredBrands[0].brand.name} (${scoredBrands[0].score}% confidence)`
        : 'Unable to identify this bottle. Please try scanning the label more clearly.'
    };
  }
  
  const bestMatch = scoredBrands[0];
  
  // Now try to match specific product within the brand
  const brandProducts = await db.select().from(tequilas).where(
    sql`brand_id = ${bestMatch.brand.id}`
  );
  
  console.log(`Found ${brandProducts.length} products for brand ${bestMatch.brand.name}`);
  
  let matchedProduct: typeof brandProducts[0] | null = null;
  let productMatchScore = 0;
  
  if (brandProducts.length > 0) {
    // Score each product against detected text
    const productScores: { product: typeof brandProducts[0]; score: number }[] = [];
    
    for (const product of brandProducts) {
      let score = 0;
      const productNameNorm = normalizeText(product.name);
      const productType = normalizeText(product.type || '');
      
      // Check for product type matches (Mezcal, Blanco, Reposado, etc.)
      const typeKeywords: Record<string, string[]> = {
        'MEZCAL': ['MEZCAL', 'MESCAL'],
        'ARTESANAL': ['ARTESANAL', 'ARTESENAL', 'ARTISAN'],
        'ANCESTRAL': ['ANCESTRAL'],
        'BLANCO': ['BLANCO', 'PLATA', 'SILVER', 'WHITE'],
        'REPOSADO': ['REPOSADO', 'RESTED', 'GOLD'],
        'ANEJO': ['ANEJO', 'AÑEJO', 'AGED'],
        'EXTRA ANEJO': ['EXTRA ANEJO', 'EXTRA AÑEJO', 'ULTRA'],
        'CRISTALINO': ['CRISTALINO', 'CRYSTAL'],
        'ROSA': ['ROSA', 'PINK', 'ROSE'],
        'ORIGEN': ['ORIGEN', 'ORIGIN'],
        'STILL STRENGTH': ['STILL STRENGTH', 'BARREL STRENGTH', 'CASK'],
      };
      
      // Check if product type matches any detected text
      for (const [typeKey, variations] of Object.entries(typeKeywords)) {
        if (productNameNorm.includes(typeKey) || productType.includes(typeKey)) {
          for (const variation of variations) {
            if (combinedText.includes(variation)) {
              score += 40;
              console.log(`Product ${product.name} matches type keyword: ${variation}`);
              break;
            }
          }
        }
      }
      
      // Check for specific product name keywords in the detected text
      const productWords = productNameNorm.split(' ').filter(w => w.length > 3);
      for (const word of productWords) {
        if (combinedText.includes(word) && !normalizeText(bestMatch.brand.name).includes(word)) {
          score += 20;
        }
      }
      
      // Bonus for exact product name substring match
      if (combinedText.includes(productNameNorm)) {
        score += 50;
      }
      
      productScores.push({ product, score });
    }
    
    productScores.sort((a, b) => b.score - a.score);
    
    console.log('Product matches:');
    productScores.slice(0, 5).forEach((ps, i) => {
      console.log(`  ${i + 1}. ${ps.product.name} (${ps.product.type}) - Score: ${ps.score}`);
    });
    
    // Only match if we have a meaningful score (at least type match)
    if (productScores.length > 0 && productScores[0].score >= 20) {
      matchedProduct = productScores[0].product;
      productMatchScore = productScores[0].score;
    } else if (brandProducts.length === 1) {
      // If brand only has one product, default to it
      matchedProduct = brandProducts[0];
      productMatchScore = 30;
    }
  }
  
  return {
    found: true,
    confidence: bestMatch.score,
    brand: {
      id: bestMatch.brand.id,
      name: bestMatch.brand.name,
      nom: bestMatch.brand.nom,
      region: bestMatch.brand.region,
      imageUrl: bestMatch.brand.imageUrl
    },
    tequila: matchedProduct ? {
      id: matchedProduct.id,
      name: matchedProduct.name,
      type: matchedProduct.type,
      brand: matchedProduct.brand,
      rating: matchedProduct.rating,
      imageUrl: matchedProduct.imageUrl,
      description: matchedProduct.description,
      abv: matchedProduct.abv,
      priceRange: matchedProduct.priceRange,
    } : undefined,
    matchDetails: {
      brandNameMatch: bestMatch.nameScore,
      productNameMatch: productMatchScore,
      nomMatch: bestMatch.nomScore,
      detectedTexts: ocrTexts.slice(0, 10),
      normalizedTexts: normalizedTexts.slice(0, 10)
    },
    message: matchedProduct 
      ? `Identified: ${matchedProduct.name}` 
      : `Identified: ${bestMatch.brand.name}${productType ? ` - ${productType}` : ''}`
  };
}

export async function matchBrandFromOCR(
  texts: string[]
): Promise<ScanMatchResult> {
  if (!texts || texts.length === 0) {
    return {
      found: false,
      confidence: 0,
      matchDetails: {
        brandNameMatch: 0,
        productNameMatch: 0,
        nomMatch: 0,
        detectedTexts: [],
        normalizedTexts: []
      },
      message: 'No text detected in image. Please ensure the label is clearly visible.'
    };
  }
  
  const fullText = texts.join(' ');
  return intelligentBrandMatch(texts, fullText);
}
