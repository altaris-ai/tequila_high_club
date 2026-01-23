import MobileLayout from "@/components/mobile-layout";
import { MapPin, Wine, ChevronLeft, Award, Heart, Share2, Navigation, Users, Building2, Mail, Phone, X, CheckCircle } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useRoute } from "wouter";
import type { Brand, Distillery } from "@shared/schema";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function NomDetailEpic() {
  const [match, params] = useRoute("/nom/:nom");
  const nom = params?.nom;
  const [activeTab, setActiveTab] = useState<"brands" | "equipment" | "activity">("brands");
  const [isFavorited, setIsFavorited] = useState(false);
  const [showPartnershipModal, setShowPartnershipModal] = useState(false);
  const { toast } = useToast();

  const { data: distillery, isLoading: isLoadingDistillery } = useQuery<Distillery>({
    queryKey: [`/api/distilleries/nom/${nom}`],
    enabled: !!nom,
  });

  // Query brands by NOM directly for more reliable results
  const { data: brands, isLoading: isLoadingBrands } = useQuery<Brand[]>({
    queryKey: [`/api/distilleries/nom/${nom}/brands`],
    enabled: !!nom,
  });

  const isLoading = isLoadingDistillery || isLoadingBrands;

  const galleryImages = [
    "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800",
    "https://images.unsplash.com/photo-1523371054106-bbf80586c38c?w=800",
    "https://images.unsplash.com/photo-1516535794938-6063c0c1c612?w=800",
    "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=800",
  ];

  const ranking = distillery?.ranking;

  // Get coordinates for map - use distillery coordinates or default Jalisco location
  const lat = distillery?.latitude || 20.659;
  const lng = distillery?.longitude || -103.25;
  const hasCoordinates = distillery?.latitude && distillery?.longitude;

  if (isLoading) {
    return (
      <MobileLayout>
        <div className="animate-pulse">
          <div className="h-64 bg-gray-200"></div>
          <div className="px-4 py-6 space-y-4">
            <div className="h-8 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
        </div>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout hideHeader hideNav>
      {/* Hero Gallery */}
      <div className="relative h-64 overflow-hidden">
        <div className="flex h-full snap-x snap-mandatory overflow-x-auto scrollbar-hide">
          {galleryImages.map((image, index) => (
            <div key={index} className="min-w-full h-full snap-center">
              <img 
                src={image} 
                alt={`${distillery?.name || 'Distillery'} photo ${index + 1}`}
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
        
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/50 pointer-events-none"></div>
        
        <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between">
          <Link href="/nom-lookup">
            <button className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-colors">
              <ChevronLeft className="w-5 h-5" />
            </button>
          </Link>
          <div className="flex space-x-2">
            <button 
              onClick={() => setIsFavorited(!isFavorited)}
              className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-colors"
            >
              <Heart className={cn("w-5 h-5", isFavorited && "fill-brand-red text-brand-red")} />
            </button>
            <button className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-colors">
              <Share2 className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-4">
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="bg-white rounded-lg p-3">
                  <div className="text-xs font-bold text-gray-600">NOM</div>
                  <div className="text-lg font-bold text-gray-900">{nom}</div>
                </div>
                <div className="text-white">
                  <h1 className="text-xl font-bold line-clamp-1">{distillery?.name}</h1>
                  <div className="flex items-center space-x-2 text-sm">
                    <MapPin className="w-3 h-3" />
                    <span>
                      {distillery?.city && distillery.city !== "Unknown" 
                        ? `${distillery.city}, ${distillery?.state || "Jalisco"}`
                        : distillery?.region || "Jalisco"}
                    </span>
                  </div>
                </div>
              </div>
              {ranking && (
                <div className="text-right text-white">
                  <div className="text-2xl font-bold">#{ranking}</div>
                  <div className="text-xs">of 139</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-4 px-4 py-4">
        <div className="bg-gray-50 rounded-xl p-3 text-center">
          <Building2 className="w-5 h-5 text-brand-red mx-auto mb-1" />
          <div className="text-lg font-bold text-gray-900">{brands?.length || distillery?.activeBrands || 0}</div>
          <div className="text-xs text-gray-600">Brands</div>
        </div>
        <div className="bg-gray-50 rounded-xl p-3 text-center">
          <Heart className="w-5 h-5 text-brand-red mx-auto mb-1" />
          <div className="text-lg font-bold text-gray-900">{distillery?.favorites || 0}</div>
          <div className="text-xs text-gray-600">Favorites</div>
        </div>
        <div className="bg-gray-50 rounded-xl p-3 text-center">
          <Users className="w-5 h-5 text-brand-red mx-auto mb-1" />
          <div className="text-lg font-bold text-gray-900">{distillery?.status === "Active" ? "Active" : "Inactive"}</div>
          <div className="text-xs text-gray-600">Status</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="sticky top-0 bg-white border-b border-gray-200 z-10">
        <div className="flex">
          <button
            onClick={() => setActiveTab("brands")}
            className={cn(
              "flex-1 py-4 text-sm font-medium transition-colors relative",
              activeTab === "brands" 
                ? "text-brand-red" 
                : "text-gray-500 hover:text-gray-700"
            )}
          >
            Brands
            {activeTab === "brands" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-red"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab("equipment")}
            className={cn(
              "flex-1 py-4 text-sm font-medium transition-colors relative",
              activeTab === "equipment" 
                ? "text-brand-red" 
                : "text-gray-500 hover:text-gray-700"
            )}
          >
            Equipment
            {activeTab === "equipment" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-red"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab("activity")}
            className={cn(
              "flex-1 py-4 text-sm font-medium transition-colors relative",
              activeTab === "activity" 
                ? "text-brand-red" 
                : "text-gray-500 hover:text-gray-700"
            )}
          >
            Activity
            {activeTab === "activity" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-red"></div>
            )}
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="pb-20">
        {activeTab === "brands" && (
          <div className="px-4 py-6">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">
              Currently in Production ({brands?.length || 0})
            </h3>
            
            {brands && brands.length > 0 ? (
              <div className="space-y-3">
                {brands.map((brand) => (
                  <Link key={brand.id} href={`/brand/${brand.id}`}>
                    <div className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all border border-gray-100">
                      <div className="flex items-center space-x-4">
                        <img 
                          src={brand.imageUrl || "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=100&h=100"}
                          alt={brand.name}
                          className="w-16 h-16 object-cover rounded-lg"
                        />
                        <div className="flex-1">
                          <h3 className="font-bold text-gray-900">{brand.name}</h3>
                          <p className="text-sm text-gray-500 line-clamp-1">{brand.description || brand.status}</p>
                        </div>
                        <Award className="w-5 h-5 text-brand-red" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="bg-gray-50 rounded-xl p-8 text-center">
                <Wine className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600 font-medium">No brands catalogued yet</p>
                <p className="text-sm text-gray-500 mt-1">Check back soon for updates</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "equipment" && (
          <div className="px-4 py-6 space-y-6">
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <h3 className="font-bold text-gray-900 mb-4 flex items-center">
                <div className="w-8 h-8 bg-brand-red/10 rounded-lg flex items-center justify-center mr-3">
                  <div className="w-4 h-4 bg-brand-red rounded-full"></div>
                </div>
                Production Equipment
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <div className="text-sm text-gray-600">Cooking</div>
                  <div className="text-sm font-medium text-right text-gray-900 max-w-[60%]">
                    Stone/Brick Ovens<br/>Autoclave (high pressure)
                  </div>
                </div>
                <div className="flex justify-between items-start">
                  <div className="text-sm text-gray-600">Extraction</div>
                  <div className="text-sm font-medium text-right text-gray-900">Roller Mill</div>
                </div>
                <div className="flex justify-between items-start">
                  <div className="text-sm text-gray-600">Fermentation</div>
                  <div className="text-sm font-medium text-right text-gray-900 max-w-[60%]">
                    Stainless steel tanks<br/>100% agave<br/>Open-air fermentation
                  </div>
                </div>
                <div className="flex justify-between items-start">
                  <div className="text-sm text-gray-600">Still Type</div>
                  <div className="text-sm font-medium text-right text-gray-900">
                    Stainless Pot w/Copper Coil
                  </div>
                </div>
                <div className="flex justify-between items-start">
                  <div className="text-sm text-gray-600">Aging</div>
                  <div className="text-sm font-medium text-right text-gray-900 max-w-[60%]">
                    French Oak barrels<br/>American White Oak barrels
                  </div>
                </div>
              </div>
            </div>

            {/* Distillery Services */}
            <div className="bg-gradient-to-br from-brand-red/5 to-orange-50 rounded-xl p-5 border border-brand-red/10">
              <h3 className="font-bold text-gray-900 mb-3">Distillery Services</h3>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Private Labels</span>
                  <span className="text-sm font-medium text-brand-red">
                    {distillery?.privateLabelsAvailable ? "Open to contracts" : "Contact for info"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Tours</span>
                  <span className="text-sm font-medium text-gray-900">
                    {distillery?.toursAvailable ? "Available" : "Contact for info"}
                  </span>
                </div>
              </div>
              
              {/* Partnership Contact Button */}
              <Button 
                onClick={() => setShowPartnershipModal(true)}
                className="w-full mt-4 bg-brand-red hover:bg-brand-red/90"
              >
                <Mail className="w-4 h-4 mr-2" />
                Contact for Partnership
              </Button>
            </div>
          </div>
        )}

        {activeTab === "activity" && (
          <div className="px-4 py-6 space-y-4">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">
              Recent Activity
            </h3>
            
            <div className="space-y-4">
              <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <img 
                      src="https://i.pravatar.cc/40?img=1" 
                      alt="Scott"
                      className="w-10 h-10 rounded-full"
                    />
                    <div>
                      <div className="font-bold text-sm text-gray-900">Scott Balderas</div>
                      <div className="text-xs text-gray-500">84 Reviews • 1m</div>
                    </div>
                  </div>
                  <div className="bg-blue-500 text-white text-lg font-bold rounded-lg px-3 py-1">
                    83
                  </div>
                </div>
                <div className="text-sm text-gray-700 mb-2">
                  Reviewed <span className="font-medium">{brands?.[0]?.name || "a tequila"}</span> from this distillery
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Location Section */}
      <div className="bg-white border-t border-gray-200 p-4 mt-6">
        <h3 className="font-bold text-gray-900 mb-3">Location</h3>
        
        {/* Location Details */}
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <div className="flex items-start space-x-3">
            <MapPin className="w-5 h-5 text-brand-red mt-0.5" />
            <div>
              <p className="font-medium text-gray-900">{distillery?.name}</p>
              <p className="text-sm text-gray-600">
                {distillery?.city && distillery.city !== "Unknown" && `${distillery.city}, `}
                {distillery?.state || "Jalisco"}
              </p>
              <p className="text-sm text-gray-500">{distillery?.region}</p>
            </div>
          </div>
        </div>
        
        {/* Google Maps Embed */}
        <div className="bg-gray-100 rounded-xl h-48 relative overflow-hidden">
          <iframe
            src={`https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d50000!2d${lng}!3d${lat}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1sen!2sus!4v1`}
            width="100%"
            height="100%"
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="rounded-xl"
          />
          <a 
            href={`https://www.google.com/maps?q=${lat},${lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute top-2 right-2 p-2 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow"
          >
            <Navigation className="w-4 h-4 text-brand-red" />
          </a>
        </div>
      </div>
      
      <div className="h-20" />

      {/* Partnership Modal */}
      {showPartnershipModal && (
        <PartnershipModal 
          distillery={distillery}
          nom={nom || ""}
          onClose={() => setShowPartnershipModal(false)}
          onSuccess={() => {
            setShowPartnershipModal(false);
            toast({
              title: "Inquiry Submitted!",
              description: "Our team will contact you within 24-48 hours.",
            });
          }}
        />
      )}
    </MobileLayout>
  );
}

function PartnershipModal({ 
  distillery, 
  nom, 
  onClose, 
  onSuccess 
}: { 
  distillery: Distillery | undefined; 
  nom: string; 
  onClose: () => void; 
  onSuccess: () => void;
}) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    inquiryType: "private_label" as "private_label" | "tour" | "both",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      await apiRequest("/api/partnership-inquiries", {
        method: "POST",
        body: JSON.stringify({
          distilleryNom: nom,
          distilleryName: distillery?.name || `NOM ${nom}`,
          distilleryId: distillery?.id || null,
          ...formData,
        }),
      });
      onSuccess();
    } catch (error) {
      console.error("Error submitting inquiry:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center">
      <div className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white p-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Partnership Inquiry</h2>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div className="bg-brand-red/5 rounded-lg p-3 mb-4">
            <p className="text-sm text-gray-700">
              Interested in a partnership with <span className="font-medium">{distillery?.name || `NOM ${nom}`}</span>? 
              Fill out this form and our team will reach out to discuss opportunities.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Your Name *</label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="John Smith"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
            <Input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="john@company.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone (Optional)</label>
            <Input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+1 (555) 123-4567"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Company (Optional)</label>
            <Input
              value={formData.company}
              onChange={(e) => setFormData({ ...formData, company: e.target.value })}
              placeholder="Your Company Name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">I'm interested in: *</label>
            <div className="space-y-2">
              {[
                { value: "private_label", label: "Private Label Production" },
                { value: "tour", label: "Distillery Tour" },
                { value: "both", label: "Both Private Label & Tour" },
              ].map((option) => (
                <label key={option.value} className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="radio"
                    name="inquiryType"
                    value={option.value}
                    checked={formData.inquiryType === option.value}
                    onChange={(e) => setFormData({ ...formData, inquiryType: e.target.value as any })}
                    className="w-4 h-4 text-brand-red focus:ring-brand-red"
                  />
                  <span className="text-sm text-gray-700">{option.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Message (Optional)</label>
            <Textarea
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder="Tell us about your project or inquiry..."
              rows={3}
            />
          </div>

          <Button 
            type="submit" 
            className="w-full bg-brand-red hover:bg-brand-red/90"
            disabled={isSubmitting || !formData.name || !formData.email}
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Submitting...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Submit Inquiry
              </>
            )}
          </Button>

          <p className="text-xs text-gray-500 text-center">
            Our team will contact you via email within 24-48 hours.
          </p>
        </form>
      </div>
    </div>
  );
}
