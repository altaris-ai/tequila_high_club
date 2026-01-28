import { storage } from './storage';
import { analyzeImageQuality } from './image-quality-analyzer';
import { matchBrandFromDatabase } from './database-brand-matcher';

interface VisionAnalysis {
  brand: string | null;
  productLine: string | null;
  type: string | null;
  nom: string | null;
  agavePercentage: string | null;
  bottleShape: string | null;
  labelColors: string[];
  distinctiveFeatures: string[];
  confidence: number;
  reasoning: string;
  ocrTexts?: string[];
}

interface ScanResult {
  success: boolean;
  primaryMatch: {
    found: boolean;
    confidence: number;
    matchMethod: string;
    tequila: any | null;
    brand: any | null;
  };
  alternatives: any[];
  visionAnalysis: VisionAnalysis;
  imageQuality: {
    score: number;
    issues: string[];
  };
  message: string;
}

export async function googleVisionScan(imageBase64: string): Promise<ScanResult> {
  console.log('Starting World-Class Google Vision + AI hybrid scan...');
  
  // Step 1: Analyze image quality first
  const imageQuality = await analyzeImageQuality(imageBase64);
  console.log('Image quality score:', imageQuality.score, 'Issues:', imageQuality.issues);
  
  // Step 2: Extract text with Google Vision OCR
  const ocrTexts = await extractTextWithGoogleVision(imageBase64);
  console.log('Google Vision OCR extracted texts:', ocrTexts.slice(0, 15));
  
  // Step 3: Analyze with AI (enhanced prompts)
  const visionAnalysis = await analyzeWithAI(imageBase64, ocrTexts);
  console.log('AI analysis result:', visionAnalysis.brand, visionAnalysis.productLine);
  
  // Step 4: Use database-driven brand matcher with all 2500+ brands
  let matchResult;
  
  // Combine detected brand with OCR texts for maximum matching accuracy
  const searchText = [
    visionAnalysis.brand,
    visionAnalysis.productLine,
    visionAnalysis.type,
    ...ocrTexts.slice(0, 10)
  ].filter(Boolean).join(' ');
  
  console.log('Searching database with:', searchText);
  
  const dbMatch = await matchBrandFromDatabase(searchText, visionAnalysis.brand || undefined);
  
  if (dbMatch && dbMatch.confidence >= 35) {
    // Fetch full brand and tequila data
    const brand = await storage.getBrand(dbMatch.brandId);
    let tequila = null;
    
    if (dbMatch.tequilaId) {
      tequila = await storage.getTequila(dbMatch.tequilaId);
    }
    
    matchResult = {
      primaryMatch: {
        found: true,
        confidence: dbMatch.confidence,
        matchMethod: 'database-match',
        tequila: tequila,
        brand: brand
      },
      alternatives: []
    };
    
    console.log('Database match found:', dbMatch.brandName, 
      dbMatch.tequilaName ? `-> ${dbMatch.tequilaName}` : '', 
      'confidence:', dbMatch.confidence);
  } else {
    // Fallback to legacy matching if database match fails
    matchResult = await matchToDatabase(visionAnalysis, ocrTexts);
  }
  
  return {
    success: true,
    primaryMatch: matchResult.primaryMatch,
    alternatives: matchResult.alternatives,
    visionAnalysis,
    imageQuality: {
      score: imageQuality.score,
      issues: imageQuality.issues
    },
    message: matchResult.primaryMatch.found 
      ? `Identified: ${matchResult.primaryMatch.brand?.name || visionAnalysis.brand}`
      : imageQuality.score < 50 
        ? `Image quality too low. ${imageQuality.suggestions[0] || 'Please try again with better lighting.'}`
        : 'Unable to identify bottle. Try a clearer photo of the label.'
  };
}

async function extractTextWithGoogleVision(imageBase64: string): Promise<string[]> {
  const apiKey = process.env.GOOGLE_API_KEY;
  
  if (!apiKey) {
    console.log('No Google API key, skipping OCR');
    return [];
  }
  
  try {
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    
    const response = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: [{
            image: { content: base64Data },
            features: [
              { type: 'TEXT_DETECTION', maxResults: 50 },
              { type: 'LABEL_DETECTION', maxResults: 20 },
              { type: 'LOGO_DETECTION', maxResults: 10 }
            ]
          }]
        })
      }
    );
    
    if (!response.ok) {
      const error = await response.text();
      console.error('Google Vision API error:', error);
      return [];
    }
    
    const data = await response.json();
    const result = data.responses?.[0];
    
    const texts: string[] = [];
    
    if (result?.textAnnotations) {
      for (const annotation of result.textAnnotations) {
        if (annotation.description) {
          texts.push(annotation.description);
        }
      }
    }
    
    if (result?.labelAnnotations) {
      for (const label of result.labelAnnotations) {
        if (label.description) {
          texts.push(label.description);
        }
      }
    }
    
    if (result?.logoAnnotations) {
      for (const logo of result.logoAnnotations) {
        if (logo.description) {
          texts.push(`LOGO:${logo.description}`);
        }
      }
    }
    
    return Array.from(new Set(texts));
  } catch (error) {
    console.error('Google Vision extraction error:', error);
    return [];
  }
}

async function analyzeWithAI(imageBase64: string, ocrTexts: string[]): Promise<VisionAnalysis> {
  const openAIKey = process.env.OPENAI_API_KEY;
  
  if (!openAIKey) {
    return createAnalysisFromOCR(ocrTexts);
  }
  
  try {
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const mediaType = imageBase64.startsWith('data:image/png') ? 'image/png' : 'image/jpeg';
    
    const ocrContext = ocrTexts.length > 0 
      ? `\n\nOCR detected these texts on the label: ${ocrTexts.slice(0, 30).join(', ')}`
      : '';
    
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        max_tokens: 1000,
        temperature: 0.1,
        messages: [{
          role: 'system',
          content: `You are a world-class tequila and mezcal bottle identification expert with encyclopedic knowledge of every brand.

CRITICAL INSTRUCTIONS - Follow these steps EXACTLY:

STEP 1: FOCUS ON THE LABEL
- Look ONLY at the front label of the bottle
- Ignore background, hands, tables, shadows
- Read the text on the label character by character

STEP 2: IDENTIFY THE BRAND NAME
- The brand name is usually the LARGEST text on the label
- Common brands include: Patrón, Don Julio, Clase Azul, Casa Noble, Casamigos, Código 1530, Herradura, El Tesoro, Fortaleza, G4, Pasote, Siete Leguas, Tapatio, Tequila Ocho, Espolón, Hornitos, 1800, Jose Cuervo, Cazadores, Milagro, Corralejo, Avión, DeLeón, Cincoro, Lobos 1707, Komos, Tears of Llorona, Fuenteseca, ArteNOM, Volans, Terralta, Cascahuin, and hundreds more
- Look for accent marks: Patrón (not Patron), Código (not Codigo), Añejo (not Anejo)

STEP 3: IDENTIFY THE EXPRESSION/VARIANT
- Read the type directly from the label: Blanco, Reposado, Añejo, Extra Añejo, Cristalino, Rosa, Joven, etc.
- Some products have unique names like "1942", "XO Cafe", "Barrel Strength", etc.

STEP 4: FIND THE NOM NUMBER
- Look for "NOM" followed by a 4-digit number (e.g., NOM 1492, NOM 1449)
- This is usually in small text at the bottom of the label

${ocrContext}

Return ONLY valid JSON - no explanation outside the JSON:
{
  "brand": "exact brand name with correct accents",
  "productLine": "expression/variant name exactly as shown",
  "type": "Blanco/Reposado/Añejo/Extra Añejo/Cristalino/Rosa/Joven",
  "nom": "4-digit NOM number or null",
  "agavePercentage": "percentage or null",
  "confidence": 0.0-1.0,
  "reasoning": "what text you read from the label"
}`
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Identify this tequila/mezcal bottle. Read the label text carefully and extract the brand name, expression type, and NOM number.'
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:${mediaType};base64,${base64Data}`,
                detail: 'high'
              }
            }
          ]
        }]
      })
    });
    
    if (!response.ok) {
      console.error('OpenAI API error:', await response.text());
      return createAnalysisFromOCR(ocrTexts);
    }
    
    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    if (!content) {
      return createAnalysisFromOCR(ocrTexts);
    }
    
    const parsed = parseJSON(content);
    
    return {
      brand: parsed.brand || null,
      productLine: parsed.productLine || null,
      type: parsed.type || null,
      nom: parsed.nom || null,
      agavePercentage: parsed.agavePercentage || null,
      bottleShape: null,
      labelColors: [],
      distinctiveFeatures: [],
      confidence: parsed.confidence || 0.7,
      reasoning: parsed.reasoning || 'AI analysis',
      ocrTexts
    };
  } catch (error) {
    console.error('AI analysis error:', error);
    return createAnalysisFromOCR(ocrTexts);
  }
}

function parseJSON(text: string): any {
  try {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end !== -1) {
      return JSON.parse(text.slice(start, end + 1));
    }
  } catch (e) {}
  return {};
}

function createAnalysisFromOCR(ocrTexts: string[]): VisionAnalysis {
  const knownBrands = [
    'Patron', 'Don Julio', 'Clase Azul', 'Casamigos', 'Codigo 1530',
    'Herradura', 'Jose Cuervo', 'Espolon', 'Milagro', 'Cazadores',
    'Fortaleza', 'El Tesoro', 'Ocho', 'G4', 'Pasote', 'Tapatio',
    'Siete Leguas', 'ArteNOM', 'Volcan', 'Lobos', 'Teremana',
    '1800', 'Avion', 'Corralejo', 'Hornitos', 'Sauza', 'Olmeca'
  ];
  
  let foundBrand: string | null = null;
  const textLower = ocrTexts.join(' ').toLowerCase();
  
  for (const brand of knownBrands) {
    if (textLower.includes(brand.toLowerCase())) {
      foundBrand = brand;
      break;
    }
  }
  
  let foundType: string | null = null;
  const types = ['blanco', 'reposado', 'añejo', 'anejo', 'extra añejo', 'cristalino', 'joven'];
  for (const type of types) {
    if (textLower.includes(type)) {
      foundType = type.charAt(0).toUpperCase() + type.slice(1);
      break;
    }
  }
  
  return {
    brand: foundBrand,
    productLine: foundType,
    type: foundType,
    nom: null,
    agavePercentage: null,
    bottleShape: null,
    labelColors: [],
    distinctiveFeatures: [],
    confidence: foundBrand ? 0.6 : 0.3,
    reasoning: 'Analysis from OCR text extraction',
    ocrTexts
  };
}

async function matchToDatabase(vision: VisionAnalysis, ocrTexts: string[]): Promise<{
  primaryMatch: any;
  alternatives: any[];
}> {
  const allBrands = await storage.getBrands();
  const allTequilas = await storage.getTequilas();
  
  let bestMatch: any = null;
  let bestScore = 0;
  const alternatives: any[] = [];
  
  const searchTerms = [
    vision.brand,
    vision.productLine,
    ...ocrTexts.slice(0, 20)
  ].filter(Boolean).map(t => normalizeText(t as string));
  
  for (const brand of allBrands) {
    const brandNameNorm = normalizeText(brand.name);
    let score = 0;
    
    for (const term of searchTerms) {
      if (term.includes(brandNameNorm) || brandNameNorm.includes(term)) {
        score = Math.max(score, 0.9);
      } else {
        const similarity = calculateSimilarity(term, brandNameNorm);
        score = Math.max(score, similarity);
      }
    }
    
    if (score > 0.5) {
      const brandTequilas = allTequilas.filter(t => t.brandId === brand.id);
      
      let matchedTequila = brandTequilas[0];
      if (vision.type || vision.productLine) {
        const typeMatch = brandTequilas.find(t => {
          const tType = normalizeText(t.type || '');
          const tName = normalizeText(t.name || '');
          const searchType = normalizeText(vision.type || vision.productLine || '');
          return tType.includes(searchType) || tName.includes(searchType);
        });
        if (typeMatch) matchedTequila = typeMatch;
      }
      
      const matchData = {
        found: true,
        confidence: Math.round(score * 100),
        matchMethod: 'google_vision_hybrid',
        tequila: matchedTequila || null,
        brand
      };
      
      if (score > bestScore) {
        if (bestMatch) alternatives.push(bestMatch);
        bestMatch = matchData;
        bestScore = score;
      } else {
        alternatives.push(matchData);
      }
    }
  }
  
  if (!bestMatch) {
    return {
      primaryMatch: {
        found: false,
        confidence: 0,
        matchMethod: 'google_vision_hybrid',
        tequila: null,
        brand: null
      },
      alternatives: alternatives.slice(0, 5)
    };
  }
  
  return {
    primaryMatch: bestMatch,
    alternatives: alternatives.slice(0, 5)
  };
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, '')
    .trim();
}

function calculateSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  if (a.length === 0 || b.length === 0) return 0;
  
  const maxLen = Math.max(a.length, b.length);
  const distance = levenshteinDistance(a, b);
  return 1 - (distance / maxLen);
}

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
