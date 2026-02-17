import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Calendar, MapPin, Users, Clock, ChevronRight, ArrowLeft, Ticket, Star } from "lucide-react";
import { motion } from "framer-motion";
import { usePlatform } from "@/lib/platform";
import MobileLayout from "@/components/mobile-layout";
import DesktopLayout from "@/components/desktop-layout";
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";
import { format, isToday, isTomorrow, isThisWeek, formatDistanceToNow } from "date-fns";
import { useState } from "react";

interface Event {
  id: number;
  title: string;
  description: string | null;
  shortDescription: string | null;
  eventType: string;
  coverImage: string | null;
  eventDate: string;
  endTime: string | null;
  timezone: string | null;
  venueName: string | null;
  venueAddress: string | null;
  city: string | null;
  country: string | null;
  hostName: string;
  hostAvatar: string | null;
  maxCapacity: number | null;
  currentGuests: number;
  isPrivate: boolean;
  requiresApproval: boolean;
  dressCode: string | null;
  specialNotes: string | null;
  ticketPrice: string | null;
  ticketCurrency: string | null;
  isFeatured: boolean;
  status: string;
}

function formatEventDate(dateStr: string) {
  const date = new Date(dateStr);
  if (isToday(date)) return "Today";
  if (isTomorrow(date)) return "Tomorrow";
  return format(date, "EEE, MMM d");
}

function formatEventTime(dateStr: string) {
  const date = new Date(dateStr);
  return format(date, "h:mm a");
}

function EventCard({ event }: { event: Event }) {
  const eventDate = new Date(event.eventDate);
  const isPast = eventDate < new Date();
  
  return (
    <Link href={`/events/${event.id}`}>
      <motion.div 
        className="relative rounded-xl overflow-hidden bg-gray-900 cursor-pointer group"
        whileTap={{ scale: 0.98 }}
      >
        <div className="aspect-[16/9] relative">
          {event.coverImage ? (
            <img 
              src={event.coverImage} 
              alt={event.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-brand-red to-orange-600 flex items-center justify-center">
              <Calendar className="w-12 h-12 text-white/30" />
            </div>
          )}
          
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
          
          <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm rounded-lg px-2 py-1 text-white text-xs font-medium">
            {format(eventDate, "EEE M/d")} · {formatEventTime(event.eventDate)}
          </div>
          
          {event.isPrivate && (
            <div className="absolute top-2 right-2 bg-white/20 backdrop-blur-sm rounded-lg px-2 py-1 text-white text-[10px] font-medium uppercase tracking-wide">
              Private
            </div>
          )}
          
          {isPast && (
            <div className="absolute top-2 right-2 bg-green-600/90 backdrop-blur-sm rounded-lg px-2 py-1 text-white text-[10px] font-medium">
              Ended
            </div>
          )}
          
          <div className="absolute bottom-0 left-0 right-0 p-3">
            <h3 className="text-white font-bold text-base mb-1 truncate">{event.title}</h3>
            <div className="flex items-center gap-2 text-gray-300 text-xs">
              <span>Hosted by</span>
              {event.hostAvatar ? (
                <img loading="lazy" src={event.hostAvatar} alt={event.hostName} className="w-4 h-4 rounded-full" />
              ) : (
                <div className="w-4 h-4 rounded-full bg-brand-red flex items-center justify-center text-white text-[8px] font-bold">
                  {event.hostName[0]}
                </div>
              )}
              <span className="text-white">{event.hostName}</span>
            </div>
          </div>
        </div>
      </motion.div>
    </Link>
  );
}

function EventsListMobile() {
  const [activeFilter, setActiveFilter] = useState<string>("all");
  
  const { data: events, isLoading, isError, refetch } = useQuery<Event[]>({
    queryKey: ["/api/events"],
  });

  if (isLoading) return <MobileLayout><ContentSkeleton variant="card" count={3} /></MobileLayout>;
  if (isError) return <MobileLayout><ErrorState onRetry={() => refetch()} /></MobileLayout>;

  const allUpcoming = events?.filter(e => new Date(e.eventDate) >= new Date() && e.status !== 'cancelled') || [];
  const pastEvents = events?.filter(e => new Date(e.eventDate) < new Date() || e.status === 'ended') || [];
  
  const upcomingEvents = activeFilter === "all" 
    ? allUpcoming 
    : allUpcoming.filter(e => e.eventType === activeFilter);
  
  const filterOptions = [
    { key: "all", label: "All Events" },
    { key: "party", label: "Events" },
    { key: "masterclass", label: "Masterclasses" },
    { key: "tasting", label: "Tastings" },
  ];

  return (
    <MobileLayout>
      <div className="bg-purple-900 min-h-screen pb-24 -mt-20 pt-20">
        <header className="bg-purple-900 px-4 pt-4 pb-4">
          <div className="flex items-center justify-between mb-4">
            <Link href="/">
              <button className="text-white">
                <ArrowLeft className="w-6 h-6" />
              </button>
            </Link>
            <h1 className="text-white font-bold text-lg">Events</h1>
            <div className="w-6" />
          </div>
          
          <div className="text-center mb-4">
            <h2 className="text-2xl font-bold text-white mb-1">
              Upcoming Events
            </h2>
            <p className="text-gray-300 text-sm">
              Exclusive parties, masterclasses & tastings
            </p>
          </div>
          
          <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4">
            {filterOptions.map(({ key, label }) => (
              <button 
                key={key}
                onClick={() => setActiveFilter(key)}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  activeFilter === key 
                    ? "bg-white text-black" 
                    : "bg-white/20 text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        <main className="px-4 pt-4 bg-black">
          {isLoading ? (
            <div className="space-y-5">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-gray-800 rounded-xl h-48 animate-pulse" />
              ))}
            </div>
          ) : upcomingEvents.length === 0 ? (
            <div className="text-center py-16">
              <div className="text-6xl mb-4">😌</div>
              <h3 className="text-white text-xl font-bold mb-2">It's a chill day</h3>
              <p className="text-gray-400">Nothing on the docket. Time to relax... or be spontaneous</p>
            </div>
          ) : (
            <>

              <div className="space-y-8 mb-8">
                {upcomingEvents.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>

              {pastEvents.length > 0 && (
                <>
                  <h3 className="text-white font-bold text-lg mb-4">Past Events</h3>
                  <div className="space-y-4">
                    {pastEvents.slice(0, 4).map((event) => (
                      <EventCard key={event.id} event={event} />
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </main>
      </div>
    </MobileLayout>
  );
}

function EventsListDesktop() {
  const { data: events, isLoading, isError, refetch } = useQuery<Event[]>({
    queryKey: ["/api/events"],
  });

  if (isLoading) return <DesktopLayout><ContentSkeleton variant="card" count={6} /></DesktopLayout>;
  if (isError) return <DesktopLayout><ErrorState onRetry={() => refetch()} /></DesktopLayout>;

  const upcomingEvents = events?.filter(e => new Date(e.eventDate) >= new Date() && e.status !== 'cancelled') || [];
  const pastEvents = events?.filter(e => new Date(e.eventDate) < new Date() || e.status === 'ended') || [];

  return (
    <DesktopLayout>
      <div className="bg-white min-h-screen">
        <div className="max-w-6xl mx-auto px-6 py-12">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">Upcoming Events</h1>
            <p className="text-gray-600 text-lg">
              Exclusive launch parties, masterclasses, and tastings around the world
            </p>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="bg-gray-100 rounded-2xl h-96 animate-pulse" />
              ))}
            </div>
          ) : upcomingEvents.length === 0 ? (
            <div className="text-center py-16 bg-gray-50 rounded-2xl">
              <div className="text-6xl mb-4">📅</div>
              <h3 className="text-gray-900 text-xl font-bold mb-2">No upcoming events</h3>
              <p className="text-gray-600">Check back soon for new events!</p>
            </div>
          ) : (
            <>
              <div className="flex gap-3 mb-8 justify-center">
                <button className="bg-brand-red text-white px-6 py-2.5 rounded-full text-sm font-medium">
                  All Events
                </button>
                <button className="bg-gray-100 text-gray-700 px-6 py-2.5 rounded-full text-sm font-medium hover:bg-gray-200 transition-colors">
                  Parties
                </button>
                <button className="bg-gray-100 text-gray-700 px-6 py-2.5 rounded-full text-sm font-medium hover:bg-gray-200 transition-colors">
                  Masterclasses
                </button>
                <button className="bg-gray-100 text-gray-700 px-6 py-2.5 rounded-full text-sm font-medium hover:bg-gray-200 transition-colors">
                  Tastings
                </button>
              </div>

              <div className="grid grid-cols-3 gap-6 mb-12">
                {upcomingEvents.map((event) => (
                  <Link key={event.id} href={`/events/${event.id}`}>
                    <motion.div 
                      className="bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow cursor-pointer group border border-gray-100"
                      whileHover={{ y: -4 }}
                    >
                      <div className="aspect-[4/3] relative overflow-hidden">
                        {event.coverImage ? (
                          <img 
                            src={event.coverImage} 
                            alt={event.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-brand-red to-orange-600 flex items-center justify-center">
                            <Calendar className="w-16 h-16 text-white/30" />
                          </div>
                        )}
                        
                        {event.isFeatured && (
                          <div className="absolute top-3 left-3 bg-yellow-500 text-black px-2 py-1 rounded-lg text-xs font-bold flex items-center gap-1">
                            <Star className="w-3 h-3" /> Featured
                          </div>
                        )}
                        
                        {event.isPrivate && (
                          <div className="absolute top-3 right-3 bg-black/60 text-white px-2 py-1 rounded-lg text-xs font-medium">
                            Private Event
                          </div>
                        )}
                      </div>
                      
                      <div className="p-5">
                        <div className="flex items-center gap-2 text-brand-red text-sm font-medium mb-2">
                          <Calendar className="w-4 h-4" />
                          {formatEventDate(event.eventDate)} at {formatEventTime(event.eventDate)}
                        </div>
                        
                        <h3 className="font-bold text-xl text-gray-900 mb-2">{event.title}</h3>
                        
                        {event.city && (
                          <div className="flex items-center gap-2 text-gray-600 text-sm mb-3">
                            <MapPin className="w-4 h-4" />
                            {event.city}{event.country && `, ${event.country}`}
                          </div>
                        )}
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-gray-500 text-sm">
                            <Users className="w-4 h-4" />
                            {event.currentGuests} going
                            {event.maxCapacity && ` / ${event.maxCapacity}`}
                          </div>
                          
                          <span className="text-brand-red font-medium text-sm flex items-center gap-1">
                            View Details <ChevronRight className="w-4 h-4" />
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  </Link>
                ))}
              </div>

              {pastEvents.length > 0 && (
                <>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Past Events</h2>
                  <div className="grid grid-cols-4 gap-4">
                    {pastEvents.slice(0, 8).map((event) => (
                      <Link key={event.id} href={`/events/${event.id}`}>
                        <div className="bg-gray-50 rounded-xl overflow-hidden group cursor-pointer">
                          <div className="aspect-square relative overflow-hidden">
                            {event.coverImage ? (
                              <img 
                                src={event.coverImage} 
                                alt={event.title}
                                className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all"
                              />
                            ) : (
                              <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                                <Calendar className="w-8 h-8 text-gray-400" />
                              </div>
                            )}
                          </div>
                          <div className="p-3">
                            <h4 className="font-medium text-gray-900 text-sm truncate">{event.title}</h4>
                            <p className="text-gray-500 text-xs">{format(new Date(event.eventDate), "MMM d, yyyy")}</p>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </DesktopLayout>
  );
}

export default function Events() {
  const { isApp } = usePlatform();
  
  if (isApp) {
    return <EventsListMobile />;
  }
  
  return <EventsListDesktop />;
}
