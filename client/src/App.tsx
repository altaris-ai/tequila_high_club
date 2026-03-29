import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PlatformProvider, usePlatform } from "@/lib/platform";
import { ThemeProvider } from "@/components/theme-provider";
import { PlatformDevToggle } from "@/components/platform-dev-toggle";
import { RouteGuard } from "@/components/route-guard";
import OnboardingFlow from "@/components/onboarding-flow";
import ProfileSetupModal from "@/components/profile-setup-modal";
import { useAuth } from "@/hooks/use-auth";
import { useState, useEffect } from "react";
import LandingPage from "@/pages/landing";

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
import Club from "@/pages/club";
import Profile from "@/pages/profile";
import Collection from "@/pages/collection";
import Wishlist from "@/pages/wishlist";
import MyMasterclasses from "@/pages/my-masterclasses";
import Masterclasses from "@/pages/masterclasses";
import MasterclassPlayer from "@/pages/masterclass-player";
import Membership from "@/pages/membership";
import Settings from "@/pages/settings";
import Help from "@/pages/help";
import Terms from "@/pages/terms";
import Privacy from "@/pages/privacy";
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
import MyShots from "@/pages/my-shots";
import ClubProfilePreview from "@/pages/club-profile-preview";
import Explore from "@/pages/explore";
import Notifications from "@/pages/notifications";
import Events from "@/pages/events";
import EventDetail from "@/pages/event-detail";
import AffiliateDashboard from "@/pages/affiliate-dashboard";
import CommunityGuidelines from "@/pages/community-guidelines";
import CheckoutSuccess from "@/pages/checkout-success";
import CheckoutCancelled from "@/pages/checkout-cancelled";
import LiveStreamDetail from "@/pages/live-stream-detail";
import LiveBroadcast from "@/pages/live-broadcast";
import SellerDashboard from "@/pages/seller-dashboard";
import MyOrders from "@/pages/my-orders";
import NotFound from "@/pages/not-found";

const PUBLIC_ROUTES = [
  '/', '/discover', '/brands', '/tequilas', '/brand', '/tequila',
  '/nom-lookup', '/nom', '/masterclass', '/masterclasses', '/club-news', '/about',
  '/contact', '/podcast', '/events', '/community-guidelines', '/terms', '/privacy',
  '/get-the-app', '/why-get-app', '/explore', '/membership',
  '/checkout/success', '/checkout/cancelled', '/shot-voucher',
  '/user', '/live',
];

function isPublicRoute(path: string): boolean {
  return PUBLIC_ROUTES.some(route => path === route || path.startsWith(route + '/'));
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/discover" component={Discover} />
      <Route path="/scan" component={Scan} />
      <Route path="/scan-results" component={ScanResults} />
      <Route path="/club" component={Club} />
      <Route path="/profile" component={Profile} />
      <Route path="/collection" component={Collection} />
      <Route path="/wishlist" component={Wishlist} />
      <Route path="/my-masterclasses" component={MyMasterclasses} />
      <Route path="/masterclasses" component={Masterclasses} />
      <Route path="/masterclass" component={Masterclasses} />
      <Route path="/masterclass/:id" component={MasterclassPlayer} />
      <Route path="/membership" component={Membership} />
      <Route path="/settings" component={Settings} />
      <Route path="/help" component={Help} />
      <Route path="/terms" component={Terms} />
      <Route path="/privacy" component={Privacy} />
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
      <Route path="/my-shots" component={MyShots} />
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
      <Route path="/affiliate" component={AffiliateDashboard} />
      <Route path="/community-guidelines" component={CommunityGuidelines} />
      <Route path="/checkout/success" component={CheckoutSuccess} />
      <Route path="/checkout/cancelled" component={CheckoutCancelled} />
      <Route path="/live/:id" component={LiveStreamDetail} />
      <Route path="/broadcast/:id" component={LiveBroadcast} />
      <Route path="/seller-dashboard" component={SellerDashboard} />
      <Route path="/my-orders" component={MyOrders} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AuthLoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-black">
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-orange-500 rounded-2xl flex items-center justify-center animate-pulse">
          <span className="text-3xl">🥃</span>
        </div>
        <div className="text-white/60 text-sm">Loading...</div>
      </div>
    </div>
  );
}

function AuthRequiredBanner() {
  const { login } = useAuth();
  return (
    <div className="fixed bottom-20 left-0 right-0 z-40 px-4 pb-2">
      <div className="max-w-md mx-auto bg-gray-900 border border-gray-700 rounded-2xl p-4 shadow-2xl flex items-center gap-3">
        <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-orange-500 rounded-xl flex items-center justify-center flex-shrink-0">
          <span className="text-lg">🥃</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white text-sm font-medium">Sign in for the full experience</p>
          <p className="text-gray-400 text-xs">Save favorites, post, earn XP & more</p>
        </div>
        <button
          onClick={login}
          className="bg-[#e05841] text-white px-4 py-2 rounded-full text-sm font-semibold flex-shrink-0 hover:bg-[#c04a36] transition-colors"
        >
          Sign In
        </button>
      </div>
    </div>
  );
}

function AppContent() {
  const { user, isLoading, isAuthenticated, login } = useAuth();
  const { isWeb, isApp } = usePlatform();
  const [location] = useLocation();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showProfileSetup, setShowProfileSetup] = useState(false);

  const { data: profileStatus, isLoading: profileStatusLoading } = useQuery<{ hasProfile: boolean; user: any }>({
    queryKey: ["/api/profile/status"],
    enabled: isAuthenticated && !isLoading,
    staleTime: 60000,
    retry: false,
  });

  useEffect(() => {
    let startX = 0;
    const handleTouchStart = (e: TouchEvent) => { startX = e.touches[0].clientX; };
    const handleTouchEnd = (e: TouchEvent) => {
      const diff = e.changedTouches[0].clientX - startX;
      if (startX < 30 && diff > 80) { window.history.back(); }
    };
    document.addEventListener('touchstart', handleTouchStart);
    document.addEventListener('touchend', handleTouchEnd);
    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !user) return;

    const hasSeenOnboarding = localStorage.getItem('thc_onboarding_complete');
    if (!hasSeenOnboarding) {
      setShowOnboarding(true);
      return;
    }

    if (profileStatus !== undefined && !profileStatus.hasProfile && !showProfileSetup) {
      setShowProfileSetup(true);
    }
  }, [isAuthenticated, user, profileStatus]);

  const handleOnboardingComplete = () => {
    localStorage.setItem('thc_onboarding_complete', 'true');
    setShowOnboarding(false);
    if (profileStatus && !profileStatus.hasProfile) {
      setShowProfileSetup(true);
    }
  };

  const handleProfileSetupComplete = () => {
    setShowProfileSetup(false);
    queryClient.invalidateQueries({ queryKey: ["/api/profile/status"] });
    queryClient.invalidateQueries({ queryKey: ["/api/users/me"] });
    queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
  };

  queryClient.prefetchQuery({
    queryKey: ["/api/brands"],
    staleTime: 5 * 60 * 1000,
  });

  if (isApp) {
    if (isLoading) {
      return <AuthLoadingScreen />;
    }

    if (!isAuthenticated) {
      return <LandingPage />;
    }

    if (profileStatusLoading) {
      return <AuthLoadingScreen />;
    }

    return (
      <>
        <Toaster />
        <PlatformDevToggle />
        <AnimatePresence>
          {showOnboarding && (
            <OnboardingFlow 
              onComplete={handleOnboardingComplete}
              onSkip={handleOnboardingComplete}
            />
          )}
          {showProfileSetup && !showOnboarding && (
            <ProfileSetupModal
              authUser={user as any}
              onComplete={handleProfileSetupComplete}
              onSkip={handleProfileSetupComplete}
            />
          )}
        </AnimatePresence>
        <RouteGuard>
          <ScrollToTop />
          <Router />
        </RouteGuard>
      </>
    );
  }

  const onProtectedRoute = !isPublicRoute(location);
  const showSignInBanner = !isAuthenticated && !isLoading;

  return (
    <>
      <Toaster />
      <PlatformDevToggle />
      <AnimatePresence>
        {isAuthenticated && showOnboarding && (
          <OnboardingFlow 
            onComplete={handleOnboardingComplete}
            onSkip={handleOnboardingComplete}
          />
        )}
        {isAuthenticated && showProfileSetup && !showOnboarding && (
          <ProfileSetupModal
            authUser={user as any}
            onComplete={handleProfileSetupComplete}
            onSkip={handleProfileSetupComplete}
          />
        )}
      </AnimatePresence>
      {isLoading && onProtectedRoute ? (
        <AuthLoadingScreen />
      ) : (
        <>
          <RouteGuard>
            <ScrollToTop />
            <Router />
          </RouteGuard>
          {showSignInBanner && <AuthRequiredBanner />}
        </>
      )}
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <PlatformProvider>
          <TooltipProvider>
            <AppContent />
          </TooltipProvider>
        </PlatformProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
