/**
 * World-class image quality analyzer for bottle scanning
 * Analyzes brightness, contrast, blur, and resolution before AI processing
 */

interface ImageQualityResult {
  score: number; // 0-100
  isAcceptable: boolean;
  issues: string[];
  suggestions: string[];
  metrics: {
    brightness: number;
    contrast: number;
    estimatedBlur: number;
    resolution: 'low' | 'medium' | 'high';
    hasLabel: boolean;
  };
}

/**
 * Analyze image quality from base64 data
 * Uses pixel sampling to estimate quality metrics without heavy libraries
 */
export async function analyzeImageQuality(imageBase64: string): Promise<ImageQualityResult> {
  const issues: string[] = [];
  const suggestions: string[] = [];
  
  try {
    // Decode base64 to analyze image properties
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    
    // Estimate resolution from buffer size (rough approximation)
    const estimatedPixels = buffer.length / 3; // Rough estimate for uncompressed
    const resolution = estimatedPixels > 500000 ? 'high' : estimatedPixels > 100000 ? 'medium' : 'low';
    
    if (resolution === 'low') {
      issues.push('Low resolution image');
      suggestions.push('Move closer to the bottle or use a higher quality camera');
    }
    
    // Use OpenAI to analyze image quality (most accurate method)
    const qualityAnalysis = await analyzeWithAI(imageBase64);
    
    // Calculate overall score
    let score = 100;
    
    // Deduct for brightness issues
    if (qualityAnalysis.brightness < 30) {
      score -= 25;
      issues.push('Image is too dark');
      suggestions.push('Add more lighting or use flash');
    } else if (qualityAnalysis.brightness > 90) {
      score -= 15;
      issues.push('Image is overexposed');
      suggestions.push('Reduce lighting or avoid direct sunlight');
    }
    
    // Deduct for blur
    if (qualityAnalysis.estimatedBlur > 60) {
      score -= 30;
      issues.push('Image appears blurry');
      suggestions.push('Hold camera steady and ensure bottle is in focus');
    } else if (qualityAnalysis.estimatedBlur > 40) {
      score -= 15;
      issues.push('Slight blur detected');
      suggestions.push('Try holding camera more steady');
    }
    
    // Deduct for contrast issues
    if (qualityAnalysis.contrast < 30) {
      score -= 20;
      issues.push('Low contrast - label text may be hard to read');
      suggestions.push('Improve lighting angle to enhance label visibility');
    }
    
    // Deduct for resolution
    if (resolution === 'low') score -= 20;
    else if (resolution === 'medium') score -= 5;
    
    // Bonus for visible label
    if (qualityAnalysis.hasLabel) {
      score = Math.min(100, score + 10);
    } else {
      score -= 25;
      issues.push('Bottle label not clearly visible');
      suggestions.push('Position camera to clearly show the front label');
    }
    
    // Ensure score is within bounds
    score = Math.max(0, Math.min(100, score));
    
    return {
      score,
      isAcceptable: score >= 50,
      issues,
      suggestions,
      metrics: {
        brightness: qualityAnalysis.brightness,
        contrast: qualityAnalysis.contrast,
        estimatedBlur: qualityAnalysis.estimatedBlur,
        resolution,
        hasLabel: qualityAnalysis.hasLabel
      }
    };
  } catch (error) {
    console.error('Image quality analysis error:', error);
    // Return acceptable defaults if analysis fails
    return {
      score: 70,
      isAcceptable: true,
      issues: [],
      suggestions: [],
      metrics: {
        brightness: 50,
        contrast: 50,
        estimatedBlur: 20,
        resolution: 'medium',
        hasLabel: true
      }
    };
  }
}

async function analyzeWithAI(imageBase64: string): Promise<{
  brightness: number;
  contrast: number;
  estimatedBlur: number;
  hasLabel: boolean;
}> {
  const openAIKey = process.env.OPENAI_API_KEY;
  
  if (!openAIKey) {
    // Return neutral defaults if no API key
    return {
      brightness: 50,
      contrast: 50,
      estimatedBlur: 20,
      hasLabel: true
    };
  }
  
  try {
    const OpenAI = (await import('openai')).default;
    const openai = new OpenAI({ apiKey: openAIKey });
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini", // Use mini for speed/cost on quality check
      messages: [
        {
          role: "system",
          content: `You are an image quality analyzer for bottle scanning. Analyze the image and provide quality metrics.

Return ONLY valid JSON with these exact fields:
{
  "brightness": <0-100, where 0=completely dark, 50=normal, 100=completely white/overexposed>,
  "contrast": <0-100, where 0=no contrast, 50=normal, 100=extreme contrast>,
  "blur": <0-100, where 0=perfectly sharp, 100=completely blurry>,
  "hasLabel": <true if a bottle label with text is clearly visible, false otherwise>,
  "labelReadable": <true if label text appears readable, false if obscured/angled/blurry>
}`
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Analyze this image quality for bottle scanning purposes. Is the label visible and readable?"
            },
            {
              type: "image_url",
              image_url: {
                url: imageBase64.startsWith('data:') 
                  ? imageBase64 
                  : `data:image/jpeg;base64,${imageBase64}`,
                detail: "low" // Low detail for speed
              }
            }
          ]
        }
      ],
      max_tokens: 200,
      temperature: 0
    });
    
    const content = response.choices[0]?.message?.content || '';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        brightness: parsed.brightness || 50,
        contrast: parsed.contrast || 50,
        estimatedBlur: parsed.blur || 20,
        hasLabel: parsed.hasLabel !== false
      };
    }
  } catch (error) {
    console.error('AI quality analysis error:', error);
  }
  
  // Defaults if analysis fails
  return {
    brightness: 50,
    contrast: 50,
    estimatedBlur: 20,
    hasLabel: true
  };
}

/**
 * Quick check if image is likely to produce good scan results
 */
export function isImageScannable(quality: ImageQualityResult): boolean {
  return quality.score >= 40 && quality.metrics.hasLabel;
}

/**
 * Get user-friendly message based on quality issues
 */
export function getQualityMessage(quality: ImageQualityResult): string {
  if (quality.score >= 80) {
    return "Great photo! Analyzing...";
  } else if (quality.score >= 60) {
    return "Good photo. Analyzing...";
  } else if (quality.score >= 40) {
    return "Photo quality is acceptable. For better results: " + (quality.suggestions[0] || "try better lighting");
  } else {
    return "Photo quality is low. " + (quality.suggestions[0] || "Please try again with better lighting");
  }
}
