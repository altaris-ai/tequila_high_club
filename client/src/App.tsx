import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PlatformProvider } from "@/lib/platform";
import { ThemeProvider } from "@/components/theme-provider";
import { PlatformDevToggle } from "@/components/platform-dev-toggle";
import { RouteGuard } from "@/components/route-guard";
import OnboardingCarousel from "@/components/onboarding-carousel";
import { useState, useEffect } from "react";

function ScrollToTop() {
  const [location] = useLocation();
  
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);
  
  return null;
}
import { AnimatePresence } from "framer-motion";
import Home from "@/pages/home";
import Discover from "@/pages/discover";
import Scan from "@/pages/scan";
import ScanResults from "@/pages/scan-results";
import Community from "@/pages/community";
import Profile from "@/pages/profile";
import Collection from "@/pages/collection";
import Wishlist from "@/pages/wishlist";
import MyMasterclasses from "@/pages/my-masterclasses";
import MasterclassPlayer from "@/pages/masterclass-player";
import Subscription from "@/pages/subscription";
import Settings from "@/pages/settings";
import Help from "@/pages/help";
import BrandDetail from "@/pages/brand-detail";
import TequilaDetail from "@/pages/tequila-detail";
import FindStore from "@/pages/find-store";
import Brands from "@/pages/brands";
import Tequilas from "@/pages/tequilas";
import NomLookup from "@/pages/nom-lookup";
import NomDetailEpic from "@/pages/nom-detail-epic";
import Messages from "@/pages/messages";
import NewMessage from "@/pages/new-message";
import AdvertiserDashboard from "@/pages/advertiser-dashboard";
import NewCampaign from "@/pages/advertiser-new-campaign";
import CampaignDetail from "@/pages/advertiser-campaign-detail";
import SendShot from "@/pages/send-shot";
import VenueDashboard from "@/pages/venue-dashboard";
import WhyGetApp from "@/pages/why-get-app";
import UserProfile from "@/pages/user-profile";
import TasteProfile from "@/pages/taste-profile";
import AnalyticsDashboard from "@/pages/analytics-dashboard";
import Gamification from "@/pages/gamification";
import ClubNews from "@/pages/club-news";
import About from "@/pages/about";
import Contact from "@/pages/contact";
import Podcast from "@/pages/podcast";
import AdminDashboard from "@/pages/admin-dashboard";
import ShotVoucher from "@/pages/shot-voucher";
import ClubProfilePreview from "@/pages/club-profile-preview";
import Explore from "@/pages/explore";
import Notifications from "@/pages/notifications";
import Events from "@/pages/events";
import EventDetail from "@/pages/event-detail";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/discover" component={Discover} />
      <Route path="/scan" component={Scan} />
      <Route path="/scan-results" component={ScanResults} />
      <Route path="/community" component={Community} />
      <Route path="/profile" component={Profile} />
      <Route path="/collection" component={Collection} />
      <Route path="/wishlist" component={Wishlist} />
      <Route path="/my-masterclasses" component={MyMasterclasses} />
      <Route path="/masterclass/:id" component={MasterclassPlayer} />
      <Route path="/subscription" component={Subscription} />
      <Route path="/settings" component={Settings} />
      <Route path="/help" component={Help} />
      <Route path="/brands" component={Brands} />
      <Route path="/tequilas" component={Tequilas} />
      <Route path="/nom-lookup" component={NomLookup} />
      <Route path="/nom/:nom" component={NomDetailEpic} />
      <Route path="/brand/:brandId" component={BrandDetail} />
      <Route path="/tequila/:tequilaId" component={TequilaDetail} />
      <Route path="/find-store" component={FindStore} />
      <Route path="/messages" component={Messages} />
      <Route path="/messages/new" component={NewMessage} />
      <Route path="/messages/:conversationId" component={Messages} />
      <Route path="/advertiser-dashboard" component={AdvertiserDashboard} />
      <Route path="/advertiser/new-campaign" component={NewCampaign} />
      <Route path="/advertiser/campaigns/:id" component={CampaignDetail} />
      <Route path="/send-shot" component={SendShot} />
      <Route path="/venue-dashboard" component={VenueDashboard} />
      <Route path="/get-the-app" component={WhyGetApp} />
      <Route path="/why-get-app" component={WhyGetApp} />
      <Route path="/user/:username" component={UserProfile} />
      <Route path="/taste-profile" component={TasteProfile} />
      <Route path="/analytics" component={AnalyticsDashboard} />
      <Route path="/gamification" component={Gamification} />
      <Route path="/club-news" component={ClubNews} />
      <Route path="/about" component={About} />
      <Route path="/contact" component={Contact} />
      <Route path="/podcast" component={Podcast} />
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/shot-voucher/:code" component={ShotVoucher} />
      <Route path="/club-profile/:username" component={ClubProfilePreview} />
      <Route path="/explore" component={Explore} />
      <Route path="/notifications" component={Notifications} />
      <Route path="/events" component={Events} />
      <Route path="/events/:id" component={EventDetail} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    const hasSeenOnboarding = localStorage.getItem('thc_onboarding_complete');
    if (!hasSeenOnboarding) {
      setShowOnboarding(true);
    }
    
    // Prefetch brands and distilleries for instant discover page loading
    queryClient.prefetchQuery({
      queryKey: ["/api/brands"],
      staleTime: 5 * 60 * 1000,
    });
    queryClient.prefetchQuery({
      queryKey: [`/api/distilleries/search?q=${encodeURIComponent("")}`],
      staleTime: 5 * 60 * 1000,
    });
  }, []);

  const handleOnboardingComplete = () => {
    localStorage.setItem('thc_onboarding_complete', 'true');
    setShowOnboarding(false);
  };

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <PlatformProvider>
          <TooltipProvider>
            <Toaster />
            <PlatformDevToggle />
            <AnimatePresence>
              {showOnboarding && (
                <OnboardingCarousel 
                  onComplete={handleOnboardingComplete}
                  onSkip={handleOnboardingComplete}
                />
              )}
            </AnimatePresence>
            <RouteGuard>
              <ScrollToTop />
              <Router />
            </RouteGuard>
          </TooltipProvider>
        </PlatformProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
