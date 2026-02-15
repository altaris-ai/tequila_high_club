import { useState, useEffect, useMemo, useRef } from "react";
import finnsBeachClubImg from "@assets/finns-or-atlas-2_1771151622769.webp";
import uluCliffhouseImg from "@assets/ULU-CLIFFHOUSE-Pool-Area-4-of-43-IMG_1380-1500x630-1-1_1771151998703.jpg";
import { Link, useLocation } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import { 
  ArrowLeft, MapPin, Gift, Loader2, 
  ChevronRight, Star, Users, Wine, Sparkles, X, Globe, Building, Navigation
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const venueIcon = new L.DivIcon({
  className: 'custom-marker',
  html: `<div style="background: #e05841; width: 24px; height: 24px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.3); cursor: pointer;"></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

interface Venue {
  id: number;
  name: string;
  address: string;
  city: string;
  country: string;
  countryCode?: string;
  latitude?: string;
  longitude?: string;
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
  emoji: string;
  category: 'shots' | 'cocktails' | 'bottles';
}

type DrinkCategory = 'shots' | 'cocktails' | 'bottles';

const drinkCategories: { key: DrinkCategory; label: string }[] = [
  { key: 'shots', label: 'SHOTS' },
  { key: 'cocktails', label: 'COCKTAILS' },
  { key: 'bottles', label: 'BOTTLES' },
];

const allDrinkOptions: ShotOption[] = [
  { id: 'house', name: 'House Blanco', description: 'Classic well tequila', price: 8, tier: 'house', emoji: '🥃', category: 'shots' },
  { id: 'premium', name: 'Premium Reposado', description: 'Don Julio Reposado', price: 15, tier: 'premium', emoji: '✨', category: 'shots' },
  { id: 'top-shelf', name: 'Top Shelf Añejo', description: 'Clase Azul Reposado', price: 28, tier: 'top-shelf', emoji: '👑', category: 'shots' },
  { id: 'margarita', name: 'Classic Margarita', description: 'Lime, triple sec, blanco', price: 14, tier: 'house', emoji: '🍋', category: 'cocktails' },
  { id: 'paloma', name: 'Paloma', description: 'Grapefruit soda, blanco, lime', price: 14, tier: 'house', emoji: '🍊', category: 'cocktails' },
  { id: 'sunrise', name: 'Tequila Sunrise', description: 'Orange juice, grenadine, reposado', price: 16, tier: 'premium', emoji: '🌅', category: 'cocktails' },
  { id: 'oaxacan', name: 'Oaxacan Old Fashioned', description: 'Mezcal, añejo, agave, bitters', price: 22, tier: 'top-shelf', emoji: '🥂', category: 'cocktails' },
  { id: 'bottle-blanco', name: 'Patrón Silver', description: '750ml Blanco', price: 85, tier: 'house', emoji: '🍾', category: 'bottles' },
  { id: 'bottle-repo', name: 'Don Julio 1942', description: '750ml Añejo', price: 180, tier: 'premium', emoji: '🏆', category: 'bottles' },
  { id: 'bottle-premium', name: 'Clase Azul Reposado', description: '750ml Reposado', price: 250, tier: 'top-shelf', emoji: '💎', category: 'bottles' },
];

const cityCoordinates: Record<string, { lat: number; lng: number }> = {
  'New York': { lat: 40.7128, lng: -74.0060 },
  'Los Angeles': { lat: 34.0522, lng: -118.2437 },
  'Miami': { lat: 25.7617, lng: -80.1918 },
  'Chicago': { lat: 41.8781, lng: -87.6298 },
  'Las Vegas': { lat: 36.1699, lng: -115.1398 },
  'Austin': { lat: 30.2672, lng: -97.7431 },
  'San Diego': { lat: 32.7157, lng: -117.1611 },
  'San Francisco': { lat: 37.7749, lng: -122.4194 },
  'Houston': { lat: 29.7604, lng: -95.3698 },
  'Dallas': { lat: 32.7767, lng: -96.7970 },
  'Phoenix': { lat: 33.4484, lng: -112.0740 },
  'Denver': { lat: 39.7392, lng: -104.9903 },
  'Seattle': { lat: 47.6062, lng: -122.3321 },
  'Boston': { lat: 42.3601, lng: -71.0589 },
  'Atlanta': { lat: 33.7490, lng: -84.3880 },
  'London': { lat: 51.5074, lng: -0.1278 },
  'Berlin': { lat: 52.5200, lng: 13.4050 },
  'Paris': { lat: 48.8566, lng: 2.3522 },
  'Madrid': { lat: 40.4168, lng: -3.7038 },
  'Barcelona': { lat: 41.3851, lng: 2.1734 },
  'Mexico City': { lat: 19.4326, lng: -99.1332 },
  'Guadalajara': { lat: 20.6597, lng: -103.3496 },
  'Cancun': { lat: 21.1619, lng: -86.8515 },
  'Tulum': { lat: 20.2114, lng: -87.4654 },
  'Sydney': { lat: -33.8688, lng: 151.2093 },
  'Melbourne': { lat: -37.8136, lng: 144.9631 },
  'Tokyo': { lat: 35.6762, lng: 139.6503 },
  'Dubai': { lat: 25.2048, lng: 55.2708 },
  'Toronto': { lat: 43.6532, lng: -79.3832 },
  'Vancouver': { lat: 49.2827, lng: -123.1207 },
  'Montreal': { lat: 45.5017, lng: -73.5673 },
  'Havana': { lat: 23.1136, lng: -82.3666 },
  'Rio de Janeiro': { lat: -22.9068, lng: -43.1729 },
  'Sao Paulo': { lat: -23.5505, lng: -46.6333 },
  'Bali': { lat: -8.4095, lng: 115.1889 },
  'Jakarta': { lat: -6.2088, lng: 106.8456 },
  'Phuket': { lat: 7.8804, lng: 98.3923 },
  'Bangkok': { lat: 13.7563, lng: 100.5018 },
  'Singapore': { lat: 1.3521, lng: 103.8198 },
  'Seoul': { lat: 37.5665, lng: 126.9780 },
  'Tequila': { lat: 20.8822, lng: -103.8369 },
  'Oaxaca': { lat: 17.0732, lng: -96.7266 },
  'Cape Town': { lat: -33.9249, lng: 18.4241 },
  'Johannesburg': { lat: -26.2041, lng: 28.0473 },
  'Abu Dhabi': { lat: 24.4539, lng: 54.3773 },
  'Brisbane': { lat: -27.4698, lng: 153.0251 },
  'Auckland': { lat: -36.8485, lng: 174.7633 },
  'Wellington': { lat: -41.2865, lng: 174.7762 },
  'Manchester': { lat: 53.4808, lng: -2.2426 },
  'Milan': { lat: 45.4642, lng: 9.1900 },
  'Punta Cana': { lat: 18.5601, lng: -68.3725 },
  'Maldives': { lat: 3.2028, lng: 73.2207 },
};

function MapUpdater({ center, zoom }: { center: { lat: number; lng: number }; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng], zoom, { animate: true });
  }, [center.lat, center.lng, zoom, map]);
  return null;
}

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash;
}

function getVenueCoords(venue: Venue): { lat: number; lng: number } | null {
  if (venue.latitude && venue.longitude) {
    return { lat: parseFloat(venue.latitude), lng: parseFloat(venue.longitude) };
  }
  const cityCoords = cityCoordinates[venue.city];
  if (cityCoords) {
    const hash = hashCode(`${venue.id}-${venue.name}`);
    const latOffset = ((hash % 100) / 100 - 0.5) * 0.02;
    const lngOffset = (((hash >> 8) % 100) / 100 - 0.5) * 0.02;
    return {
      lat: cityCoords.lat + latOffset,
      lng: cityCoords.lng + lngOffset,
    };
  }
  return null;
}

export default function SendShot() {
  const [, setLocation] = useLocation();
  const [selectedCountry, setSelectedCountry] = useState<string>("");
  const [selectedCity, setSelectedCity] = useState<string>("");
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  const [selectedShot, setSelectedShot] = useState<ShotOption | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<DrinkCategory>('shots');
  const [recipientName, setRecipientName] = useState("");
  const [message, setMessage] = useState("");
  const [showSendPanel, setShowSendPanel] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [geoLoading, setGeoLoading] = useState(true);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const touchStartX = useRef(0);
  const { toast } = useToast();

  const featuredCarousel = [
    { name: "Finns Beach Club", city: "Bali, Indonesia", image: finnsBeachClubImg },
    { name: "Tabu", city: "Bali, Indonesia", image: "/featured-venue-2.png" },
    { name: "Ulu Cliffhouse", city: "Bali, Indonesia", image: uluCliffhouseImg },
    { name: "Agave", city: "Tokyo, Japan", image: "/featured-venue-4.png" },
    { name: "La Cantina Premium", city: "Los Angeles, USA", image: "/featured-venue-5.png" },
  ];

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          setGeoLoading(false);
        },
        () => {
          setGeoLoading(false);
        },
        { timeout: 5000, enableHighAccuracy: false }
      );
    } else {
      setGeoLoading(false);
    }
  }, []);

  const { data: venues = [], isLoading } = useQuery<Venue[]>({
    queryKey: ["/api/venues"],
  });

  const activeVenues = useMemo(() => {
    return venues.filter(v => v.isActive);
  }, [venues]);

  const countries = useMemo(() => {
    const countrySet = new Set(activeVenues.map(v => v.country));
    return Array.from(countrySet).sort();
  }, [activeVenues]);

  const cities = useMemo(() => {
    if (!selectedCountry || selectedCountry === "all") return [];
    const citySet = new Set(
      activeVenues.filter(v => v.country === selectedCountry).map(v => v.city)
    );
    return Array.from(citySet).sort();
  }, [activeVenues, selectedCountry]);

  const hasCountryFilter = selectedCountry && selectedCountry !== "all";
  const hasCityFilter = selectedCity && selectedCity !== "all";
  const hasLocationFilter = hasCountryFilter && hasCityFilter;

  const filteredVenues = useMemo(() => {
    const filtered = activeVenues.filter(v => {
      if (selectedCountry && selectedCountry !== "all" && v.country !== selectedCountry) return false;
      if (selectedCity && selectedCity !== "all" && v.city !== selectedCity) return false;
      return true;
    });
    return filtered.sort((a, b) => {
      if (a.isFeatured && !b.isFeatured) return -1;
      if (!a.isFeatured && b.isFeatured) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [activeVenues, selectedCountry, selectedCity]);

  const venuesWithCoords = useMemo(() => {
    return filteredVenues
      .map(v => ({ ...v, coords: getVenueCoords(v) }))
      .filter(v => v.coords !== null) as (Venue & { coords: { lat: number; lng: number } })[];
  }, [filteredVenues]);

  const mapCenter = useMemo(() => {
    if (selectedCity && selectedCity !== "all" && cityCoordinates[selectedCity]) {
      return cityCoordinates[selectedCity];
    }
    if (venuesWithCoords.length > 0) {
      const avgLat = venuesWithCoords.reduce((sum, v) => sum + v.coords.lat, 0) / venuesWithCoords.length;
      const avgLng = venuesWithCoords.reduce((sum, v) => sum + v.coords.lng, 0) / venuesWithCoords.length;
      return { lat: avgLat, lng: avgLng };
    }
    if (userLocation) {
      return userLocation;
    }
    return { lat: 40.7128, lng: -74.0060 };
  }, [selectedCity, venuesWithCoords, userLocation]);

  const mapZoom = useMemo(() => {
    if (selectedCity && selectedCity !== "all") return 13;
    if (selectedCountry && selectedCountry !== "all") return 5;
    return 11;
  }, [selectedCity, selectedCountry]);

  useEffect(() => {
    setSelectedCity("");
  }, [selectedCountry]);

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
        title: "Shot Sent!",
        description: `Your gift is on its way! Code: ${data.redemptionCode}`,
      });
      setLocation("/club");
    },
    onError: () => {
      toast({
        title: "Failed to send",
        description: "Please try again",
        variant: "destructive",
      });
    },
  });

  const handleSelectVenue = (venue: Venue) => {
    setSelectedVenue(venue);
    setShowSendPanel(true);
    setSelectedCategory('shots');
    setSelectedShot(null);
  };

  const handleSendShot = () => {
    if (!recipientName || !selectedShot || !selectedVenue) {
      toast({
        title: "Missing info",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    sendShotMutation.mutate({
      venueId: selectedVenue.id,
      recipientUsername: recipientName.startsWith('@') ? recipientName : `@${recipientName}`,
      shotType: selectedShot.id,
      price: selectedShot.price,
      message: message || null,
    });
  };

  return (
    <MobileLayout>
      <div className="min-h-screen bg-gray-50 pb-20">
        <header className="bg-white shadow-sm sticky top-0 z-30">
          <div className="flex items-center justify-between p-4">
            <Link href="/club">
              <button className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors">
                <ArrowLeft className="w-5 h-5 text-gray-700" />
              </button>
            </Link>
            <div className="text-center">
              <h1 className="font-bold text-lg text-gray-900">Send a Shot</h1>
              <p className="text-xs text-gray-500">Gift tequila to friends</p>
            </div>
            <div className="w-10" />
          </div>
        </header>

        <div className="p-4 bg-white border-b relative z-20">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">
                <Globe className="w-3 h-3 inline mr-1" />
                Country
              </label>
              <Select value={selectedCountry} onValueChange={setSelectedCountry}>
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent className="z-50">
                  <SelectItem value="all">All Countries</SelectItem>
                  {countries.map(country => (
                    <SelectItem key={country} value={country}>{country}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">
                <Building className="w-3 h-3 inline mr-1" />
                City
              </label>
              <Select 
                value={selectedCity} 
                onValueChange={setSelectedCity}
                disabled={!selectedCountry || selectedCountry === "all"}
              >
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="Select city" />
                </SelectTrigger>
                <SelectContent className="z-50">
                  <SelectItem value="all">All Cities</SelectItem>
                  {cities.map(city => (
                    <SelectItem key={city} value={city}>{city}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {hasLocationFilter ? (
          <div className="h-48 relative z-10">
            {isLoading ? (
              <div className="w-full h-full flex items-center justify-center bg-gray-100">
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              </div>
            ) : (
              <MapContainer
                center={[mapCenter.lat, mapCenter.lng]}
                zoom={mapZoom}
                className="w-full h-full"
                zoomControl={true}
                scrollWheelZoom={true}
                dragging={true}
              >
                <MapUpdater center={mapCenter} zoom={mapZoom} />
                <TileLayer
                  attribution='&copy; OpenStreetMap'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {venuesWithCoords.map((venue) => (
                  <Marker
                    key={venue.id}
                    position={[venue.coords.lat, venue.coords.lng]}
                    icon={venueIcon}
                  >
                    <Popup>
                      <div className="min-w-[180px] p-1">
                        <div className="flex items-center gap-2 mb-2">
                          {venue.isFeatured ? (
                            <Star className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                          ) : (
                            <Wine className="w-4 h-4 text-[#e05841] flex-shrink-0" />
                          )}
                          <h3 className="font-bold text-sm text-gray-900">{venue.name}</h3>
                        </div>
                        <p className="text-xs text-gray-600 mb-1">{venue.address}</p>
                        <p className="text-xs text-gray-400 mb-3">{venue.city}, {venue.country}</p>
                        <button
                          onClick={() => handleSelectVenue(venue)}
                          className="w-full py-2 bg-[#e05841] text-white text-xs font-semibold rounded-lg hover:bg-red-600 transition-colors"
                        >
                          Send Shot Here
                        </button>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            )}
            <div className="absolute bottom-2 right-2 bg-white/90 px-2 py-1 rounded text-xs text-gray-600 z-[400]">
              {venuesWithCoords.length} locations
            </div>
          </div>
        ) : (
          <div
            className="relative overflow-hidden"
            onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => {
              const diff = touchStartX.current - e.changedTouches[0].clientX;
              if (diff > 50 && carouselIndex < featuredCarousel.length - 1) setCarouselIndex(carouselIndex + 1);
              if (diff < -50 && carouselIndex > 0) setCarouselIndex(carouselIndex - 1);
            }}
          >
            <div className="flex transition-transform duration-300 ease-out" style={{ transform: `translateX(-${carouselIndex * 100}%)` }}>
              {featuredCarousel.map((item, i) => (
                <div key={i} className="w-full flex-shrink-0 relative h-48">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge className="bg-[#e05841] text-white text-[10px] px-2 py-0.5">Featured</Badge>
                    </div>
                    <h3 className="text-white font-bold text-lg">{item.name}</h3>
                    <p className="text-white/80 text-xs flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {item.city}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="absolute bottom-2 right-3 flex gap-1.5 z-10">
              {featuredCarousel.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCarouselIndex(i)}
                  className={`w-2 h-2 rounded-full transition-all ${i === carouselIndex ? 'bg-white w-4' : 'bg-white/50'}`}
                />
              ))}
            </div>
            {carouselIndex > 0 && (
              <button
                onClick={() => setCarouselIndex(carouselIndex - 1)}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 flex items-center justify-center text-white z-10"
              >
                <ChevronRight className="w-4 h-4 rotate-180" />
              </button>
            )}
            {carouselIndex < featuredCarousel.length - 1 && (
              <button
                onClick={() => setCarouselIndex(carouselIndex + 1)}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 flex items-center justify-center text-white z-10"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#e05841]" />
              Partner Venues
            </h2>
            <Badge variant="secondary" className="bg-[#e05841]/10 text-[#e05841]">
              {hasCountryFilter ? `${filteredVenues.length} available` : "Global"}
            </Badge>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : filteredVenues.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Wine className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No partner venues found</p>
              <p className="text-sm">Try selecting a different location</p>
            </div>
          ) : (
            <div className="space-y-2">
              {(hasCountryFilter ? filteredVenues : (() => {
                const globalFeaturedOrder = ["Finns Beach Club", "Tabu", "Ulu Cliffhouse", "Agave", "El Burro"];
                return globalFeaturedOrder
                  .map(name => filteredVenues.find(v => v.name === name))
                  .filter(Boolean) as typeof filteredVenues;
              })()).map((venue) => (
                <motion.div
                  key={venue.id}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleSelectVenue(venue)}
                  className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-[#e05841]/10 flex items-center justify-center flex-shrink-0">
                      {venue.isFeatured ? (
                        <Star className="w-6 h-6 text-yellow-500" />
                      ) : (
                        <Wine className="w-6 h-6 text-[#e05841]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-900 truncate">{venue.name}</h3>
                        {venue.isFeatured && (
                          <Badge className="bg-yellow-100 text-yellow-700 text-xs">Featured</Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 truncate">{venue.address}</p>
                      <p className="text-xs text-gray-400">{venue.city}, {venue.country}</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        <AnimatePresence>
          {showSendPanel && selectedVenue && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/50 z-40"
                onClick={() => setShowSendPanel(false)}
              />
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="fixed inset-x-0 bottom-0 z-50 bg-white rounded-t-3xl max-h-[90vh] overflow-hidden md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:max-w-md md:bottom-4 md:rounded-3xl"
              >
                <div className="h-full flex flex-col max-h-[90vh]">
                  <div className="flex items-center justify-between p-4 border-b flex-shrink-0">
                    <button
                      onClick={() => setShowSendPanel(false)}
                      className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center"
                    >
                      <X className="w-5 h-5" />
                    </button>
                    <div className="text-center">
                      <h2 className="font-bold text-gray-900">{selectedVenue.name}</h2>
                      <p className="text-xs text-gray-500">{selectedVenue.city}, {selectedVenue.country}</p>
                    </div>
                    <div className="w-10" />
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-5">
                    <div className="bg-gradient-to-br from-[#e05841] to-red-600 rounded-2xl p-5 text-white text-center">
                      <Gift className="w-10 h-10 mx-auto mb-2 opacity-90" />
                      <h3 className="text-lg font-bold mb-1">Send Tequila Magic</h3>
                      <p className="text-white/80 text-sm">
                        Redeem at {selectedVenue.name}
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <Users className="w-4 h-4 inline mr-1" />
                        Who's getting this shot?
                      </label>
                      <Input
                        placeholder="@username or friend's name"
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        className="text-base py-5"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        <Sparkles className="w-4 h-4 inline mr-1" />
                        Choose your gift
                      </label>
                      <div className="flex border-b border-gray-200 mb-3">
                        {drinkCategories.map((cat) => (
                          <button
                            key={cat.key}
                            onClick={() => {
                              setSelectedCategory(cat.key);
                              setSelectedShot(null);
                            }}
                            className={`flex-1 py-2.5 text-sm font-bold tracking-wide transition-all ${
                              selectedCategory === cat.key
                                ? 'text-[#e05841] border-b-2 border-[#e05841]'
                                : 'text-gray-400 hover:text-gray-600'
                            }`}
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>
                      <div className="space-y-2">
                        {allDrinkOptions.filter(d => d.category === selectedCategory).map((shot) => (
                          <motion.div
                            key={shot.id}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setSelectedShot(shot)}
                            className={`p-3 rounded-xl cursor-pointer transition-all border-2 ${
                              selectedShot?.id === shot.id
                                ? 'border-[#e05841] bg-[#e05841]/5'
                                : 'border-gray-100 hover:border-gray-200'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <span className="text-xl">{shot.emoji}</span>
                                <div>
                                  <h4 className="font-semibold text-gray-900 text-sm">{shot.name}</h4>
                                  <p className="text-xs text-gray-500">{shot.description}</p>
                                </div>
                              </div>
                              <span className="font-bold text-[#e05841]">${shot.price}</span>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Add a message (optional)
                      </label>
                      <textarea
                        placeholder="Enjoy this on me!"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className="w-full p-3 rounded-xl border border-gray-200 resize-none h-16 text-sm focus:outline-none focus:ring-2 focus:ring-[#e05841] focus:border-transparent"
                      />
                    </div>
                  </div>

                  <div className="p-4 border-t bg-white flex-shrink-0">
                    <Button
                      onClick={handleSendShot}
                      disabled={!recipientName || !selectedShot || sendShotMutation.isPending}
                      className="w-full py-5 text-base font-bold bg-[#e05841] hover:bg-red-600 rounded-xl"
                    >
                      {sendShotMutation.isPending ? (
                        <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      ) : (
                        <Gift className="w-5 h-5 mr-2" />
                      )}
                      Send {selectedCategory === 'bottles' ? 'Bottle' : selectedCategory === 'cocktails' ? 'Cocktail' : 'Shot'} {selectedShot ? `($${selectedShot.price})` : ''}
                    </Button>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </MobileLayout>
  );
}
