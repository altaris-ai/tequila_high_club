import MobileLayout from '@/components/mobile-layout';
import { Button } from '@/components/ui/button';
import { Smartphone, Camera, Users, MessageCircle, Star, Wine, Award, MapPin } from 'lucide-react';
import { SiApple, SiGoogleplay } from 'react-icons/si';
import { Link } from 'wouter';

export default function GetTheApp() {
  return (
    <MobileLayout hideBottomNav>
      <main className="min-h-screen bg-gradient-to-b from-brand-red via-red-500 to-orange-500">
        <div className="p-6 text-white">
          <div className="text-center mb-8 pt-8">
            <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
              <Smartphone className="w-10 h-10 text-brand-red" />
            </div>
            <h1 className="text-2xl font-bold mb-2">Get Tequila High Club</h1>
            <p className="text-white/90">
              Download the app for the full experience
            </p>
          </div>
          
          <div className="bg-white/10 backdrop-blur rounded-2xl p-4 mb-6">
            <h3 className="font-semibold mb-4 text-center">App-Only Features</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-medium">AI Bottle Scanner</h4>
                  <p className="text-sm text-white/80">Instant tequila recognition</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <Star className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-medium">Premium Masterclasses</h4>
                  <p className="text-sm text-white/80">Expert-led tequila education</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-medium">Community</h4>
                  <p className="text-sm text-white/80">Connect with tequila lovers</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-medium">Direct Messaging</h4>
                  <p className="text-sm text-white/80">Chat with fellow enthusiasts</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <Wine className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-medium">My Collection</h4>
                  <p className="text-sm text-white/80">Track your tequila journey</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-medium">Send a Shot</h4>
                  <p className="text-sm text-white/80">Gift tequila worldwide</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-medium">Achievements</h4>
                  <p className="text-sm text-white/80">Earn badges and XP</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="space-y-3 mb-6">
            <Button 
              className="w-full bg-black hover:bg-gray-800 text-white h-14 text-base"
              onClick={() => window.open('https://apps.apple.com', '_blank')}
            >
              <SiApple className="w-6 h-6 mr-3" />
              Download on App Store
            </Button>
            <Button 
              className="w-full bg-white text-gray-900 hover:bg-gray-100 h-14 text-base"
              onClick={() => window.open('https://play.google.com', '_blank')}
            >
              <SiGoogleplay className="w-6 h-6 mr-3" />
              Get it on Google Play
            </Button>
          </div>
          
          <div className="text-center">
            <Link href="/">
              <button className="text-white/80 hover:text-white text-sm underline">
                Continue browsing on web
              </button>
            </Link>
          </div>
        </div>
      </main>
    </MobileLayout>
  );
}
