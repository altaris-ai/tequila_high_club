import { Link } from "wouter";
import { ArrowLeft, Mic, Heart, Users, Rocket, Globe, Zap } from "lucide-react";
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
            This is tequila, evolved.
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
              Blake isn't just a tequila enthusiast — he's a builder, connector, and storyteller at heart.
            </p>
            <p className="text-gray-600 text-lg leading-relaxed">
              His love for tequila goes beyond what's in the glass. For Blake, tequila is about people: the conversations it sparks, the stories it unlocks, and the way it brings worlds together. It's a culture, a community, and a shared experience — not just a drink.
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
            That belief led him to launch the Tequila High Club Podcast — a platform created to tell the real stories behind tequila while sitting down with some of the most interesting people in the world. From influencers and creatives to founders, operators, and cultural leaders, the podcast blends tequila conversations with raw, human stories — all told over a pour.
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
              <div className="text-gray-500 text-sm">Guests Featured</div>
            </div>
          </div>
        </div>

        <div className="mb-16">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Experience & Track Record</h3>
          <p className="text-gray-600 text-lg leading-relaxed mb-6">
            Blake's experience goes beyond media. He successfully launched Ignite Tequila into Indonesia, scaling it rapidly through relationship-driven distribution and strategic partnerships. By leveraging his network, he secured placements in Bali's most influential venues — including Finns Beach Club — negotiating premium deals at a fraction of traditional brand costs. Within just two months, Ignite Tequila was stocked across nearly every major venue in Bali, powered by education, bartender relationships, and storytelling — not traditional marketing.
          </p>
          <p className="text-gray-600 text-lg leading-relaxed">
            Outside of tequila, Blake is a seasoned entrepreneur with a track record of building and scaling companies across technology, AI, media, and real estate. But tequila is where passion meets purpose — and where everything comes together.
          </p>
        </div>

        <div className="bg-brand-red text-white rounded-2xl p-8 md:p-12 mb-16">
          <h3 className="text-2xl font-bold mb-6">Why Tequila High Club Exists</h3>
          <p className="text-white/90 text-lg leading-relaxed mb-6">
            The platform was built to accelerate the tequila industry while making it cooler, more social, and more human. It's about helping brands tell better stories, helping people connect through shared experiences, and bringing together drinkers, venues, and producers in one global community.
          </p>
          <p className="text-white/90 text-lg leading-relaxed">
            Tequila High Club isn't just an app or a podcast — it's a movement. A place where tequila becomes the bridge between culture, people, and stories — and where brands finally get the awareness they deserve in a world where most still struggle to connect, communicate, and show up authentically.
          </p>
        </div>

        <div className="mb-16">
          <h3 className="text-2xl font-bold text-gray-900 mb-8 text-center">What We Stand For</h3>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-brand-red/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Heart className="w-8 h-8 text-brand-red" />
              </div>
              <h4 className="text-lg font-bold text-gray-900 mb-2">Human Connection</h4>
              <p className="text-gray-600">
                Tequila is about people — the conversations it sparks, the stories it unlocks, and the way it brings worlds together.
              </p>
            </div>
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-brand-red/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Globe className="w-8 h-8 text-brand-red" />
              </div>
              <h4 className="text-lg font-bold text-gray-900 mb-2">Global Community</h4>
              <p className="text-gray-600">
                Bringing together drinkers, venues, and producers in one global community united by a love for tequila.
              </p>
            </div>
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-brand-red/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Zap className="w-8 h-8 text-brand-red" />
              </div>
              <h4 className="text-lg font-bold text-gray-900 mb-2">Industry Acceleration</h4>
              <p className="text-gray-600">
                Helping brands tell better stories and get the awareness they deserve in a world where most struggle to show up authentically.
              </p>
            </div>
          </div>
        </div>

        <div className="text-center">
          <h3 className="text-2xl font-bold text-gray-900 mb-4">Join the Movement</h3>
          <p className="text-gray-600 text-lg mb-8 max-w-2xl mx-auto">
            Whether you're a seasoned aficionado or just beginning your tequila journey, 
            there's a place for you here. This is tequila, evolved.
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
