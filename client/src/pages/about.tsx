import { Link } from "wouter";
import { ArrowLeft, Mic, Heart, Users, MapPin, Quote } from "lucide-react";
import { usePlatform } from "@/lib/platform";
import DesktopLayout from "@/components/desktop-layout";

function AboutContent() {
  return (
    <div className="min-h-screen bg-white">
      <div className="relative h-72 md:h-96 bg-gradient-to-br from-brand-red to-orange-600 overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <img 
            src="https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=1200&h=600&fit=crop"
            alt="Agave fields"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <div className="relative h-full flex flex-col justify-center items-center text-center text-white px-4">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">About Tequila High Club</h1>
          <p className="text-xl md:text-2xl text-white/90 max-w-2xl">
            Bringing people together through the stories and spirit of tequila
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-12 md:py-16">
        <div className="flex flex-col md:flex-row gap-8 md:gap-12 items-center mb-16">
          <div className="w-48 h-48 md:w-64 md:h-64 rounded-full overflow-hidden shadow-xl flex-shrink-0 bg-gradient-to-br from-brand-red to-orange-500 p-1">
            <div className="w-full h-full rounded-full bg-gray-100 flex items-center justify-center">
              <span className="text-6xl md:text-7xl font-bold text-brand-red">B</span>
            </div>
          </div>
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">Meet Blake</h2>
            <p className="text-gray-600 text-lg leading-relaxed mb-4">
              Blake isn't just a tequila enthusiast — he's a storyteller at heart. His passion for tequila goes 
              beyond the liquid in the glass. It's about the people who grow the agave, the families who've 
              passed down distilling traditions for generations, and the friends who gather to share a pour.
            </p>
            <p className="text-gray-600 text-lg leading-relaxed">
              Through years of exploring Mexico's tequila regions, interviewing master distillers, and hosting 
              countless tastings, Blake discovered that every bottle has a story worth telling — and every 
              person has a story worth hearing.
            </p>
          </div>
        </div>

        <div className="bg-gray-50 rounded-2xl p-8 md:p-12 mb-16">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-brand-red rounded-full flex items-center justify-center">
              <Mic className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900">The Tequila High Club Podcast</h3>
          </div>
          <p className="text-gray-600 text-lg leading-relaxed mb-6">
            What started as casual conversations with distillers has grown into one of the most beloved 
            podcasts in the spirits world. Each episode, Blake sits down with the fascinating people 
            behind the bottles — from fourth-generation jimadores to innovative young entrepreneurs 
            reimagining what tequila can be.
          </p>
          <div className="flex flex-wrap gap-4">
            <div className="bg-white rounded-xl px-5 py-4 shadow-sm">
              <div className="text-3xl font-bold text-brand-red">50+</div>
              <div className="text-gray-500 text-sm">Episodes</div>
            </div>
            <div className="bg-white rounded-xl px-5 py-4 shadow-sm">
              <div className="text-3xl font-bold text-brand-red">100K+</div>
              <div className="text-gray-500 text-sm">Listeners</div>
            </div>
            <div className="bg-white rounded-xl px-5 py-4 shadow-sm">
              <div className="text-3xl font-bold text-brand-red">50+</div>
              <div className="text-gray-500 text-sm">Distilleries Featured</div>
            </div>
          </div>
        </div>

        <div className="mb-16">
          <h3 className="text-2xl font-bold text-gray-900 mb-8 text-center">Our Core Values</h3>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-brand-red/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Heart className="w-8 h-8 text-brand-red" />
              </div>
              <h4 className="text-lg font-bold text-gray-900 mb-2">Love for Tequila</h4>
              <p className="text-gray-600">
                We're not just about drinking tequila — we're about understanding and appreciating 
                the craft, history, and culture behind every bottle.
              </p>
            </div>
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-brand-red/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-brand-red" />
              </div>
              <h4 className="text-lg font-bold text-gray-900 mb-2">Love for People</h4>
              <p className="text-gray-600">
                The best part of any pour is the company. We believe in creating connections 
                and building a community of passionate tequila lovers.
              </p>
            </div>
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-brand-red/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <MapPin className="w-8 h-8 text-brand-red" />
              </div>
              <h4 className="text-lg font-bold text-gray-900 mb-2">Love for Stories</h4>
              <p className="text-gray-600">
                Every tequila has an origin story. We're dedicated to uncovering and sharing 
                the journeys that bring each bottle from agave field to your glass.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-brand-red/5 rounded-2xl p-8 md:p-12 mb-16">
          <Quote className="w-12 h-12 text-brand-red mb-6" />
          <blockquote className="text-2xl md:text-3xl font-serif text-gray-800 italic mb-6 leading-relaxed">
            "Tequila isn't just a spirit — it's a vessel for stories. When you pour a glass, 
            you're pouring generations of tradition, the sweat of the jimadores, the patience 
            of the distillers. And when you share it with someone, you create a new story together."
          </blockquote>
          <p className="text-gray-600 font-medium">— Blake, Founder of Tequila High Club</p>
        </div>

        <div className="text-center">
          <h3 className="text-2xl font-bold text-gray-900 mb-4">Join the Club</h3>
          <p className="text-gray-600 text-lg mb-8 max-w-2xl mx-auto">
            Whether you're a seasoned aficionado or just beginning your tequila journey, 
            there's a place for you here. Let's discover, learn, and celebrate together.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/">
              <button className="px-8 py-3 bg-brand-red text-white rounded-lg font-semibold hover:bg-brand-red-dark transition-colors">
                Explore Tequilas
              </button>
            </Link>
            <Link href="/club-news">
              <button className="px-8 py-3 bg-white border-2 border-brand-red text-brand-red rounded-lg font-semibold hover:bg-brand-red/5 transition-colors">
                Read Club News
              </button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function MobileAbout() {
  return (
    <div className="min-h-screen bg-white pb-20">
      <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-lg border-b px-4 py-3">
        <div className="flex items-center gap-3">
          <Link href="/">
            <button className="p-2 -ml-2">
              <ArrowLeft className="w-5 h-5 text-gray-700" />
            </button>
          </Link>
          <h1 className="text-xl font-bold">About Us</h1>
        </div>
      </div>
      <AboutContent />
    </div>
  );
}

export default function About() {
  const { platform } = usePlatform();
  
  if (platform === "web") {
    return (
      <DesktopLayout>
        <AboutContent />
      </DesktopLayout>
    );
  }
  
  return <MobileAbout />;
}
