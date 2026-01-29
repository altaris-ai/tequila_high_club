import { motion } from "framer-motion";
import { Camera, Users, Trophy, BookOpen, Gift, Calendar, Star, Sparkles, ChevronRight } from "lucide-react";
import { SiApple, SiGoogle } from "react-icons/si";
import { Button } from "@/components/ui/button";
import { useEffect } from "react";
import agaveBackground from "@assets/stock_images/agave_field_tequila__1577fb17.jpg";

const features = [
  {
    icon: Camera,
    title: "Scan Bottles",
    description: "AI-powered bottle recognition identifies any tequila instantly",
    gradient: "from-red-500 to-orange-500"
  },
  {
    icon: BookOpen,
    title: "Learn & Master",
    description: "Expert masterclasses from world-renowned distillers",
    gradient: "from-amber-500 to-yellow-500"
  },
  {
    icon: Users,
    title: "Join the Club",
    description: "Connect with passionate tequila enthusiasts worldwide",
    gradient: "from-blue-500 to-purple-500"
  },
  {
    icon: Trophy,
    title: "Earn Rewards",
    description: "XP system with physical rewards like free bottles & distillery tours",
    gradient: "from-green-500 to-emerald-500"
  },
  {
    icon: Gift,
    title: "Send Shots",
    description: "Gift tequila shots to friends at partner venues",
    gradient: "from-pink-500 to-rose-500"
  },
  {
    icon: Calendar,
    title: "Exclusive Events",
    description: "Access private tastings, launches, and masterclasses",
    gradient: "from-indigo-500 to-violet-500"
  }
];

const stats = [
  { value: "2,500+", label: "Brands" },
  { value: "9,000+", label: "Tequilas" },
  { value: "50K+", label: "Members" },
  { value: "500+", label: "Venues" }
];

export default function LandingPage() {
  useEffect(() => {
    document.title = "Tequila High Club - Discover, Learn & Experience Premium Tequila";
    
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute("content", "Join the #1 tequila discovery app. Scan bottles, access masterclasses, earn rewards, and connect with 50,000+ enthusiasts. Free to join.");
    } else {
      const meta = document.createElement("meta");
      meta.name = "description";
      meta.content = "Join the #1 tequila discovery app. Scan bottles, access masterclasses, earn rewards, and connect with 50,000+ enthusiasts. Free to join.";
      document.head.appendChild(meta);
    }

    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (!ogTitle) {
      const meta = document.createElement("meta");
      meta.setAttribute("property", "og:title");
      meta.content = "Tequila High Club - Discover Premium Tequila";
      document.head.appendChild(meta);
    }

    const ogDescription = document.querySelector('meta[property="og:description"]');
    if (!ogDescription) {
      const meta = document.createElement("meta");
      meta.setAttribute("property", "og:description");
      meta.content = "Scan bottles, join masterclasses, earn rewards. The ultimate app for tequila lovers.";
      document.head.appendChild(meta);
    }
  }, []);

  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden">
      {/* Hero Section */}
      <section 
        className="relative min-h-screen flex flex-col"
        style={{
          backgroundImage: `url(${agaveBackground})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-black" />
        
        {/* Header */}
        <header className="relative z-10 px-6 py-6 flex items-center justify-between">
          <motion.div 
            className="flex items-center gap-3"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-orange-500 rounded-xl flex items-center justify-center">
              <span className="text-xl">🥃</span>
            </div>
            <span className="text-xl font-bold">Tequila High Club</span>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Button 
              variant="outline" 
              className="border-white/30 text-white hover:bg-white/10 hidden sm:flex"
              onClick={handleLogin}
            >
              Sign In
            </Button>
          </motion.div>
        </header>

        {/* Hero Content */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center pb-20">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-2 rounded-full mb-6 border border-white/20">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="text-sm font-medium">The #1 Tequila Discovery App</span>
            </div>
          </motion.div>

          <motion.h1 
            className="text-4xl sm:text-5xl md:text-7xl font-bold mb-6 max-w-4xl leading-tight"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            Discover, Learn & <br />
            <span className="bg-gradient-to-r from-amber-400 via-orange-500 to-red-500 bg-clip-text text-transparent">
              Experience Tequila
            </span>
          </motion.h1>

          <motion.p 
            className="text-lg sm:text-xl text-white/80 max-w-2xl mb-10"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            Scan bottles, join masterclasses, earn rewards, and connect with passionate enthusiasts. Your journey to tequila mastery starts here.
          </motion.p>

          <motion.div 
            className="flex flex-col sm:flex-row gap-4"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
          >
            <Button 
              size="lg" 
              className="bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white px-8 py-6 text-lg rounded-full shadow-2xl shadow-red-500/30"
              onClick={handleLogin}
            >
              <SiGoogle className="w-5 h-5 mr-2" />
              Continue with Google
            </Button>
            <Button 
              size="lg" 
              className="bg-white text-black hover:bg-white/90 px-8 py-6 text-lg rounded-full"
              onClick={handleLogin}
            >
              <SiApple className="w-5 h-5 mr-2" />
              Continue with Apple
            </Button>
          </motion.div>

          <motion.p 
            className="text-sm text-white/50 mt-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.7 }}
          >
            Free to join. No credit card required.
          </motion.p>
        </div>

        {/* Stats Bar */}
        <motion.div 
          className="relative z-10 bg-white/10 backdrop-blur-md border-t border-white/10"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.8 }}
        >
          <div className="max-w-6xl mx-auto px-6 py-6 grid grid-cols-2 sm:grid-cols-4 gap-6">
            {stats.map((stat, i) => (
              <div key={i} className="text-center">
                <div className="text-2xl sm:text-3xl font-bold text-amber-400">{stat.value}</div>
                <div className="text-sm text-white/60">{stat.label}</div>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-6 bg-gradient-to-b from-black to-gray-900">
        <div className="max-w-6xl mx-auto">
          <motion.div 
            className="text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Everything You Need</h2>
            <p className="text-white/60 text-lg max-w-2xl mx-auto">
              The most comprehensive tequila platform for discovery, education, and community
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <motion.div
                key={i}
                className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all duration-300 group"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <feature.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-white/60">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* XP Rewards Section */}
      <section className="py-20 px-6 bg-gradient-to-b from-gray-900 to-black">
        <div className="max-w-6xl mx-auto">
          <motion.div 
            className="bg-gradient-to-br from-amber-900/50 to-orange-900/50 border border-amber-500/30 rounded-3xl p-8 sm:p-12"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <div className="flex flex-col lg:flex-row items-center gap-8">
              <div className="flex-1">
                <div className="inline-flex items-center gap-2 bg-amber-500/20 px-4 py-2 rounded-full mb-4">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span className="text-sm font-medium text-amber-400">XP Rewards System</span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-bold mb-4">
                  Earn Rewards for Your Passion
                </h2>
                <p className="text-white/70 text-lg mb-6">
                  Every action earns XP. Unlock exclusive rewards including free bottles, branded merch, event access, and even distillery tours in Mexico.
                </p>
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="flex items-center gap-2">
                    <Star className="w-5 h-5 text-amber-400" />
                    <span className="text-sm">Free Tequila Bottles</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Star className="w-5 h-5 text-amber-400" />
                    <span className="text-sm">Distillery Tours</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Star className="w-5 h-5 text-amber-400" />
                    <span className="text-sm">Private Events</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Star className="w-5 h-5 text-amber-400" />
                    <span className="text-sm">VIP Status</span>
                  </div>
                </div>
                <Button 
                  size="lg"
                  className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
                  onClick={handleLogin}
                >
                  Start Earning XP
                  <ChevronRight className="w-5 h-5 ml-2" />
                </Button>
              </div>
              <div className="flex-shrink-0">
                <div className="w-64 h-64 bg-gradient-to-br from-amber-500 to-orange-600 rounded-full flex items-center justify-center text-8xl shadow-2xl shadow-amber-500/30">
                  🏆
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6 bg-black">
        <motion.div 
          className="max-w-3xl mx-auto text-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-3xl sm:text-5xl font-bold mb-6">
            Ready to Begin Your<br />Tequila Journey?
          </h2>
          <p className="text-white/60 text-lg mb-10">
            Join 50,000+ enthusiasts already discovering, learning, and earning rewards.
          </p>
          <Button 
            size="lg"
            className="bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white px-12 py-6 text-lg rounded-full shadow-2xl shadow-red-500/30"
            onClick={handleLogin}
          >
            Join Now - It's Free
            <ChevronRight className="w-5 h-5 ml-2" />
          </Button>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-white/10">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-orange-500 rounded-lg flex items-center justify-center">
              <span className="text-sm">🥃</span>
            </div>
            <span className="font-semibold">Tequila High Club</span>
          </div>
          <p className="text-sm text-white/50">
            © 2025 Tequila High Club. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
