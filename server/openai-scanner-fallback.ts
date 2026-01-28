import OpenAI from 'openai';
import { db } from "./db";
import { brands, tequilas } from "@shared/schema";
import { sql } from "drizzle-orm";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface VisionAnalysis {
  brand: string | null;
  productLine: string | null;
  type: 'Blanco' | 'Reposado' | 'Añejo' | 'Extra Añejo' | 'Cristalino' | 'Joven' | 'Mezcal' | null;
  nom: string | null;
  agavePercentage: number | null;
  bottleShape: string | null;
  labelColors: string[];
  distinctiveFeatures: string[];
  confidence: number;
  reasoning: string;
}

export interface AlternativeMatch {
  id: number;
  name: string;
  brandName: string;
  type: string;
  confidence: number;
  matchReason: string;
  imageUrl: string | null;
}

export interface ScanResult {
  success: boolean;
  primaryMatch: {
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
      rating: number | null;
      imageUrl: string | null;
    };
  };
  alternatives: AlternativeMatch[];
  visionAnalysis: VisionAnalysis;
  imageQuality: {
    score: number;
    issues: string[];
    suggestions: string[];
  };
  detectedText: string[];
  message: string;
}

export async function analyzeWithOpenAI(base64Image: string): Promise<VisionAnalysis> {
  try {
    // Vivino-style approach: Focus on visible text and label details
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      max_tokens: 2048,
      temperature: 0.1, // Low temperature for accuracy
      messages: [{
        role: "user",
        content: [
          {
            type: "text",
            text: `You are a world-class tequila/mezcal bottle scanner like Vivino. Your task is to identify the bottle in this image.

STEP 1 - READ ALL TEXT ON THE LABEL:
- Read every word you can see on the bottle label
- Pay special attention to: brand names, product names, type indicators (Blanco, Reposado, Añejo, Extra Añejo, Cristalino, Joven, Mezcal)
- Look for NOM numbers (format: NOM-####)
- Note: Text may be in Spanish

STEP 2 - IDENTIFY THE BRAND:
Common tequila brands (prioritize exact matches):
Patrón, Don Julio, Clase Azul, Casamigos, Herradura, Jose Cuervo, Espolón, Fortaleza, 1800, 
Cazadores, Hornitos, El Tesoro, Milagro, Corralejo, Olmeca Altos, Tres Generaciones, 
Codigo 1530, Corazon, Maestro Dobel, G4, Pasote, Arette, Ocho, Siete Leguas, Tapatio, Chinaco, 
Casa Noble, Riazul, Volcán, Cincoro, Teremana, Lobos, DeLeón, Avión, Komos, Gran Centenario, 
El Mayor, Partida, Azuñia, Tierra Noble, Fuenteseca, ArteNOM, Casa Dragones, Astral, Cimarron, 
Cabrito, Lunazul, El Jimador, Tequila 818, Suerte, Tanteo, Cabo Wabo, Sauza, Rey Sol, Peligroso,
Exotico, Pepe Lopez, Montezuma, Two Fingers, Agavero, Don Abraham, Chamucos, Casa Mexico, Rooster Rojo,
Padre Azul, Espanita, Solento, Suavecito, Tierras, Alibre, Cascahuin, Volans, Mi Campo, Nosotros

STEP 3 - CLASSIFY THE TYPE:
- Blanco/Plata/Silver = Clear, unaged (0 days)
- Reposado = Light gold (2-12 months aged)
- Añejo = Amber (1-3 years aged)
- Extra Añejo = Dark amber (3+ years)
- Cristalino = Clear but aged then filtered
- Joven/Gold = Mixto or blend
- Mezcal = Different agave spirit (look for "mezcal" on label)

YOU MUST RESPOND WITH ONLY THIS JSON (no other text):
{
  "brand": "Brand name from label or null if not readable",
  "productLine": "Product variant name or null",
  "type": "Blanco|Reposado|Añejo|Extra Añejo|Cristalino|Joven|Mezcal or null",
  "nom": "4-digit NOM number only or null",
  "agavePercentage": 100,
  "bottleShape": "standard|tall|decanter|unique or null",
  "labelColors": ["color1", "color2"],
  "distinctiveFeatures": ["feature1", "feature2"],
  "confidence": 0.0 to 1.0,
  "reasoning": "I read [TEXT FROM LABEL] and identified this as [BRAND] because..."
}`
          },
          {
            type: "image_url",
            image_url: {
              url: `data:image/jpeg;base64,${base64Image}`,
              detail: "high"
            }
          }
        ]
      }]
    });

    const textContent = response.choices[0]?.message?.content;
    if (!textContent) {
      throw new Error('No response from OpenAI');
    }

    console.log('OpenAI raw response:', textContent.substring(0, 500));

    // Try to extract JSON from the response (handle various formats)
    let parsed;
    
    // First try: direct parse (if response is pure JSON)
    try {
      parsed = JSON.parse(textContent.trim());
    } catch (e) {
      // Not pure JSON, try extraction
    }
    
    // Second try: find JSON between first { and last }
    if (!parsed) {
      try {
        const startIdx = textContent.indexOf('{');
        const endIdx = textContent.lastIndexOf('}');
        if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
          let jsonStr = textContent.slice(startIdx, endIdx + 1);
          // Clean up common issues
          jsonStr = jsonStr.replace(/,\s*}/g, '}').replace(/,\s*]/g, ']');
          parsed = JSON.parse(jsonStr);
        }
      } catch (e) {
        console.log('JSON extraction failed, trying regex...');
      }
    }
    
    // Third try: extract key values using regex
    if (!parsed) {
      console.log('Attempting regex extraction from response');
      const brandMatch = textContent.match(/"brand"\s*:\s*"([^"]+)"/i);
      const typeMatch = textContent.match(/"type"\s*:\s*"([^"]+)"/i);
      const nomMatch = textContent.match(/"nom"\s*:\s*"?(\d{4})"?/i);
      const confMatch = textContent.match(/"confidence"\s*:\s*([\d.]+)/i);
      const reasonMatch = textContent.match(/"reasoning"\s*:\s*"([^"]+)"/i);
      
      if (brandMatch) {
        console.log('Regex extraction found brand:', brandMatch[1]);
        return {
          brand: brandMatch[1],
          productLine: null,
          type: typeMatch ? typeMatch[1] as any : null,
          nom: nomMatch ? nomMatch[1] : null,
          agavePercentage: null,
          bottleShape: null,
          labelColors: [],
          distinctiveFeatures: [],
          confidence: confMatch ? parseFloat(confMatch[1]) : 0.7,
          reasoning: reasonMatch ? reasonMatch[1] : 'Extracted via regex'
        };
      }
      
      return createEmptyVisionResult('Failed to parse AI response');
    }
    
    return {
      brand: parsed.brand || null,
      productLine: parsed.productLine || null,
      type: parsed.type || null,
      nom: parsed.nom || null,
      agavePercentage: parsed.agavePercentage || null,
      bottleShape: parsed.bottleShape || null,
      labelColors: Array.isArray(parsed.labelColors) ? parsed.labelColors : [],
      distinctiveFeatures: Array.isArray(parsed.distinctiveFeatures) ? parsed.distinctiveFeatures : [],
      confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0,
      reasoning: parsed.reasoning || ''
    };

  } catch (error) {
    console.error('OpenAI vision analysis error:', error);
    return createEmptyVisionResult(error instanceof Error ? error.message : 'Unknown error');
  }
}

function createEmptyVisionResult(reason: string): VisionAnalysis {
  return {
    brand: null,
    productLine: null,
    type: null,
    nom: null,
    agavePercentage: null,
    bottleShape: null,
    labelColors: [],
    distinctiveFeatures: [],
    confidence: 0,
    reasoning: reason
  };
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

function levenshteinDistance(s1: string, s2: string): number {
  const m = s1.length;
  const n = s2.length;
  const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));
  
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }
  
  return dp[m][n];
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

function wordOverlapScore(str1: string, str2: string): number {
  const words1 = new Set(normalizeText(str1).split(' ').filter(w => w.length > 2));
  const words2 = new Set(normalizeText(str2).split(' ').filter(w => w.length > 2));
  
  if (words1.size === 0 || words2.size === 0) return 0;
  
  let matches = 0;
  Array.from(words1).forEach(word => {
    if (words2.has(word)) matches++;
  });
  
  return Math.round((matches / Math.min(words1.size, words2.size)) * 100);
}

export async function findBestMatchesOpenAI(vision: VisionAnalysis): Promise<{
  primaryMatch: ScanResult['primaryMatch'];
  alternatives: AlternativeMatch[];
}> {
  if (!vision.brand) {
    return {
      primaryMatch: { found: false, confidence: 0 },
      alternatives: []
    };
  }

  const allBrands = await db.select().from(brands).where(
    sql`status = 'In Production'`
  );

  interface ScoredBrand {
    brand: typeof allBrands[0];
    score: number;
    matchReason: string;
  }

  const scoredBrands: ScoredBrand[] = [];

  for (const brand of allBrands) {
    let score = 0;
    const reasons: string[] = [];

    const nameScore = similarityScore(brand.name, vision.brand);
    const wordScore = wordOverlapScore(brand.name, vision.brand);
    
    const effectiveNameScore = Math.max(nameScore, wordScore);
    
    if (effectiveNameScore >= 90) {
      score += effectiveNameScore;
      reasons.push('Exact brand match');
    } else if (effectiveNameScore >= 70) {
      score += effectiveNameScore * 0.9;
      reasons.push('Strong brand match');
    } else if (effectiveNameScore >= 50) {
      score += effectiveNameScore * 0.7;
      reasons.push('Partial brand match');
    }

    if (vision.nom && brand.nom) {
      if (brand.nom === vision.nom) {
        score += 25;
        reasons.push('NOM verified');
      } else if (brand.nom.includes(vision.nom) || vision.nom.includes(brand.nom)) {
        score += 15;
        reasons.push('NOM partial match');
      }
    }

    if (vision.productLine) {
      const productScore = wordOverlapScore(brand.name, vision.productLine);
      if (productScore > 50) {
        score += 10;
        reasons.push('Product line match');
      }
    }

    score = Math.min(99, Math.round(score * (0.7 + vision.confidence * 0.3)));

    if (score >= 30) {
      scoredBrands.push({
        brand,
        score,
        matchReason: reasons.join(', ') || 'Visual match'
      });
    }
  }

  scoredBrands.sort((a, b) => b.score - a.score);

  const topBrands = scoredBrands.slice(0, 6);

  if (topBrands.length === 0) {
    return {
      primaryMatch: { found: false, confidence: 0 },
      alternatives: []
    };
  }

  const bestBrand = topBrands[0];

  let matchedTequila = null;
  if (vision.productLine || vision.type) {
    const brandTequilas = await db.select().from(tequilas).where(
      sql`brand_id = ${bestBrand.brand.id}`
    );

    let bestTequilaScore = 0;
    for (const tequila of brandTequilas) {
      let tScore = 0;
      
      if (vision.type && tequila.type) {
        if (normalizeText(tequila.type).includes(normalizeText(vision.type))) {
          tScore += 50;
        }
      }
      
      if (vision.productLine) {
        const productMatch = similarityScore(tequila.name, vision.productLine);
        tScore += productMatch * 0.5;
      }
      
      if (tScore > bestTequilaScore) {
        bestTequilaScore = tScore;
        matchedTequila = tequila;
      }
    }
  }

  const alternatives: AlternativeMatch[] = [];
  for (let i = 1; i < topBrands.length; i++) {
    const alt = topBrands[i];
    
    const altTequilas = await db.select().from(tequilas).where(
      sql`brand_id = ${alt.brand.id}`
    ).limit(1);
    
    const altTequila = altTequilas[0];
    
    alternatives.push({
      id: alt.brand.id,
      name: altTequila?.name || alt.brand.name,
      brandName: alt.brand.name,
      type: altTequila?.type || vision.type || 'Unknown',
      confidence: alt.score,
      matchReason: alt.matchReason,
      imageUrl: alt.brand.imageUrl
    });
  }

  return {
    primaryMatch: {
      found: bestBrand.score >= 50,
      confidence: bestBrand.score,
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
    alternatives
  };
}

export async function openAIScan(base64Image: string): Promise<ScanResult> {
  console.log('=== OpenAI Fallback Scanner Starting ===');
  
  const visionAnalysis = await analyzeWithOpenAI(base64Image);
  
  console.log('OpenAI Vision Analysis:', {
    brand: visionAnalysis.brand,
    type: visionAnalysis.type,
    nom: visionAnalysis.nom,
    confidence: visionAnalysis.confidence,
    reasoning: visionAnalysis.reasoning
  });

  const { primaryMatch, alternatives } = await findBestMatchesOpenAI(visionAnalysis);

  let detectedText: string[] = [];
  if (visionAnalysis.brand) detectedText.push(visionAnalysis.brand);
  if (visionAnalysis.productLine) detectedText.push(visionAnalysis.productLine);
  if (visionAnalysis.type) detectedText.push(visionAnalysis.type);
  if (visionAnalysis.nom) detectedText.push(`NOM ${visionAnalysis.nom}`);

  let message = '';
  if (primaryMatch.found && primaryMatch.brand) {
    message = `Identified: ${primaryMatch.brand.name}`;
    if (primaryMatch.tequila) {
      message += ` - ${primaryMatch.tequila.name}`;
    }
    if (visionAnalysis.type) {
      message += ` (${visionAnalysis.type})`;
    }
    message += ` with ${primaryMatch.confidence}% confidence`;
  } else if (alternatives.length > 0) {
    message = `Could not confirm exact match. Did you mean: ${alternatives[0].brandName}?`;
  } else {
    message = 'Unable to identify this bottle. Try taking a clearer photo of the label.';
  }

  return {
    success: primaryMatch.found,
    primaryMatch,
    alternatives,
    visionAnalysis,
    imageQuality: { score: 70, issues: [], suggestions: [] },
    detectedText,
    message
  };
}
