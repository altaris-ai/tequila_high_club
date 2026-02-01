import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ChevronLeft, ChevronRight, Users, TrendingUp, DollarSign, Target,
  Smartphone, Globe, Award, Zap, Shield, BarChart3, PieChart,
  ArrowUpRight, CheckCircle2, Sparkles, Building2, Rocket
} from "lucide-react";
import { Button } from "@/components/ui/button";

const slides = [
  {
    id: "title",
    type: "title"
  },
  {
    id: "problem",
    type: "content",
    title: "The Problem",
    icon: Target,
    points: [
      "Tequila is a $12B market growing 8% annually, but enthusiasts have no dedicated platform",
      "No 'Vivino for Tequila' exists — fragmented information across blogs and retail sites",
      "Bars/restaurants struggle to engage tequila-focused customers",
      "Brands lack direct-to-consumer engagement channels"
    ],
    highlight: "$12B market with zero dominant digital player"
  },
  {
    id: "solution",
    type: "content",
    title: "Our Solution",
    icon: Smartphone,
    points: [
      "Mobile-first platform for tequila discovery, education, and community",
      "AI-powered bottle scanning — point, scan, learn instantly",
      "Instagram-style social features built for spirits enthusiasts",
      "'Send a Shot' — gift tequila to friends redeemable at 500+ venues",
      "Gamified XP system driving 3x engagement vs industry average"
    ],
    highlight: "The definitive app for tequila culture"
  },
  {
    id: "product",
    type: "features",
    title: "Product Overview",
    features: [
      { icon: "📸", title: "AI Bottle Scanner", desc: "Google Vision-powered recognition" },
      { icon: "📚", title: "Masterclasses", desc: "Expert-led video education" },
      { icon: "👥", title: "The Club", desc: "Social platform with stories & messaging" },
      { icon: "🎁", title: "Send a Shot", desc: "Gifting with venue redemption" },
      { icon: "🏆", title: "XP Rewards", desc: "13-tier gamification system" },
      { icon: "🔍", title: "NOM Database", desc: "150+ distilleries mapped" }
    ]
  },
  {
    id: "traction",
    type: "metrics",
    title: "Traction & Validation",
    metrics: [
      { value: "9,000+", label: "Tequilas in Database" },
      { value: "2,500+", label: "Verified Brands" },
      { value: "150+", label: "Distilleries Mapped" },
      { value: "500+", label: "Partner Venues" }
    ],
    subtext: "Beta launching Feb 2026 with 50-user test group"
  },
  {
    id: "business-model",
    type: "revenue",
    title: "Revenue Model",
    streams: [
      { name: "B2C Subscriptions", desc: "Free / Premium $9.99 / Pro $24.99", percent: 45 },
      { name: "Shot Gift Commerce", desc: "30% take rate on $15 avg gift", percent: 25 },
      { name: "B2B Brand Partnerships", desc: "Sponsored content & analytics", percent: 20 },
      { name: "Affiliate Program", desc: "15-30% commission network", percent: 10 }
    ]
  },
  {
    id: "market",
    type: "market",
    title: "Market Opportunity",
    tam: { value: "$12B", label: "Global Tequila Market" },
    sam: { value: "$3.2B", label: "North America + UK" },
    som: { value: "$320M", label: "Year 5 Addressable" },
    growth: "8% CAGR through 2030"
  },
  {
    id: "financials",
    type: "financials",
    title: "5-Year Financial Projections",
    years: [
      { year: "Year 1", revenue: "$678K", profit: "-$1.2M", mau: "36K", note: "Build & Launch" },
      { year: "Year 2", revenue: "$4.7M", profit: "$306K", mau: "192K", note: "Break-even" },
      { year: "Year 3", revenue: "$16.4M", profit: "$4.3M", mau: "659K", note: "Scale" },
      { year: "Year 4", revenue: "$51.4M", profit: "$18M", mau: "2.1M", note: "Expand" },
      { year: "Year 5", revenue: "$143.4M", profit: "$60.5M", mau: "5.5M", note: "Dominate" }
    ]
  },
  {
    id: "use-of-funds",
    type: "funds",
    title: "Use of $2.5M Seed",
    allocations: [
      { category: "Engineering", percent: 45, amount: "$1.125M", desc: "Hire 4 engineers, scale infrastructure" },
      { category: "Marketing", percent: 30, amount: "$750K", desc: "User acquisition, influencer partnerships" },
      { category: "Operations", percent: 15, amount: "$375K", desc: "Venue partnerships, customer success" },
      { category: "Reserve", percent: 10, amount: "$250K", desc: "Working capital buffer" }
    ],
    runway: "18 months to Series A metrics"
  },
  {
    id: "competitive",
    type: "competitive",
    title: "Competitive Advantage",
    moats: [
      { title: "First Mover", desc: "No dedicated tequila app exists at scale" },
      { title: "Data Moat", desc: "9,000+ tequilas with ratings, NOM data, imagery" },
      { title: "Network Effects", desc: "Social features + venue partnerships create lock-in" },
      { title: "Technical Edge", desc: "AI bottle recognition trained on tequila-specific patterns" }
    ]
  },
  {
    id: "team",
    type: "team",
    title: "Why Us",
    points: [
      "Deep domain expertise in tequila culture and industry",
      "Technical team with consumer app and ML experience",
      "Established relationships with 50+ distilleries and brands",
      "Actively hiring CTO with enterprise SaaS background"
    ]
  },
  {
    id: "ask",
    type: "ask",
    title: "The Ask",
    raise: "$2.5M",
    valuation: "$14.3M Pre-Money",
    equity: "17.5%",
    terms: [
      "SAFE with $14.3M cap",
      "Pro-rata rights for follow-on",
      "Board observer seat available"
    ],
    exitScenario: {
      multiple: "70x",
      exit: "$1B exit = $175M to seed investors"
    }
  },
  {
    id: "vision",
    type: "vision",
    title: "The Vision",
    statement: "Become the Vivino of Tequila — the definitive platform where every tequila moment starts.",
    milestones: [
      { period: "2026", goal: "Launch & 50K MAU" },
      { period: "2027", goal: "500K MAU, profitability" },
      { period: "2028", goal: "Series A, 2M MAU" },
      { period: "2030", goal: "5M+ MAU, market leader" }
    ]
  }
];

export default function InvestorDeck() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const nextSlide = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    }
  };

  const prevSlide = () => {
    if (currentSlide > 0) {
      setCurrentSlide(currentSlide - 1);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        nextSlide();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prevSlide();
      } else if (e.key === "f") {
        setIsFullscreen(!isFullscreen);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentSlide, isFullscreen]);

  const slide = slides[currentSlide];

  const renderSlide = () => {
    switch (slide.type) {
      case "title":
        return (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200 }}
              className="w-32 h-32 bg-white rounded-3xl flex items-center justify-center mb-8 shadow-2xl"
            >
              <span className="text-7xl">🥃</span>
            </motion.div>
            <motion.h1 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-5xl md:text-7xl font-bold text-white mb-4"
            >
              Tequila High Club
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-xl md:text-2xl text-white/80 mb-8"
            >
              The Definitive Platform for Tequila Culture
            </motion.p>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="flex items-center gap-6 text-white/60"
            >
              <span className="text-lg">Seed Round</span>
              <span className="w-2 h-2 rounded-full bg-white/40" />
              <span className="text-lg font-semibold text-white">$2.5M</span>
              <span className="w-2 h-2 rounded-full bg-white/40" />
              <span className="text-lg">February 2026</span>
            </motion.div>
          </div>
        );

      case "content":
        const ContentIcon = slide.icon;
        return (
          <div className="flex flex-col h-full py-8">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-4 mb-8"
            >
              <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center">
                {ContentIcon && <ContentIcon className="w-7 h-7 text-white" />}
              </div>
              <h2 className="text-4xl font-bold text-white">{slide.title}</h2>
            </motion.div>
            
            <div className="flex-1 space-y-4">
              {slide.points?.map((point, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="flex items-start gap-4 bg-white/10 rounded-xl p-4"
                >
                  <CheckCircle2 className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                  <span className="text-lg text-white/90">{point}</span>
                </motion.div>
              ))}
            </div>

            {slide.highlight && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="mt-6 bg-gradient-to-r from-amber-500/30 to-orange-500/30 border border-amber-400/50 rounded-xl p-4"
              >
                <p className="text-xl font-semibold text-amber-200 text-center">{slide.highlight}</p>
              </motion.div>
            )}
          </div>
        );

      case "features":
        return (
          <div className="flex flex-col h-full py-8">
            <motion.h2 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-4xl font-bold text-white mb-8"
            >
              {slide.title}
            </motion.h2>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 flex-1">
              {slide.features?.map((feature, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-white/10 backdrop-blur rounded-xl p-5 flex flex-col items-center text-center"
                >
                  <span className="text-4xl mb-3">{feature.icon}</span>
                  <h3 className="text-lg font-semibold text-white mb-1">{feature.title}</h3>
                  <p className="text-sm text-white/70">{feature.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        );

      case "metrics":
        return (
          <div className="flex flex-col h-full py-8">
            <motion.h2 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-4xl font-bold text-white mb-8"
            >
              {slide.title}
            </motion.h2>
            
            <div className="grid grid-cols-2 gap-6 flex-1">
              {slide.metrics?.map((metric, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-gradient-to-br from-white/20 to-white/5 rounded-2xl p-6 flex flex-col items-center justify-center"
                >
                  <span className="text-5xl font-bold text-white mb-2">{metric.value}</span>
                  <span className="text-lg text-white/70">{metric.label}</span>
                </motion.div>
              ))}
            </div>

            {slide.subtext && (
              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="text-center text-white/60 mt-6"
              >
                {slide.subtext}
              </motion.p>
            )}
          </div>
        );

      case "revenue":
        return (
          <div className="flex flex-col h-full py-8">
            <motion.h2 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-4xl font-bold text-white mb-8"
            >
              {slide.title}
            </motion.h2>
            
            <div className="space-y-4 flex-1">
              {slide.streams?.map((stream, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-white/10 rounded-xl p-4"
                >
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="text-lg font-semibold text-white">{stream.name}</h3>
                    <span className="text-2xl font-bold text-amber-400">{stream.percent}%</span>
                  </div>
                  <p className="text-white/60 text-sm mb-3">{stream.desc}</p>
                  <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${stream.percent}%` }}
                      transition={{ delay: 0.5 + i * 0.1, duration: 0.5 }}
                      className="h-full bg-gradient-to-r from-amber-400 to-orange-500"
                    />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );

      case "market":
        return (
          <div className="flex flex-col h-full py-8">
            <motion.h2 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-4xl font-bold text-white mb-8"
            >
              {slide.title}
            </motion.h2>
            
            <div className="flex-1 flex items-center justify-center">
              <div className="relative">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="w-72 h-72 rounded-full bg-gradient-to-br from-amber-500/30 to-orange-500/10 flex items-center justify-center"
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2 }}
                    className="w-52 h-52 rounded-full bg-gradient-to-br from-amber-500/40 to-orange-500/20 flex items-center justify-center"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.4 }}
                      className="w-32 h-32 rounded-full bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center"
                    >
                      <div className="text-center">
                        <div className="text-2xl font-bold text-white">{slide.som?.value}</div>
                        <div className="text-xs text-white/80">SOM</div>
                      </div>
                    </motion.div>
                  </motion.div>
                </motion.div>
                
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 }}
                  className="absolute top-4 -left-32 text-right"
                >
                  <div className="text-3xl font-bold text-white">{slide.tam?.value}</div>
                  <div className="text-sm text-white/60">{slide.tam?.label}</div>
                </motion.div>
                
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.7 }}
                  className="absolute top-20 -right-32 text-left"
                >
                  <div className="text-2xl font-bold text-white">{slide.sam?.value}</div>
                  <div className="text-sm text-white/60">{slide.sam?.label}</div>
                </motion.div>
              </div>
            </div>
            
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="text-center text-amber-300 font-medium"
            >
              {slide.growth}
            </motion.p>
          </div>
        );

      case "financials":
        return (
          <div className="flex flex-col h-full py-8">
            <motion.h2 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-4xl font-bold text-white mb-6"
            >
              {slide.title}
            </motion.h2>
            
            <div className="flex-1 overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-white/60 text-sm">
                    <th className="text-left py-3 px-4">Period</th>
                    <th className="text-right py-3 px-4">Revenue</th>
                    <th className="text-right py-3 px-4">Net Profit</th>
                    <th className="text-right py-3 px-4">MAU</th>
                    <th className="text-left py-3 px-4">Phase</th>
                  </tr>
                </thead>
                <tbody>
                  {slide.years?.map((year, i) => (
                    <motion.tr
                      key={i}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="border-t border-white/10"
                    >
                      <td className="py-4 px-4 font-semibold text-white">{year.year}</td>
                      <td className="py-4 px-4 text-right text-amber-400 font-bold">{year.revenue}</td>
                      <td className={`py-4 px-4 text-right font-bold ${year.profit.startsWith('-') ? 'text-red-400' : 'text-green-400'}`}>
                        {year.profit}
                      </td>
                      <td className="py-4 px-4 text-right text-white/80">{year.mau}</td>
                      <td className="py-4 px-4 text-white/60">{year.note}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="mt-4 bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-400/30 rounded-xl p-4 text-center"
            >
              <span className="text-green-300 font-semibold">Year 5: 42% Net Margin with $84M cash position</span>
            </motion.div>
          </div>
        );

      case "funds":
        return (
          <div className="flex flex-col h-full py-8">
            <motion.h2 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-4xl font-bold text-white mb-8"
            >
              {slide.title}
            </motion.h2>
            
            <div className="grid grid-cols-2 gap-4 flex-1">
              {slide.allocations?.map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-white/10 rounded-xl p-5"
                >
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg font-semibold text-white">{item.category}</h3>
                    <span className="text-2xl font-bold text-amber-400">{item.percent}%</span>
                  </div>
                  <p className="text-2xl font-bold text-white mb-1">{item.amount}</p>
                  <p className="text-sm text-white/60">{item.desc}</p>
                </motion.div>
              ))}
            </div>

            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-6 bg-gradient-to-r from-blue-500/20 to-indigo-500/20 border border-blue-400/30 rounded-xl p-4 text-center"
            >
              <span className="text-blue-300 font-semibold">{slide.runway}</span>
            </motion.div>
          </div>
        );

      case "competitive":
        return (
          <div className="flex flex-col h-full py-8">
            <motion.h2 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-4xl font-bold text-white mb-8"
            >
              {slide.title}
            </motion.h2>
            
            <div className="grid grid-cols-2 gap-4 flex-1">
              {slide.moats?.map((moat, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-gradient-to-br from-white/15 to-white/5 rounded-xl p-5 border border-white/10"
                >
                  <div className="w-10 h-10 rounded-lg bg-amber-500/30 flex items-center justify-center mb-3">
                    <Shield className="w-5 h-5 text-amber-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">{moat.title}</h3>
                  <p className="text-sm text-white/70">{moat.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        );

      case "team":
        return (
          <div className="flex flex-col h-full py-8">
            <motion.h2 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-4xl font-bold text-white mb-8"
            >
              {slide.title}
            </motion.h2>
            
            <div className="flex-1 space-y-4">
              {slide.points?.map((point, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="flex items-center gap-4 bg-white/10 rounded-xl p-5"
                >
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
                    <Users className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-lg text-white">{point}</span>
                </motion.div>
              ))}
            </div>
          </div>
        );

      case "ask":
        return (
          <div className="flex flex-col h-full py-8 items-center justify-center text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="w-20 h-20 rounded-2xl bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center mb-6"
            >
              <DollarSign className="w-10 h-10 text-white" />
            </motion.div>
            
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl font-bold text-white mb-8"
            >
              {slide.title}
            </motion.h2>

            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="grid grid-cols-3 gap-6 mb-8"
            >
              <div className="bg-white/10 rounded-xl p-5">
                <div className="text-4xl font-bold text-green-400 mb-1">{slide.raise}</div>
                <div className="text-sm text-white/60">Raising</div>
              </div>
              <div className="bg-white/10 rounded-xl p-5">
                <div className="text-4xl font-bold text-amber-400 mb-1">{slide.valuation}</div>
                <div className="text-sm text-white/60">Valuation</div>
              </div>
              <div className="bg-white/10 rounded-xl p-5">
                <div className="text-4xl font-bold text-blue-400 mb-1">{slide.equity}</div>
                <div className="text-sm text-white/60">Equity</div>
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="space-y-2 mb-8"
            >
              {slide.terms?.map((term, i) => (
                <div key={i} className="flex items-center gap-2 text-white/80">
                  <CheckCircle2 className="w-4 h-4 text-green-400" />
                  <span>{term}</span>
                </div>
              ))}
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="bg-gradient-to-r from-amber-500/30 to-orange-500/30 border border-amber-400/50 rounded-xl p-6"
            >
              <div className="text-5xl font-bold text-amber-300 mb-2">{slide.exitScenario?.multiple}</div>
              <div className="text-white/80">{slide.exitScenario?.exit}</div>
            </motion.div>
          </div>
        );

      case "vision":
        return (
          <div className="flex flex-col h-full py-8 items-center justify-center text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center mb-6"
            >
              <Rocket className="w-10 h-10 text-white" />
            </motion.div>

            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl font-bold text-white mb-6"
            >
              {slide.title}
            </motion.h2>

            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-xl text-white/80 max-w-2xl mb-10"
            >
              "{slide.statement}"
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex items-center gap-4"
            >
              {slide.milestones?.map((milestone, i) => (
                <div key={i} className="flex items-center">
                  <div className="bg-white/10 rounded-lg px-4 py-3 text-center">
                    <div className="text-lg font-bold text-amber-400">{milestone.period}</div>
                    <div className="text-sm text-white/70">{milestone.goal}</div>
                  </div>
                  {i < (slide.milestones?.length || 0) - 1 && (
                    <ArrowUpRight className="w-5 h-5 text-white/30 mx-2" />
                  )}
                </div>
              ))}
            </motion.div>

            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="mt-10 text-white/50"
            >
              <p>Thank you. Questions?</p>
              <p className="text-sm mt-2">contact@tequilahighclub.com</p>
            </motion.div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className={`${isFullscreen ? 'fixed inset-0 z-50' : 'min-h-screen'} bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f0f23] flex flex-col`}>
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🥃</span>
          <span className="text-white font-semibold">Tequila High Club</span>
          <span className="text-white/40 text-sm ml-2">Investor Presentation</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-white/50 text-sm">
            {currentSlide + 1} / {slides.length}
          </span>
          <button 
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="text-white/50 hover:text-white text-sm"
          >
            {isFullscreen ? 'Exit' : 'Fullscreen'} (F)
          </button>
        </div>
      </div>

      {/* Slide Content */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-5xl h-full">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              className="h-full"
            >
              {renderSlide()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between px-6 py-4 border-t border-white/10">
        <Button
          variant="ghost"
          onClick={prevSlide}
          disabled={currentSlide === 0}
          className="text-white/70 hover:text-white hover:bg-white/10 disabled:opacity-30"
        >
          <ChevronLeft className="w-5 h-5 mr-2" />
          Previous
        </Button>

        {/* Progress dots */}
        <div className="flex gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentSlide(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === currentSlide 
                  ? 'w-6 bg-amber-500' 
                  : i < currentSlide 
                  ? 'w-1.5 bg-amber-500/50'
                  : 'w-1.5 bg-white/20'
              }`}
            />
          ))}
        </div>

        <Button
          variant="ghost"
          onClick={nextSlide}
          disabled={currentSlide === slides.length - 1}
          className="text-white/70 hover:text-white hover:bg-white/10 disabled:opacity-30"
        >
          Next
          <ChevronRight className="w-5 h-5 ml-2" />
        </Button>
      </div>

      {/* Keyboard hint */}
      <div className="text-center pb-4 text-white/30 text-xs">
        Use arrow keys or spacebar to navigate
      </div>
    </div>
  );
}