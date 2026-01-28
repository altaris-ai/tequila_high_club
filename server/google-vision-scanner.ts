import { storage } from './storage';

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
  console.log('Starting Google Vision + AI hybrid scan...');
  
  const ocrTexts = await extractTextWithGoogleVision(imageBase64);
  console.log('Google Vision OCR extracted texts:', ocrTexts.slice(0, 15));
  
  const visionAnalysis = await analyzeWithAI(imageBase64, ocrTexts);
  console.log('AI analysis result:', visionAnalysis.brand, visionAnalysis.productLine);
  
  const matchResult = await matchToDatabase(visionAnalysis, ocrTexts);
  
  return {
    success: true,
    primaryMatch: matchResult.primaryMatch,
    alternatives: matchResult.alternatives,
    visionAnalysis,
    imageQuality: { score: 85, issues: [] },
    message: matchResult.primaryMatch.found 
      ? `Identified: ${matchResult.primaryMatch.brand?.name || visionAnalysis.brand}`
      : 'Unable to identify bottle'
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
        messages: [{
          role: 'user',
          content: [
            {
              type: 'text',
              text: `You are an expert tequila sommelier. Analyze this tequila bottle image and identify:
1. Brand name (exactly as shown on bottle)
2. Product line/expression (Blanco, Reposado, Añejo, Extra Añejo, Cristalino, etc.)
3. Type category
4. NOM number if visible
5. Agave percentage if visible

${ocrContext}

Return ONLY valid JSON:
{
  "brand": "exact brand name",
  "productLine": "expression/variant",
  "type": "Blanco/Reposado/Añejo/etc",
  "nom": "NOM number or null",
  "agavePercentage": "percentage or null",
  "confidence": 0.0-1.0,
  "reasoning": "brief explanation"
}`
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
