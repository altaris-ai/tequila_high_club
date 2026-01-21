import Anthropic from '@anthropic-ai/sdk';
import { db } from "./db";
import { brands, tequilas } from "@shared/schema";
import { sql, ilike, or } from "drizzle-orm";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export interface VisionAnalysis {
  brand: string | null;
  productLine: string | null;
  type: 'Blanco' | 'Reposado' | 'Añejo' | 'Extra Añejo' | 'Cristalino' | 'Joven' | 'Mezcal' | null;
  nom: string | null;
  agavePercentage: number | null;
  bottleShape: 'standard' | 'tall' | 'short' | 'decanter' | 'skull' | 'hand-painted' | 'unique' | null;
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

export interface WorldClassScanResult {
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

export async function analyzeWithEnhancedVision(base64Image: string): Promise<VisionAnalysis> {
  try {
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2048,
      messages: [{
        role: "user",
        content: [
          {
            type: "text",
            text: `You are a world-class tequila sommelier and bottle identification expert. Analyze this bottle image with extreme precision.

CRITICAL IDENTIFICATION POINTS:
1. **Brand Name**: Look for the producer name prominently displayed. Common formats:
   - Large text at top of label (e.g., "PATRÓN", "DON JULIO")
   - Stylized/artistic text (e.g., "Clase Azul" in script)
   - Multiple words (e.g., "Casa Noble", "El Tesoro")

2. **Product Line**: The specific variant within the brand:
   - Age expressions: Blanco, Reposado, Añejo, Extra Añejo
   - Special editions: 1942, Real, Selección Suprema
   - Sub-brands: Casamigos Mezcal, Patrón XO Cafe

3. **Type Classification**:
   - Blanco/Plata/Silver: Clear, unaged or <2 months
   - Reposado: Light gold, 2-12 months aging
   - Añejo: Amber, 1-3 years aging
   - Extra Añejo: Dark amber, 3+ years
   - Cristalino: Clear but aged (filtered)
   - Joven/Gold: Mixed or young
   - Mezcal: Smoky agave spirit (different category)

4. **NOM Number**: 4-digit code (e.g., "NOM 1492" or just "1492")
   - Usually on back label or bottom of front label
   - Identifies the distillery

5. **Agave Percentage**: Look for "100% de Agave" or "100% Puro de Agave"
   - If not stated, likely mixto (51% agave)

6. **Visual Characteristics**:
   - Bottle shape (standard, decanter, skull, hand-painted ceramic)
   - Label design (colors, textures, embossing)
   - Distinctive features (ribbons, wax seals, embossing)

MAJOR TEQUILA BRANDS TO RECOGNIZE (100+ brands):
Patrón, Don Julio, Clase Azul, Casamigos, Herradura, Jose Cuervo, Espolón, Fortaleza, 1800, Cazadores, Hornitos, El Tesoro, Milagro, Corralejo, Olmeca Altos, Tres Generaciones, Codigo 1530, Maestro Dobel, G4, Pasote, Arette, Ocho, Siete Leguas, Tapatio, Chinaco, Casa Noble, Riazul, Volcán de Mi Tierra, Cincoro, Teremana, Lobos 1707, DeLeón, Avión, Komos, Gran Centenario, El Mayor, Partida, Azuñia, Tierra Noble, Tequila Ocho, Fuenteseca, ArteNOM, Tears of Llorona, Casa Dragones, Rey Sol, Don Nacho, Astral, Cimarron, Cabrito, Lunazul, El Jimador, Cazcanes, Calle 23, Suerte, Cascahuin, Don Fulano, Tequila Cabeza, El Bandido, Los Arango, Lalo, Villa Lobos, Don Abraham, La Gritona, Mi Campo, Tequilera Santo Domingo, Volcan, Terralta, KAH, Dos Armadillos, Ojo de Tigre, Peligroso, Aldez, El Tequileño, Don Ramón, Suave, Tequila 512, Chamucos, Tanteo, Dulce Vida, Mitre, T1, Don Fermin, Gran Orendain, Santo Mezquila, Tanteo, Camarena, Sauza, Don Lorenzo, Hotel California, El Tequileño, Toro de Lidia, Enemigo, Playa Real, Corazón, Real Del Valle, Pura Sangre, Pueblo Viejo, Sol de Mexico, 4 Copas, Rudo, Mezcales de Leyenda, Del Maguey, Montelobos, Ilegal, Banhez, Bozal, Vago, El Silencio, Union, Gracias a Dios, 400 Conejos, Los Danzantes, Fidencio, Pierde Almas, Rey Campero, Alipús, Mezcal Koch, Nuestra Soledad, El Jolgorio

RESPOND IN THIS EXACT JSON FORMAT:
{
  "brand": "Exact brand name or null",
  "productLine": "Specific product/variant or null",
  "type": "Blanco|Reposado|Añejo|Extra Añejo|Cristalino|Joven|Mezcal or null",
  "nom": "4-digit number only or null",
  "agavePercentage": 100 or 51 or null,
  "bottleShape": "standard|tall|short|decanter|skull|hand-painted|unique or null",
  "labelColors": ["primary color", "secondary color"],
  "distinctiveFeatures": ["feature1", "feature2"],
  "confidence": 0.0 to 1.0,
  "reasoning": "Detailed explanation of identification"
}`
          },
          {
            type: "image",
            source: {
              type: "base64",
              media_type: "image/jpeg",
              data: base64Image
            }
          }
        ]
      }]
    });

    const textContent = response.content[0];
    if (textContent.type !== 'text') {
      throw new Error('Unexpected response type');
    }

    const jsonMatch = textContent.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return createEmptyVisionResult('Failed to parse AI response');
    }

    const parsed = JSON.parse(jsonMatch[0]);
    
    return {
      brand: parsed.brand || null,
      productLine: parsed.productLine || null,
      type: parsed.type || null,
      nom: parsed.nom || null,
      agavePercentage: parsed.agavePercentage || null,
      bottleShape: parsed.bottleShape || null,
      labelColors: parsed.labelColors || [],
      distinctiveFeatures: parsed.distinctiveFeatures || [],
      confidence: parsed.confidence || 0,
      reasoning: parsed.reasoning || ''
    };

  } catch (error) {
    console.error('Enhanced vision analysis error:', error);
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

export async function analyzeImageQuality(base64Image: string): Promise<{score: number; issues: string[]; suggestions: string[]}> {
  try {
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 512,
      messages: [{
        role: "user",
        content: [
          {
            type: "text",
            text: `Analyze this bottle image for scanning quality. Rate the image quality and identify any issues.

Check for:
- Label visibility and clarity
- Lighting (too dark, too bright, glare)
- Focus (blur, motion blur)
- Angle (front-facing is best)
- Obstructions (fingers, other objects)

RESPOND IN JSON:
{
  "score": 0-100,
  "issues": ["issue1", "issue2"],
  "suggestions": ["suggestion1", "suggestion2"]
}`
          },
          {
            type: "image",
            source: {
              type: "base64",
              media_type: "image/jpeg",
              data: base64Image
            }
          }
        ]
      }]
    });

    const textContent = response.content[0];
    if (textContent.type !== 'text') {
      return { score: 50, issues: [], suggestions: [] };
    }

    const jsonMatch = textContent.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return { score: 50, issues: [], suggestions: [] };
    }

    const parsed = JSON.parse(jsonMatch[0]);
    return {
      score: parsed.score || 50,
      issues: parsed.issues || [],
      suggestions: parsed.suggestions || []
    };
  } catch (error) {
    console.error('Image quality analysis error:', error);
    return { score: 50, issues: ['Analysis failed'], suggestions: ['Try with a clearer image'] };
  }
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

export async function findBestMatches(vision: VisionAnalysis): Promise<{
  primaryMatch: WorldClassScanResult['primaryMatch'];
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

  // Get top 6 to have 1 primary + 5 alternatives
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

export async function worldClassScan(base64Image: string): Promise<WorldClassScanResult> {
  console.log('=== World Class Scanner Starting ===');
  
  const [visionAnalysis, imageQuality] = await Promise.all([
    analyzeWithEnhancedVision(base64Image),
    analyzeImageQuality(base64Image)
  ]);
  
  console.log('Vision Analysis:', {
    brand: visionAnalysis.brand,
    type: visionAnalysis.type,
    nom: visionAnalysis.nom,
    confidence: visionAnalysis.confidence,
    reasoning: visionAnalysis.reasoning
  });
  
  console.log('Image Quality:', imageQuality);

  if (imageQuality.score < 30) {
    return {
      success: false,
      primaryMatch: { found: false, confidence: 0 },
      alternatives: [],
      visionAnalysis,
      imageQuality,
      detectedText: [],
      message: `Image quality too low (${imageQuality.score}/100). ${imageQuality.suggestions.join(' ')}`
    };
  }

  const { primaryMatch, alternatives } = await findBestMatches(visionAnalysis);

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
    imageQuality,
    detectedText,
    message
  };
}

export async function multiImageScan(images: {front?: string; back?: string; full?: string}): Promise<WorldClassScanResult> {
  console.log('=== Multi-Image Scan Starting ===');
  
  const results: VisionAnalysis[] = [];
  
  if (images.front) {
    const frontAnalysis = await analyzeWithEnhancedVision(images.front);
    results.push(frontAnalysis);
  }
  
  if (images.back) {
    const backAnalysis = await analyzeWithEnhancedVision(images.back);
    results.push(backAnalysis);
  }
  
  if (images.full) {
    const fullAnalysis = await analyzeWithEnhancedVision(images.full);
    results.push(fullAnalysis);
  }

  const mergedVision: VisionAnalysis = {
    brand: null,
    productLine: null,
    type: null,
    nom: null,
    agavePercentage: null,
    bottleShape: null,
    labelColors: [],
    distinctiveFeatures: [],
    confidence: 0,
    reasoning: ''
  };

  let maxConfidence = 0;
  for (const result of results) {
    if (result.brand && (!mergedVision.brand || result.confidence > maxConfidence)) {
      mergedVision.brand = result.brand;
      maxConfidence = result.confidence;
    }
    if (result.productLine && !mergedVision.productLine) mergedVision.productLine = result.productLine;
    if (result.type && !mergedVision.type) mergedVision.type = result.type;
    if (result.nom && !mergedVision.nom) mergedVision.nom = result.nom;
    if (result.agavePercentage && !mergedVision.agavePercentage) mergedVision.agavePercentage = result.agavePercentage;
    if (result.bottleShape && !mergedVision.bottleShape) mergedVision.bottleShape = result.bottleShape;
    
    mergedVision.labelColors = Array.from(new Set([...mergedVision.labelColors, ...result.labelColors]));
    mergedVision.distinctiveFeatures = Array.from(new Set([...mergedVision.distinctiveFeatures, ...result.distinctiveFeatures]));
    
    if (result.reasoning) {
      mergedVision.reasoning += (mergedVision.reasoning ? ' | ' : '') + result.reasoning;
    }
  }

  mergedVision.confidence = Math.min(0.99, maxConfidence * 1.15);

  const { primaryMatch, alternatives } = await findBestMatches(mergedVision);

  let detectedText: string[] = [];
  if (mergedVision.brand) detectedText.push(mergedVision.brand);
  if (mergedVision.productLine) detectedText.push(mergedVision.productLine);
  if (mergedVision.type) detectedText.push(mergedVision.type);
  if (mergedVision.nom) detectedText.push(`NOM ${mergedVision.nom}`);

  let message = '';
  if (primaryMatch.found && primaryMatch.brand) {
    message = `Identified: ${primaryMatch.brand.name}`;
    if (primaryMatch.tequila) {
      message += ` - ${primaryMatch.tequila.name}`;
    }
    message += ` with ${primaryMatch.confidence}% confidence (multi-image verification)`;
  } else if (alternatives.length > 0) {
    message = `Could not confirm exact match. Did you mean: ${alternatives[0].brandName}?`;
  } else {
    message = 'Unable to identify this bottle. Try taking clearer photos.';
  }

  return {
    success: primaryMatch.found,
    primaryMatch,
    alternatives,
    visionAnalysis: mergedVision,
    imageQuality: { score: 80, issues: [], suggestions: [] },
    detectedText,
    message
  };
}
