import { useState, useEffect, useMemo } from "react";
import { Link, useLocation } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import { 
  ArrowLeft, MapPin, Gift, Clock, DollarSign, Search, Loader2, AlertCircle, 
  Check, ChevronRight, Globe, Navigation, X, Star
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useLocation as useGeoLocation } from "@/hooks/use-location";
import { regions, type Country, type Region, searchCountries, findCountryByCode, findRegionByCountryCode } from "@/data/countries";

interface Venue {
  id: number;
  name: string;
  address: string;
  city: string;
  country: string;
  countryCode?: string;
  regionId?: string;
  logo?: string;
  isActive: boolean;
  isFeatured: boolean;
}

interface ShotOption {
  id: string;
  name: string;
  description: string;
  price: number;
  tier: 'house' | 'premium' | 'top-shelf';
}

const shotOptions: ShotOption[] = [
  { id: 'house', name: 'House Tequila Shot', description: 'Blanco • Well', price: 8, tier: 'house' },
  { id: 'premium', name: 'Premium Shot', description: 'Don Julio Reposado', price: 12, tier: 'premium' },
  { id: 'top-shelf', name: 'Top Shelf Shot', description: 'Clase Azul Reposado', price: 25, tier: 'top-shelf' }
];

type Step = 'region' | 'country' | 'venue' | 'details';

export default function SendShot() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<Step>('region');
  const [selectedRegion, setSelectedRegion] = useState<Region | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [countrySearchTerm, setCountrySearchTerm] = useState("");
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  const [selectedUser, setSelectedUser] = useState<string>("");
  const [selectedShot, setSelectedShot] = useState<ShotOption | null>(null);
  const [message, setMessage] = useState("");
  const [hasManuallyNavigated, setHasManuallyNavigated] = useState(false);
  const { toast } = useToast();
  
  const geoLocation = useGeoLocation();
  
  useEffect(() => {
    if (geoLocation.countryCode && !selectedCountry && !hasManuallyNavigated) {
      const country = findCountryByCode(geoLocation.countryCode);
      const region = findRegionByCountryCode(geoLocation.countryCode);
      if (country && region) {
        setSelectedRegion(region);
        setSelectedCountry(country);
        setStep('venue');
      }
    }
  }, [geoLocation.countryCode, selectedCountry, hasManuallyNavigated]);
  
  const { data: venues = [], isLoading: venuesLoading, error: venuesError } = useQuery<Venue[]>({
    queryKey: ["/api/venues"],
  });

  const filteredVenues = useMemo(() => {
    let filtered = venues.filter(v => v.isActive);
    
    if (selectedCountry) {
      const countryAliases: Record<string, string[]> = {
        'US': ['united states', 'usa', 'u.s.', 'u.s.a.', 'america'],
        'GB': ['united kingdom', 'uk', 'u.k.', 'britain', 'great britain', 'england'],
        'CA': ['canada'],
        'MX': ['mexico', 'méxico'],
        'AU': ['australia'],
        'NZ': ['new zealand'],
        'JP': ['japan'],
        'KR': ['south korea', 'korea'],
        'SG': ['singapore'],
        'TH': ['thailand'],
        'ID': ['indonesia'],
        'AE': ['united arab emirates', 'uae', 'dubai'],
        'ZA': ['south africa'],
        'BR': ['brazil', 'brasil'],
        'FR': ['france'],
        'DE': ['germany'],
        'ES': ['spain', 'españa'],
        'IT': ['italy', 'italia'],
        'MV': ['maldives'],
      };
      
      const aliases = countryAliases[selectedCountry.code] || [selectedCountry.name.toLowerCase()];
      
      filtered = filtered.filter(v => {
        if (v.countryCode?.toUpperCase() === selectedCountry.code) return true;
        const countryLower = v.country.toLowerCase();
        return aliases.some(alias => countryLower === alias || countryLower.includes(alias));
      });
    }
    
    if (selectedCity) {
      filtered = filtered.filter(v => 
        v.city.toLowerCase() === selectedCity.toLowerCase()
      );
    }
    
    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase();
      filtered = filtered.filter(v =>
        v.name.toLowerCase().includes(lowerSearch) ||
        v.city.toLowerCase().includes(lowerSearch) ||
        v.address.toLowerCase().includes(lowerSearch)
      );
    }
    
    return filtered;
  }, [venues, selectedCountry, selectedCity, searchTerm]);

  const featuredVenues = useMemo(() => {
    return filteredVenues.filter(v => v.isFeatured).slice(0, 3);
  }, [filteredVenues]);

  const countrySearchResults = useMemo(() => {
    if (!countrySearchTerm) return [];
    return searchCountries(countrySearchTerm).slice(0, 10);
  }, [countrySearchTerm]);

  const sendShotMutation = useMutation({
    mutationFn: async (giftData: any) => {
      const response = await fetch('/api/shot-gifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(giftData),
      });
      if (!response.ok) throw new Error('Failed to send shot');
      return response.json();
    },
    onSuccess: (data: any) => {
      toast({
        title: "Shot sent successfully!",
        description: `Redemption code: ${data.redemptionCode}`,
      });
      setLocation("/community");
    },
    onError: () => {
      toast({
        title: "Failed to send shot",
        description: "Please try again later",
        variant: "destructive",
      });
    },
  });

  const handleSendShot = () => {
    if (!selectedUser || !selectedUser.startsWith('@')) {
      toast({
        title: "Invalid username",
        description: "Please enter a valid username starting with @",
        variant: "destructive",
      });
      return;
    }
    
    if (!selectedShot) {
      toast({
        title: "No shot selected",
        description: "Please select a shot to send",
        variant: "destructive",
      });
      return;
    }

    if (!selectedVenue) {
      toast({
        title: "No venue selected",
        description: "Please select a venue",
        variant: "destructive",
      });
      return;
    }

    sendShotMutation.mutate({
      venueId: selectedVenue.id,
      recipientUsername: selectedUser,
      shotType: selectedShot.id,
      price: selectedShot.price,
      message: message || null,
    });
  };

  const handleSelectRegion = (region: Region) => {
    setSelectedRegion(region);
    setStep('country');
  };

  const handleSelectCountry = (country: Country) => {
    setSelectedCountry(country);
    setSelectedCity(null);
    setStep('venue');
  };

  const handleSelectCity = (city: string) => {
    setSelectedCity(city);
    setSearchTerm("");
  };

  const handleSelectVenue = (venue: Venue) => {
    setSelectedVenue(venue);
    setStep('details');
  };

  const handleBack = () => {
    if (step === 'details') {
      setSelectedVenue(null);
      setStep('venue');
    } else if (step === 'venue') {
      setSelectedCity(null);
      setStep('country');
    } else if (step === 'country') {
      setStep('region');
    }
  };

  const resetLocation = () => {
    setHasManuallyNavigated(true);
    setSelectedRegion(null);
    setSelectedCountry(null);
    setSelectedCity(null);
    setSelectedVenue(null);
    setStep('region');
  };

  const renderBreadcrumb = () => {
    const parts = [];
    if (selectedRegion) parts.push(selectedRegion.name);
    if (selectedCountry) parts.push(selectedCountry.flag + ' ' + selectedCountry.name);
    if (selectedCity) parts.push(selectedCity);
    if (selectedVenue) parts.push(selectedVenue.name);
    
    return parts.length > 0 ? (
      <div className="flex items-center gap-2 text-sm text-gray-600 px-4 py-2 bg-gray-50 overflow-x-auto">
        <button 
          onClick={resetLocation}
          className="text-brand-red hover:underline whitespace-nowrap"
        >
          <Globe className="w-4 h-4 inline mr-1" />
          World
        </button>
        {parts.map((part, i) => (
          <span key={i} className="flex items-center gap-2 whitespace-nowrap">
            <ChevronRight className="w-3 h-3 text-gray-400" />
            <span>{part}</span>
          </span>
        ))}
      </div>
    ) : null;
  };

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50 min-h-screen">
        {/* Header */}
        <section className="bg-white border-b border-gray-100 sticky top-0 z-10">
          <div className="flex items-center justify-between p-4">
            {step === 'region' ? (
              <Link href="/community">
                <button className="p-2 -ml-2" data-testid="button-back">
                  <ArrowLeft className="w-5 h-5 text-gray-600" />
                </button>
              </Link>
            ) : (
              <button onClick={handleBack} className="p-2 -ml-2" data-testid="button-back-step">
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
            )}
            <h1 className="font-bold text-gray-900">Send a Shot</h1>
            <div className="w-9"></div>
          </div>
        </section>

        {/* Hero */}
        <section className="bg-gradient-to-br from-brand-red to-red-600 text-white p-6">
          <div className="text-center">
            <Gift className="w-10 h-10 mx-auto mb-2" />
            <h2 className="text-xl font-bold mb-1">Send Tequila Worldwide</h2>
            <p className="text-white/90 text-sm">
              {step === 'region' && 'Choose a region to find partner bars'}
              {step === 'country' && `Select a country in ${selectedRegion?.name}`}
              {step === 'venue' && `Find a bar in ${selectedCountry?.name}`}
              {step === 'details' && 'Complete your gift details'}
            </p>
          </div>
        </section>

        {/* Auto-detect location banner */}
        {step === 'region' && geoLocation.isLoading && (
          <div className="bg-blue-50 border-b border-blue-100 p-3 flex items-center justify-center gap-2 text-blue-700">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">Detecting your location...</span>
          </div>
        )}

        {step === 'region' && geoLocation.countryCode && !geoLocation.isLoading && (
          <div className="bg-green-50 border-b border-green-100 p-3">
            <button 
              onClick={() => {
                const country = findCountryByCode(geoLocation.countryCode!);
                const region = findRegionByCountryCode(geoLocation.countryCode!);
                if (country && region) {
                  setSelectedRegion(region);
                  setSelectedCountry(country);
                  setStep('venue');
                }
              }}
              className="flex items-center justify-center gap-2 text-green-700 w-full"
              data-testid="button-use-location"
            >
              <Navigation className="w-4 h-4" />
              <span className="text-sm font-medium">
                Use my location: {geoLocation.countryName}
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Breadcrumb */}
        {renderBreadcrumb()}

        {/* Step: Region Selection */}
        {step === 'region' && (
          <section className="p-4">
            {/* Global Search */}
            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search any country or city..."
                value={countrySearchTerm}
                onChange={(e) => setCountrySearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-country-search"
              />
              
              {countrySearchResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 bg-white rounded-lg shadow-lg border mt-1 z-20 max-h-64 overflow-y-auto">
                  {countrySearchResults.map((country) => (
                    <button
                      key={country.code}
                      onClick={() => {
                        const region = findRegionByCountryCode(country.code);
                        if (region) {
                          setSelectedRegion(region);
                          setSelectedCountry(country);
                          setCountrySearchTerm("");
                          setStep('venue');
                        }
                      }}
                      className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center gap-3 border-b last:border-b-0"
                      data-testid={`search-result-${country.code}`}
                    >
                      <span className="text-2xl">{country.flag}</span>
                      <span className="font-medium">{country.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <h3 className="font-semibold text-gray-900 mb-4">Select a Region</h3>
            
            <div className="grid grid-cols-2 gap-3">
              {/* World option - shows all countries */}
              <Card 
                className="cursor-pointer hover:shadow-md transition-all hover:border-brand-red col-span-2 bg-gradient-to-r from-brand-red/5 to-orange-50"
                onClick={() => {
                  const allCountries = regions.flatMap(r => r.countries).sort((a, b) => a.name.localeCompare(b.name));
                  const worldRegion: Region = {
                    id: 'world',
                    name: 'All Countries',
                    emoji: '🌍',
                    countries: allCountries
                  };
                  setSelectedRegion(worldRegion);
                  setStep('country');
                }}
                data-testid="region-world"
              >
                <CardContent className="p-4 flex items-center justify-center gap-3">
                  <span className="text-3xl">🌍</span>
                  <div>
                    <h4 className="font-medium text-gray-900">View All Countries</h4>
                    <p className="text-xs text-gray-500">{regions.reduce((sum, r) => sum + r.countries.length, 0)} countries worldwide</p>
                  </div>
                </CardContent>
              </Card>
              
              {regions.map((region) => (
                <Card 
                  key={region.id}
                  className="cursor-pointer hover:shadow-md transition-all hover:border-brand-red"
                  onClick={() => handleSelectRegion(region)}
                  data-testid={`region-${region.id}`}
                >
                  <CardContent className="p-4 text-center">
                    <span className="text-3xl mb-2 block">{region.emoji}</span>
                    <h4 className="font-medium text-gray-900 text-sm">{region.name}</h4>
                    <p className="text-xs text-gray-500">{region.countries.length} countries</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Step: Country Selection */}
        {step === 'country' && selectedRegion && (
          <section className="p-4">
            <h3 className="font-semibold text-gray-900 mb-4">
              {selectedRegion.emoji} {selectedRegion.name}
            </h3>
            
            <div className="space-y-2">
              {selectedRegion.countries.map((country) => (
                <Card 
                  key={country.code}
                  className="cursor-pointer hover:shadow-md transition-all hover:border-brand-red"
                  onClick={() => handleSelectCountry(country)}
                  data-testid={`country-${country.code}`}
                >
                  <CardContent className="p-4 flex items-center gap-3">
                    <span className="text-2xl">{country.flag}</span>
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{country.name}</h4>
                      {country.cities && (
                        <p className="text-xs text-gray-500">
                          {country.cities.slice(0, 3).join(', ')}
                          {country.cities.length > 3 && ` +${country.cities.length - 3} more`}
                        </p>
                      )}
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400" />
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Step: Venue Selection */}
        {step === 'venue' && selectedCountry && (
          <section className="p-4">
            {/* City Filter */}
            {selectedCountry.cities && selectedCountry.cities.length > 0 && (
              <div className="mb-4">
                <ScrollArea className="w-full whitespace-nowrap">
                  <div className="flex gap-2 pb-2">
                    <Button
                      variant={!selectedCity ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedCity(null)}
                      className={!selectedCity ? "bg-brand-red hover:bg-red-700" : ""}
                    >
                      All Cities
                    </Button>
                    {selectedCountry.cities.map((city) => (
                      <Button
                        key={city}
                        variant={selectedCity === city ? "default" : "outline"}
                        size="sm"
                        onClick={() => handleSelectCity(city)}
                        className={selectedCity === city ? "bg-brand-red hover:bg-red-700" : ""}
                      >
                        {city}
                      </Button>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}

            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search bars by name or address..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-venue-search"
              />
            </div>

            {/* Loading State */}
            {venuesLoading && (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            )}

            {/* Error State */}
            {venuesError && (
              <Alert className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Unable to load partner bars. Please try again later.
                </AlertDescription>
              </Alert>
            )}

            {/* No venues found */}
            {!venuesLoading && !venuesError && filteredVenues.length === 0 && (
              <div className="text-center py-12">
                <MapPin className="w-12 h-12 mx-auto text-gray-300 mb-4" />
                <h4 className="font-medium text-gray-900 mb-2">No Partner Bars Yet</h4>
                <p className="text-sm text-gray-500 mb-4">
                  We're expanding to {selectedCountry.name} soon!
                </p>
                <Button
                  variant="outline"
                  onClick={() => setStep('country')}
                >
                  Try Another Country
                </Button>
              </div>
            )}

            {/* Featured Venues */}
            {!venuesLoading && !venuesError && featuredVenues.length > 0 && !searchTerm && (
              <div className="mb-6">
                <h4 className="text-sm font-semibold text-gray-600 mb-3 flex items-center gap-2">
                  <Star className="w-4 h-4 text-yellow-500" />
                  Featured Partners
                </h4>
                <div className="space-y-3">
                  {featuredVenues.map((venue) => (
                    <Card 
                      key={venue.id}
                      className="p-4 cursor-pointer hover:shadow-md transition-shadow border-2 border-yellow-200"
                      onClick={() => handleSelectVenue(venue)}
                      data-testid={`card-venue-featured-${venue.id}`}
                    >
                      <div className="flex items-center gap-3">
                        {venue.logo ? (
                          <img src={venue.logo} alt={venue.name} className="w-12 h-12 rounded-lg object-cover" />
                        ) : (
                          <div className="w-12 h-12 bg-gradient-to-br from-brand-red to-red-600 rounded-lg flex items-center justify-center">
                            <MapPin className="w-6 h-6 text-white" />
                          </div>
                        )}
                        <div className="flex-1">
                          <h5 className="font-semibold text-gray-900">{venue.name}</h5>
                          <p className="text-sm text-gray-600">{venue.city}</p>
                        </div>
                        <Badge className="bg-yellow-500 text-white">Featured</Badge>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* All Venues */}
            {!venuesLoading && !venuesError && filteredVenues.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-gray-600 mb-3">
                  {searchTerm ? `Results for "${searchTerm}"` : "All Partner Bars"}
                </h4>
                <div className="space-y-3">
                  {filteredVenues.filter(v => !v.isFeatured || searchTerm).map((venue) => (
                    <Card 
                      key={venue.id}
                      className="p-4 cursor-pointer hover:shadow-md transition-shadow"
                      onClick={() => handleSelectVenue(venue)}
                      data-testid={`card-venue-${venue.id}`}
                    >
                      <div className="flex items-center gap-3">
                        {venue.logo ? (
                          <img src={venue.logo} alt={venue.name} className="w-12 h-12 rounded-lg object-cover" />
                        ) : (
                          <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center">
                            <MapPin className="w-6 h-6 text-gray-400" />
                          </div>
                        )}
                        <div className="flex-1">
                          <h5 className="font-semibold text-gray-900">{venue.name}</h5>
                          <p className="text-sm text-gray-600">{venue.city}</p>
                        </div>
                        <ChevronRight className="w-5 h-5 text-gray-400" />
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Step: Gift Details */}
        {step === 'details' && selectedVenue && (
          <section className="p-4">
            {/* Selected Venue */}
            <div className="bg-white rounded-lg p-4 mb-4 border border-gray-200">
              <div className="flex items-center gap-3">
                {selectedVenue.logo ? (
                  <img src={selectedVenue.logo} alt={selectedVenue.name} className="w-12 h-12 rounded-lg object-cover" />
                ) : (
                  <div className="w-12 h-12 bg-gradient-to-br from-brand-red to-red-600 rounded-lg flex items-center justify-center">
                    <MapPin className="w-6 h-6 text-white" />
                  </div>
                )}
                <div className="flex-1">
                  <h5 className="font-semibold text-gray-900">{selectedVenue.name}</h5>
                  <p className="text-sm text-gray-600">{selectedVenue.address}</p>
                  <p className="text-xs text-gray-500">{selectedVenue.city}, {selectedVenue.country}</p>
                </div>
                <button 
                  onClick={() => setStep('venue')}
                  className="text-sm text-brand-red hover:underline"
                  data-testid="button-change-venue"
                >
                  Change
                </button>
              </div>
            </div>

            {/* Recipient Details */}
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Gift Details</h3>
              
              <div>
                <Label htmlFor="recipient">Recipient Username *</Label>
                <Input
                  id="recipient"
                  placeholder="@username"
                  value={selectedUser}
                  onChange={(e) => setSelectedUser(e.target.value)}
                  data-testid="input-recipient"
                  required
                />
                {selectedUser && !selectedUser.startsWith('@') && (
                  <p className="text-sm text-red-500 mt-1">Username must start with @</p>
                )}
              </div>

              <div>
                <Label htmlFor="message">Personal Message (Optional)</Label>
                <Textarea
                  id="message"
                  placeholder="Cheers! Enjoy this shot on me..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={3}
                  maxLength={200}
                  data-testid="textarea-message"
                />
                <p className="text-xs text-gray-500 mt-1">{message.length}/200 characters</p>
              </div>

              {/* Shot Selection */}
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Select a Shot *</h4>
                <div className="space-y-3">
                  {shotOptions.map((shot) => (
                    <Card 
                      key={shot.id}
                      className={`p-4 cursor-pointer hover:shadow-md transition-all border-2 ${
                        selectedShot?.id === shot.id 
                          ? 'border-brand-red bg-red-50' 
                          : 'border-transparent hover:border-brand-red'
                      }`}
                      onClick={() => setSelectedShot(shot)}
                      data-testid={`card-shot-${shot.id}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h5 className="font-semibold">{shot.name}</h5>
                          <p className="text-sm text-gray-600">{shot.description}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-lg">${shot.price}</span>
                          {selectedShot?.id === shot.id && (
                            <Check className="w-5 h-5 text-brand-red" />
                          )}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Gift Info */}
              <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Clock className="w-4 h-4" />
                  <span>Valid for 30 days</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Gift className="w-4 h-4" />
                  <span>Recipient will receive a notification</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <DollarSign className="w-4 h-4" />
                  <span>Includes service fee</span>
                </div>
              </div>

              {/* Send Button */}
              <Button 
                className="w-full bg-brand-red hover:bg-red-700"
                onClick={handleSendShot}
                disabled={sendShotMutation.isPending}
                data-testid="button-send-shot"
              >
                {sendShotMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  `Send Shot ${selectedShot ? '($' + selectedShot.price + ')' : ''}`
                )}
              </Button>
            </div>
          </section>
        )}
      </main>
    </MobileLayout>
  );
}
