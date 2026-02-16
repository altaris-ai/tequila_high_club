import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import finnsBeachClubImg from "@assets/finns-or-atlas-2_1771151622769.webp";
import uluCliffhouseImg from "@assets/ULU-CLIFFHOUSE-Pool-Area-4-of-43-IMG_1380-1500x630-1-1_1771151998703.jpg";
import { Link, useLocation } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import { 
  ArrowLeft, MapPin, Gift, Loader2, 
  ChevronRight, Star, Users, Wine, Sparkles, X, Globe, Building, Navigation,
  GlassWater, Crown, Plus, Minus, Trash2, Search, ShoppingCart, Beer, ChevronDown, ChevronUp,
  Heart, PartyPopper, Trophy, Cake, MessageCircle, Share2, Copy, Check, Clock,
  Repeat, Bookmark, ArrowRight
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
import { apiRequest } from "@/lib/queryClient";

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

interface VenueMenuItem {
  id: number;
  venueId: number;
  tequilaId?: number;
  customName: string;
  price: number;
  isAvailable: boolean;
  category: string;
  description?: string;
}

interface ShotOption {
  id: string;
  name: string;
  description: string;
  price: number;
  tier: 'house' | 'premium' | 'top-shelf';
  category: 'shots' | 'cocktails' | 'bottles';
}

interface CartItem {
  item: ShotOption;
  quantity: number;
}

interface RecipientUser {
  id: number;
  username: string;
  firstName: string;
  profileImage?: string;
}

type DrinkCategory = 'shots' | 'cocktails' | 'bottles';
type OccasionTag = 'none' | 'birthday' | 'celebration' | 'congrats' | 'thank-you' | 'just-because';
type CheckoutStep = 'menu' | 'review' | 'confirmed';

const drinkCategories: { key: DrinkCategory; label: string }[] = [
  { key: 'shots', label: 'SHOTS' },
  { key: 'cocktails', label: 'COCKTAILS' },
  { key: 'bottles', label: 'BOTTLES' },
];

const occasionOptions: { key: OccasionTag; label: string; icon: typeof Gift }[] = [
  { key: 'none', label: 'No Occasion', icon: Gift },
  { key: 'birthday', label: 'Birthday', icon: Cake },
  { key: 'celebration', label: 'Celebration', icon: PartyPopper },
  { key: 'congrats', label: 'Congrats', icon: Trophy },
  { key: 'thank-you', label: 'Thank You', icon: Heart },
  { key: 'just-because', label: 'Just Because', icon: Sparkles },
];

const tipOptions = [0, 10, 15, 20, 25];

const allDrinkOptions: ShotOption[] = [
  { id: 'house', name: 'House Blanco', description: 'Classic well tequila', price: 8, tier: 'house', category: 'shots' },
  { id: 'premium', name: 'Premium Reposado', description: 'Don Julio Reposado', price: 15, tier: 'premium', category: 'shots' },
  { id: 'top-shelf', name: 'Top Shelf Anejo', description: 'Clase Azul Reposado', price: 28, tier: 'top-shelf', category: 'shots' },
  { id: 'margarita', name: 'Classic Margarita', description: 'Lime, triple sec, blanco', price: 14, tier: 'house', category: 'cocktails' },
  { id: 'paloma', name: 'Paloma', description: 'Grapefruit soda, blanco, lime', price: 14, tier: 'house', category: 'cocktails' },
  { id: 'sunrise', name: 'Tequila Sunrise', description: 'Orange juice, grenadine, reposado', price: 16, tier: 'premium', category: 'cocktails' },
  { id: 'oaxacan', name: 'Oaxacan Old Fashioned', description: 'Mezcal, anejo, agave, bitters', price: 22, tier: 'top-shelf', category: 'cocktails' },
  { id: 'bottle-blanco', name: 'Patron Silver', description: '750ml Blanco', price: 85, tier: 'house', category: 'bottles' },
  { id: 'bottle-repo', name: 'Don Julio 1942', description: '750ml Anejo', price: 180, tier: 'premium', category: 'bottles' },
  { id: 'bottle-premium', name: 'Clase Azul Reposado', description: '750ml Reposado', price: 250, tier: 'top-shelf', category: 'bottles' },
];

function getDrinkIcon(category: DrinkCategory, tier: string) {
  if (tier === 'top-shelf') return <Crown className="w-5 h-5 text-[#e05841]" />;
  if (tier === 'premium') return <Sparkles className="w-5 h-5 text-[#e05841]" />;
  if (category === 'cocktails') return <GlassWater className="w-5 h-5 text-[#e05841]" />;
  if (category === 'bottles') return <Beer className="w-5 h-5 text-[#e05841]" />;
  return <Wine className="w-5 h-5 text-[#e05841]" />;
}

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

function StepIndicator({ currentStep, steps }: { currentStep: number; steps: string[] }) {
  return (
    <div className="flex items-center justify-center gap-1 py-3">
      {steps.map((step, i) => (
        <div key={step} className="flex items-center gap-1">
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-all ${
            i <= currentStep ? 'bg-[#e05841] text-white' : 'bg-gray-100 text-gray-400'
          }`}>
            <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px]">{i + 1}</span>
            {step}
          </div>
          {i < steps.length - 1 && (
            <ArrowRight className={`w-3 h-3 ${i < currentStep ? 'text-[#e05841]' : 'text-gray-300'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

export default function SendShot() {
  const [, setLocation] = useLocation();
  const [selectedCountry, setSelectedCountry] = useState<string>("");
  const [selectedCity, setSelectedCity] = useState<string>("");
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  const [cart, setCart] = useState<Map<string, CartItem>>(new Map());
  const [selectedCategory, setSelectedCategory] = useState<DrinkCategory>('shots');
  const [selectedRecipient, setSelectedRecipient] = useState<RecipientUser | null>(null);
  const [recipientSearch, setRecipientSearch] = useState("");
  const [showRecipientResults, setShowRecipientResults] = useState(false);
  const [message, setMessage] = useState("");
  const [showSendPanel, setShowSendPanel] = useState(false);
  const [showCartSummary, setShowCartSummary] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [geoLoading, setGeoLoading] = useState(true);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const touchStartX = useRef(0);
  const recipientInputRef = useRef<HTMLInputElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [tipPercent, setTipPercent] = useState(0);
  const [customTip, setCustomTip] = useState("");
  const [selectedOccasion, setSelectedOccasion] = useState<OccasionTag>('none');
  const [checkoutStep, setCheckoutStep] = useState<CheckoutStep>('menu');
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

  useEffect(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      setDebouncedSearch(recipientSearch);
    }, 300);
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [recipientSearch]);

  const { data: venues = [], isLoading } = useQuery<Venue[]>({
    queryKey: ["/api/venues"],
  });

  const { data: venueMenu = [] } = useQuery<VenueMenuItem[]>({
    queryKey: ["/api/venue", selectedVenue?.id, "menu"],
    queryFn: async () => {
      if (!selectedVenue) return [];
      const res = await fetch(`/api/venue/${selectedVenue.id}/menu`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!selectedVenue,
  });

  const { data: userSearchResults = [] } = useQuery<RecipientUser[]>({
    queryKey: ["/api/users/search", debouncedSearch],
    queryFn: async () => {
      if (!debouncedSearch || debouncedSearch.length < 2) return [];
      const res = await fetch(`/api/users/search?q=${encodeURIComponent(debouncedSearch)}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: debouncedSearch.length >= 2,
  });

  const displayDrinkOptions = useMemo(() => {
    const availableMenu = venueMenu.filter(item => item.isAvailable);
    if (availableMenu.length > 0) {
      return availableMenu.map((item): ShotOption => {
        const cat = (item.category === 'shots' || item.category === 'cocktails' || item.category === 'bottles')
          ? item.category as DrinkCategory
          : 'shots';
        const tier = item.price >= 50 ? 'top-shelf' : item.price >= 20 ? 'premium' : 'house';
        return {
          id: `menu-${item.id}`,
          name: item.customName,
          description: item.description || '',
          price: item.price,
          tier,
          category: cat,
        };
      });
    }
    return allDrinkOptions;
  }, [venueMenu]);

  const cartItems = useMemo(() => Array.from(cart.values()), [cart]);
  const cartTotal = useMemo(() => cartItems.reduce((sum, ci) => sum + ci.item.price * ci.quantity, 0), [cartItems]);
  const cartCount = useMemo(() => cartItems.reduce((sum, ci) => sum + ci.quantity, 0), [cartItems]);
  const tipAmount = useMemo(() => {
    if (customTip) return parseFloat(customTip) || 0;
    return Math.round(cartTotal * (tipPercent / 100) * 100) / 100;
  }, [cartTotal, tipPercent, customTip]);
  const processingFee = Math.round(cartTotal * 0.029 * 100) / 100;
  const grandTotal = Math.round((cartTotal + tipAmount + processingFee) * 100) / 100;

  const addToCart = useCallback((item: ShotOption) => {
    setCart(prev => {
      const next = new Map(prev);
      const existing = next.get(item.id);
      if (existing) {
        next.set(item.id, { item, quantity: existing.quantity + 1 });
      } else {
        next.set(item.id, { item, quantity: 1 });
      }
      return next;
    });
  }, []);

  const removeFromCart = useCallback((itemId: string) => {
    setCart(prev => {
      const next = new Map(prev);
      next.delete(itemId);
      return next;
    });
  }, []);

  const updateQuantity = useCallback((itemId: string, qty: number) => {
    setCart(prev => {
      const next = new Map(prev);
      const existing = next.get(itemId);
      if (!existing) return prev;
      if (qty <= 0) {
        next.delete(itemId);
      } else {
        next.set(itemId, { ...existing, quantity: qty });
      }
      return next;
    });
  }, []);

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
      const response = await apiRequest('POST', '/api/shots/purchase', giftData);
      return response.json();
    },
    onSuccess: (data: any) => {
      toast({
        title: "Drinks Sent!",
        description: data.redemptionCode
          ? `Your gift is on its way! Code: ${data.redemptionCode}`
          : "Your gift is on its way!",
      });
      setLocation("/my-shots");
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
    setCart(new Map());
    setSelectedRecipient(null);
    setRecipientSearch("");
    setShowCartSummary(false);
    setCheckoutStep('menu');
    setTipPercent(0);
    setCustomTip("");
    setSelectedOccasion('none');
    setMessage("");
  };

  const handleProceedToReview = () => {
    if (!selectedRecipient) {
      toast({ title: "Select a recipient", description: "Search for a friend to send this to", variant: "destructive" });
      return;
    }
    if (cartItems.length === 0) {
      toast({ title: "Cart is empty", description: "Add some drinks first", variant: "destructive" });
      return;
    }
    setCheckoutStep('review');
  };

  const handleSendShot = () => {
    if (!selectedRecipient || cartItems.length === 0 || !selectedVenue) return;

    sendShotMutation.mutate({
      senderId: 1,
      recipientId: selectedRecipient.id,
      venueId: selectedVenue.id,
      message: message || null,
      occasion: selectedOccasion !== 'none' ? selectedOccasion : null,
      tipAmount: tipAmount > 0 ? tipAmount : null,
      items: cartItems.map(({ item, quantity }) => ({
        name: item.name,
        category: item.category,
        quantity,
        unitPrice: item.price,
        description: item.description,
      })),
    });
  };

  const currentStepIndex = checkoutStep === 'menu' ? 0 : checkoutStep === 'review' ? 1 : 2;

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
            <Link href="/my-shots">
              <button className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors relative">
                <Gift className="w-5 h-5 text-gray-700" />
              </button>
            </Link>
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
                className="fixed inset-x-0 bottom-0 z-50 bg-white rounded-t-3xl max-h-[92vh] overflow-hidden md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:max-w-md md:bottom-4 md:rounded-3xl"
              >
                <div className="h-full flex flex-col max-h-[92vh]">
                  <div className="flex items-center justify-between p-4 border-b flex-shrink-0">
                    <button
                      onClick={() => {
                        if (checkoutStep === 'review') {
                          setCheckoutStep('menu');
                        } else {
                          setShowSendPanel(false);
                        }
                      }}
                      className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center"
                    >
                      {checkoutStep === 'review' ? <ArrowLeft className="w-5 h-5" /> : <X className="w-5 h-5" />}
                    </button>
                    <div className="text-center">
                      <h2 className="font-bold text-gray-900">{selectedVenue.name}</h2>
                      <p className="text-xs text-gray-500">{selectedVenue.city}, {selectedVenue.country}</p>
                    </div>
                    <div className="relative w-10 h-10 flex items-center justify-center">
                      <ShoppingCart className="w-5 h-5 text-gray-600" />
                      {cartCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#e05841] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                          {cartCount}
                        </span>
                      )}
                    </div>
                  </div>

                  <StepIndicator currentStep={currentStepIndex} steps={['Select', 'Review', 'Done']} />

                  <div className="flex-1 overflow-y-auto p-4 space-y-5">
                    <AnimatePresence mode="wait">
                      {checkoutStep === 'menu' && (
                        <motion.div
                          key="menu-step"
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -20 }}
                          className="space-y-5"
                        >
                          <div className="relative">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              <Users className="w-4 h-4 inline mr-1" />
                              Who's getting this?
                            </label>
                            <div className="relative">
                              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                              <Input
                                ref={recipientInputRef}
                                placeholder="Search by username or name..."
                                value={selectedRecipient ? `@${selectedRecipient.username}` : recipientSearch}
                                onChange={(e) => {
                                  if (selectedRecipient) {
                                    setSelectedRecipient(null);
                                  }
                                  setRecipientSearch(e.target.value);
                                  setShowRecipientResults(true);
                                }}
                                onFocus={() => {
                                  if (!selectedRecipient && recipientSearch.length >= 2) {
                                    setShowRecipientResults(true);
                                  }
                                }}
                                className="text-base py-5 pl-10"
                              />
                              {selectedRecipient && (
                                <button
                                  onClick={() => {
                                    setSelectedRecipient(null);
                                    setRecipientSearch("");
                                    recipientInputRef.current?.focus();
                                  }}
                                  className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center"
                                >
                                  <X className="w-3 h-3 text-gray-600" />
                                </button>
                              )}
                            </div>
                            <AnimatePresence>
                              {showRecipientResults && !selectedRecipient && userSearchResults.length > 0 && (
                                <motion.div
                                  initial={{ opacity: 0, y: -4 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: -4 }}
                                  className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg z-10 max-h-48 overflow-y-auto"
                                >
                                  {userSearchResults.map((user) => (
                                    <button
                                      key={user.id}
                                      onClick={() => {
                                        setSelectedRecipient(user);
                                        setRecipientSearch("");
                                        setShowRecipientResults(false);
                                      }}
                                      className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 transition-colors min-h-[44px]"
                                    >
                                      <div className="w-8 h-8 rounded-full bg-[#e05841]/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
                                        {user.profileImage ? (
                                          <img src={user.profileImage} alt={user.username} className="w-full h-full object-cover rounded-full" />
                                        ) : (
                                          <Users className="w-4 h-4 text-[#e05841]" />
                                        )}
                                      </div>
                                      <div className="text-left">
                                        <p className="text-sm font-medium text-gray-900">@{user.username}</p>
                                        {user.firstName && (
                                          <p className="text-xs text-gray-500">{user.firstName}</p>
                                        )}
                                      </div>
                                    </button>
                                  ))}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-3">
                              <Sparkles className="w-4 h-4 inline mr-1" />
                              Choose your gifts
                            </label>
                            <div className="flex border-b border-gray-200 mb-3">
                              {drinkCategories.map((cat) => (
                                <button
                                  key={cat.key}
                                  onClick={() => setSelectedCategory(cat.key)}
                                  className={`flex-1 py-2.5 text-sm font-bold tracking-wide transition-all min-h-[44px] ${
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
                              {displayDrinkOptions.filter(d => d.category === selectedCategory).map((shot) => {
                                const inCart = cart.get(shot.id);
                                return (
                                  <motion.div
                                    key={shot.id}
                                    whileTap={{ scale: 0.98 }}
                                    className={`p-3 rounded-xl transition-all border-2 ${
                                      inCart
                                        ? 'border-[#e05841] bg-[#e05841]/5'
                                        : 'border-gray-100 hover:border-gray-200'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <div className="w-10 h-10 rounded-lg bg-[#e05841]/10 flex items-center justify-center flex-shrink-0">
                                          {getDrinkIcon(shot.category, shot.tier)}
                                        </div>
                                        <div className="min-w-0">
                                          <h4 className="font-semibold text-gray-900 text-sm truncate">{shot.name}</h4>
                                          <p className="text-xs text-gray-500 truncate">{shot.description}</p>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                                        <span className="font-bold text-[#e05841] text-sm">${shot.price}</span>
                                        {inCart ? (
                                          <div className="flex items-center gap-1">
                                            <button
                                              onClick={() => updateQuantity(shot.id, inCart.quantity - 1)}
                                              className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors"
                                            >
                                              <Minus className="w-3 h-3 text-gray-700" />
                                            </button>
                                            <span className="w-6 text-center text-sm font-bold text-gray-900">{inCart.quantity}</span>
                                            <button
                                              onClick={() => updateQuantity(shot.id, inCart.quantity + 1)}
                                              className="w-8 h-8 rounded-full bg-[#e05841] flex items-center justify-center hover:bg-red-600 transition-colors"
                                            >
                                              <Plus className="w-3 h-3 text-white" />
                                            </button>
                                          </div>
                                        ) : (
                                          <button
                                            onClick={() => addToCart(shot)}
                                            className="w-8 h-8 rounded-full bg-[#e05841] flex items-center justify-center hover:bg-red-600 transition-colors"
                                          >
                                            <Plus className="w-4 h-4 text-white" />
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  </motion.div>
                                );
                              })}
                            </div>
                          </div>

                          {cartItems.length > 0 && (
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                <Gift className="w-4 h-4 inline mr-1" />
                                What's the occasion?
                              </label>
                              <div className="grid grid-cols-3 gap-2">
                                {occasionOptions.map(({ key, label, icon: OccIcon }) => (
                                  <button
                                    key={key}
                                    onClick={() => setSelectedOccasion(key)}
                                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all min-h-[44px] ${
                                      selectedOccasion === key
                                        ? 'border-[#e05841] bg-[#e05841]/5'
                                        : 'border-gray-100 hover:border-gray-200'
                                    }`}
                                  >
                                    <OccIcon className={`w-5 h-5 ${selectedOccasion === key ? 'text-[#e05841]' : 'text-gray-400'}`} />
                                    <span className={`text-xs font-medium ${selectedOccasion === key ? 'text-[#e05841]' : 'text-gray-600'}`}>{label}</span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              <MessageCircle className="w-4 h-4 inline mr-1" />
                              Add a message (optional)
                            </label>
                            <textarea
                              placeholder={selectedOccasion === 'birthday' ? "Happy Birthday! This one's on me!" :
                                selectedOccasion === 'congrats' ? "Congratulations! You deserve this!" :
                                selectedOccasion === 'thank-you' ? "Thank you so much! Cheers!" :
                                "Enjoy this on me!"}
                              value={message}
                              onChange={(e) => setMessage(e.target.value)}
                              maxLength={200}
                              className="w-full p-3 rounded-xl border border-gray-200 resize-none h-16 text-sm focus:outline-none focus:ring-2 focus:ring-[#e05841] focus:border-transparent"
                            />
                            <p className="text-right text-xs text-gray-400 mt-1">{message.length}/200</p>
                          </div>
                        </motion.div>
                      )}

                      {checkoutStep === 'review' && (
                        <motion.div
                          key="review-step"
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 20 }}
                          className="space-y-5"
                        >
                          <div className="bg-gradient-to-br from-[#e05841] to-red-600 rounded-2xl p-5 text-white">
                            <div className="flex items-center gap-3 mb-3">
                              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                                <Gift className="w-6 h-6" />
                              </div>
                              <div>
                                <h3 className="font-bold text-lg">Order Review</h3>
                                <p className="text-white/70 text-sm">Confirm before sending</p>
                              </div>
                            </div>
                            {selectedOccasion !== 'none' && (
                              <div className="bg-white/10 rounded-lg px-3 py-2 mt-2">
                                <p className="text-white/80 text-xs font-medium">
                                  {occasionOptions.find(o => o.key === selectedOccasion)?.label}
                                </p>
                              </div>
                            )}
                          </div>

                          <div className="bg-white border border-gray-100 rounded-xl p-4">
                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Sending to</p>
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-[#e05841]/10 flex items-center justify-center overflow-hidden">
                                {selectedRecipient?.profileImage ? (
                                  <img src={selectedRecipient.profileImage} alt="" className="w-full h-full object-cover rounded-full" />
                                ) : (
                                  <Users className="w-5 h-5 text-[#e05841]" />
                                )}
                              </div>
                              <div>
                                <p className="font-semibold text-gray-900">@{selectedRecipient?.username}</p>
                                {selectedRecipient?.firstName && <p className="text-xs text-gray-500">{selectedRecipient.firstName}</p>}
                              </div>
                            </div>
                          </div>

                          <div className="bg-white border border-gray-100 rounded-xl p-4">
                            <div className="flex items-center justify-between mb-3">
                              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Venue</p>
                              <MapPin className="w-4 h-4 text-[#e05841]" />
                            </div>
                            <p className="font-semibold text-gray-900">{selectedVenue.name}</p>
                            <p className="text-xs text-gray-500">{selectedVenue.address}, {selectedVenue.city}</p>
                          </div>

                          <div className="bg-white border border-gray-100 rounded-xl p-4">
                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Order Items</p>
                            <div className="space-y-3">
                              {cartItems.map(({ item, quantity }) => (
                                <div key={item.id} className="flex items-center justify-between">
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-lg bg-[#e05841]/10 flex items-center justify-center">
                                      {getDrinkIcon(item.category, item.tier)}
                                    </div>
                                    <div>
                                      <p className="text-sm font-medium text-gray-900">{item.name}</p>
                                      <p className="text-xs text-gray-400">{quantity} x ${item.price.toFixed(2)}</p>
                                    </div>
                                  </div>
                                  <p className="font-semibold text-gray-900">${(item.price * quantity).toFixed(2)}</p>
                                </div>
                              ))}
                            </div>
                          </div>

                          {message && (
                            <div className="bg-gray-50 rounded-xl p-4 border-l-4 border-[#e05841]">
                              <p className="text-xs text-gray-400 mb-1 font-medium">Your Message</p>
                              <p className="text-gray-700 text-sm italic">"{message}"</p>
                            </div>
                          )}

                          <div className="bg-white border border-gray-100 rounded-xl p-4">
                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Add a Tip for Staff</p>
                            <div className="flex gap-2 mb-2">
                              {tipOptions.map((pct) => (
                                <button
                                  key={pct}
                                  onClick={() => { setTipPercent(pct); setCustomTip(""); }}
                                  className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all min-h-[40px] ${
                                    tipPercent === pct && !customTip
                                      ? 'bg-[#e05841] text-white'
                                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                  }`}
                                >
                                  {pct === 0 ? 'None' : `${pct}%`}
                                </button>
                              ))}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-gray-500">Custom:</span>
                              <div className="relative flex-1">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                                <Input
                                  type="number"
                                  placeholder="0.00"
                                  value={customTip}
                                  onChange={(e) => { setCustomTip(e.target.value); setTipPercent(0); }}
                                  className="pl-7 text-sm"
                                  min="0"
                                  step="0.50"
                                />
                              </div>
                            </div>
                            {tipAmount > 0 && (
                              <p className="text-xs text-[#e05841] font-medium mt-2">
                                Tip: ${tipAmount.toFixed(2)} - Thank you for supporting the staff!
                              </p>
                            )}
                          </div>

                          <div className="bg-white border border-gray-200 rounded-xl p-4">
                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Payment Summary</p>
                            <div className="space-y-2">
                              <div className="flex justify-between text-sm">
                                <span className="text-gray-500">Subtotal ({cartCount} items)</span>
                                <span className="text-gray-900">${cartTotal.toFixed(2)}</span>
                              </div>
                              {tipAmount > 0 && (
                                <div className="flex justify-between text-sm">
                                  <span className="text-gray-500">Tip</span>
                                  <span className="text-gray-900">${tipAmount.toFixed(2)}</span>
                                </div>
                              )}
                              <div className="flex justify-between text-sm">
                                <span className="text-gray-500">Processing fee</span>
                                <span className="text-gray-900">${processingFee.toFixed(2)}</span>
                              </div>
                              <div className="border-t border-dashed border-gray-200 pt-2 mt-2 flex justify-between">
                                <span className="font-bold text-gray-900">Total</span>
                                <span className="font-bold text-xl text-[#e05841]">${grandTotal.toFixed(2)}</span>
                              </div>
                            </div>
                          </div>

                          <div className="bg-gray-50 rounded-xl p-3 flex items-start gap-2">
                            <Clock className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                            <p className="text-xs text-gray-500">
                              This voucher will be valid for 90 days. The recipient will be notified instantly and can redeem at {selectedVenue.name}.
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="p-4 border-t bg-white flex-shrink-0">
                    {checkoutStep === 'menu' ? (
                      <Button
                        onClick={handleProceedToReview}
                        disabled={!selectedRecipient || cartItems.length === 0}
                        className="w-full py-5 text-base font-bold bg-[#e05841] hover:bg-red-600 rounded-xl min-h-[44px]"
                      >
                        <ArrowRight className="w-5 h-5 mr-2" />
                        {cartCount > 0
                          ? `Review Order (${cartCount} ${cartCount === 1 ? 'item' : 'items'})`
                          : 'Add drinks to continue'}
                      </Button>
                    ) : (
                      <Button
                        onClick={handleSendShot}
                        disabled={sendShotMutation.isPending}
                        className="w-full py-5 text-base font-bold bg-[#e05841] hover:bg-red-600 rounded-xl min-h-[44px]"
                      >
                        {sendShotMutation.isPending ? (
                          <Loader2 className="w-5 h-5 animate-spin mr-2" />
                        ) : (
                          <Gift className="w-5 h-5 mr-2" />
                        )}
                        Confirm & Send ${grandTotal.toFixed(2)}
                      </Button>
                    )}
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
