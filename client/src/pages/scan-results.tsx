import MobileLayout from "@/components/mobile-layout";
import PageTransition from "@/components/page-transition";
import Confetti from "@/components/confetti";
import { ArrowLeft, Star, Heart, MapPin, Info, ExternalLink, Cpu, Eye, FileText, AlertCircle, CheckCircle, XCircle, Search, Keyboard, ChevronRight, Sparkles, Camera, RefreshCw, ThumbsUp, ThumbsDown } from "lucide-react";
import { useLocation, Link } from "wouter";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { hapticSuccess, hapticFeedback } from "@/lib/haptics";

interface AlternativeMatch {
  id: number;
  name: string;
  brandName: string;
  type: string;
  confidence: number;
  matchReason: string;
  imageUrl: string | null;
}

interface WorldClassScanResult {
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
  visionAnalysis: {
    brand: string | null;
    productLine: string | null;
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

export default function ScanResults() {
  const [, setLocation] = useLocation();
  const [scanResult, setScanResult] = useState<WorldClassScanResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(true);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState("");
  const [isManualSearching, setIsManualSearching] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState<'correct' | 'wrong' | null>(null);
  
  const uploadedImage = localStorage.getItem('scannedImage');

  const analysisSteps = [
    "Detecting label...",
    "Analyzing brand...",
    "Identifying type...",
    "Matching database...",
    "Verifying results..."
  ];

  useEffect(() => {
    if (isAnalyzing && !scanResult) {
      const interval = setInterval(() => {
        setAnalysisStep(prev => (prev + 1) % analysisSteps.length);
      }, 800);
      return () => clearInterval(interval);
    }
  }, [isAnalyzing, scanResult]);

  const performScan = async () => {
    if (!uploadedImage) {
      setIsAnalyzing(false);
      return;
    }
    
    console.log('=== SCAN RESULTS: STARTING SCAN ===');
    console.log('uploadedImage from localStorage length:', uploadedImage.length, 'chars');
    
    // Validate image size - should be at least 50KB
    if (uploadedImage.length < 50000) {
      console.error('Image from localStorage is too small:', uploadedImage.length);
      setError(`Image too small (${Math.round(uploadedImage.length/1000)}KB). Please take a new photo or use gallery upload.`);
      setIsAnalyzing(false);
      return;
    }
    
    setIsAnalyzing(true);
    setError(null);
    setAnalysisStep(0);
    
    try {
      const base64Content = uploadedImage.replace(/^data:image\/\w+;base64,/, '');
      console.log('base64 content length after stripping prefix:', base64Content.length, 'chars');
      
      const response = await fetch('/api/scan/world-class', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64Content })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Scan failed');
      }
      
      const result: WorldClassScanResult = await response.json();
      console.log('World-class scan result:', result);
      setScanResult(result);
      
      if (result.success && result.primaryMatch.confidence > 70) {
        hapticSuccess();
        setShowConfetti(false);
        setTimeout(() => setShowConfetti(true), 50);
      }
    } catch (err: any) {
      console.error('Scan error:', err);
      setError(err.message || 'Failed to analyze image');
    }
    
    setIsAnalyzing(false);
    setIsManualSearching(false);
  };

  const handleSelectAlternative = (alt: AlternativeMatch) => {
    hapticFeedback('medium');
    setLocation(`/brand/${alt.id}`);
  };

  const handleFeedback = async (isCorrect: boolean) => {
    hapticFeedback('light');
    setFeedbackGiven(isCorrect ? 'correct' : 'wrong');
    
    try {
      await fetch('/api/scan/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isCorrect,
          confidence: scanResult?.primaryMatch?.confidence,
          brandId: scanResult?.primaryMatch?.brand?.id,
          tequilaId: scanResult?.primaryMatch?.tequila?.id,
          detectedBrand: scanResult?.visionAnalysis?.brand
        })
      });
    } catch (err) {
      console.error('Failed to submit feedback:', err);
    }
  };

  useEffect(() => {
    if (uploadedImage && !scanResult && isAnalyzing) {
      performScan();
    } else if (!uploadedImage) {
      setIsAnalyzing(false);
    }
  }, [uploadedImage]);

  const handleManualSearch = async () => {
    if (!manualInput.trim()) return;
    
    setIsManualSearching(true);
    hapticFeedback('medium');
    
    try {
      const response = await fetch('/api/scan/hybrid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ manualTexts: [manualInput.trim()] })
      });
      
      if (response.ok) {
        const result = await response.json();
        if (result.found && result.brand) {
          setLocation(`/brand/${result.brand.id}`);
          return;
        }
      }
      
      // Search brands directly
      setLocation(`/discover?search=${encodeURIComponent(manualInput)}`);
    } catch (err) {
      console.error('Manual search error:', err);
      setLocation(`/discover?search=${encodeURIComponent(manualInput)}`);
    }
    
    setIsManualSearching(false);
  };

  if (!uploadedImage && !isAnalyzing) {
    setLocation('/scan');
    return null;
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 85) return 'text-green-600';
    if (confidence >= 70) return 'text-yellow-600';
    if (confidence >= 50) return 'text-orange-600';
    return 'text-red-600';
  };

  const getConfidenceBg = (confidence: number) => {
    if (confidence >= 85) return 'bg-green-50 border-green-200';
    if (confidence >= 70) return 'bg-yellow-50 border-yellow-200';
    if (confidence >= 50) return 'bg-orange-50 border-orange-200';
    return 'bg-red-50 border-red-200';
  };

  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 90) return 'Excellent Match';
    if (confidence >= 80) return 'Strong Match';
    if (confidence >= 70) return 'Good Match';
    if (confidence >= 50) return 'Possible Match';
    return 'Low Confidence';
  };

  return (
    <MobileLayout>
      <Confetti show={showConfetti} />
      <PageTransition>
        <main className="pb-20 bg-white min-h-screen">
          <section className="px-4 py-4 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <button 
                onClick={() => setLocation('/scan')}
                className="p-2 -ml-2 hover:bg-gray-100 rounded-lg transition-colors"
                data-testid="button-back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-xl font-bold text-gray-900">Scan Results</h1>
              <div className="w-9" />
            </div>
          </section>

          <section className="px-4 py-4">
            <div className="bg-gray-100 rounded-xl overflow-hidden mb-4 relative">
              <img 
                src={uploadedImage || ''} 
                alt="Scanned bottle" 
                className="w-full h-48 object-contain"
              />
              {scanResult?.imageQuality && scanResult.imageQuality.score < 50 && (
                <div className="absolute bottom-2 left-2 right-2 bg-yellow-500/90 text-white text-xs px-3 py-1.5 rounded-lg">
                  Image quality: {scanResult.imageQuality.score}/100 - {scanResult.imageQuality.issues?.[0] || 'Please try with better lighting'}
                </div>
              )}
            </div>
          </section>

          {isAnalyzing ? (
            <section className="px-4">
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 text-center">
                <div className="space-y-4">
                  <div className="relative w-20 h-20 mx-auto">
                    <div className="absolute inset-0 bg-brand-red/20 rounded-full animate-ping" />
                    <div className="absolute inset-2 bg-brand-red/30 rounded-full animate-pulse" />
                    <div className="absolute inset-4 bg-brand-red rounded-full flex items-center justify-center">
                      <Sparkles className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="font-bold text-gray-900 mb-2">AI Analysis in Progress</h3>
                    <AnimatePresence mode="wait">
                      <motion.p 
                        key={analysisStep}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="text-gray-600 text-sm"
                      >
                        {analysisSteps[analysisStep]}
                      </motion.p>
                    </AnimatePresence>
                  </div>
                  
                  <div className="flex justify-center gap-1.5">
                    {analysisSteps.map((_, i) => (
                      <div 
                        key={i}
                        className={`w-2 h-2 rounded-full transition-colors ${
                          i === analysisStep ? 'bg-brand-red' : 
                          i < analysisStep ? 'bg-brand-red/50' : 'bg-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                  
                  <p className="text-gray-400 text-xs">Matching against 1,000+ tequilas</p>
                </div>
              </div>
            </section>
          ) : error ? (
            <section className="px-4">
              <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
                <XCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
                <h3 className="font-bold text-red-900 mb-2">Scan Error</h3>
                <p className="text-red-700 text-sm mb-4">{error}</p>
                <div className="flex gap-2 justify-center">
                  <button 
                    onClick={() => performScan()}
                    className="bg-red-600 text-white rounded-lg py-2 px-4 font-medium hover:bg-red-700 transition-colors flex items-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Retry
                  </button>
                  <button 
                    onClick={() => setLocation('/scan')}
                    className="bg-gray-200 text-gray-700 rounded-lg py-2 px-4 font-medium hover:bg-gray-300 transition-colors flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    New Scan
                  </button>
                </div>
              </div>
            </section>
          ) : scanResult?.success && scanResult.primaryMatch.found && scanResult.primaryMatch.brand ? (
            <>
              {/* Primary Match */}
              <section className="px-4 mb-4">
                <div className={`border rounded-xl p-4 ${getConfidenceBg(scanResult.primaryMatch.confidence)}`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span className="font-semibold text-gray-900">{getConfidenceLabel(scanResult.primaryMatch.confidence)}</span>
                    </div>
                    <span className={`font-bold text-lg ${getConfidenceColor(scanResult.primaryMatch.confidence)}`}>
                      {scanResult.primaryMatch.confidence}%
                    </span>
                  </div>
                  
                  {/* AI Detection Info */}
                  {scanResult.visionAnalysis && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {scanResult.visionAnalysis.brand && (
                        <span className="inline-flex items-center gap-1 text-xs bg-white/80 text-gray-700 px-2 py-1 rounded-full border">
                          <Eye className="w-3 h-3" />
                          {scanResult.visionAnalysis.brand}
                        </span>
                      )}
                      {scanResult.visionAnalysis.type && (
                        <span className="inline-flex items-center gap-1 text-xs bg-white/80 text-gray-700 px-2 py-1 rounded-full border">
                          <FileText className="w-3 h-3" />
                          {scanResult.visionAnalysis.type}
                        </span>
                      )}
                      {scanResult.visionAnalysis.nom && (
                        <span className="inline-flex items-center gap-1 text-xs bg-white/80 text-gray-700 px-2 py-1 rounded-full border">
                          <Cpu className="w-3 h-3" />
                          NOM {scanResult.visionAnalysis.nom}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Feedback Buttons */}
                  {!feedbackGiven && (
                    <div className="flex items-center gap-2 pt-2 border-t border-gray-200/50">
                      <span className="text-xs text-gray-600">Is this correct?</span>
                      <button 
                        onClick={() => handleFeedback(true)}
                        className="p-1.5 hover:bg-green-100 rounded-full transition-colors"
                      >
                        <ThumbsUp className="w-4 h-4 text-green-600" />
                      </button>
                      <button 
                        onClick={() => handleFeedback(false)}
                        className="p-1.5 hover:bg-red-100 rounded-full transition-colors"
                      >
                        <ThumbsDown className="w-4 h-4 text-red-600" />
                      </button>
                    </div>
                  )}
                  {feedbackGiven === 'correct' && (
                    <div className="flex items-center gap-2 pt-2 border-t border-gray-200/50 text-green-600 text-xs">
                      <ThumbsUp className="w-4 h-4" />
                      Thanks for confirming!
                    </div>
                  )}
                </div>
              </section>

              {/* Brand Card */}
              <section className="px-4">
                <Link href={`/brand/${scanResult.primaryMatch.brand.id}`}>
                  <motion.div 
                    className="bg-white rounded-xl border border-gray-200 p-4 mb-4 cursor-pointer hover:shadow-md transition-shadow"
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="flex items-start gap-4">
                      <img 
                        src={scanResult.primaryMatch.brand.imageUrl || "/api/placeholder/200/200"}
                        alt={scanResult.primaryMatch.brand.name}
                        className="w-20 h-28 object-cover rounded-lg bg-gray-100"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/api/placeholder/200/200";
                        }}
                      />
                      <div className="flex-1">
                        <h2 className="text-xl font-bold text-gray-900 mb-1">
                          {scanResult.primaryMatch.brand.name}
                        </h2>
                        
                        {scanResult.primaryMatch.tequila && (
                          <div className="flex items-center gap-2 mb-2">
                            <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-xs font-medium">
                              {scanResult.primaryMatch.tequila.type}
                            </span>
                            {scanResult.primaryMatch.tequila.rating && (
                              <div className="flex items-center gap-1">
                                <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                                <span className="text-xs font-medium">{scanResult.primaryMatch.tequila.rating.toFixed(1)}</span>
                              </div>
                            )}
                          </div>
                        )}
                        
                        <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                          <MapPin className="w-3 h-3" />
                          <span>{scanResult.primaryMatch.brand.region}</span>
                        </div>

                        <div className="inline-flex items-center gap-1 text-sm text-brand-red">
                          <Info className="w-3 h-3" />
                          <span>NOM {scanResult.primaryMatch.brand.nom}</span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-400" />
                    </div>
                  </motion.div>
                </Link>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-3 mb-6">
                  <motion.button 
                    onClick={() => setLocation('/collection')}
                    className="bg-brand-red text-white rounded-xl py-3 px-4 font-semibold flex items-center justify-center gap-2"
                    whileTap={{ scale: 0.95 }}
                  >
                    <Heart className="w-5 h-5" />
                    <span>Add to Collection</span>
                  </motion.button>
                  <motion.button 
                    onClick={() => setLocation('/wishlist')}
                    className="bg-gray-100 text-gray-700 rounded-xl py-3 px-4 font-semibold flex items-center justify-center gap-2"
                    whileTap={{ scale: 0.95 }}
                  >
                    <Star className="w-5 h-5" />
                    <span>Add to Wishlist</span>
                  </motion.button>
                </div>
              </section>

              {/* Alternatives Section */}
              {scanResult.alternatives && scanResult.alternatives.length > 0 && (
                <section className="px-4 mb-6">
                  <h3 className="font-semibold text-gray-900 mb-3">Not the right one? Try these:</h3>
                  <div className="space-y-2">
                    {scanResult.alternatives.map((alt, index) => (
                      <motion.button
                        key={alt.id}
                        onClick={() => handleSelectAlternative(alt)}
                        className="w-full bg-gray-50 hover:bg-gray-100 rounded-xl p-3 flex items-center gap-3 text-left transition-colors"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <div className="w-12 h-16 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0">
                          {alt.imageUrl && (
                            <img 
                              src={alt.imageUrl} 
                              alt={alt.brandName}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 truncate">{alt.brandName}</p>
                          <p className="text-sm text-gray-500 truncate">{alt.type}</p>
                          <p className="text-xs text-gray-400">{alt.matchReason}</p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <span className={`font-semibold ${getConfidenceColor(alt.confidence)}`}>
                            {alt.confidence}%
                          </span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      </motion.button>
                    ))}
                  </div>
                </section>
              )}

              {/* Wrong match? Manual search */}
              {feedbackGiven === 'wrong' && (
                <section className="px-4 mb-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                    <h3 className="font-semibold text-blue-900 mb-2">Help us find the right bottle</h3>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Enter brand name..."
                        value={manualInput}
                        onChange={(e) => setManualInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleManualSearch()}
                        className="flex-1 px-3 py-2 bg-white border border-blue-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                      />
                      <button
                        onClick={handleManualSearch}
                        disabled={!manualInput.trim() || isManualSearching}
                        className="bg-blue-600 text-white rounded-lg px-4 py-2 font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
                      >
                        Search
                      </button>
                    </div>
                  </div>
                </section>
              )}
            </>
          ) : scanResult && !scanResult.success ? (
            <section className="px-4">
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
                <div className="flex items-start gap-3 mb-4">
                  <AlertCircle className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <h3 className="font-bold text-yellow-900 mb-2">Unable to Identify</h3>
                    <p className="text-yellow-800 text-sm mb-3">{scanResult.message}</p>
                    
                    {/* Show what was detected */}
                    {scanResult.visionAnalysis?.brand && (
                      <div className="bg-yellow-100 rounded-lg p-3 mb-4">
                        <p className="text-xs text-yellow-700 font-medium mb-1">We detected:</p>
                        <p className="text-sm text-yellow-800">
                          {scanResult.visionAnalysis.brand}
                          {scanResult.visionAnalysis.type && ` - ${scanResult.visionAnalysis.type}`}
                        </p>
                      </div>
                    )}

                    {/* Show alternatives if any */}
                    {scanResult.alternatives && scanResult.alternatives.length > 0 && (
                      <div className="mb-4">
                        <p className="text-sm text-yellow-700 font-medium mb-2">Did you mean?</p>
                        <div className="space-y-2">
                          {scanResult.alternatives.slice(0, 3).map((alt) => (
                            <button
                              key={alt.id}
                              onClick={() => handleSelectAlternative(alt)}
                              className="w-full bg-white hover:bg-yellow-50 rounded-lg p-3 flex items-center justify-between text-left border border-yellow-200 transition-colors"
                            >
                              <div>
                                <p className="font-medium text-gray-900">{alt.brandName}</p>
                                <p className="text-xs text-gray-500">{alt.matchReason}</p>
                              </div>
                              <span className={`font-medium ${getConfidenceColor(alt.confidence)}`}>
                                {alt.confidence}%
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Manual search */}
                    <div className="space-y-3">
                      <p className="text-yellow-700 text-sm font-medium">Or enter the brand name:</p>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                          type="text"
                          placeholder="e.g. Patron, Don Julio, Herradura"
                          value={manualInput}
                          onChange={(e) => setManualInput(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && handleManualSearch()}
                          className="w-full pl-10 pr-4 py-3 bg-white border border-yellow-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                        />
                      </div>
                      
                      <button
                        onClick={handleManualSearch}
                        disabled={!manualInput.trim() || isManualSearching}
                        className="w-full bg-yellow-600 text-white rounded-lg py-2 px-4 font-medium hover:bg-yellow-700 disabled:bg-yellow-300 transition-colors"
                      >
                        {isManualSearching ? 'Searching...' : `Search for "${manualInput || 'Brand'}"`}
                      </button>
                    </div>
                  </div>
                </div>
                
                <div className="flex gap-2 pt-4 border-t border-yellow-200">
                  <button 
                    onClick={() => setLocation('/scan')}
                    className="flex-1 bg-yellow-100 text-yellow-800 rounded-lg py-2 px-4 font-medium hover:bg-yellow-200 transition-colors flex items-center justify-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    New Photo
                  </button>
                  <button 
                    onClick={() => setLocation('/discover')}
                    className="flex-1 bg-yellow-100 text-yellow-800 rounded-lg py-2 px-4 font-medium hover:bg-yellow-200 transition-colors"
                  >
                    Browse Brands
                  </button>
                </div>
              </div>
            </section>
          ) : null}

          {/* Scan Another Button */}
          {!isAnalyzing && scanResult?.success && (
            <section className="px-4 mt-6">
              <button 
                onClick={() => {
                  localStorage.removeItem('scannedImage');
                  setLocation('/scan');
                }}
                className="w-full bg-gray-100 text-gray-700 rounded-xl py-3 px-4 font-semibold hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
              >
                <Camera className="w-5 h-5" />
                Scan Another Bottle
              </button>
            </section>
          )}
        </main>
      </PageTransition>
    </MobileLayout>
  );
}
