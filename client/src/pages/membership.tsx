import MobileLayout from "@/components/mobile-layout";
import { Crown, Check, Star, Sparkles, Zap, Wine, Shield, Users, TrendingUp, Award, Clock, Gift } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "@/components/error-state";
import { ContentSkeleton } from "@/components/content-skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { hapticFeedback } from "@/lib/haptics";

type BillingCycle = "monthly" | "annual";

export default function Membership() {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("annual");
  const { data: memberStats, isLoading, isError, refetch } = useQuery<{ totalMembers: number }>({
    queryKey: ["/api/membership/stats"],
    staleTime: 60000,
  });

  if (isLoading) return <MobileLayout><ContentSkeleton variant="card" count={3} /></MobileLayout>;
  if (isError) return <MobileLayout><ErrorState onRetry={() => refetch()} /></MobileLayout>;
  const memberCount = memberStats?.totalMembers || 0;

  const plans = [
    {
      id: "free",
      name: "Free",
      subtitle: "The Explorer",
      tagline: "Start your tequila journey",
      description: "Perfect for curious beginners discovering the world of tequila",
      price: {
        monthly: "$0",
        annual: "$0"
      },
      period: "forever",
      current: true,
      features: [
        { text: "Full tequila database (5,000+ bottles)", value: null },
        { text: "Community ratings & reviews", value: null },
        { text: "Club access (post, comment, stories)", value: null },
        { text: "Basic collection tracking", value: null },
        { text: "5 AI bottle scans per month", value: "$25/mo value" },
        { text: "3 intro masterclasses", value: "$45 value" }
      ],
      totalValue: "$70",
      color: "gray",
      icon: Star,
      xpMultiplier: "1x"
    },
    {
      id: "premium",
      name: "Premium",
      subtitle: "The Enthusiast",
      tagline: "Unlock the full experience",
      description: "For those developing their palate and building their collection",
      price: {
        monthly: "$9",
        annual: "$89"
      },
      period: billingCycle === "monthly" ? "month" : "year",
      popular: true,
      features: [
        { text: "Everything in Free, plus:", value: null },
        { text: "Unlimited AI bottle scanning", value: "$300/yr value" },
        { text: "Full masterclass library (47 courses)", value: "$470 value" },
        { text: "Personalized taste profile & recommendations", value: "$120/yr value" },
        { text: "Price drop & restock alerts", value: "$60/yr value" },
        { text: "Advanced collection analytics", value: "$100/yr value" },
        { text: "1.5x XP multiplier", value: null },
        { text: "Premium badge", value: null },
        { text: "Ad-free experience", value: "$48/yr value" }
      ],
      totalValue: "$1,098",
      color: "amber",
      icon: Sparkles,
      xpMultiplier: "1.5x",
      savings: 18
    },
    {
      id: "pro",
      name: "Pro",
      subtitle: "The Connoisseur",
      tagline: "For serious enthusiasts",
      description: "Refined palate, exclusive access, real-world perks",
      price: {
        monthly: "$29",
        annual: "$249"
      },
      period: billingCycle === "monthly" ? "month" : "year",
      featured: true,
      spotsLeft: 147,
      totalSpots: 500,
      features: [
        { text: "Everything in Premium, plus:", value: null },
        { text: "Partner discounts (15-30% off at 20+ brands)", value: "$500+/yr value" },
        { text: "First access to limited releases (24hr head start)", value: "Priceless" },
        { text: "Monthly live virtual tastings with experts", value: "$240/yr value" },
        { text: "Exclusive Pro-only community", value: null },
        { text: "2x XP multiplier", value: null },
        { text: "Gold Pro badge & profile ring", value: null },
        { text: "Priority support (< 2hr response)", value: null },
        { text: "Early event access + VIP seating", value: "$200/yr value" }
      ],
      totalValue: "$2,500+",
      color: "brand-red",
      icon: Crown,
      xpMultiplier: "2x",
      savings: 28
    },
    {
      id: "vip",
      name: "VIP",
      subtitle: "The Collector",
      tagline: "The ultimate tequila experience",
      description: "For collectors and industry insiders who want it all",
      price: {
        monthly: "$99",
        annual: "$899"
      },
      period: billingCycle === "monthly" ? "month" : "year",
      elite: true,
      spotsLeft: 23,
      totalSpots: 100,
      features: [
        { text: "Everything in Pro, plus:", value: null },
        { text: "Personal tequila concierge service", value: "$1,200/yr value" },
        { text: "Private collector groups & networking", value: null },
        { text: "1-on-1 virtual consultations (quarterly)", value: "$400/yr value" },
        { text: "VIP distillery tour invitations", value: "$800/yr value" },
        { text: "Brand collaboration opportunities", value: null },
        { text: "3x XP multiplier", value: null },
        { text: "Platinum badge + Founding Member status", value: null },
        { text: "Direct line to founders", value: null },
        { text: "Annual exclusive bottle gift", value: "$150+ value" }
      ],
      totalValue: "$5,000+",
      color: "brand-red",
      icon: Wine,
      xpMultiplier: "3x",
      savings: 24
    }
  ];

  // Testimonials
  const testimonials = [
    {
      name: "Carlos M.",
      tier: "Pro",
      quote: "The partner discounts alone paid for my membership in the first month. Saved $180 on a case of Don Julio 1942.",
      avatar: "🇲🇽"
    },
    {
      name: "Sarah K.",
      tier: "Premium", 
      quote: "The masterclasses completely changed how I taste tequila. Worth every penny.",
      avatar: "🥃"
    },
    {
      name: "James T.",
      tier: "VIP",
      quote: "Got invited to a private distillery tour in Jalisco. Experience of a lifetime.",
      avatar: "✈️"
    }
  ];

  const getPrice = (plan: typeof plans[0]) => {
    return plan.price[billingCycle];
  };

  const getMonthlyEquivalent = (plan: typeof plans[0]) => {
    if (billingCycle === "annual" && plan.price.annual !== "$0") {
      const annual = parseFloat(plan.price.annual.replace("$", ""));
      return `$${(annual / 12).toFixed(2)}/mo`;
    }
    return null;
  };

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50 dark:bg-gray-900 min-h-screen">
        {/* Hero Header */}
        <section className="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 px-4 pt-8 pb-10 text-white relative overflow-hidden">
          {/* Background pattern */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 left-0 w-40 h-40 bg-brand-red rounded-full blur-3xl" />
            <div className="absolute bottom-0 right-0 w-60 h-60 bg-brand-red rounded-full blur-3xl" />
          </div>
          
          <div className="relative text-center">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-red to-red-700 mb-4 shadow-xl shadow-red-500/30"
            >
              <Wine className="w-8 h-8 text-white" />
            </motion.div>
            
            <h1 className="text-3xl font-bold mb-2">Elevate Your Journey</h1>
            <p className="text-gray-300 text-sm mb-4">Join the world's most passionate tequila community</p>
            
            {/* Social Proof Counter */}
            <motion.div 
              className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2"
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <Users className="w-4 h-4 text-brand-red" />
              <span className="text-sm font-medium">
                <motion.span
                  key={memberCount}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  {memberCount.toLocaleString()}
                </motion.span>
                {" "}members and growing
              </span>
            </motion.div>
          </div>

          {/* Billing Toggle */}
          <div className="mt-6 flex items-center justify-center">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-1 flex">
              <motion.button
                onClick={() => {
                  setBillingCycle("monthly");
                  hapticFeedback("light");
                }}
                className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  billingCycle === "monthly"
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-white/70 hover:text-white"
                }`}
                whileTap={{ scale: 0.98 }}
              >
                Monthly
              </motion.button>
              <motion.button
                onClick={() => {
                  setBillingCycle("annual");
                  hapticFeedback("light");
                }}
                className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${
                  billingCycle === "annual"
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-white/70 hover:text-white"
                }`}
                whileTap={{ scale: 0.98 }}
              >
                Annual
                <span className="bg-green-500 text-white text-[10px] px-1.5 py-0.5 rounded font-bold">
                  SAVE UP TO 28%
                </span>
              </motion.button>
            </div>
          </div>
        </section>

        {/* 30-Day Guarantee Banner */}
        <section className="px-4 -mt-4 relative z-10">
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-3 flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 dark:bg-green-900/40 rounded-full flex items-center justify-center flex-shrink-0">
              <Shield className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-green-800 dark:text-green-300 font-semibold text-sm">30-Day Money-Back Guarantee</p>
              <p className="text-green-600 dark:text-green-400 text-xs">Not satisfied? Full refund, no questions asked.</p>
            </div>
          </div>
        </section>

        {/* Plans */}
        <section className="px-4 py-6">
          <div className="space-y-5">
            {plans.map((plan, index) => {
              const IconComponent = plan.icon;
              const monthlyEquiv = getMonthlyEquivalent(plan);
              const isLimited = 'spotsLeft' in plan;
              
              return (
                <motion.div 
                  key={plan.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={`bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm relative ${
                    plan.featured ? 'ring-2 ring-brand-red shadow-lg shadow-red-500/10' : ''
                  } ${plan.elite ? 'ring-2 ring-brand-red bg-gradient-to-br from-white via-white to-red-50 dark:from-gray-800 dark:via-gray-800 dark:to-red-900/20' : ''}`}
                >
                  {/* Top Badge */}
                  {plan.popular && (
                    <div className="bg-brand-red text-white text-center py-2 text-sm font-semibold flex items-center justify-center gap-2">
                      <TrendingUp className="w-4 h-4" />
                      Most Popular Choice
                    </div>
                  )}
                  {plan.featured && (
                    <div className="bg-gradient-to-r from-brand-red to-red-600 text-white text-center py-2 text-sm font-semibold flex items-center justify-center gap-2">
                      <Award className="w-4 h-4" />
                      Best Value • Only {plan.spotsLeft} spots left
                    </div>
                  )}
                  {plan.elite && (
                    <div className="bg-gradient-to-r from-gray-900 to-gray-800 text-white text-center py-2 text-sm font-semibold flex items-center justify-center gap-2">
                      <Wine className="w-4 h-4" />
                      Ultra Exclusive • {plan.spotsLeft} of {plan.totalSpots} remaining
                    </div>
                  )}

                  <div className="p-6">
                    {/* Header */}
                    <div className="flex items-start gap-4 mb-4">
                      <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
                        plan.id === "blanco" ? "bg-gray-100 dark:bg-gray-700" :
                        plan.id === "reposado" ? "bg-red-100 dark:bg-red-900/30" :
                        plan.id === "anejo" ? "bg-gradient-to-br from-brand-red to-red-600" :
                        "bg-gradient-to-br from-gray-900 to-gray-700"
                      }`}>
                        <IconComponent className={`w-7 h-7 ${
                          plan.id === "blanco" ? "text-gray-600 dark:text-gray-400" :
                          plan.id === "reposado" ? "text-brand-red" :
                          "text-white"
                        }`} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-xl font-bold text-gray-900 dark:text-white">{plan.name}</h3>
                          <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 px-2 py-0.5 rounded-full">
                            {plan.xpMultiplier} XP
                          </span>
                        </div>
                        <p className="text-brand-red font-medium text-sm">{plan.subtitle}</p>
                        <p className="text-gray-500 dark:text-gray-400 text-xs mt-1">{plan.description}</p>
                      </div>
                    </div>

                    {/* Pricing */}
                    <div className="mb-5 pb-5 border-b border-gray-100 dark:border-gray-700">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-4xl font-bold text-gray-900 dark:text-white">{getPrice(plan)}</span>
                        {plan.period !== "forever" && (
                          <span className="text-gray-500 dark:text-gray-400">/{plan.period}</span>
                        )}
                        {plan.savings && billingCycle === "annual" && (
                          <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs px-2 py-1 rounded-full font-bold">
                            Save {plan.savings}%
                          </span>
                        )}
                      </div>
                      {monthlyEquiv && (
                        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                          Just {monthlyEquiv} billed annually
                        </p>
                      )}
                      {plan.totalValue && plan.id !== "blanco" && (
                        <p className="text-brand-red font-medium text-sm mt-2">
                          <Zap className="w-4 h-4 inline mr-1" />
                          {plan.totalValue}/year in value
                        </p>
                      )}
                    </div>

                    {/* Features */}
                    <ul className="space-y-3 mb-6">
                      {plan.features.map((feature, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                          <Check className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                            plan.id === "blanco" ? "text-gray-400" :
                            plan.id === "reposado" ? "text-green-500" :
                            "text-brand-red"
                          }`} />
                          <div className="flex-1">
                            <span className="text-gray-700 dark:text-gray-300 text-sm">{feature.text}</span>
                            {feature.value && (
                              <span className="text-xs text-gray-400 dark:text-gray-500 ml-2">({feature.value})</span>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>

                    {/* CTA Button */}
                    <motion.button 
                      className={`w-full py-4 rounded-xl font-bold text-base transition-all ${
                        plan.current
                          ? 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                          : plan.elite
                          ? 'bg-gradient-to-r from-gray-900 to-gray-700 hover:from-gray-800 hover:to-gray-600 text-white shadow-lg'
                          : plan.featured
                          ? 'bg-gradient-to-r from-brand-red to-red-600 hover:from-red-600 hover:to-red-700 text-white shadow-lg shadow-red-500/20'
                          : plan.popular
                          ? 'bg-brand-red hover:bg-red-600 text-white shadow-lg shadow-red-500/20'
                          : 'bg-gray-900 dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-100 text-white dark:text-gray-900'
                      }`}
                      disabled={plan.current}
                      whileTap={plan.current ? {} : { scale: 0.98 }}
                      onClick={() => !plan.current && hapticFeedback("medium")}
                    >
                      {plan.current ? 'Current Membership' : 
                       plan.elite ? `Claim Your Spot (${plan.spotsLeft} left)` :
                       plan.featured ? `Join ${plan.name} — Best Value` :
                       `Start ${plan.name} Journey`}
                    </motion.button>

                    {/* Urgency for limited plans */}
                    {isLimited && (
                      <div className="mt-3 flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <Clock className="w-3 h-3" />
                        <span>
                          {Math.round((plan.spotsLeft! / plan.totalSpots!) * 100)}% of spots remaining
                        </span>
                        <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden max-w-20">
                          <div 
                            className="h-full bg-brand-red rounded-full"
                            style={{ width: `${(plan.spotsLeft! / plan.totalSpots!) * 100}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Testimonials */}
        <section className="px-4 py-4">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 text-center">What Members Say</h3>
          <div className="space-y-3">
            {testimonials.map((testimonial, index) => (
              <motion.div 
                key={index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + index * 0.1 }}
                className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="text-2xl">{testimonial.avatar}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-gray-900 dark:text-white text-sm">{testimonial.name}</span>
                      <span className="text-xs bg-brand-red/10 text-brand-red px-2 py-0.5 rounded-full">{testimonial.tier}</span>
                    </div>
                    <p className="text-gray-600 dark:text-gray-400 text-sm italic">"{testimonial.quote}"</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
          
          {/* 5-star rating */}
          <div className="mt-4 text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star key={star} className="w-5 h-5 text-yellow-400 fill-current" />
              ))}
            </div>
            <p className="text-gray-500 dark:text-gray-400 text-sm">4.9/5 from 2,847 reviews</p>
          </div>
        </section>

        {/* Why Choose Us */}
        <section className="px-4 py-4">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 text-white">
            <h3 className="font-bold text-lg mb-4 text-center">Why Tequila High Club?</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-3xl font-bold text-brand-red">5,000+</div>
                <p className="text-gray-400 text-xs">Bottles in Database</p>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-brand-red">47</div>
                <p className="text-gray-400 text-xs">Expert Masterclasses</p>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-brand-red">20+</div>
                <p className="text-gray-400 text-xs">Brand Partners</p>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-brand-red">$500+</div>
                <p className="text-gray-400 text-xs">Avg Annual Savings</p>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="px-4 py-4">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Common Questions</h3>
          <div className="space-y-3">
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm">
              <h4 className="font-semibold text-gray-900 dark:text-white text-sm mb-1">Can I switch tiers anytime?</h4>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Yes! Upgrade or downgrade anytime. Changes take effect immediately.</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm">
              <h4 className="font-semibold text-gray-900 dark:text-white text-sm mb-1">What if I'm not satisfied?</h4>
              <p className="text-gray-600 dark:text-gray-400 text-sm">30-day money-back guarantee. Full refund, no questions asked.</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm">
              <h4 className="font-semibold text-gray-900 dark:text-white text-sm mb-1">Do partner discounts stack?</h4>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Yes! Pro and VIP members can combine brand discounts with sales.</p>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-r from-brand-red to-red-600 rounded-2xl p-6 text-white text-center">
            <Gift className="w-10 h-10 mx-auto mb-3" />
            <h3 className="text-xl font-bold mb-2">Start Your Free Trial</h3>
            <p className="text-white/90 text-sm mb-4">
              Try any paid tier free for 7 days. Cancel anytime.
            </p>
            <motion.button 
              className="bg-white text-brand-red font-bold px-8 py-3 rounded-xl hover:bg-gray-100 transition-colors w-full"
              whileTap={{ scale: 0.98 }}
              onClick={() => hapticFeedback("medium")}
            >
              Start 7-Day Free Trial
            </motion.button>
          </div>
        </section>

        {/* Footer */}
        <section className="px-4 py-4 pb-8">
          <div className="text-center">
            <p className="text-gray-500 dark:text-gray-400 text-xs mb-2">
              Cancel anytime • No hidden fees • Memberships auto-renew
            </p>
            <p className="text-gray-400 dark:text-gray-500 text-xs">
              Prices in USD. Subscriptions managed through your app store.
            </p>
            <button className="text-brand-red font-medium text-sm mt-3">
              View Terms & Conditions
            </button>
          </div>
        </section>
      </main>
    </MobileLayout>
  );
}
