import MobileLayout from "@/components/mobile-layout";
import { ArrowLeft, Star, Heart, MapPin, Info, ExternalLink, Cpu, Eye, FileText, AlertCircle, CheckCircle, XCircle } from "lucide-react";
import { useLocation, Link } from "wouter";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Brand } from "@shared/schema";

interface ScanMatchResult {
  found: boolean;
  confidence: number;
  brand?: {
    id: number;
    name: string;
    nom: string;
    region: string;
    imageUrl: string | null;
  };
  matchDetails: {
    brandNameMatch: number;
    productNameMatch: number;
    nomMatch: number;
    detectedTexts: string[];
    normalizedTexts: string[];
  };
  message: string;
}

export default function ScanResults() {
  const [, setLocation] = useLocation();
  const [scanResult, setScanResult] = useState<ScanMatchResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const uploadedImage = localStorage.getItem('scannedImage');

  useEffect(() => {
    const analyzeImage = async () => {
      if (!uploadedImage) {
        setIsAnalyzing(false);
        return;
      }
      
      try {
        const base64Content = uploadedImage.replace(/^data:image\/\w+;base64,/, '');
        
        const response = await fetch('/api/scan/intelligent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64Content })
        });
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Scan failed');
        }
        
        const result: ScanMatchResult = await response.json();
        console.log('Intelligent scan result:', result);
        setScanResult(result);
      } catch (err: any) {
        console.error('Scan error:', err);
        setError(err.message || 'Failed to analyze image');
      }
      
      setIsAnalyzing(false);
    };
    
    if (uploadedImage && !scanResult && isAnalyzing) {
      analyzeImage();
    }
  }, [uploadedImage, scanResult, isAnalyzing]);

  const handleAddToCollection = () => {
    setLocation('/collection');
  };

  const handleAddToWishlist = () => {
    setLocation('/wishlist');
  };

  if (!uploadedImage && !isAnalyzing) {
    setLocation('/scan');
    return null;
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 85) return 'text-green-600';
    if (confidence >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getConfidenceBg = (confidence: number) => {
    if (confidence >= 85) return 'bg-green-50 border-green-200';
    if (confidence >= 70) return 'bg-yellow-50 border-yellow-200';
    return 'bg-red-50 border-red-200';
  };

  return (
    <MobileLayout>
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
          <div className="bg-gray-100 rounded-xl overflow-hidden mb-4">
            <img 
              src={uploadedImage || ''} 
              alt="Scanned bottle" 
              className="w-full h-48 object-contain"
            />
          </div>
        </section>

        {isAnalyzing ? (
          <section className="px-4">
            <div className="bg-gray-50 rounded-xl p-6 text-center">
              <div className="animate-pulse space-y-4">
                <div className="w-16 h-16 bg-brand-red/20 rounded-full mx-auto flex items-center justify-center">
                  <div className="w-10 h-10 bg-brand-red/40 rounded-full animate-ping" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 mb-2">Analyzing Image</h3>
                  <p className="text-gray-600 text-sm">Using AI to identify your tequila...</p>
                  <p className="text-gray-500 text-xs mt-2">Reading label text and matching against 2,067 brands</p>
                </div>
              </div>
            </div>
          </section>
        ) : error ? (
          <section className="px-4">
            <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
              <XCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
              <h3 className="font-bold text-red-900 mb-2">Scan Error</h3>
              <p className="text-red-700 text-sm mb-4">{error}</p>
              <button 
                onClick={() => {
                  setError(null);
                  setIsAnalyzing(true);
                  setScanResult(null);
                }}
                className="bg-red-600 text-white rounded-lg py-2 px-4 font-medium hover:bg-red-700 transition-colors mr-2"
              >
                Retry
              </button>
              <button 
                onClick={() => setLocation('/scan')}
                className="bg-gray-200 text-gray-700 rounded-lg py-2 px-4 font-medium hover:bg-gray-300 transition-colors"
              >
                New Scan
              </button>
            </div>
          </section>
        ) : scanResult?.found && scanResult.brand ? (
          <>
            <section className="px-4 mb-4">
              <div className={`border rounded-xl p-4 ${getConfidenceBg(scanResult.confidence)}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <span className="text-green-800 font-medium">Match found!</span>
                  </div>
                  <span className={`font-bold ${getConfidenceColor(scanResult.confidence)}`}>
                    {scanResult.confidence}% confidence
                  </span>
                </div>
                
                <div className="mt-3 flex flex-wrap gap-1">
                  {scanResult.matchDetails.brandNameMatch > 70 && (
                    <span className="inline-flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                      <FileText className="w-3 h-3" />
                      BRAND_NAME
                    </span>
                  )}
                  {scanResult.matchDetails.nomMatch > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                      <Cpu className="w-3 h-3" />
                      NOM
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                    <Eye className="w-3 h-3" />
                    OCR
                  </span>
                </div>
                
                {scanResult.matchDetails.detectedTexts.length > 0 && (
                  <div className="mt-3 text-xs text-gray-600">
                    <span className="font-medium">Detected text: </span>
                    {scanResult.matchDetails.detectedTexts.slice(0, 5).join(' • ')}
                  </div>
                )}
              </div>
            </section>

            <section className="px-4">
              <div className="bg-white rounded-xl border border-gray-100 p-4 mb-4">
                <div className="flex items-start space-x-4">
                  <img 
                    src={scanResult.brand.imageUrl || "/api/placeholder/200/200"}
                    alt={scanResult.brand.name}
                    className="w-24 h-32 object-cover rounded-lg"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/api/placeholder/200/200";
                    }}
                  />
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-gray-900 mb-1">{scanResult.brand.name}</h2>
                    
                    <div className="flex items-center space-x-2 text-sm text-gray-600 mb-2">
                      <MapPin className="w-3 h-3" />
                      <span>{scanResult.brand.region}</span>
                    </div>

                    <Link href={`/nom/${scanResult.brand.nom}`}>
                      <div className="inline-flex items-center space-x-1 text-sm text-brand-red hover:underline cursor-pointer mb-3">
                        <Info className="w-3 h-3" />
                        <span>NOM {scanResult.brand.nom}</span>
                      </div>
                    </Link>

                    <div className="flex items-center space-x-2">
                      <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-medium">
                        In Production
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-6">
                <button 
                  onClick={handleAddToCollection}
                  className="bg-brand-red text-white rounded-lg py-3 px-4 font-semibold flex items-center justify-center space-x-2 hover:bg-red-600 transition-colors"
                  data-testid="button-add-collection"
                >
                  <Heart className="w-5 h-5" />
                  <span>Add to Collection</span>
                </button>
                <button 
                  onClick={handleAddToWishlist}
                  className="bg-gray-100 text-gray-700 rounded-lg py-3 px-4 font-semibold flex items-center justify-center space-x-2 hover:bg-gray-200 transition-colors"
                  data-testid="button-add-wishlist"
                >
                  <Star className="w-5 h-5" />
                  <span>Add to Wishlist</span>
                </button>
              </div>

              <Link href={`/brand/${scanResult.brand.id}`}>
                <button className="w-full bg-white border border-gray-200 rounded-lg py-3 px-4 font-semibold flex items-center justify-center space-x-2 hover:bg-gray-50 transition-colors">
                  <ExternalLink className="w-5 h-5" />
                  <span>View Brand Details</span>
                </button>
              </Link>
            </section>
          </>
        ) : scanResult && !scanResult.found ? (
          <section className="px-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
              <div className="flex items-start space-x-3">
                <AlertCircle className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-yellow-900 mb-2">Unable to Identify</h3>
                  <p className="text-yellow-800 text-sm mb-3">{scanResult.message}</p>
                  
                  {scanResult.matchDetails.detectedTexts.length > 0 && (
                    <div className="bg-yellow-100 rounded-lg p-3 mb-4">
                      <p className="text-xs text-yellow-700 font-medium mb-1">Text we detected:</p>
                      <p className="text-xs text-yellow-800">
                        {scanResult.matchDetails.detectedTexts.slice(0, 8).join(' • ')}
                      </p>
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <p className="text-yellow-700 text-sm font-medium">Tips for better results:</p>
                    <ul className="text-yellow-700 text-xs space-y-1">
                      <li>• Make sure the brand name on the label is clearly visible</li>
                      <li>• Try to capture the NOM number (usually near the bottom of the label)</li>
                      <li>• Ensure good lighting without glare on the bottle</li>
                      <li>• Get close enough so the label fills most of the frame</li>
                    </ul>
                  </div>
                </div>
              </div>
              
              <div className="mt-4 flex space-x-2">
                <button 
                  onClick={() => setLocation('/scan')}
                  className="flex-1 bg-yellow-600 text-white rounded-lg py-2 px-4 font-medium hover:bg-yellow-700 transition-colors"
                >
                  Try Again
                </button>
                <button 
                  onClick={() => setLocation('/discover')}
                  className="flex-1 bg-yellow-100 text-yellow-800 rounded-lg py-2 px-4 font-medium hover:bg-yellow-200 transition-colors"
                >
                  Search Manually
                </button>
              </div>
            </div>
          </section>
        ) : null}

        {!isAnalyzing && scanResult?.found && (
          <section className="px-4 mt-8">
            <button 
              onClick={() => {
                localStorage.removeItem('scannedImage');
                setLocation('/scan');
              }}
              className="w-full bg-gray-100 text-gray-700 rounded-lg py-3 px-4 font-semibold hover:bg-gray-200 transition-colors"
              data-testid="button-scan-another"
            >
              Scan Another Bottle
            </button>
          </section>
        )}
      </main>
    </MobileLayout>
  );
}
