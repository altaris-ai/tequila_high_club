import DesktopLayout from "@/components/desktop-layout";
import { 
  Camera, 
  MessageCircle, 
  Users, 
  GraduationCap, 
  Wine, 
  Heart, 
  Star, 
  Trophy,
  Calendar,
  Globe,
  Shield,
  Sparkles,
  Gift,
  Crown,
  Zap,
  Target,
  ArrowRight
} from "lucide-react";
import { SiApple, SiGoogleplay } from "react-icons/si";
import agaveBackground from "@assets/stock_images/agave_field_tequila__1577fb17.jpg";

const features = [
  {
    icon: Camera,
    title: "AI-Powered Bottle Scanner",
    description: "Point your camera at any tequila bottle and instantly unlock its story. Our advanced AI identifies labels, reveals ratings, tasting notes, distillery history, and production methods in seconds.",
    highlight: "Used by over 50,000 aficionados",
    color: "from-orange-500 to-red-500"
  },
  {
    icon: Users,
    title: "Exclusive Community Access",
    description: "Connect with passionate tequila collectors, master distillers, and fellow enthusiasts worldwide. Share discoveries, trade notes, and build your network in the most engaged spirits community online.",
    highlight: "10,000+ active daily members",
    color: "from-blue-500 to-purple-500"
  },
  {
    icon: MessageCircle,
    title: "Direct Messaging",
    description: "Message other collectors directly. Ask questions, share recommendations, negotiate trades, or simply connect with people who share your passion for fine tequila.",
    highlight: "Premium members only",
    color: "from-green-500 to-teal-500"
  },
  {
    icon: Heart,
    title: "Send a Shot",
    description: "The ultimate gesture of appreciation. Send a virtual shot to friends, favorite creators, or collectors whose taste you admire. It's the tequila lover's way of saying 'cheers' from anywhere in the world.",
    highlight: "A THC exclusive feature",
    color: "from-pink-500 to-rose-500"
  },
  {
    icon: GraduationCap,
    title: "Premium Masterclasses",
    description: "Learn directly from legendary jimadores, master distillers, and certified tequila experts. Our exclusive video courses cover everything from agave cultivation to expert tasting techniques.",
    highlight: "30+ hours of exclusive content",
    color: "from-amber-500 to-yellow-500"
  },
  {
    icon: Calendar,
    title: "VIP Event Invitations",
    description: "Get exclusive invites to private tastings, distillery tours in Jalisco, launch parties, and gatherings with industry legends. Network with wealthy collectors and influential figures in the spirits world.",
    highlight: "By invitation only",
    color: "from-violet-500 to-indigo-500"
  },
  {
    icon: Wine,
    title: "Collection Tracking",
    description: "Build and showcase your personal tequila collection. Track bottles you own, ones you've tasted, and your wishlist. Share your collection with the community and discover rare finds.",
    highlight: "Unlimited bottle tracking",
    color: "from-cyan-500 to-blue-500"
  },
  {
    icon: Trophy,
    title: "Gamified Experience",
    description: "Earn XP, unlock achievements, and climb the leaderboards. From 'First Scan' to 'Tequila Master', collect badges that showcase your expertise and dedication to the craft.",
    highlight: "21 unique achievements to unlock",
    color: "from-yellow-500 to-orange-500"
  }
];

const testimonials = [
  {
    name: "Carlos M.",
    role: "Collector from Miami",
    quote: "THC has transformed how I discover tequila. The scanner alone saved me from buying three counterfeit bottles.",
    avatar: "CM"
  },
  {
    name: "Sarah K.",
    role: "Spirits Writer",
    quote: "The masterclasses are world-class. I've learned more here than in two years of tasting events.",
    avatar: "SK"
  },
  {
    name: "James L.",
    role: "Restaurant Owner",
    quote: "The community connections have been invaluable. I've sourced exclusive bottles I never knew existed.",
    avatar: "JL"
  }
];

const stats = [
  { value: "2,067+", label: "Authentic Brands" },
  { value: "50K+", label: "Active Members" },
  { value: "1,500+", label: "Distilleries" },
  { value: "30+", label: "Expert Masterclasses" }
];

export default function WhyGetApp() {
  return (
    <DesktopLayout>
      <div className="bg-white">
        <section 
          className="relative min-h-[600px] flex items-center justify-center"
          style={{
            backgroundImage: `url(${agaveBackground})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundAttachment: 'fixed'
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/60 to-black/80" />
          <div className="relative z-10 text-center px-4 py-20 max-w-5xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full mb-8 border border-white/20">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="text-white/90 text-sm font-medium">The #1 App for Tequila Aficionados</span>
            </div>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight" style={{ fontFamily: 'Georgia, serif' }}>
              Experience Tequila<br />Like Never Before
            </h1>
            <p className="text-xl md:text-2xl text-white/80 mb-10 max-w-3xl mx-auto leading-relaxed">
              Join the world's most passionate tequila community. Scan bottles instantly, learn from masters, connect with collectors, and unlock exclusive experiences.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <button 
                className="flex items-center gap-3 bg-white text-gray-900 px-8 py-4 rounded-xl hover:bg-gray-100 transition-all shadow-2xl hover:scale-105"
                onClick={() => window.open('https://apps.apple.com', '_blank')}
                data-testid="button-app-store-hero"
              >
                <SiApple className="w-7 h-7" />
                <div className="text-left">
                  <div className="text-xs text-gray-500">Download on the</div>
                  <div className="font-bold text-lg">App Store</div>
                </div>
              </button>
              <button 
                className="flex items-center gap-3 bg-gray-900/80 backdrop-blur-sm text-white px-8 py-4 rounded-xl hover:bg-gray-900 transition-all border border-white/20 hover:scale-105"
                onClick={() => window.open('https://play.google.com', '_blank')}
                data-testid="button-google-play-hero"
              >
                <SiGoogleplay className="w-7 h-7" />
                <div className="text-left">
                  <div className="text-xs text-gray-400">Get it on</div>
                  <div className="font-bold text-lg">Google Play</div>
                </div>
              </button>
            </div>
          </div>
        </section>

        <section className="py-16 bg-gray-900">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {stats.map((stat, i) => (
                <div key={i} className="text-center">
                  <div className="text-4xl md:text-5xl font-bold text-white mb-2">{stat.value}</div>
                  <div className="text-gray-400">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4" style={{ fontFamily: 'Georgia, serif' }}>
                Everything You Need to<br />Master Tequila
              </h2>
              <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                From AI-powered bottle recognition to exclusive community access, discover why thousands choose Tequila High Club.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {features.map((feature, i) => (
                <div 
                  key={i}
                  className="group bg-white rounded-2xl p-8 border border-gray-200 hover:shadow-xl transition-all hover:-translate-y-1"
                >
                  <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                    <feature.icon className="w-7 h-7 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                  <p className="text-gray-600 mb-4 leading-relaxed">{feature.description}</p>
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-brand-red">
                    <Zap className="w-4 h-4" />
                    {feature.highlight}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 bg-gradient-to-br from-brand-red via-orange-500 to-amber-500">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="text-white">
                <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full mb-6">
                  <Crown className="w-4 h-4" />
                  <span className="text-sm font-medium">Exclusive Access</span>
                </div>
                <h2 className="text-4xl md:text-5xl font-bold mb-6" style={{ fontFamily: 'Georgia, serif' }}>
                  Connect With the Elite
                </h2>
                <p className="text-xl text-white/90 mb-8 leading-relaxed">
                  Join a curated community of successful collectors, industry pioneers, and passionate aficionados. Our members include entrepreneurs, celebrities, restaurateurs, and some of the most discerning palates in the spirits world.
                </p>
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                      <Shield className="w-5 h-5" />
                    </div>
                    <span className="font-medium">Verified profiles only</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                      <Globe className="w-5 h-5" />
                    </div>
                    <span className="font-medium">Members across 50+ countries</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                      <Star className="w-5 h-5" />
                    </div>
                    <span className="font-medium">Direct access to master distillers</span>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {testimonials.slice(0, 2).map((t, i) => (
                  <div key={i} className={`bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20 ${i === 0 ? 'col-span-2' : ''}`}>
                    <p className="text-white/90 mb-4 italic">"{t.quote}"</p>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-bold text-white">
                        {t.avatar}
                      </div>
                      <div>
                        <div className="font-semibold text-white">{t.name}</div>
                        <div className="text-white/70 text-sm">{t.role}</div>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20 col-span-2">
                  <p className="text-white/90 mb-4 italic">"{testimonials[2].quote}"</p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-bold text-white">
                      {testimonials[2].avatar}
                    </div>
                    <div>
                      <div className="font-semibold text-white">{testimonials[2].name}</div>
                      <div className="text-white/70 text-sm">{testimonials[2].role}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 px-6 bg-gray-50">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-gray-900 mb-4" style={{ fontFamily: 'Georgia, serif' }}>
                Choose Your Experience
              </h2>
              <p className="text-xl text-gray-600">
                From casual explorer to elite collector, we have a tier for every aficionado.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-white rounded-2xl p-8 border border-gray-200">
                <div className="text-gray-600 font-medium mb-2">Enthusiast</div>
                <div className="flex items-baseline gap-1 mb-4">
                  <span className="text-4xl font-bold">$9</span>
                  <span className="text-gray-500">/month</span>
                </div>
                <ul className="space-y-3 mb-8">
                  <li className="flex items-center gap-3 text-gray-600">
                    <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center">
                      <Target className="w-3 h-3 text-green-600" />
                    </div>
                    Unlimited bottle scanning
                  </li>
                  <li className="flex items-center gap-3 text-gray-600">
                    <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center">
                      <Target className="w-3 h-3 text-green-600" />
                    </div>
                    Collection tracking
                  </li>
                  <li className="flex items-center gap-3 text-gray-600">
                    <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center">
                      <Target className="w-3 h-3 text-green-600" />
                    </div>
                    Community access
                  </li>
                </ul>
                <button className="w-full py-3 border border-gray-300 rounded-xl font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
                  Get Started
                </button>
              </div>

              <div className="bg-gray-900 rounded-2xl p-8 text-white relative overflow-hidden">
                <div className="absolute top-4 right-4 bg-amber-400 text-gray-900 text-xs font-bold px-3 py-1 rounded-full">
                  MOST POPULAR
                </div>
                <div className="text-amber-400 font-medium mb-2">Premium</div>
                <div className="flex items-baseline gap-1 mb-4">
                  <span className="text-4xl font-bold">$99</span>
                  <span className="text-gray-400">/year</span>
                </div>
                <ul className="space-y-3 mb-8">
                  <li className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-amber-400/20 flex items-center justify-center">
                      <Target className="w-3 h-3 text-amber-400" />
                    </div>
                    Everything in Enthusiast
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-amber-400/20 flex items-center justify-center">
                      <Target className="w-3 h-3 text-amber-400" />
                    </div>
                    Premium masterclasses
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-amber-400/20 flex items-center justify-center">
                      <Target className="w-3 h-3 text-amber-400" />
                    </div>
                    Direct messaging
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-amber-400/20 flex items-center justify-center">
                      <Target className="w-3 h-3 text-amber-400" />
                    </div>
                    Send a Shot feature
                  </li>
                </ul>
                <button className="w-full py-3 bg-brand-red hover:bg-red-600 rounded-xl font-semibold transition-colors">
                  Start Premium
                </button>
              </div>

              <div className="bg-white rounded-2xl p-8 border-2 border-amber-400">
                <div className="text-amber-600 font-medium mb-2">Pro Collector</div>
                <div className="flex items-baseline gap-1 mb-4">
                  <span className="text-4xl font-bold">$999</span>
                  <span className="text-gray-500">/year</span>
                </div>
                <ul className="space-y-3 mb-8">
                  <li className="flex items-center gap-3 text-gray-600">
                    <div className="w-5 h-5 rounded-full bg-amber-100 flex items-center justify-center">
                      <Crown className="w-3 h-3 text-amber-600" />
                    </div>
                    Everything in Premium
                  </li>
                  <li className="flex items-center gap-3 text-gray-600">
                    <div className="w-5 h-5 rounded-full bg-amber-100 flex items-center justify-center">
                      <Crown className="w-3 h-3 text-amber-600" />
                    </div>
                    VIP event access
                  </li>
                  <li className="flex items-center gap-3 text-gray-600">
                    <div className="w-5 h-5 rounded-full bg-amber-100 flex items-center justify-center">
                      <Crown className="w-3 h-3 text-amber-600" />
                    </div>
                    Distillery tour priority
                  </li>
                  <li className="flex items-center gap-3 text-gray-600">
                    <div className="w-5 h-5 rounded-full bg-amber-100 flex items-center justify-center">
                      <Crown className="w-3 h-3 text-amber-600" />
                    </div>
                    Concierge service
                  </li>
                </ul>
                <button className="w-full py-3 bg-amber-400 hover:bg-amber-500 rounded-xl font-semibold text-gray-900 transition-colors">
                  Join Elite
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 px-6 bg-gray-900">
          <div className="max-w-4xl mx-auto text-center">
            <Gift className="w-16 h-16 text-brand-red mx-auto mb-6" />
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6" style={{ fontFamily: 'Georgia, serif' }}>
              Ready to Elevate Your<br />Tequila Journey?
            </h2>
            <p className="text-xl text-gray-400 mb-10 max-w-2xl mx-auto">
              Download the app today and join the most exclusive tequila community in the world. Your first masterclass is on us.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <button 
                className="flex items-center gap-3 bg-white text-gray-900 px-8 py-4 rounded-xl hover:bg-gray-100 transition-all shadow-xl hover:scale-105"
                onClick={() => window.open('https://apps.apple.com', '_blank')}
                data-testid="button-app-store-footer"
              >
                <SiApple className="w-7 h-7" />
                <div className="text-left">
                  <div className="text-xs text-gray-500">Download on the</div>
                  <div className="font-bold text-lg">App Store</div>
                </div>
              </button>
              <button 
                className="flex items-center gap-3 bg-gray-800 text-white px-8 py-4 rounded-xl hover:bg-gray-700 transition-all border border-gray-700 hover:scale-105"
                onClick={() => window.open('https://play.google.com', '_blank')}
                data-testid="button-google-play-footer"
              >
                <SiGoogleplay className="w-7 h-7" />
                <div className="text-left">
                  <div className="text-xs text-gray-400">Get it on</div>
                  <div className="font-bold text-lg">Google Play</div>
                </div>
              </button>
            </div>
          </div>
        </section>
      </div>
    </DesktopLayout>
  );
}
