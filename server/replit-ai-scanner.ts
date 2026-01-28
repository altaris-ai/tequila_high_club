import OpenAI from 'openai';
import { db } from "./db";
import { brands, tequilas } from "@shared/schema";
import { sql, ilike, or } from "drizzle-orm";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY || process.env.OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

interface VisionAnalysis {
  brand: string | null;
  productLine: string | null;
  type: string | null;
  nom: string | null;
  confidence: number;
  reasoning: string;
}

interface ScanResult {
  success: boolean;
  primaryMatch: {
    found: boolean;
    confidence: number;
    brand?: any;
    tequila?: any;
  };
  alternatives: any[];
  visionAnalysis: VisionAnalysis;
  imageQuality: {
    score: number;
    issues: string[];
    suggestions: string[];
  };
  detectedText: string[];
  message: string;
}

export async function replitAIScan(base64Image: string): Promise<ScanResult> {
  console.log('=== Replit AI Scanner Starting ===');
  
  const cleanBase64 = base64Image.replace(/^data:image\/\w+;base64,/, '');
  
  let visionAnalysis: VisionAnalysis = {
    brand: null,
    productLine: null,
    type: null,
    nom: null,
    confidence: 0,
    reasoning: ''
  };
  
  try {
    console.log('Calling Replit AI with vision...');
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      max_tokens: 1024,
      messages: [{
        role: "user",
        content: [
          {
            type: "text",
            text: `You are a tequila bottle identification expert. Look at this bottle and tell me:

1. What brand is this? (Read the label carefully)
2. What type is it? (Blanco, Reposado, Añejo, Extra Añejo, or Cristalino)
3. Any NOM number visible? (4 digits)

IMPORTANT: Focus on reading the TEXT on the label. Common brands include:
Patron, Don Julio, Clase Azul, Casamigos, Codigo 1530, 1800, Herradura, Jose Cuervo, Espolon, Fortaleza, Cazadores, Hornitos, El Tesoro, Milagro, Corralejo

Respond in this exact JSON format:
{"brand": "Brand Name", "type": "Blanco/Reposado/Añejo/Extra Añejo/Cristalino", "nom": "1234 or null", "confidence": 0.0-1.0, "reasoning": "I see the text X on the label..."}`
          },
          {
            type: "image_url",
            image_url: {
              url: `data:image/jpeg;base64,${cleanBase64}`,
              detail: "high"
            }
          }
        ]
      }]
    });

    const textContent = response.choices[0]?.message?.content;
    console.log('Replit AI raw response:', textContent?.substring(0, 300));
    
    if (textContent) {
      try {
        const startIdx = textContent.indexOf('{');
        const endIdx = textContent.lastIndexOf('}');
        if (startIdx !== -1 && endIdx !== -1) {
          const jsonStr = textContent.slice(startIdx, endIdx + 1);
          const parsed = JSON.parse(jsonStr);
          visionAnalysis = {
            brand: parsed.brand || null,
            productLine: parsed.productLine || null,
            type: parsed.type || null,
            nom: parsed.nom || null,
            confidence: parsed.confidence || 0.7,
            reasoning: parsed.reasoning || ''
          };
          console.log('Parsed vision analysis:', visionAnalysis.brand, visionAnalysis.type);
        }
      } catch (parseError) {
        console.log('JSON parse failed, trying regex extraction');
        const brandMatch = textContent.match(/"brand"\s*:\s*"([^"]+)"/i);
        if (brandMatch) {
          visionAnalysis.brand = brandMatch[1];
          visionAnalysis.confidence = 0.6;
        }
      }
    }
  } catch (error: any) {
    console.error('Replit AI vision error:', error.message);
    visionAnalysis.reasoning = error.message;
  }
  
  if (!visionAnalysis.brand) {
    return {
      success: false,
      primaryMatch: { found: false, confidence: 0 },
      alternatives: [],
      visionAnalysis,
      imageQuality: { score: 70, issues: [], suggestions: [] },
      detectedText: [],
      message: "Unable to identify this bottle. Try taking a clearer photo of the label."
    };
  }
  
  console.log('Searching database for brand:', visionAnalysis.brand);
  const { primaryMatch, alternatives } = await findBrandInDatabase(visionAnalysis);
  
  let message = '';
  if (primaryMatch.found && primaryMatch.brand) {
    message = `Identified: ${primaryMatch.brand.name}`;
    if (primaryMatch.tequila) {
      message += ` - ${primaryMatch.tequila.name}`;
    }
    message += ` with ${primaryMatch.confidence}% confidence`;
  } else {
    message = "Unable to find this brand in our database.";
  }
  
  return {
    success: primaryMatch.found,
    primaryMatch,
    alternatives,
    visionAnalysis,
    imageQuality: { score: 85, issues: [], suggestions: [] },
    detectedText: [visionAnalysis.brand, visionAnalysis.type].filter(Boolean) as string[],
    message
  };
}

async function findBrandInDatabase(vision: VisionAnalysis): Promise<{
  primaryMatch: ScanResult['primaryMatch'];
  alternatives: any[];
}> {
  const searchBrand = vision.brand!;
  const normalizedSearch = normalizeText(searchBrand);
  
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
    const normalizedBrandName = normalizeText(brand.name);
    
    if (normalizedBrandName.length < 3) continue;
    
    let score = 0;
    const reasons: string[] = [];
    
    if (normalizedBrandName === normalizedSearch) {
      score = 100;
      reasons.push('Exact match');
    } else if (normalizedBrandName.includes(normalizedSearch) || normalizedSearch.includes(normalizedBrandName)) {
      const shorter = Math.min(normalizedBrandName.length, normalizedSearch.length);
      const longer = Math.max(normalizedBrandName.length, normalizedSearch.length);
      score = Math.round((shorter / longer) * 90);
      reasons.push('Substring match');
    } else {
      const words1 = normalizedSearch.split(' ').filter(w => w.length > 2);
      const words2 = normalizedBrandName.split(' ').filter(w => w.length > 2);
      let wordMatches = 0;
      for (const w1 of words1) {
        for (const w2 of words2) {
          if (w1 === w2 || w1.includes(w2) || w2.includes(w1)) {
            wordMatches++;
            break;
          }
        }
      }
      if (wordMatches > 0) {
        score = Math.round((wordMatches / Math.max(words1.length, 1)) * 80);
        reasons.push('Word overlap');
      }
    }
    
    if (vision.nom && brand.nom === vision.nom) {
      score += 20;
      reasons.push('NOM verified');
    }
    
    score = Math.min(99, Math.round(score * (0.7 + vision.confidence * 0.3)));
    
    if (score >= 40) {
      scoredBrands.push({
        brand,
        score,
        matchReason: reasons.join(', ')
      });
    }
  }
  
  scoredBrands.sort((a, b) => b.score - a.score);
  const topBrands = scoredBrands.slice(0, 5);
  
  if (topBrands.length === 0) {
    return {
      primaryMatch: { found: false, confidence: 0 },
      alternatives: []
    };
  }
  
  const bestBrand = topBrands[0];
  
  let matchedTequila = null;
  const brandTequilas = await db.select().from(tequilas).where(
    sql`brand_id = ${bestBrand.brand.id}`
  );
  
  if (brandTequilas.length > 0) {
    if (vision.type) {
      const normalizedType = normalizeText(vision.type);
      matchedTequila = brandTequilas.find(t => 
        normalizeText(t.type || '').includes(normalizedType) ||
        normalizedType.includes(normalizeText(t.type || ''))
      );
    }
    if (!matchedTequila) {
      matchedTequila = brandTequilas[0];
    }
  }
  
  const alternatives = [];
  for (let i = 1; i < topBrands.length; i++) {
    const alt = topBrands[i];
    const altTequilas = await db.select().from(tequilas).where(
      sql`brand_id = ${alt.brand.id}`
    ).limit(1);
    
    alternatives.push({
      id: alt.brand.id,
      name: altTequilas[0]?.name || alt.brand.name,
      brandName: alt.brand.name,
      type: altTequilas[0]?.type || vision.type || 'Unknown',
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

function normalizeText(text: string): string {
  return text
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
