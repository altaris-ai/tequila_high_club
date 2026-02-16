import { MapPin, ChevronRight, Star, Wine, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import type { Venue } from "./types";

interface VenueListProps {
  isLoading: boolean;
  filteredVenues: Venue[];
  hasCountryFilter: boolean;
  onSelectVenue: (venue: Venue) => void;
}

export default function VenueList({ isLoading, filteredVenues, hasCountryFilter, onSelectVenue }: VenueListProps) {
  return (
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
              onClick={() => onSelectVenue(venue)}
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
  );
}
