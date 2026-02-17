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
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";

import type { Venue, VenueMenuItem, ShotOption, CartItem, RecipientUser, DrinkCategory, OccasionTag, CheckoutStep } from "@/components/send-shot/types";
import { cityCoordinates, getVenueCoords } from "@/components/send-shot/VenueMap";
import VenueMap from "@/components/send-shot/VenueMap";
import FeaturedCarousel from "@/components/send-shot/FeaturedCarousel";
import VenueList from "@/components/send-shot/VenueList";
import RecipientSearch from "@/components/send-shot/RecipientSearch";
import DrinkMenu from "@/components/send-shot/DrinkMenu";
import OrderReview from "@/components/send-shot/OrderReview";
import StepIndicator from "@/components/send-shot/StepIndicator";

const occasionOptions: { key: OccasionTag; label: string; icon: typeof Gift }[] = [
  { key: 'none', label: 'No Occasion', icon: Gift },
  { key: 'birthday', label: 'Birthday', icon: Cake },
  { key: 'celebration', label: 'Celebration', icon: PartyPopper },
  { key: 'congrats', label: 'Congrats', icon: Trophy },
  { key: 'thank-you', label: 'Thank You', icon: Heart },
  { key: 'just-because', label: 'Just Because', icon: Sparkles },
];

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

export default function SendShot() {
  const [, setLocation] = useLocation();
  const { user: authUser } = useAuth();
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
  const recipientInputRef = useRef<HTMLInputElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [tipPercent, setTipPercent] = useState(0);
  const [customTip, setCustomTip] = useState("");
  const [selectedOccasion, setSelectedOccasion] = useState<OccasionTag>('none');
  const [checkoutStep, setCheckoutStep] = useState<CheckoutStep>('menu');
  const { toast } = useToast();

  const featuredCarousel = useMemo(() => {
    if (venues.length > 0) {
      return venues.slice(0, 5).map((v, i) => ({
        name: v.name,
        city: v.city ? `${v.city}${v.country ? `, ${v.country}` : ''}` : 'Featured Venue',
        image: v.imageUrl || `/featured-venue-${i + 1}.png`,
      }));
    }
    return [
      { name: "Finns Beach Club", city: "Bali, Indonesia", image: "/featured-venue-1.png" },
      { name: "Tabu", city: "Bali, Indonesia", image: "/featured-venue-2.png" },
      { name: "Ulu Cliffhouse", city: "Bali, Indonesia", image: "/featured-venue-3.png" },
      { name: "Agave", city: "Tokyo, Japan", image: "/featured-venue-4.png" },
      { name: "La Cantina Premium", city: "Los Angeles, USA", image: "/featured-venue-5.png" },
    ];
  }, [venues]);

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

  const { data: venues = [], isLoading, isError: venuesError, refetch: refetchVenues } = useQuery<Venue[]>({
    queryKey: ["/api/venues"],
  });

  const { data: venueMenu = [] } = useQuery<VenueMenuItem[]>({
    queryKey: ["/api/venues", selectedVenue?.id, "menu"],
    queryFn: async () => {
      if (!selectedVenue) return [];
      const res = await fetch(`/api/venues/${selectedVenue.id}/menu`);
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
  const grandTotal = Math.round((cartTotal + tipAmount) * 100) / 100;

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

  const [isRedirecting, setIsRedirecting] = useState(false);
  
  const sendShotMutation = useMutation({
    mutationFn: async (giftData: any) => {
      const response = await apiRequest('POST', '/api/shots/purchase', giftData);
      return response.json();
    },
    onSuccess: (data: any) => {
      if (data.duplicate) {
        toast({ title: "Order Already Placed", description: "This order was already submitted." });
        return;
      }
      if (data.checkoutUrl) {
        setIsRedirecting(true);
        window.location.href = data.checkoutUrl;
        return;
      }
      toast({
        title: "Order Created",
        description: data.redemptionCode
          ? `Gift created (pending payment). Code: ${data.redemptionCode}`
          : "Gift order created successfully.",
      });
      setLocation("/my-shots");
    },
    onError: (error: any) => {
      const msg = error?.message || "Please try again";
      toast({
        title: "Failed to send",
        description: msg.includes("429") ? "Too many purchases. Please wait a moment." :
                     msg.includes("closed") ? "This venue is currently closed." : msg,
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

  const idempotencyKeyRef = useRef<string>('');
  
  const handleSendShot = () => {
    if (!selectedRecipient || cartItems.length === 0 || !selectedVenue) return;
    
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
    }

    sendShotMutation.mutate({
      recipientId: selectedRecipient.id,
      venueId: selectedVenue.id,
      message: message || null,
      occasion: selectedOccasion !== 'none' ? selectedOccasion : null,
      tipAmount: tipAmount > 0 ? tipAmount : null,
      idempotencyKey: idempotencyKeyRef.current,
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

  if (isLoading) return <MobileLayout><ContentSkeleton variant="card" count={3} /></MobileLayout>;
  if (venuesError) return <MobileLayout><ErrorState onRetry={() => refetchVenues()} /></MobileLayout>;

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
          <VenueMap
            isLoading={isLoading}
            mapCenter={mapCenter}
            mapZoom={mapZoom}
            venuesWithCoords={venuesWithCoords}
            onSelectVenue={handleSelectVenue}
          />
        ) : (
          <FeaturedCarousel
            items={featuredCarousel}
            carouselIndex={carouselIndex}
            onIndexChange={setCarouselIndex}
          />
        )}

        <VenueList
          isLoading={isLoading}
          filteredVenues={filteredVenues}
          hasCountryFilter={!!hasCountryFilter}
          onSelectVenue={handleSelectVenue}
        />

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
                          <RecipientSearch
                            selectedRecipient={selectedRecipient}
                            recipientSearch={recipientSearch}
                            showRecipientResults={showRecipientResults}
                            userSearchResults={userSearchResults}
                            onRecipientSearchChange={(value) => {
                              if (selectedRecipient) {
                                setSelectedRecipient(null);
                              }
                              setRecipientSearch(value);
                              setShowRecipientResults(true);
                            }}
                            onClearRecipient={() => {
                              setSelectedRecipient(null);
                              setRecipientSearch("");
                              recipientInputRef.current?.focus();
                            }}
                            onSelectRecipient={(user) => {
                              setSelectedRecipient(user);
                              setRecipientSearch("");
                              setShowRecipientResults(false);
                            }}
                            onFocus={() => {
                              if (!selectedRecipient && recipientSearch.length >= 2) {
                                setShowRecipientResults(true);
                              }
                            }}
                            inputRef={recipientInputRef}
                          />

                          <DrinkMenu
                            displayDrinkOptions={displayDrinkOptions}
                            selectedCategory={selectedCategory}
                            cart={cart}
                            onCategoryChange={setSelectedCategory}
                            onAddToCart={addToCart}
                            onUpdateQuantity={updateQuantity}
                          />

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
                        <OrderReview
                          selectedVenue={selectedVenue}
                          selectedRecipient={selectedRecipient}
                          selectedOccasion={selectedOccasion}
                          cartItems={cartItems}
                          cartTotal={cartTotal}
                          cartCount={cartCount}
                          tipPercent={tipPercent}
                          customTip={customTip}
                          tipAmount={tipAmount}
                          grandTotal={grandTotal}
                          message={message}
                          onTipPercentChange={(pct) => { setTipPercent(pct); setCustomTip(""); }}
                          onCustomTipChange={(value) => { setCustomTip(value); setTipPercent(0); }}
                        />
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
                        disabled={sendShotMutation.isPending || isRedirecting}
                        className="w-full py-5 text-base font-bold bg-[#e05841] hover:bg-red-600 rounded-xl min-h-[44px]"
                      >
                        {isRedirecting ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin mr-2" />
                            Redirecting to Payment...
                          </>
                        ) : sendShotMutation.isPending ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin mr-2" />
                            Processing...
                          </>
                        ) : (
                          <>
                            <Gift className="w-5 h-5 mr-2" />
                            Confirm & Send ${grandTotal.toFixed(2)}
                          </>
                        )}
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
