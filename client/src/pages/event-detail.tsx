import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Calendar, CalendarPlus, MapPin, Users, Clock, ArrowLeft, Share2, Bell, Ticket, User, MessageCircle, Camera, Upload, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { usePlatform } from "@/lib/platform";
import MobileLayout from "@/components/mobile-layout";
import DesktopLayout from "@/components/desktop-layout";
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";
import { Button } from "@/components/ui/button";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAppUser } from "@/hooks/use-app-user";
import { format, isValid, parseISO } from "date-fns";

function safeParseDate(dateString: string | null | undefined): Date | null {
  if (!dateString) return null;
  try {
    const date = typeof dateString === 'string' ? parseISO(dateString) : new Date(dateString);
    return isValid(date) ? date : null;
  } catch {
    return null;
  }
}

function formatDate(date: Date | null, formatStr: string, fallback: string = ""): string {
  if (!date) return fallback;
  try {
    return format(date, formatStr);
  } catch {
    return fallback;
  }
}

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

interface EventRsvp {
  id: number;
  status: string;
  userId: number;
  username?: string;
  avatar?: string;
}

function EventDetailMobile() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { userId } = useAppUser();

  const { data: event, isLoading, isError, refetch } = useQuery<Event>({
    queryKey: ["/api/events", id],
    queryFn: async () => {
      const res = await fetch(`/api/events/${id}`);
      if (!res.ok) throw new Error('Failed to fetch event');
      return res.json();
    },
  });

  const { data: rsvps } = useQuery<EventRsvp[]>({
    queryKey: ["/api/events", id, "rsvps"],
    queryFn: async () => {
      const res = await fetch(`/api/events/${id}/rsvps`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!event,
  });

  const { data: userRsvp } = useQuery<EventRsvp | null>({
    queryKey: ["/api/events", id, "my-rsvp"],
    queryFn: async () => {
      const res = await fetch(`/api/events/${id}/my-rsvp`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!event,
  });

  const rsvpMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/events/${id}/rsvp`, { userId: userId || 0 });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/events", id, "rsvps"] });
      queryClient.invalidateQueries({ queryKey: ["/api/events", id, "my-rsvp"] });
      toast({
        title: "You're on the list!",
        description: "You've successfully RSVP'd to this event.",
      });
    },
  });

  const { data: attendees = [] } = useQuery<any[]>({
    queryKey: ['/api/events', id, 'attendees'],
    queryFn: () => fetch(`/api/events/${id}/attendees`).then(r => r.json()),
    enabled: !!event,
  });

  const downloadICS = (evt: Event) => {
    const fmtDate = (d: string) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `DTSTART:${fmtDate(evt.eventDate)}`,
      `DTEND:${fmtDate(new Date(new Date(evt.eventDate).getTime() + 3600000 * 3).toISOString())}`,
      `SUMMARY:${evt.title}`,
      `DESCRIPTION:${evt.description?.replace(/\n/g, '\\n') || ''}`,
      `LOCATION:${evt.venueName || ''}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${evt.title.replace(/\s+/g, '-')}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/events/${id}`;
    const shareData = {
      title: event?.title || "Tequila High Club Event",
      text: `Check out ${event?.title} on Tequila High Club!`,
      url: shareUrl,
    };

    try {
      if (navigator.share && navigator.canShare?.(shareData)) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast({
          title: "Link copied!",
          description: "Share this link with friends to invite them.",
        });
      }
    } catch (error) {
      await navigator.clipboard.writeText(shareUrl);
      toast({
        title: "Link copied!",
        description: "Share this link with friends to invite them.",
      });
    }
  };

  if (isLoading) return <MobileLayout><ContentSkeleton variant="detail" count={1} /></MobileLayout>;
  if (isError) return <MobileLayout><ErrorState onRetry={() => refetch()} /></MobileLayout>;

  if (!event) {
    return (
      <MobileLayout>
        <div className="bg-black min-h-screen flex items-center justify-center">
          <div className="text-center">
            <p className="text-white text-xl">Event not found</p>
            <Link href="/events">
              <Button className="mt-4">Back to Events</Button>
            </Link>
          </div>
        </div>
      </MobileLayout>
    );
  }

  const eventDate = safeParseDate(event.eventDate);
  const isPast = eventDate ? eventDate < new Date() : false;
  const approvedGuests = rsvps?.filter(r => r.status === 'approved' || r.status === 'on_the_list') || [];
  const endDate = safeParseDate(event.endTime);

  return (
    <MobileLayout>
      <div className="bg-black min-h-screen pb-32">
        <div className="relative">
          <div className="aspect-[3/4] relative">
            {event.coverImage ? (
              <img 
                src={event.coverImage} 
                alt={event.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-brand-red to-orange-600 flex items-center justify-center">
                <Calendar className="w-24 h-24 text-white/30" />
              </div>
            )}
            
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
            
            <header className="absolute top-0 left-0 right-0 flex items-center justify-between p-4 pt-12">
              <Link href="/events">
                <button className="w-10 h-10 bg-black/40 backdrop-blur-sm rounded-full flex items-center justify-center text-white">
                  <ArrowLeft className="w-5 h-5" />
                </button>
              </Link>
              <div className="flex gap-2">
                <button 
                  onClick={() => event && downloadICS(event)}
                  className="w-10 h-10 bg-black/40 backdrop-blur-sm rounded-full flex items-center justify-center text-white"
                >
                  <CalendarPlus className="w-5 h-5" />
                </button>
                <button 
                  onClick={handleShare}
                  className="w-10 h-10 bg-black/40 backdrop-blur-sm rounded-full flex items-center justify-center text-white"
                >
                  <Share2 className="w-5 h-5" />
                </button>
                <button className="w-10 h-10 bg-black/40 backdrop-blur-sm rounded-full flex items-center justify-center text-white">
                  <Bell className="w-5 h-5" />
                </button>
              </div>
            </header>

            <div className="absolute bottom-0 left-0 right-0 p-6">
              <h1 className="text-3xl font-bold text-white mb-2">{event.title}</h1>
              
              {event.isPrivate && (
                <div className="inline-block bg-white/20 backdrop-blur-sm rounded-lg px-3 py-1 text-white text-xs font-medium uppercase tracking-wide mb-4">
                  Private Event · Guest List Only
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 space-y-6">
          <div className="bg-gray-900 rounded-2xl p-4">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-gray-800 rounded-xl flex items-center justify-center">
                <Calendar className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-white font-bold">{formatDate(eventDate, "EEEE, MMMM d", "Date TBD")}</p>
                <p className="text-gray-400">{formatDate(eventDate, "h:mm a", "Time TBD")}{endDate && ` - ${formatDate(endDate, "h:mm a")}`}</p>
              </div>
            </div>
            
            {event.timezone && (
              <div className="flex gap-2">
                <span className="bg-gray-800 text-gray-300 px-3 py-1 rounded-full text-sm">{event.timezone}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-4">
            <div className="text-2xl">🎭</div>
            <div>
              <p className="text-gray-400 text-sm">Hosted by</p>
              <p className="text-white font-bold">{event.hostName}</p>
            </div>
            {event.hostAvatar ? (
              <img loading="lazy" src={event.hostAvatar} alt={event.hostName} className="w-10 h-10 rounded-full ml-auto" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-brand-red flex items-center justify-center text-white font-bold ml-auto">
                {event.hostName[0]}
              </div>
            )}
          </div>

          {event.venueName && (
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-gray-900 rounded-xl flex items-center justify-center flex-shrink-0">
                <MapPin className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-white font-bold">{event.venueName}</p>
                {event.venueAddress && <p className="text-gray-400 text-sm">{event.venueAddress}</p>}
                {event.city && <p className="text-gray-400 text-sm">{event.city}{event.country && `, ${event.country}`}</p>}
              </div>
            </div>
          )}

          {event.description && (
            <div className="border-t border-gray-800 pt-6">
              <p className="text-gray-300 whitespace-pre-wrap">{event.description}</p>
            </div>
          )}

          {event.dressCode && (
            <div className="bg-gray-900 rounded-2xl p-4">
              <h3 className="text-white font-bold mb-2">Dress Code</h3>
              <p className="text-gray-300">{event.dressCode}</p>
            </div>
          )}

          {event.specialNotes && (
            <div className="bg-gray-900 rounded-2xl p-4">
              <h3 className="text-white font-bold mb-2">Special Notes</h3>
              <p className="text-gray-300">{event.specialNotes}</p>
            </div>
          )}

          <div className="border-t border-gray-800 pt-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-white font-bold">Guest List</h3>
                <p className="text-gray-400 text-sm">{event.currentGuests} On The List</p>
              </div>
              <button className="bg-gray-800 text-white px-4 py-2 rounded-full text-sm font-medium">
                View all
              </button>
            </div>
            
            <div className="flex -space-x-3">
              {(attendees.length > 0 ? attendees : approvedGuests).slice(0, 6).map((guest: any, i: number) => (
                <div 
                  key={guest.id}
                  className="w-12 h-12 rounded-full border-2 border-black bg-gradient-to-br from-pink-400 to-purple-500 flex items-center justify-center text-white font-bold"
                >
                  {guest.avatar ? (
                    <img loading="lazy" src={guest.avatar} alt={guest.displayName || guest.username || ''} className="w-full h-full rounded-full object-cover" />
                  ) : (
                    (guest.displayName || guest.username || '')[0]?.toUpperCase() || String.fromCharCode(65 + i)
                  )}
                </div>
              ))}
              {event.currentGuests > 6 && (
                <div className="w-12 h-12 rounded-full border-2 border-black bg-gray-700 flex items-center justify-center text-white text-sm font-medium">
                  +{event.currentGuests - 6}
                </div>
              )}
            </div>

            {attendees.length > 0 && (
              <div className="mt-4 space-y-2">
                {attendees.slice(0, 5).map((attendee: any) => (
                  <div key={attendee.id} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-400 to-purple-500 flex items-center justify-center text-white text-sm font-bold overflow-hidden">
                      {attendee.avatar ? (
                        <img loading="lazy" src={attendee.avatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        (attendee.displayName || attendee.username || '?')[0]?.toUpperCase()
                      )}
                    </div>
                    <span className="text-gray-300 text-sm">{attendee.displayName || attendee.username}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {!isPast && (
            <div className="bg-gray-900 rounded-2xl p-4">
              <h3 className="text-white font-bold mb-3">Photo Album</h3>
              <div className="flex gap-3">
                <button className="flex-1 bg-gray-800 rounded-xl py-4 flex flex-col items-center gap-2">
                  <Camera className="w-6 h-6 text-white" />
                  <span className="text-white text-sm">Capture</span>
                </button>
                <button className="flex-1 bg-gray-800 rounded-xl py-4 flex flex-col items-center gap-2">
                  <Upload className="w-6 h-6 text-white" />
                  <span className="text-white text-sm">Upload</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {isPast ? (
          <div className="fixed bottom-0 left-0 right-0 bg-green-600 p-4 safe-area-bottom">
            <div className="flex items-center gap-3 max-w-lg mx-auto">
              <span className="text-3xl">🤙</span>
              <div className="flex-1">
                <p className="text-white font-bold">You Went!</p>
                <p className="text-white/80 text-sm">Event ended</p>
              </div>
              <button className="bg-white/20 p-3 rounded-full">
                <MessageCircle className="w-5 h-5 text-white" />
              </button>
            </div>
          </div>
        ) : userRsvp ? (
          <div className="fixed bottom-0 left-0 right-0 bg-green-600 p-4 safe-area-bottom">
            <div className="flex items-center gap-3 max-w-lg mx-auto">
              <span className="text-3xl">🤙</span>
              <div className="flex-1">
                <p className="text-white font-bold">On The List</p>
                <p className="text-white/80 text-sm">You're going!</p>
              </div>
              <button className="bg-white/20 p-3 rounded-full">
                <MessageCircle className="w-5 h-5 text-white" />
              </button>
            </div>
          </div>
        ) : (
          <div className="fixed bottom-0 left-0 right-0 bg-black border-t border-gray-800 p-4 safe-area-bottom">
            <button 
              onClick={() => rsvpMutation.mutate()}
              disabled={rsvpMutation.isPending}
              className="w-full bg-white text-black py-4 rounded-full font-bold text-lg disabled:opacity-50"
            >
              {rsvpMutation.isPending ? "Requesting..." : event.requiresApproval ? "Request to Join" : "RSVP"}
            </button>
          </div>
        )}
      </div>
    </MobileLayout>
  );
}

function EventDetailDesktop() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { userId } = useAppUser();

  const { data: event, isLoading, isError, refetch } = useQuery<Event>({
    queryKey: ["/api/events", id],
    queryFn: async () => {
      const res = await fetch(`/api/events/${id}`);
      if (!res.ok) throw new Error('Failed to fetch event');
      return res.json();
    },
  });

  const { data: attendees = [] } = useQuery<any[]>({
    queryKey: ['/api/events', id, 'attendees'],
    queryFn: () => fetch(`/api/events/${id}/attendees`).then(r => r.json()),
    enabled: !!event,
  });

  const rsvpMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/events/${id}/rsvp`, { userId: userId || 0 });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events", id] });
      toast({
        title: "You're on the list!",
        description: "You've successfully RSVP'd to this event.",
      });
    },
  });

  const downloadICS = (evt: Event) => {
    const fmtDate = (d: string) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `DTSTART:${fmtDate(evt.eventDate)}`,
      `DTEND:${fmtDate(new Date(new Date(evt.eventDate).getTime() + 3600000 * 3).toISOString())}`,
      `SUMMARY:${evt.title}`,
      `DESCRIPTION:${evt.description?.replace(/\n/g, '\\n') || ''}`,
      `LOCATION:${evt.venueName || ''}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${evt.title.replace(/\s+/g, '-')}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/events/${id}`;
    const shareData = {
      title: event?.title || "Tequila High Club Event",
      text: `Check out ${event?.title} on Tequila High Club!`,
      url: shareUrl,
    };

    try {
      if (navigator.share && navigator.canShare?.(shareData)) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast({
          title: "Link copied!",
          description: "Share this link with friends to invite them.",
        });
      }
    } catch (error) {
      await navigator.clipboard.writeText(shareUrl);
      toast({
        title: "Link copied!",
        description: "Share this link with friends to invite them.",
      });
    }
  };

  if (isLoading) return <DesktopLayout><ContentSkeleton variant="detail" count={1} /></DesktopLayout>;
  if (isError) return <DesktopLayout><ErrorState onRetry={() => refetch()} /></DesktopLayout>;

  if (!event) {
    return (
      <DesktopLayout>
        <div className="max-w-4xl mx-auto px-6 py-12 text-center">
          <p className="text-xl text-gray-600">Event not found</p>
          <Link href="/events">
            <Button className="mt-4">Back to Events</Button>
          </Link>
        </div>
      </DesktopLayout>
    );
  }

  const eventDate = safeParseDate(event.eventDate);
  const isPast = eventDate ? eventDate < new Date() : false;
  const endDate = safeParseDate(event.endTime);

  return (
    <DesktopLayout>
      <div className="max-w-5xl mx-auto px-6 py-12">
        <Link href="/events">
          <button className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6">
            <ArrowLeft className="w-5 h-5" />
            Back to Events
          </button>
        </Link>

        <div className="grid grid-cols-2 gap-12">
          <div className="aspect-[3/4] rounded-2xl overflow-hidden">
            {event.coverImage ? (
              <img 
                src={event.coverImage} 
                alt={event.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-brand-red to-orange-600 flex items-center justify-center">
                <Calendar className="w-24 h-24 text-white/30" />
              </div>
            )}
          </div>

          <div>
            <div className="flex gap-2 mb-4">
              {event.isPrivate && (
                <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm font-medium">
                  Private Event
                </span>
              )}
              {event.isFeatured && (
                <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-medium">
                  Featured
                </span>
              )}
            </div>

            <h1 className="text-4xl font-bold text-gray-900 mb-4">{event.title}</h1>

            <div className="space-y-4 mb-8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-brand-red/10 rounded-lg flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-brand-red" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">{formatDate(eventDate, "EEEE, MMMM d, yyyy", "Date TBD")}</p>
                  <p className="text-gray-600">{formatDate(eventDate, "h:mm a", "Time TBD")}{endDate && ` - ${formatDate(endDate, "h:mm a")}`}</p>
                </div>
              </div>

              {event.venueName && (
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-brand-red/10 rounded-lg flex items-center justify-center">
                    <MapPin className="w-5 h-5 text-brand-red" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{event.venueName}</p>
                    <p className="text-gray-600">{event.city}{event.country && `, ${event.country}`}</p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-brand-red/10 rounded-lg flex items-center justify-center">
                  <User className="w-5 h-5 text-brand-red" />
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Hosted by</p>
                  <p className="font-medium text-gray-900">{event.hostName}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-brand-red/10 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5 text-brand-red" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">{event.currentGuests} going</p>
                  {event.maxCapacity && <p className="text-gray-600">{event.maxCapacity - event.currentGuests} spots left</p>}
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              {!isPast && (
                <Button 
                  onClick={() => rsvpMutation.mutate()}
                  disabled={rsvpMutation.isPending}
                  className="flex-1 bg-brand-red hover:bg-brand-red/90 text-white py-6 text-lg"
                >
                  {rsvpMutation.isPending ? "Requesting..." : event.requiresApproval ? "Request to Join" : "RSVP Now"}
                </Button>
              )}
              <Button 
                onClick={() => downloadICS(event)}
                variant="outline"
                className="py-6 px-6"
              >
                <CalendarPlus className="w-5 h-5" />
              </Button>
              <Button 
                onClick={handleShare}
                variant="outline"
                className="py-6 px-6"
              >
                <Share2 className="w-5 h-5" />
              </Button>
            </div>

            {isPast && (
              <div className="bg-gray-100 rounded-xl p-4 text-center">
                <p className="text-gray-600">This event has ended</p>
              </div>
            )}
          </div>
        </div>

        {event.description && (
          <div className="mt-12 border-t pt-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">About this event</h2>
            <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">{event.description}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-6 mt-8">
          {event.dressCode && (
            <div className="bg-gray-50 rounded-xl p-6">
              <h3 className="font-bold text-gray-900 mb-2">Dress Code</h3>
              <p className="text-gray-700">{event.dressCode}</p>
            </div>
          )}

          {event.specialNotes && (
            <div className="bg-gray-50 rounded-xl p-6">
              <h3 className="font-bold text-gray-900 mb-2">Special Notes</h3>
              <p className="text-gray-700">{event.specialNotes}</p>
            </div>
          )}
        </div>

        {attendees.length > 0 && (
          <div className="mt-8 border-t pt-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Attendees ({attendees.length})</h2>
            <div className="flex flex-wrap gap-4">
              {attendees.map((attendee: any) => (
                <div key={attendee.id} className="flex items-center gap-3 bg-gray-50 rounded-xl px-4 py-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-400 to-purple-500 flex items-center justify-center text-white font-bold overflow-hidden">
                    {attendee.avatar ? (
                      <img loading="lazy" src={attendee.avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      (attendee.displayName || attendee.username || '?')[0]?.toUpperCase()
                    )}
                  </div>
                  <span className="text-gray-900 font-medium">{attendee.displayName || attendee.username}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DesktopLayout>
  );
}

export default function EventDetail() {
  const { isApp } = usePlatform();
  
  if (isApp) {
    return <EventDetailMobile />;
  }
  
  return <EventDetailDesktop />;
}
