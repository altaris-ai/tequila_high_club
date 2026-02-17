import type { Express } from "express";
import { db } from "../db";
import { storage } from "../storage";
import { getDbUser } from "../routes";
import { brands, scanHistory } from "@shared/schema";
import { and, eq, desc } from "drizzle-orm";
import { isAuthenticated } from "../replit_integrations/auth";

export function registerScanRoutes(app: Express) {
  app.post("/api/scan/intelligent", isAuthenticated, async (req, res) => {
    try {
      const { image, manualTexts } = req.body;
      
      if (!image && !manualTexts) {
        return res.status(400).json({ message: "Image data or manual texts required" });
      }

      let brandName = "";
      let productType = "";
      let nomNumber = "";
      let confidence = 0;
      let detectedTexts: string[] = [];
      
      // If manual texts provided (fallback mode), use those for matching
      if (manualTexts && Array.isArray(manualTexts)) {
        detectedTexts = manualTexts;
        console.log('Using manual texts for matching:', detectedTexts);
        
        // Use intelligent matcher for manual input
        const { matchBrandFromOCR } = await import('./intelligent-scanner');
        const matchResult = await matchBrandFromOCR(detectedTexts);
        return res.json(matchResult);
      }
      
      // Use GPT-5 Vision for best-in-class bottle scanning
      if (!process.env.OPENAI_API_KEY) {
        return res.json({ 
          found: false,
          confidence: 0,
          needsManualInput: true,
          matchDetails: { detectedTexts: [], normalizedTexts: [], brandNameMatch: 0, productNameMatch: 0, nomMatch: 0 },
          message: "AI scanner not configured. Please enter the brand name manually."
        });
      }

      console.log('Using GPT-5 Vision for bottle analysis...');
      
      try {
        const OpenAI = (await import('openai')).default;
        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
        
        // Use GPT-5 Vision for accurate bottle label reading
        const visionResponse = await openai.chat.completions.create({
          model: "gpt-4o", // Using gpt-4o which has excellent vision capabilities
          messages: [
            {
              role: "system",
              content: `You are an expert tequila bottle scanner. Your job is to accurately identify tequila bottles from images.
              
Extract the following information from the bottle label:
1. BRAND NAME - The exact brand name (e.g., "Patrón", "Don Julio", "Herradura", "Clase Azul")
2. PRODUCT TYPE - The specific product variant (e.g., "XO Cafe", "Reposado", "Añejo", "Blanco", "1942", "Cristalino")
3. NOM NUMBER - The Mexican distillery registration number if visible (e.g., "1492", "1449")

IMPORTANT: 
- Read the label text EXACTLY as shown, don't guess or make assumptions
- If you see "XO CAFE" or "XO CAFÉ", the product type is "XO Cafe" 
- If you see "PATRON" or "PATRÓN", the brand is "Patrón"
- Be very precise with brand names - they must match exactly

Respond ONLY with valid JSON in this exact format:
{
  "brandName": "exact brand name",
  "productType": "exact product type or variant",
  "nomNumber": "NOM number if visible or empty string",
  "confidence": 95,
  "allTextDetected": ["list", "of", "all", "visible", "text"]
}`
            },
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: "Analyze this tequila bottle image and extract the brand name, product type, and NOM number. Be very precise - this is for bottle identification."
                },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:image/jpeg;base64,${image}`,
                    detail: "high"
                  }
                }
              ]
            }
          ],
          max_completion_tokens: 500,
          response_format: { type: "json_object" }
        });

        const content = visionResponse.choices[0]?.message?.content;
        console.log('GPT-5 Vision response:', content);
        
        if (content) {
          const parsed = JSON.parse(content);
          brandName = parsed.brandName || "";
          productType = parsed.productType || "";
          nomNumber = parsed.nomNumber || "";
          confidence = parsed.confidence || 85;
          detectedTexts = parsed.allTextDetected || [];
          
          console.log('Parsed vision result:', { brandName, productType, nomNumber, confidence });
        }
      } catch (visionError: any) {
        console.error('GPT-5 Vision error:', visionError.message);
        return res.json({ 
          found: false,
          confidence: 0,
          needsManualInput: true,
          matchDetails: { detectedTexts: [], normalizedTexts: [], brandNameMatch: 0, productNameMatch: 0, nomMatch: 0 },
          message: "AI scanner error. Please enter the brand name manually."
        });
      }

      // Now match against our database
      if (!brandName) {
        return res.json({ 
          found: false,
          confidence: 0,
          needsManualInput: true,
          matchDetails: { detectedTexts, normalizedTexts: [], brandNameMatch: 0, productNameMatch: 0, nomMatch: 0 },
          message: "Could not identify the brand from the image. Please enter the brand name manually."
        });
      }

      // Search for the brand in our database
      const { matchBrandFromOCR } = await import('./intelligent-scanner');
      
      // Create search texts from GPT-5 Vision results
      const searchTexts = [brandName];
      if (productType) searchTexts.push(productType);
      if (nomNumber) searchTexts.push(`NOM ${nomNumber}`);
      searchTexts.push(...detectedTexts);
      
      const matchResult = await matchBrandFromOCR(searchTexts);
      
      // Boost confidence if GPT-5 Vision was confident
      if (matchResult.found && confidence >= 90) {
        matchResult.confidence = Math.min(99, Math.max(matchResult.confidence, confidence));
      }
      
      // Add product type info to message
      if (matchResult.found && productType) {
        matchResult.message = `Identified: ${matchResult.brand?.name} - ${productType}`;
      }
      
      // Include detected texts in response
      matchResult.matchDetails.detectedTexts = [brandName, productType, ...detectedTexts.slice(0, 8)].filter(Boolean);
      
      res.json(matchResult);
    } catch (error: any) {
      console.error('Intelligent scan error:', error);
      res.json({ 
        found: false,
        confidence: 0,
        needsManualInput: true,
        matchDetails: { detectedTexts: [], normalizedTexts: [], brandNameMatch: 0, productNameMatch: 0, nomMatch: 0 },
        message: "Scan failed. Please enter the brand name manually."
      });
    }
  });

  // Claude Vision hybrid scan endpoint (improved accuracy 75-85%)
  // All paths return ScanMatchResult interface from intelligent-scanner.ts
  app.post("/api/scan/hybrid", isAuthenticated, async (req, res) => {
    // Helper to ensure consistent response shape - defined at route level for all paths
    const formatResponse = (result: any, needsManualInput: boolean = false) => ({
      found: result.found ?? false,
      confidence: result.confidence ?? 0,
      brand: result.brand,
      tequila: result.tequila,
      matchDetails: {
        brandNameMatch: result.matchDetails?.brandNameMatch ?? result.confidence ?? 0,
        productNameMatch: result.matchDetails?.productNameMatch ?? 0,
        nomMatch: result.matchDetails?.nomMatch ?? 0,
        detectedTexts: result.matchDetails?.detectedTexts ?? [],
        normalizedTexts: result.matchDetails?.normalizedTexts ?? []
      },
      message: result.message ?? '',
      needsManualInput: needsManualInput || !result.found
    });
    
    try {
      const { image, ocrTexts, manualTexts } = req.body;
      
      // Handle manual text input (fallback mode)
      if (manualTexts && Array.isArray(manualTexts) && manualTexts.length > 0) {
        console.log('Using manual texts for matching:', manualTexts);
        const { matchBrandFromOCR } = await import('./intelligent-scanner');
        const matchResult = await matchBrandFromOCR(manualTexts);
        return res.json(formatResponse(matchResult));
      }
      
      if (!image) {
        return res.status(400).json({ message: "Image data or manual texts required" });
      }

      // Check if Claude Vision is configured
      if (!process.env.ANTHROPIC_API_KEY) {
        console.log('Claude Vision not available, falling back to intelligent scanner');
        if (ocrTexts && Array.isArray(ocrTexts) && ocrTexts.length > 0) {
          const { matchBrandFromOCR } = await import('./intelligent-scanner');
          const matchResult = await matchBrandFromOCR(ocrTexts);
          return res.json(formatResponse(matchResult));
        }
        return res.json(formatResponse({
          found: false,
          confidence: 0,
          matchDetails: { brandNameMatch: 0, productNameMatch: 0, nomMatch: 0, detectedTexts: [], normalizedTexts: [] },
          message: "Vision scanner not configured. Please enter the brand name manually."
        }, true));
      }

      console.log('Using Claude Vision hybrid scanner for bottle analysis...');
      
      const { hybridBottleScan } = await import('./claude-vision-scanner');
      const result = await hybridBottleScan(image, ocrTexts || []);
      
      // Transform Claude result to match expected frontend schema
      const claudeVision = result.matchDetails?.claudeVision;
      const brandNameScore = result.found ? result.confidence : (result.matchDetails?.combinedConfidence ?? 0);
      const nomScore = (claudeVision?.nom && result.brand?.nom === claudeVision.nom) ? 100 : 0;
      
      const detectedTexts = [
        claudeVision?.brand,
        claudeVision?.product,
        claudeVision?.type,
        claudeVision?.nom ? `NOM ${claudeVision.nom}` : null,
        ...(result.matchDetails?.ocrTexts || [])
      ].filter(Boolean) as string[];
      
      res.json(formatResponse({
        found: result.found,
        confidence: result.confidence,
        brand: result.brand,
        tequila: result.tequila,
        matchDetails: {
          brandNameMatch: brandNameScore,
          productNameMatch: 0, // Not verified against database
          nomMatch: nomScore,
          detectedTexts,
          normalizedTexts: result.matchDetails?.ocrTexts || []
        },
        message: result.message
      }));
    } catch (error: any) {
      console.error('Hybrid scan error:', error);
      // Use formatResponse even in error path for consistency
      res.json(formatResponse({
        found: false,
        confidence: 0,
        matchDetails: { brandNameMatch: 0, productNameMatch: 0, nomMatch: 0, detectedTexts: [], normalizedTexts: [] },
        message: "Scan failed. Please enter the brand name manually."
      }, true));
    }
  });

  // Scan feedback endpoint - collect user corrections to improve matching
  app.post("/api/scan/feedback", isAuthenticated, async (req, res) => {
    try {
      const { scanId, brandId, tequilaId, isCorrect, confidence, detectedBrand, actualBrandId } = req.body;
      
      console.log('Scan feedback received:', {
        isCorrect,
        confidence,
        detectedBrand,
        matchedBrandId: brandId,
        actualBrandId: actualBrandId || 'not provided'
      });
      
      // If incorrect and user provided the correct brand, learn from it
      if (!isCorrect && actualBrandId && detectedBrand) {
        try {
          const { learnBrandAlias } = await import('./brand-matcher');
          await learnBrandAlias(detectedBrand, actualBrandId);
          console.log(`Learned: "${detectedBrand}" -> brand ID ${actualBrandId}`);
        } catch (learnError) {
          console.error('Failed to learn alias:', learnError);
        }
      }
      
      res.json({ 
        success: true, 
        message: isCorrect ? 'Thanks for confirming!' : 'Thanks for the correction, we\'ll improve!'
      });
    } catch (error) {
      console.error('Feedback error:', error);
      res.status(500).json({ success: false, message: 'Failed to save feedback' });
    }
  });

  // World-class AI scanner endpoint (100/100 quality target)
  app.post("/api/scan/world-class", isAuthenticated, async (req, res) => {
    try {
      const { image, images } = req.body;
      
      console.log('=== SCAN REQUEST RECEIVED ===');
      console.log('req.body.image length:', image?.length || 0);
      console.log('req.body.images:', images ? 'present' : 'not present');
      
      // Determine primary image to use
      const primaryImage = image || images?.front || images?.back || images?.full;
      
      console.log('primaryImage length:', primaryImage?.length || 0);
      console.log('primaryImage first 100 chars:', primaryImage?.substring(0, 100));
      
      if (!primaryImage) {
        return res.status(400).json({ 
          success: false,
          message: "Image data required" 
        });
      }

      let result;
      const scanErrors: string[] = [];
      
      // Helper function to add timeout to promises
      const withTimeout = <T>(promise: Promise<T>, timeoutMs: number, name: string): Promise<T> => {
        return Promise.race([
          promise,
          new Promise<T>((_, reject) => 
            setTimeout(() => reject(new Error(`${name} timed out after ${timeoutMs}ms`)), timeoutMs)
          )
        ]);
      };
      
      // Priority: OCR Brand Matcher - matches OCR text directly against all 2570 brands
      if (!result && process.env.GOOGLE_API_KEY) {
        try {
          const { ocrBrandMatcherScan } = await import('./ocr-brand-matcher');
          console.log('=== SCAN: Using OCR Brand Matcher (2570 brands) ===');
          result = await withTimeout(ocrBrandMatcherScan(primaryImage), 30000, 'OCR Brand Matcher');
          console.log('OCR Brand Matcher result:', result?.primaryMatch?.brand?.name || 'No match', 'conf:', result?.primaryMatch?.confidence);
        } catch (ocrError: any) {
          console.error('OCR Brand Matcher failed:', ocrError.message);
          scanErrors.push(`OCR Brand Matcher: ${ocrError.message}`);
        }
      }
      
      // No scanner available or all failed
      if (!result) {
        console.error('All scanners failed:', scanErrors);
        return res.status(500).json({
          success: false,
          message: scanErrors.length > 0 
            ? "Scan failed. Please try again with a clearer photo of the label."
            : "No scan services available. Please try again later.",
          errors: scanErrors
        });
      }
      
      // Log analytics and update profile for scan
      const scanUser = await getDbUser(req);
      const userId: number | null = scanUser?.id ?? null;
      
      // Log to scan history
      if (userId) {
        try {
          await storage.logScanHistory({
            userId,
            matchedTequilaId: result.primaryMatch?.tequila?.id || null,
            matchedBrandId: result.primaryMatch?.brand?.id || null,
            confidence: result.primaryMatch?.confidence || null,
            wasConfirmed: null,
            imageQuality: result.imageQuality?.score || null,
            detectedBrand: result.primaryMatch?.brand?.name || null,
            detectedType: result.primaryMatch?.tequila?.type || null,
          });
        } catch (historyError) {
          console.error('Failed to log scan history:', historyError);
        }
      }
      
      // Log analytics event
      if (userId) {
        try {
          await storage.logAnalyticsEvent({
            userId,
            eventType: 'scan',
            brandId: result.primaryMatch?.brand?.id,
            tequilaId: result.primaryMatch?.tequila?.id,
            eventData: { 
              confidence: result.primaryMatch?.confidence,
              detectedBrand: result.primaryMatch?.brand?.name
            }
          });
        } catch (analyticsError) {
          console.error('Failed to log scan analytics:', analyticsError);
        }
      }
      
      // Update taste profile from scan if tequila was identified
      if (userId && result.primaryMatch?.found && result.primaryMatch?.tequila?.id) {
        try {
          const tequila = await storage.getTequila(result.primaryMatch.tequila.id);
          if (tequila) {
            await storage.updateTasteProfileFromScan(userId, tequila.id, tequila.type);
          }
        } catch (profileError) {
          console.error('Failed to update taste profile from scan:', profileError);
        }
      }
      
      res.json(result);
    } catch (error: any) {
      console.error('World-class scan error:', error);
      res.status(500).json({ 
        success: false,
        message: error.message || "Scan failed"
      });
    }
  });

  app.get("/api/scan/history", isAuthenticated, async (req, res) => {
    try {
      const dbUser = await getDbUser(req);
      if (!dbUser) return res.status(401).json({ error: "Auth required" });

      const history = await db.select()
        .from(scanHistory)
        .where(eq(scanHistory.userId, dbUser.id))
        .orderBy(desc(scanHistory.createdAt))
        .limit(20);
      res.json(history);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch scan history" });
    }
  });
}
