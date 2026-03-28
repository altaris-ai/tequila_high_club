import Anthropic from '@anthropic-ai/sdk';
import { db } from "./db";
import { brands } from "@shared/schema";
import { sql } from "drizzle-orm";

// Claude Vision + Google OCR integration for Tequila Bottle Scanning
// Primary: Claude claude-sonnet-4-20250514 for semantic understanding
// Fallback: Google Cloud Vision OCR for text detection

const anthropic = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

export interface ClaudeVisionResult {
  success: boolean;
  brand: string | null;
  product: string | null;
  type: string | null;
  nom: string | null;
  confidence: number;
  description: string;
  rawResponse: string;
}

export interface HybridScanResult {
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
  };
  matchDetails: {
    claudeVision: ClaudeVisionResult | null;
    ocrTexts: string[];
    combinedConfidence: number;
  };
  message: string;
}

export async function analyzeBottleWithClaude(base64Image: string): Promise<ClaudeVisionResult> {
  if (!anthropic) {
    return {
      success: false,
      brand: null,
      product: null,
      type: null,
      nom: null,
      confidence: 0,
      description: 'Claude Vision not configured (ANTHROPIC_API_KEY not set)',
      rawResponse: '',
    };
  }
  try {
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      messages: [{
        role: "user",
        content: [
          {
            type: "text",
            text: `You are a tequila expert analyzing a bottle image. Identify this tequila bottle and extract the following information:

1. Brand name (the tequila producer/brand)
2. Product name (specific product line if visible)
3. Type (Blanco/Plata, Reposado, Añejo, Extra Añejo, Cristalino, or other)
4. NOM number (4-digit Mexican distillery registration number, usually printed as "NOM XXXX")

Be precise with brand names. Common tequila brands include: Patrón, Don Julio, Clase Azul, Casamigos, Herradura, Jose Cuervo, Espolón, Fortaleza, 1800, Cazadores, Hornitos, El Tesoro, Milagro, Corralejo, Olmeca Altos, Tres Generaciones, Codigo 1530, Maestro Dobel, G4, Pasote, Arette, Ocho, Siete Leguas, Tapatio, Chinaco, Casa Noble, Riazul, Volcán de Mi Tierra, Cincoro, and many others.

Respond in this exact JSON format only, no other text:
{
  "brand": "Brand Name or null if not identifiable",
  "product": "Product Line or null",
  "type": "Blanco/Reposado/Añejo/Extra Añejo/Cristalino or null",
  "nom": "XXXX or null",
  "confidence": 0.0 to 1.0,
  "description": "Brief description of what you see"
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

    const rawResponse = textContent.text;
    
    // Parse JSON response
    const jsonMatch = rawResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('Claude Vision: Could not parse JSON from response:', rawResponse);
      return {
        success: false,
        brand: null,
        product: null,
        type: null,
        nom: null,
        confidence: 0,
        description: 'Failed to parse response',
        rawResponse
      };
    }

    const parsed = JSON.parse(jsonMatch[0]);
    
    return {
      success: true,
      brand: parsed.brand || null,
      product: parsed.product || null,
      type: parsed.type || null,
      nom: parsed.nom || null,
      confidence: parsed.confidence || 0,
      description: parsed.description || '',
      rawResponse
    };

  } catch (error) {
    console.error('Claude Vision analysis error:', error);
    return {
      success: false,
      brand: null,
      product: null,
      type: null,
      nom: null,
      confidence: 0,
      description: error instanceof Error ? error.message : 'Unknown error',
      rawResponse: ''
    };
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
  
  // Levenshtein distance for fuzzy matching
  const matrix: number[][] = [];
  for (let i = 0; i <= s2.length; i++) matrix[i] = [i];
  for (let j = 0; j <= s1.length; j++) matrix[0][j] = j;
  
  for (let i = 1; i <= s2.length; i++) {
    for (let j = 1; j <= s1.length; j++) {
      if (s2.charAt(i - 1) === s1.charAt(j - 1)) {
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
  
  const distance = matrix[s2.length][s1.length];
  const maxLen = Math.max(s1.length, s2.length);
  return Math.round((1 - distance / maxLen) * 100);
}

export async function matchClaudeResultToDatabase(
  claudeResult: ClaudeVisionResult
): Promise<HybridScanResult> {
  if (!claudeResult.success || !claudeResult.brand) {
    return {
      found: false,
      confidence: 0,
      matchDetails: {
        claudeVision: claudeResult,
        ocrTexts: [],
        combinedConfidence: 0
      },
      message: claudeResult.description || 'Could not identify bottle'
    };
  }

  console.log('=== Claude Vision Scanner Debug ===');
  console.log('Detected brand:', claudeResult.brand);
  console.log('Detected type:', claudeResult.type);
  console.log('Detected NOM:', claudeResult.nom);
  console.log('Claude confidence:', claudeResult.confidence);

  // Get all brands from database
  const allBrands = await db.select().from(brands).where(
    sql`status = 'In Production'`
  );

  // Score each brand against Claude's detection
  interface BrandScore {
    brand: typeof allBrands[0];
    score: number;
    nameScore: number;
    nomScore: number;
  }

  const scoredBrands: BrandScore[] = [];

  for (const brand of allBrands) {
    let nameScore = similarityScore(brand.name, claudeResult.brand);
    let nomScore = 0;

    // NOM matching
    if (claudeResult.nom && brand.nom) {
      if (brand.nom === claudeResult.nom) {
        nomScore = 100;
      } else if (brand.nom.includes(claudeResult.nom) || claudeResult.nom.includes(brand.nom)) {
        nomScore = 80;
      }
    }

    // Calculate combined score based on name match strength
    // Prioritize name matching - strong name matches should score high even without NOM
    let totalScore: number;
    
    if (nameScore >= 90) {
      // Excellent name match - start high, NOM is bonus
      totalScore = nameScore;
      if (nomScore === 100) totalScore = Math.min(99, totalScore + 5);
    } else if (nameScore >= 80) {
      // Good name match - NOM provides moderate boost
      totalScore = nomScore === 100 ? 
        Math.min(99, nameScore + 10) : 
        nameScore;
    } else if (nameScore >= 60) {
      // Moderate name match - NOM is important
      totalScore = Math.round((nameScore * 0.6) + (nomScore * 0.4));
      if (nomScore === 100) totalScore = Math.min(99, totalScore + 10);
    } else {
      // Weak name match - rely heavily on NOM
      totalScore = Math.round((nameScore * 0.4) + (nomScore * 0.6));
    }
    
    // Apply Claude's confidence boost for high-confidence detections
    if (claudeResult.confidence >= 0.85 && nameScore >= 80) {
      totalScore = Math.min(99, totalScore + 8);
    } else if (claudeResult.confidence >= 0.7 && nameScore >= 70) {
      totalScore = Math.min(99, totalScore + 5);
    }

    if (totalScore >= 30) {
      scoredBrands.push({ brand, score: totalScore, nameScore, nomScore });
    }
  }

  scoredBrands.sort((a, b) => b.score - a.score);

  console.log('Top database matches:');
  scoredBrands.slice(0, 5).forEach((s, i) => {
    console.log(`${i + 1}. ${s.brand.name} - Score: ${s.score} (name: ${s.nameScore}, nom: ${s.nomScore})`);
  });

  const MIN_CONFIDENCE = 50;

  if (scoredBrands.length === 0 || scoredBrands[0].score < MIN_CONFIDENCE) {
    return {
      found: false,
      confidence: scoredBrands.length > 0 ? scoredBrands[0].score : 0,
      matchDetails: {
        claudeVision: claudeResult,
        ocrTexts: [],
        combinedConfidence: scoredBrands.length > 0 ? scoredBrands[0].score : 0
      },
      message: `Claude detected "${claudeResult.brand}" but couldn't find a confident match in database. Best guess: ${scoredBrands[0]?.brand.name || 'Unknown'}`
    };
  }

  const bestMatch = scoredBrands[0];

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
    matchDetails: {
      claudeVision: claudeResult,
      ocrTexts: [],
      combinedConfidence: bestMatch.score
    },
    message: `Identified: ${bestMatch.brand.name}${claudeResult.type ? ` - ${claudeResult.type}` : ''}`
  };
}

export async function hybridBottleScan(
  base64Image: string,
  ocrTexts: string[] = []
): Promise<HybridScanResult> {
  // First, try Claude Vision analysis
  const claudeResult = await analyzeBottleWithClaude(base64Image);
  
  if (claudeResult.success && claudeResult.confidence >= 0.6) {
    // High confidence from Claude - use it directly
    const result = await matchClaudeResultToDatabase(claudeResult);
    result.matchDetails.ocrTexts = ocrTexts;
    return result;
  }

  // If Claude has low confidence, we can still try to match
  if (claudeResult.brand) {
    const result = await matchClaudeResultToDatabase(claudeResult);
    result.matchDetails.ocrTexts = ocrTexts;
    
    // Lower the reported confidence since Claude wasn't confident
    if (result.found) {
      result.confidence = Math.round(result.confidence * 0.8);
    }
    
    return result;
  }

  // Claude couldn't identify - fall back to OCR-based intelligent scanner
  let textsToMatch = ocrTexts;
  
  // If no OCR texts provided, try Google Cloud Vision
  if (!textsToMatch || textsToMatch.length === 0) {
    console.log('No OCR texts provided, attempting Google Cloud Vision OCR...');
    try {
      const vision = await import('@google-cloud/vision');
      const client = new vision.ImageAnnotatorClient({
        apiKey: process.env.GOOGLE_API_KEY
      });
      
      const [visionResult] = await client.textDetection({
        image: { content: base64Image }
      });
      
      const detections = visionResult.textAnnotations;
      if (detections && detections.length > 0) {
        textsToMatch = detections
          .map((text: any) => text.description || '')
          .filter((text: string) => text.length > 0);
        console.log('Google Vision detected texts:', textsToMatch.slice(0, 10));
      }
    } catch (ocrError) {
      console.error('Google Cloud Vision OCR fallback failed:', ocrError);
    }
  }
  
  if (textsToMatch && textsToMatch.length > 0) {
    console.log('Claude Vision unavailable/failed, falling back to OCR matching with texts:', textsToMatch.slice(0, 5));
    const { matchBrandFromOCR } = await import('./intelligent-scanner');
    const ocrResult = await matchBrandFromOCR(textsToMatch);
    
    return {
      found: ocrResult.found,
      confidence: ocrResult.confidence,
      brand: ocrResult.brand,
      matchDetails: {
        claudeVision: claudeResult,
        ocrTexts: textsToMatch,
        combinedConfidence: ocrResult.confidence
      },
      message: ocrResult.message
    };
  }

  // No Claude and no OCR texts
  return {
    found: false,
    confidence: 0,
    matchDetails: {
      claudeVision: claudeResult,
      ocrTexts: [],
      combinedConfidence: 0
    },
    message: 'Could not identify this bottle. Please try with a clearer image of the label.'
  };
}
