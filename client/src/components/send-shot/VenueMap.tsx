import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Loader2, Star, Wine } from "lucide-react";
import type { Venue } from "./types";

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

export const cityCoordinates: Record<string, { lat: number; lng: number }> = {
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

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash;
}

export function getVenueCoords(venue: Venue): { lat: number; lng: number } | null {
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

function MapUpdater({ center, zoom }: { center: { lat: number; lng: number }; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng], zoom, { animate: true });
  }, [center.lat, center.lng, zoom, map]);
  return null;
}

interface VenueMapProps {
  isLoading: boolean;
  mapCenter: { lat: number; lng: number };
  mapZoom: number;
  venuesWithCoords: (Venue & { coords: { lat: number; lng: number } })[];
  onSelectVenue: (venue: Venue) => void;
}

export default function VenueMap({ isLoading, mapCenter, mapZoom, venuesWithCoords, onSelectVenue }: VenueMapProps) {
  return (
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
                    onClick={() => onSelectVenue(venue)}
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
  );
}
