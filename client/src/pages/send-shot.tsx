import { useState, useEffect, useMemo, useRef } from "react";
import { Link, useLocation } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import { 
  ArrowLeft, MapPin, Gift, Search, Loader2, 
  ChevronRight, Navigation, Star, Users, Wine, Sparkles, X
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet default marker icon
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom marker icon for venues
const venueIcon = new L.DivIcon({
  className: 'custom-marker',
  html: `<div style="background: #e05841; width: 32px; height: 32px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">
    <div style="transform: rotate(45deg); display: flex; align-items: center; justify-content: center; width: 100%; height: 100%;">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="2">
        <path d="M8 2h8l4 8-4 4h-8l-4-4 4-8z"/>
      </svg>
    </div>
  </div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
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
}

const shotOptions: ShotOption[] = [
  { id: 'house', name: 'House Blanco', description: 'Classic well tequila', price: 8, tier: 'house', emoji: '🥃' },
  { id: 'premium', name: 'Premium Reposado', description: 'Don Julio Reposado', price: 15, tier: 'premium', emoji: '✨' },
  { id: 'top-shelf', name: 'Top Shelf Añejo', description: 'Clase Azul Reposado', price: 28, tier: 'top-shelf', emoji: '👑' }
];

// Map recenter component - centers when recenterToken changes (increment to trigger)
function MapRecenter({ lat, lng, recenterToken }: { lat: number; lng: number; recenterToken: number }) {
  const map = useMap();
  const lastTokenRef = useRef(0);
  
  useEffect(() => {
    if (recenterToken > lastTokenRef.current) {
      map.setView([lat, lng], map.getZoom() || 12, { animate: true });
      lastTokenRef.current = recenterToken;
    }
  }, [lat, lng, map, recenterToken]);
  return null;
}

// Venue coordinates (real coordinates for major cities)
const cityCoordinates: Record<string, { lat: number; lng: number }> = {
  'New York': { lat: 40.7128, lng: -74.0060 },
  'Los Angeles': { lat: 34.0522, lng: -118.2437 },
  'Miami': { lat: 25.7617, lng: -80.1918 },
  'Chicago': { lat: 41.8781, lng: -87.6298 },
  'Las Vegas': { lat: 36.1699, lng: -115.1398 },
  'Austin': { lat: 30.2672, lng: -97.7431 },
  'London': { lat: 51.5074, lng: -0.1278 },
  'Mexico City': { lat: 19.4326, lng: -99.1332 },
  'Guadalajara': { lat: 20.6597, lng: -103.3496 },
  'Sydney': { lat: -33.8688, lng: 151.2093 },
  'Tokyo': { lat: 35.6762, lng: 139.6503 },
  'Dubai': { lat: 25.2048, lng: 55.2708 },
};

// Deterministic hash function for stable venue offsets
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
    // Use deterministic offset based on venue id and name for stable positions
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
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  const [selectedShot, setSelectedShot] = useState<ShotOption | null>(null);
  const [recipientName, setRecipientName] = useState("");
  const [message, setMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [showSendPanel, setShowSendPanel] = useState(false);
  const [mapCenter, setMapCenter] = useState({ lat: 40.7128, lng: -74.0060 });
  const [recenterToken, setRecenterToken] = useState(1);
  const { toast } = useToast();

  const { data: venues = [], isLoading } = useQuery<Venue[]>({
    queryKey: ["/api/venues"],
  });

  const activeVenues = useMemo(() => {
    return venues.filter(v => v.isActive);
  }, [venues]);

  const venuesWithCoords = useMemo(() => {
    return activeVenues
      .map(v => ({ ...v, coords: getVenueCoords(v) }))
      .filter(v => v.coords !== null) as (Venue & { coords: { lat: number; lng: number } })[];
  }, [activeVenues]);

  const filteredVenues = useMemo(() => {
    if (!searchTerm) return venuesWithCoords;
    const lower = searchTerm.toLowerCase();
    return venuesWithCoords.filter(v => 
      v.name.toLowerCase().includes(lower) ||
      v.city.toLowerCase().includes(lower) ||
      v.address.toLowerCase().includes(lower)
    );
  }, [venuesWithCoords, searchTerm]);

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
        title: "Shot Sent! 🎉",
        description: `Your gift is on its way! Code: ${data.redemptionCode}`,
      });
      setLocation("/community");
    },
    onError: () => {
      toast({
        title: "Failed to send",
        description: "Please try again",
        variant: "destructive",
      });
    },
  });

  const handleSelectVenue = (venue: Venue & { coords: { lat: number; lng: number } }) => {
    setSelectedVenue(venue);
    // Don't recenter when selecting - let user explore the map freely
    setShowSendPanel(true);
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

  // Get user's location on mount for initial map centering
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setMapCenter({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          // Increment token to trigger recenter after geolocation resolves
          setRecenterToken(prev => prev + 1);
        },
        () => {
          // Keep default NYC center if location denied/unavailable
        },
        { timeout: 5000, enableHighAccuracy: false }
      );
    }
  }, []);

  return (
    <MobileLayout>
      <div className="h-screen flex flex-col bg-gray-50 overflow-hidden">
        {/* Elegant Header */}
        <header className="bg-white shadow-sm z-20 relative">
          <div className="flex items-center justify-between p-4">
            <Link href="/community">
              <button className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors">
                <ArrowLeft className="w-5 h-5 text-gray-700" />
              </button>
            </Link>
            <div className="text-center">
              <h1 className="font-bold text-lg text-gray-900">Send a Shot</h1>
              <p className="text-xs text-gray-500">Gift tequila to friends anywhere</p>
            </div>
            <div className="w-10" />
          </div>

          {/* Search Bar */}
          <div className="px-4 pb-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search bars near your friend..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-11 pr-4 py-3 rounded-full border-gray-200 bg-gray-50 focus:bg-white transition-colors"
              />
            </div>
          </div>
        </header>

        {/* Map Section */}
        <div className="flex-1 relative">
          {isLoading ? (
            <div className="w-full h-full flex items-center justify-center bg-gray-100">
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin text-brand-red mx-auto mb-2" />
                <p className="text-sm text-gray-500">Loading partner bars...</p>
              </div>
            </div>
          ) : (
            <MapContainer
              center={[mapCenter.lat, mapCenter.lng]}
              zoom={12}
              className="w-full h-full"
              zoomControl={false}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapRecenter lat={mapCenter.lat} lng={mapCenter.lng} recenterToken={recenterToken} />
              
              {filteredVenues.map((venue) => (
                <Marker
                  key={venue.id}
                  position={[venue.coords.lat, venue.coords.lng]}
                  icon={venueIcon}
                  eventHandlers={{
                    click: () => handleSelectVenue(venue),
                  }}
                >
                  <Popup>
                    <div className="text-center min-w-[150px]">
                      <h3 className="font-bold text-sm">{venue.name}</h3>
                      <p className="text-xs text-gray-500">{venue.city}</p>
                      <button
                        onClick={() => handleSelectVenue(venue)}
                        className="mt-2 px-3 py-1 bg-[#e05841] text-white text-xs rounded-full hover:bg-red-600 transition-colors"
                      >
                        Send Shot Here
                      </button>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          )}

          {/* Venue Cards Overlay */}
          <div className="absolute bottom-0 left-0 right-0 z-10">
            <div className="bg-gradient-to-t from-white via-white to-transparent pt-8 pb-4 px-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-brand-red" />
                  Partner Bars Near You
                </h3>
                <Badge variant="secondary" className="bg-brand-red/10 text-brand-red">
                  {filteredVenues.length} locations
                </Badge>
              </div>
              
              <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                {filteredVenues.slice(0, 8).map((venue) => (
                  <motion.div
                    key={venue.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleSelectVenue(venue)}
                    className={`flex-shrink-0 w-48 p-3 rounded-xl cursor-pointer transition-all ${
                      selectedVenue?.id === venue.id 
                        ? 'bg-brand-red text-white shadow-lg' 
                        : 'bg-white shadow-md hover:shadow-lg border border-gray-100'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        selectedVenue?.id === venue.id ? 'bg-white/20' : 'bg-brand-red/10'
                      }`}>
                        {venue.isFeatured ? (
                          <Star className={`w-5 h-5 ${selectedVenue?.id === venue.id ? 'text-white' : 'text-yellow-500'}`} />
                        ) : (
                          <Wine className={`w-5 h-5 ${selectedVenue?.id === venue.id ? 'text-white' : 'text-brand-red'}`} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className={`font-semibold text-sm truncate ${
                          selectedVenue?.id === venue.id ? 'text-white' : 'text-gray-900'
                        }`}>
                          {venue.name}
                        </h4>
                        <p className={`text-xs truncate ${
                          selectedVenue?.id === venue.id ? 'text-white/80' : 'text-gray-500'
                        }`}>
                          {venue.city}
                        </p>
                      </div>
                    </div>
                    {venue.isFeatured && (
                      <Badge className={`mt-2 text-xs ${
                        selectedVenue?.id === venue.id 
                          ? 'bg-white/20 text-white' 
                          : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        Featured
                      </Badge>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Send Shot Panel */}
        <AnimatePresence>
          {showSendPanel && selectedVenue && (
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="absolute inset-0 z-30 bg-white"
            >
              <div className="h-full flex flex-col">
                {/* Panel Header */}
                <div className="flex items-center justify-between p-4 border-b">
                  <button
                    onClick={() => setShowSendPanel(false)}
                    className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <div className="text-center">
                    <h2 className="font-bold text-gray-900">{selectedVenue.name}</h2>
                    <p className="text-xs text-gray-500">{selectedVenue.address}</p>
                  </div>
                  <div className="w-10" />
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-6">
                  {/* Hero Card */}
                  <div className="bg-gradient-to-br from-brand-red to-red-600 rounded-2xl p-6 text-white text-center">
                    <Gift className="w-12 h-12 mx-auto mb-3 opacity-90" />
                    <h3 className="text-xl font-bold mb-1">Send Tequila Magic ✨</h3>
                    <p className="text-white/80 text-sm">
                      Your friend can redeem this shot at {selectedVenue.name}
                    </p>
                  </div>

                  {/* Recipient Input */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Users className="w-4 h-4 inline mr-1" />
                      Who's getting this shot?
                    </label>
                    <Input
                      placeholder="@username or friend's name"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      className="text-lg py-6"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      💡 Tip: "Hey, you're near {selectedVenue.city}? I'm sending you a shot at {selectedVenue.name}!"
                    </p>
                  </div>

                  {/* Shot Selection */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                      <Sparkles className="w-4 h-4 inline mr-1" />
                      Choose your gift
                    </label>
                    <div className="space-y-2">
                      {shotOptions.map((shot) => (
                        <motion.div
                          key={shot.id}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setSelectedShot(shot)}
                          className={`p-4 rounded-xl cursor-pointer transition-all border-2 ${
                            selectedShot?.id === shot.id
                              ? 'border-brand-red bg-brand-red/5'
                              : 'border-gray-100 hover:border-gray-200'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <span className="text-2xl">{shot.emoji}</span>
                              <div>
                                <h4 className="font-semibold text-gray-900">{shot.name}</h4>
                                <p className="text-xs text-gray-500">{shot.description}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="font-bold text-lg text-brand-red">${shot.price}</span>
                              {selectedShot?.id === shot.id && (
                                <div className="w-5 h-5 bg-brand-red rounded-full flex items-center justify-center mt-1 ml-auto">
                                  <ChevronRight className="w-3 h-3 text-white" />
                                </div>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* Message */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Add a personal message (optional)
                    </label>
                    <textarea
                      placeholder="Enjoy this on me! 🥃"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full p-4 rounded-xl border border-gray-200 resize-none h-24 focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent"
                    />
                  </div>
                </div>

                {/* Send Button */}
                <div className="p-4 border-t bg-white">
                  <Button
                    onClick={handleSendShot}
                    disabled={!recipientName || !selectedShot || sendShotMutation.isPending}
                    className="w-full py-6 text-lg font-bold bg-brand-red hover:bg-red-600 rounded-xl"
                  >
                    {sendShotMutation.isPending ? (
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    ) : (
                      <Gift className="w-5 h-5 mr-2" />
                    )}
                    Send Shot {selectedShot ? `($${selectedShot.price})` : ''}
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MobileLayout>
  );
}
