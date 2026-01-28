import { storage } from './storage';

interface MatchResult {
  brandId: number;
  brandName: string;
  confidence: number;
  tequilaId?: number;
  tequilaName?: string;
  tequilaType?: string;
}

function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  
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

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractBrandWords(text: string): string[] {
  const normalized = normalizeText(text);
  return normalized.split(' ').filter(w => w.length >= 2);
}

function wordOverlapScore(detected: string[], brandWords: string[], weightNumeric = false): number {
  if (brandWords.length === 0) return 0;
  let matches = 0;
  let numericMatches = 0;
  
  for (const dw of detected) {
    for (const bw of brandWords) {
      if (dw === bw || dw.includes(bw) || bw.includes(dw)) {
        matches++;
        // Give extra weight to numeric tokens like "1530", "1942", etc.
        if (weightNumeric && /^\d{3,4}$/.test(dw) && /^\d{3,4}$/.test(bw)) {
          numericMatches++;
        }
        break;
      }
    }
  }
  
  // Numeric matches are heavily weighted (count as 3x)
  const effectiveMatches = matches + (numericMatches * 2);
  return effectiveMatches / Math.max(detected.length, brandWords.length);
}

function extractNumericTokens(text: string): string[] {
  const matches = text.match(/\d{3,4}/g) || [];
  return matches;
}

function extractTequilaType(text: string): string | null {
  const normalized = text.toLowerCase();
  const types = [
    { pattern: /extra\s*a[nñ]ejo|x\s*a/i, type: 'Extra Añejo' },
    { pattern: /a[nñ]ejo(?!\s*cristalino)/i, type: 'Añejo' },
    { pattern: /reposado/i, type: 'Reposado' },
    { pattern: /blanco|silver|plata/i, type: 'Blanco' },
    { pattern: /cristalino/i, type: 'Cristalino' },
    { pattern: /joven/i, type: 'Joven' },
    { pattern: /rosa/i, type: 'Rosa' },
    { pattern: /mezcal/i, type: 'Mezcal' },
  ];
  
  for (const { pattern, type } of types) {
    if (pattern.test(normalized)) {
      return type;
    }
  }
  return null;
}

export async function matchBrandFromDatabase(
  detectedText: string,
  detectedBrand?: string
): Promise<MatchResult | null> {
  console.log('Database brand matcher - Input:', { detectedText, detectedBrand });
  
  // ALWAYS use full text for searching - combine brand with all detected text
  // This ensures "Codigo 1530" matches even if AI only outputs "Codigo"
  const searchText = detectedBrand 
    ? `${detectedBrand} ${detectedText}`.trim()
    : detectedText;
    
  if (!searchText || searchText.length < 2) {
    console.log('Search text too short');
    return null;
  }
  
  console.log('Full search text:', searchText);
  
  const brands = await storage.getBrands();
  if (!brands || brands.length === 0) {
    console.log('No brands in database');
    return null;
  }
  
  console.log(`Matching against ${brands.length} brands in database`);
  
  const normalizedSearch = normalizeText(searchText);
  const searchWords = extractBrandWords(searchText);
  const detectedType = extractTequilaType(searchText);
  
  console.log('Normalized search:', normalizedSearch, 'Type:', detectedType);
  
  const candidates: Array<{ brand: typeof brands[0]; score: number }> = [];
  
  for (const brand of brands) {
    const normalizedBrand = normalizeText(brand.name);
    const brandWords = extractBrandWords(brand.name);
    
    // Skip brands with very short names (like "D") - they match too easily
    if (normalizedBrand.length < 3) continue;
    
    let score = 0;
    
    if (normalizedBrand === normalizedSearch) {
      score = 100;
    } else if (normalizedBrand.length >= 4 && 
               (normalizedSearch.includes(normalizedBrand) || normalizedBrand.includes(normalizedSearch))) {
      // Only use substring matching for brands with 4+ characters
      score = 85;
    } else {
      // Word-based matching (safer for variable-length names)
      const wordScore = wordOverlapScore(searchWords, brandWords);
      if (wordScore > 0.4) {
        // Require at least 40% word overlap for a good match
        score = 40 + (wordScore * 45);
      } else if (wordScore > 0) {
        // Weak word overlap
        score = 20 + (wordScore * 30);
      } else {
        // Fuzzy string matching as last resort
        const distance = levenshteinDistance(normalizedSearch, normalizedBrand);
        const maxLen = Math.max(normalizedSearch.length, normalizedBrand.length);
        const similarity = 1 - (distance / maxLen);
        
        if (similarity > 0.6) {
          score = similarity * 50;
        }
      }
    }
    
    if (score >= 40) {
      candidates.push({ brand, score });
    }
  }
  
  candidates.sort((a, b) => b.score - a.score);
  
  if (candidates.length === 0) {
    console.log('No brand candidates found');
    return null;
  }
  
  const topCandidate = candidates[0];
  console.log(`Top brand match: ${topCandidate.brand.name} (score: ${topCandidate.score})`);
  
  const tequilas = await storage.getTequilasByBrand(topCandidate.brand.id);
  console.log(`Found ${tequilas?.length || 0} tequilas for brand ${topCandidate.brand.name}`);
  
  // Extract numeric tokens from search text (like "1530", "1942")
  const searchNumerics = extractNumericTokens(normalizedSearch);
  console.log('Search numerics:', searchNumerics);
  
  if (tequilas && tequilas.length > 0) {
    // PRIORITY 1: Match by product name with HEAVY weighting on numeric tokens
    // This handles "Codigo 1530 Reposado" -> "Codigo 1530 Reposado" match
    let bestTequila: typeof tequilas[0] | null = null;
    let bestTequilaScore = 0;
    
    for (const tequila of tequilas) {
      const tequilaWords = extractBrandWords(tequila.name);
      const tequilaNumerics = extractNumericTokens(tequila.name);
      
      // Check for numeric token match (VERY strong signal - "1530" in both)
      let numericMatchBonus = 0;
      for (const sn of searchNumerics) {
        if (tequilaNumerics.includes(sn)) {
          numericMatchBonus = 0.5; // Strong boost for matching numeric like "1530"
          break;
        }
      }
      
      // Word overlap with numeric weighting
      const wordScore = wordOverlapScore(searchWords, tequilaWords, true);
      
      // Type match bonus
      let typeBonus = 0;
      if (detectedType && tequila.type?.toLowerCase() === detectedType.toLowerCase()) {
        typeBonus = 0.2;
      }
      
      const totalScore = wordScore + typeBonus + numericMatchBonus;
      
      if (totalScore > bestTequilaScore) {
        bestTequilaScore = totalScore;
        bestTequila = tequila;
      }
    }
    
    if (bestTequila && bestTequilaScore > 0.3) {
      // Confidence reflects tequila match quality
      const tequilaConfidence = Math.min(topCandidate.score + (bestTequilaScore * 10), 98);
      console.log(`Matched tequila by name/type: ${bestTequila.name} (score: ${bestTequilaScore.toFixed(2)}, conf: ${tequilaConfidence})`);
      return {
        brandId: topCandidate.brand.id,
        brandName: topCandidate.brand.name,
        confidence: tequilaConfidence,
        tequilaId: bestTequila.id,
        tequilaName: bestTequila.name,
        tequilaType: bestTequila.type || undefined
      };
    }
    
    // PRIORITY 2: Match by type only
    if (detectedType) {
      const typeMatch = tequilas.find(t => 
        t.type?.toLowerCase() === detectedType.toLowerCase()
      );
      
      if (typeMatch) {
        console.log(`Matched tequila by type only: ${typeMatch.name} (${typeMatch.type})`);
        return {
          brandId: topCandidate.brand.id,
          brandName: topCandidate.brand.name,
          confidence: topCandidate.score,
          tequilaId: typeMatch.id,
          tequilaName: typeMatch.name,
          tequilaType: typeMatch.type || undefined
        };
      }
    }
    
    // PRIORITY 3: Return first tequila as fallback
    const firstTequila = tequilas[0];
    console.log(`Using first tequila as fallback: ${firstTequila.name}`);
    return {
      brandId: topCandidate.brand.id,
      brandName: topCandidate.brand.name,
      confidence: topCandidate.score - 5,
      tequilaId: firstTequila.id,
      tequilaName: firstTequila.name,
      tequilaType: firstTequila.type || undefined
    };
  }
  
  return {
    brandId: topCandidate.brand.id,
    brandName: topCandidate.brand.name,
    confidence: topCandidate.score
  };
}

export async function findTequilaByNameAndType(
  brandId: number,
  productName: string,
  tequilaType?: string
): Promise<{ id: number; name: string; type: string } | null> {
  const tequilas = await storage.getTequilasByBrand(brandId);
  if (!tequilas || tequilas.length === 0) return null;
  
  const normalizedProduct = normalizeText(productName);
  const productWords = extractBrandWords(productName);
  
  let bestMatch: typeof tequilas[0] | null = null;
  let bestScore = 0;
  
  for (const tequila of tequilas) {
    const normalizedTequila = normalizeText(tequila.name);
    const tequilaWords = extractBrandWords(tequila.name);
    
    let score = 0;
    
    if (normalizedTequila === normalizedProduct) {
      score = 100;
    } else {
      const wordScore = wordOverlapScore(productWords, tequilaWords);
      score = wordScore * 80;
      
      if (tequilaType && tequila.type?.toLowerCase() === tequilaType.toLowerCase()) {
        score += 20;
      }
    }
    
    if (score > bestScore) {
      bestScore = score;
      bestMatch = tequila;
    }
  }
  
  if (bestMatch && bestScore >= 30) {
    return {
      id: bestMatch.id,
      name: bestMatch.name,
      type: bestMatch.type || ''
    };
  }
  
  if (tequilaType) {
    const typeMatch = tequilas.find(t => 
      t.type?.toLowerCase() === tequilaType.toLowerCase()
    );
    if (typeMatch) {
      return {
        id: typeMatch.id,
        name: typeMatch.name,
        type: typeMatch.type || ''
      };
    }
  }
  
  return null;
}
