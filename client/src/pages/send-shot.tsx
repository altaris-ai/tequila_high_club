import { useState } from "react";
import { Link, useLocation } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import { ArrowLeft, MapPin, Gift, Clock, DollarSign, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";

interface Venue {
  id: number;
  name: string;
  address: string;
  city: string;
  country: string;
  logo?: string;
  isActive: boolean;
  isFeatured: boolean;
}

export default function SendShot() {
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  const [selectedUser, setSelectedUser] = useState<string>("");
  
  const { data: venues = [] } = useQuery<Venue[]>({
    queryKey: ["/api/venues"],
  });

  const filteredVenues = venues.filter(venue => 
    venue.isActive && (
      venue.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      venue.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      venue.country.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const featuredVenues = venues.filter(venue => venue.isFeatured && venue.isActive);

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50">
        {/* Header */}
        <section className="bg-white border-b border-gray-100">
          <div className="flex items-center justify-between p-4">
            <Link href="/community">
              <button className="p-2 -ml-2">
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
            </Link>
            <h1 className="font-bold text-gray-900">Send a Shot</h1>
            <div className="w-9"></div>
          </div>
        </section>

        {/* Hero Section */}
        <section className="bg-gradient-to-br from-brand-red to-red-600 text-white p-6">
          <div className="text-center">
            <Gift className="w-12 h-12 mx-auto mb-3" />
            <h2 className="text-2xl font-bold mb-2">Send Tequila to Friends</h2>
            <p className="text-white/90">Buy someone a shot at venues worldwide</p>
          </div>
        </section>

        {/* Step 1: Select Venue */}
        {!selectedVenue ? (
          <section className="p-4">
            <h3 className="font-semibold text-gray-900 mb-4">Step 1: Choose a Venue</h3>
            
            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search by venue, city, or country..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Featured Venues */}
            {featuredVenues.length > 0 && !searchTerm && (
              <div className="mb-6">
                <h4 className="text-sm font-semibold text-gray-600 mb-3">Featured Partners</h4>
                <div className="space-y-3">
                  {featuredVenues.slice(0, 3).map((venue) => (
                    <Card 
                      key={venue.id}
                      className="p-4 cursor-pointer hover:shadow-md transition-shadow"
                      onClick={() => setSelectedVenue(venue)}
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
                          <p className="text-sm text-gray-600">{venue.city}, {venue.country}</p>
                        </div>
                        <Badge className="bg-brand-red text-white">Featured</Badge>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* All Venues */}
            <div>
              <h4 className="text-sm font-semibold text-gray-600 mb-3">
                {searchTerm ? `Results for "${searchTerm}"` : "All Venues"}
              </h4>
              <div className="space-y-3">
                {filteredVenues.map((venue) => (
                  <Card 
                    key={venue.id}
                    className="p-4 cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => setSelectedVenue(venue)}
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
                        <p className="text-sm text-gray-600">{venue.city}, {venue.country}</p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </section>
        ) : (
          <section className="p-4">
            {/* Selected Venue */}
            <div className="bg-white rounded-lg p-4 mb-4 border border-gray-200">
              <div className="flex items-center gap-3">
                {selectedVenue.logo ? (
                  <img src={selectedVenue.logo} alt={selectedVenue.name} className="w-12 h-12 rounded-lg object-cover" />
                ) : (
                  <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center">
                    <MapPin className="w-6 h-6 text-gray-400" />
                  </div>
                )}
                <div className="flex-1">
                  <h5 className="font-semibold text-gray-900">{selectedVenue.name}</h5>
                  <p className="text-sm text-gray-600">{selectedVenue.address}</p>
                </div>
                <button 
                  onClick={() => setSelectedVenue(null)}
                  className="text-sm text-brand-red hover:underline"
                >
                  Change
                </button>
              </div>
            </div>

            {/* Step 2: Recipient Details */}
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Step 2: Gift Details</h3>
              
              <div>
                <Label htmlFor="recipient">Recipient Username</Label>
                <Input
                  id="recipient"
                  placeholder="@username"
                  value={selectedUser}
                  onChange={(e) => setSelectedUser(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="message">Personal Message (Optional)</Label>
                <Textarea
                  id="message"
                  placeholder="Cheers! Enjoy this shot on me..."
                  rows={3}
                />
              </div>

              {/* Menu Items */}
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Select a Shot</h4>
                <div className="space-y-3">
                  <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow border-2 border-transparent hover:border-brand-red">
                    <div className="flex items-center justify-between">
                      <div>
                        <h5 className="font-semibold">House Tequila Shot</h5>
                        <p className="text-sm text-gray-600">Blanco • Well</p>
                      </div>
                      <span className="font-bold text-lg">$8</span>
                    </div>
                  </Card>
                  
                  <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow border-2 border-transparent hover:border-brand-red">
                    <div className="flex items-center justify-between">
                      <div>
                        <h5 className="font-semibold">Premium Shot</h5>
                        <p className="text-sm text-gray-600">Don Julio Reposado</p>
                      </div>
                      <span className="font-bold text-lg">$12</span>
                    </div>
                  </Card>
                  
                  <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow border-2 border-transparent hover:border-brand-red">
                    <div className="flex items-center justify-between">
                      <div>
                        <h5 className="font-semibold">Top Shelf Shot</h5>
                        <p className="text-sm text-gray-600">Clase Azul Reposado</p>
                      </div>
                      <span className="font-bold text-lg">$25</span>
                    </div>
                  </Card>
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

              {/* Continue Button */}
              <Button 
                className="w-full bg-brand-red hover:bg-red-700"
                onClick={() => setLocation("/send-shot/payment")}
              >
                Continue to Payment
              </Button>
            </div>
          </section>
        )}
      </main>
    </MobileLayout>
  );
}