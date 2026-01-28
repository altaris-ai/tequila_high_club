import { db } from "./db";
import { brands, tequilas } from "@shared/schema";
import { sql } from "drizzle-orm";

interface ScanResult {
  success: boolean;
  primaryMatch: {
    found: boolean;
    confidence: number;
    brand?: any;
    tequila?: any;
  };
  alternatives: any[];
  visionAnalysis: {
    brand: string | null;
    type: string | null;
    nom: string | null;
    confidence: number;
    reasoning: string;
  };
  imageQuality: {
    score: number;
    issues: string[];
    suggestions: string[];
  };
  detectedText: string[];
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

function extractWords(text: string): string[] {
  return normalizeText(text).split(' ').filter(w => w.length >= 2);
}

// Common words that appear on almost every tequila label - should not contribute to matching
const GENERIC_WORDS = new Set([
  'TEQUILA', 'AGAVE', 'AZUL', 'BLUE', '100', 'DE', 'EL', 'LA', 'LOS', 'LAS',
  'HECHO', 'EN', 'MEXICO', 'JALISCO', 'AMATITAN', 'BLANCO', 'SILVER', 'PLATA',
  'REPOSADO', 'ANEJO', 'EXTRA', 'CRISTALINO', 'PREMIUM', 'PURO', 'PURE',
  'ALC', 'VOL', 'ML', '750', '750ML', 'PROOF', 'THE', 'AND', 'SPIRITS', 'COMPANY'
]);

function matchScore(ocrWords: string[], brandWords: string[]): number {
  if (brandWords.length === 0) return 0;
  
  // Filter out generic words from brand name for scoring
  const specificBrandWords = brandWords.filter(w => !GENERIC_WORDS.has(w));
  
  // If brand name is ONLY generic words (e.g., "Tequila D" -> "D" only), require exact match
  if (specificBrandWords.length === 0) {
    // Brand name is too generic, give very low score unless we have an unusual word
    return 0.1;
  }
  
  let matchedWords = 0;
  let numericMatch = false;
  let hasSpecificMatch = false;
  
  for (const bw of brandWords) {
    const isGeneric = GENERIC_WORDS.has(bw);
    
    for (const ow of ocrWords) {
      if (ow === bw) {
        // Specific words get full credit, generic words get reduced credit
        if (!isGeneric) {
          matchedWords++;
          hasSpecificMatch = true;
        } else {
          matchedWords += 0.1; // Generic words worth very little
        }
        if (/^\d{3,4}$/.test(bw)) numericMatch = true;
        break;
      }
      if (ow.length >= 4 && bw.length >= 4 && (ow.includes(bw) || bw.includes(ow))) {
        if (!isGeneric) {
          matchedWords += 0.8;
          hasSpecificMatch = true;
        } else {
          matchedWords += 0.05;
        }
        break;
      }
    }
  }
  
  // Must have at least one specific word match to get a good score
  if (!hasSpecificMatch) {
    return Math.min(matchedWords / brandWords.length, 0.3);
  }
  
  const baseScore = matchedWords / brandWords.length;
  return numericMatch ? Math.min(baseScore + 0.3, 1.0) : baseScore;
}

function extractTequilaType(texts: string[]): string | null {
  const allText = texts.join(' ').toLowerCase();
  const types = [
    { pattern: /extra\s*a[nñ]ejo/i, type: 'Extra Añejo' },
    { pattern: /cristalino/i, type: 'Cristalino' },
    { pattern: /reposado/i, type: 'Reposado' },
    { pattern: /a[nñ]ejo/i, type: 'Añejo' },
    { pattern: /rosa/i, type: 'Rosa' },
    { pattern: /blanco|silver|plata/i, type: 'Blanco' },
    { pattern: /joven/i, type: 'Joven' },
  ];
  
  for (const { pattern, type } of types) {
    if (pattern.test(allText)) return type;
  }
  return null;
}

function extractNOM(texts: string[]): string | null {
  const allText = texts.join(' ');
  const match = allText.match(/NOM[\s\-:]*(\d{4})/i);
  return match ? match[1] : null;
}

export async function ocrBrandMatcherScan(imageBase64: string): Promise<ScanResult> {
  console.log('=== OCR Brand Matcher Starting ===');
  
  const visionResult = await extractWithGoogleVision(imageBase64);
  const ocrTexts = visionResult.texts;
  console.log('OCR extracted', ocrTexts.length, 'text segments');
  console.log('First 20 texts:', ocrTexts.slice(0, 20));
  
  // Check for iconic bottle pattern matching FIRST
  // This catches bottles like Clase Azul that are identified by design, not text
  const iconicMatch = matchIconicBottle(visionResult.labels);
  
  // If no text detected OR minimal text (noise), try iconic bottle pattern matching
  if (ocrTexts.length <= 1 || iconicMatch) {
    console.log('Minimal text found, trying iconic bottle pattern matching...');
    console.log('Labels detected:', visionResult.labels);
    
    if (iconicMatch) {
      console.log('Iconic bottle match found:', iconicMatch.brandName);
      
      // Look up the brand in database
      const matchedBrands = await db.select().from(brands)
        .where(sql`LOWER(name) = LOWER(${iconicMatch.brandName}) AND status = 'In Production'`);
      
      if (matchedBrands.length > 0) {
        const matchedBrand = matchedBrands[0];
        const brandTequilas = await db.select().from(tequilas).where(sql`brand_id = ${matchedBrand.id}`);
        
        let matchedTequila = brandTequilas[0];
        if (iconicMatch.type && brandTequilas.length > 0) {
          const typeMatch = brandTequilas.find(t => 
            normalizeText(t.type || '').includes(normalizeText(iconicMatch.type!))
          );
          if (typeMatch) matchedTequila = typeMatch;
        }
        
        return {
          success: true,
          primaryMatch: {
            found: true,
            confidence: 85,
            brand: {
              id: matchedBrand.id,
              name: matchedBrand.name,
              nom: matchedBrand.nom,
              region: matchedBrand.region,
              imageUrl: matchedBrand.imageUrl
            },
            tequila: matchedTequila ? {
              id: matchedTequila.id,
              name: matchedTequila.name,
              type: matchedTequila.type,
              rating: matchedTequila.rating,
              imageUrl: matchedTequila.imageUrl
            } : undefined
          },
          alternatives: [],
          visionAnalysis: { 
            brand: iconicMatch.brandName, 
            type: iconicMatch.type || null, 
            nom: matchedBrand.nom, 
            confidence: 85, 
            reasoning: 'Identified by distinctive bottle design' 
          },
          imageQuality: { score: 90, issues: [], suggestions: [] },
          detectedText: ['(Identified by bottle design)'],
          message: `Identified ${iconicMatch.brandName} by its iconic bottle design`
        };
      }
    }
    
    return {
      success: false,
      primaryMatch: { found: false, confidence: 0 },
      alternatives: [],
      visionAnalysis: { brand: null, type: null, nom: null, confidence: 0, reasoning: 'No text detected' },
      imageQuality: { score: 50, issues: ['No text visible'], suggestions: ['Take a clearer photo'] },
      detectedText: [],
      message: "Couldn't read any text from the image. Please take a clearer photo of the label."
    };
  }
  
  const detectedType = extractTequilaType(ocrTexts);
  const detectedNOM = extractNOM(ocrTexts);
  console.log('Detected type:', detectedType, 'NOM:', detectedNOM);
  
  const ocrWords = extractWords(ocrTexts.join(' '));
  console.log('OCR words for matching:', ocrWords.slice(0, 30));
  
  const allBrands = await db.select().from(brands).where(sql`status = 'In Production'`);
  console.log('Matching against', allBrands.length, 'brands');
  
  interface ScoredBrand {
    brand: typeof allBrands[0];
    score: number;
  }
  
  const scoredBrands: ScoredBrand[] = [];
  
  for (const brand of allBrands) {
    const brandWords = extractWords(brand.name);
    if (brandWords.length === 0) continue;
    
    const score = matchScore(ocrWords, brandWords);
    
    let nomBonus = 0;
    if (detectedNOM && brand.nom === detectedNOM) {
      nomBonus = 0.2;
    }
    
    const finalScore = Math.min(score + nomBonus, 1.0);
    
    if (finalScore >= 0.5) {
      scoredBrands.push({ brand, score: finalScore });
    }
  }
  
  scoredBrands.sort((a, b) => b.score - a.score);
  console.log('Top brand matches:', scoredBrands.slice(0, 5).map(b => `${b.brand.name} (${Math.round(b.score * 100)}%)`));
  
  if (scoredBrands.length === 0) {
    return {
      success: false,
      primaryMatch: { found: false, confidence: 0 },
      alternatives: [],
      visionAnalysis: { brand: null, type: detectedType, nom: detectedNOM, confidence: 0, reasoning: 'No matching brand found' },
      imageQuality: { score: 80, issues: [], suggestions: [] },
      detectedText: ocrTexts.slice(0, 20),
      message: "Couldn't find a matching brand. Try entering the brand name manually."
    };
  }
  
  const bestBrand = scoredBrands[0];
  const confidencePercent = Math.round(bestBrand.score * 100);
  
  const brandTequilas = await db.select().from(tequilas).where(sql`brand_id = ${bestBrand.brand.id}`);
  
  let matchedTequila = null;
  if (brandTequilas.length > 0) {
    if (detectedType) {
      const typeNorm = normalizeText(detectedType);
      matchedTequila = brandTequilas.find(t => 
        normalizeText(t.type || '').includes(typeNorm) ||
        typeNorm.includes(normalizeText(t.type || ''))
      );
    }
    
    if (!matchedTequila) {
      for (const tequila of brandTequilas) {
        const tequilaWords = extractWords(tequila.name);
        const tScore = matchScore(ocrWords, tequilaWords);
        if (tScore > 0.4) {
          matchedTequila = tequila;
          break;
        }
      }
    }
    
    if (!matchedTequila) {
      matchedTequila = brandTequilas[0];
    }
  }
  
  const alternatives = [];
  for (let i = 1; i < Math.min(scoredBrands.length, 5); i++) {
    const alt = scoredBrands[i];
    const altTequilas = await db.select().from(tequilas).where(sql`brand_id = ${alt.brand.id}`).limit(1);
    alternatives.push({
      id: alt.brand.id,
      name: altTequilas[0]?.name || alt.brand.name,
      brandName: alt.brand.name,
      type: altTequilas[0]?.type || detectedType || 'Unknown',
      confidence: Math.round(alt.score * 100),
      imageUrl: alt.brand.imageUrl
    });
  }
  
  console.log('Best match:', bestBrand.brand.name, '-> tequila:', matchedTequila?.name);
  
  return {
    success: confidencePercent >= 50,
    primaryMatch: {
      found: confidencePercent >= 50,
      confidence: confidencePercent,
      brand: {
        id: bestBrand.brand.id,
        name: bestBrand.brand.name,
        nom: bestBrand.brand.nom,
        region: bestBrand.brand.region,
        imageUrl: bestBrand.brand.imageUrl
      },
      tequila: matchedTequila ? {
        id: matchedTequila.id,
        name: matchedTequila.name,
        type: matchedTequila.type,
        rating: matchedTequila.rating,
        imageUrl: matchedTequila.imageUrl
      } : undefined
    },
    alternatives,
    visionAnalysis: {
      brand: bestBrand.brand.name,
      type: detectedType,
      nom: detectedNOM,
      confidence: bestBrand.score,
      reasoning: `Matched "${bestBrand.brand.name}" from OCR text`
    },
    imageQuality: { score: 85, issues: [], suggestions: [] },
    detectedText: ocrTexts.slice(0, 20),
    message: `Identified: ${bestBrand.brand.name}${matchedTequila ? ` - ${matchedTequila.name}` : ''} with ${confidencePercent}% confidence`
  };
}

// Iconic bottles that can be identified by visual patterns instead of text
const ICONIC_BOTTLE_PATTERNS: { brandName: string; patterns: string[][]; type?: string }[] = [
  {
    brandName: 'Clase Azul',
    patterns: [
      ['blue and white pottery', 'porcelain'],
      ['blue and white pottery', 'vase'],
      ['porcelain', 'blue'],
      ['talavera'],
      ['ceramic', 'blue'],
    ],
    type: 'Reposado'
  },
  {
    brandName: 'Don Julio 1942',
    patterns: [
      ['amber', 'glass bottle'],
    ],
  },
];

interface VisionResult {
  texts: string[];
  labels: string[];
  logos: string[];
}

async function extractWithGoogleVision(imageBase64: string): Promise<VisionResult> {
  const apiKey = process.env.GOOGLE_API_KEY;
  
  if (!apiKey) {
    console.log('No Google API key available');
    return { texts: [], labels: [], logos: [] };
  }
  
  try {
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    console.log('Image base64 length:', base64Data.length, 'chars');
    console.log('Image starts with:', base64Data.substring(0, 50));
    
    if (base64Data.length < 1000) {
      console.log('WARNING: Image data too small, may be corrupted');
    }
    
    const response = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: [{
            image: { content: base64Data },
            features: [
              { type: 'TEXT_DETECTION', maxResults: 100 },
              { type: 'LOGO_DETECTION', maxResults: 20 },
              { type: 'LABEL_DETECTION', maxResults: 20 }
            ]
          }]
        })
      }
    );
    
    const responseText = await response.text();
    console.log('Google Vision API response status:', response.status);
    console.log('Google Vision API response (first 500 chars):', responseText.substring(0, 500));
    
    if (!response.ok) {
      console.error('Google Vision API error:', responseText);
      return { texts: [], labels: [], logos: [] };
    }
    
    const data = JSON.parse(responseText);
    const result = data.responses?.[0];
    
    if (result?.error) {
      console.error('Google Vision returned error:', result.error);
      return { texts: [], labels: [], logos: [] };
    }
    
    const texts: string[] = [];
    const labels: string[] = [];
    const logos: string[] = [];
    
    if (result?.textAnnotations) {
      for (const annotation of result.textAnnotations) {
        if (annotation.description) {
          texts.push(annotation.description);
        }
      }
    }
    
    if (result?.logoAnnotations) {
      for (const logo of result.logoAnnotations) {
        if (logo.description) {
          logos.push(logo.description);
          texts.push(logo.description);
        }
      }
    }
    
    if (result?.labelAnnotations) {
      for (const label of result.labelAnnotations) {
        if (label.description && label.score > 0.5) {
          labels.push(label.description.toLowerCase());
        }
      }
    }
    
    console.log('Detected labels:', labels.slice(0, 10));
    
    return { 
      texts: Array.from(new Set(texts)),
      labels,
      logos
    };
  } catch (error) {
    console.error('Google Vision extraction error:', error);
    return { texts: [], labels: [], logos: [] };
  }
}

function matchIconicBottle(labels: string[]): { brandName: string; type?: string } | null {
  const labelSet = new Set(labels.map(l => l.toLowerCase()));
  
  for (const iconic of ICONIC_BOTTLE_PATTERNS) {
    for (const pattern of iconic.patterns) {
      const allMatch = pattern.every(p => 
        labels.some(l => l.toLowerCase().includes(p))
      );
      if (allMatch) {
        console.log('Matched iconic bottle pattern:', iconic.brandName, 'via', pattern);
        return { brandName: iconic.brandName, type: iconic.type };
      }
    }
  }
  return null;
}

async function extractTextWithGoogleVision(imageBase64: string): Promise<string[]> {
  const result = await extractWithGoogleVision(imageBase64);
  return result.texts;
}
