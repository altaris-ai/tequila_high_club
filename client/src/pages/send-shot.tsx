import { useState } from "react";
import { Link, useLocation } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import { ArrowLeft, MapPin, Gift, Clock, DollarSign, Search, Loader2, AlertCircle, Check } from "lucide-react";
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

export default function SendShot() {
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  const [selectedUser, setSelectedUser] = useState<string>("");
  const [selectedShot, setSelectedShot] = useState<ShotOption | null>(null);
  const [message, setMessage] = useState("");
  const { toast } = useToast();
  
  const { data: venues = [], isLoading, error } = useQuery<Venue[]>({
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

  const sendShotMutation = useMutation({
    mutationFn: async (giftData: any) => {
      const response = await fetch('/api/shot-gifts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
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
    // Validate inputs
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

    // Send the shot gift
    sendShotMutation.mutate({
      venueId: selectedVenue.id,
      recipientUsername: selectedUser,
      shotType: selectedShot.id,
      price: selectedShot.price,
      message: message || null,
    });
  };

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50">
        {/* Header */}
        <section className="bg-white border-b border-gray-100">
          <div className="flex items-center justify-between p-4">
            <Link href="/community">
              <button className="p-2 -ml-2" data-testid="button-back">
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

        {/* Content */}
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
                data-testid="input-venue-search"
              />
            </div>

            {/* Loading State */}
            {isLoading && (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            )}

            {/* Error State */}
            {error && (
              <Alert className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Unable to load venues. Please try again later.
                </AlertDescription>
              </Alert>
            )}

            {/* Featured Venues */}
            {!isLoading && !error && featuredVenues.length > 0 && !searchTerm && (
              <div className="mb-6">
                <h4 className="text-sm font-semibold text-gray-600 mb-3">Featured Partners</h4>
                <div className="space-y-3">
                  {featuredVenues.slice(0, 3).map((venue) => (
                    <Card 
                      key={venue.id}
                      className="p-4 cursor-pointer hover:shadow-md transition-shadow"
                      onClick={() => setSelectedVenue(venue)}
                      data-testid={`card-venue-featured-${venue.id}`}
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
            {!isLoading && !error && (
              <div>
                <h4 className="text-sm font-semibold text-gray-600 mb-3">
                  {searchTerm ? `Results for "${searchTerm}"` : "All Venues"}
                </h4>
                {filteredVenues.length === 0 && searchTerm && (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      No venues found for "{searchTerm}". Try searching for a different location.
                    </AlertDescription>
                  </Alert>
                )}
                <div className="space-y-3">
                  {filteredVenues.map((venue) => (
                    <Card 
                      key={venue.id}
                      className="p-4 cursor-pointer hover:shadow-md transition-shadow"
                      onClick={() => setSelectedVenue(venue)}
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
                          <p className="text-sm text-gray-600">{venue.city}, {venue.country}</p>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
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
                  data-testid="button-change-venue"
                >
                  Change
                </button>
              </div>
            </div>

            {/* Step 2: Recipient Details */}
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Step 2: Gift Details</h3>
              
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

              {/* Menu Items */}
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

              {/* Continue Button */}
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
                  `Send Shot (${selectedShot ? '$' + selectedShot.price : 'Select a shot'})`
                )}
              </Button>
            </div>
          </section>
        )}
      </main>
    </MobileLayout>
  );
}