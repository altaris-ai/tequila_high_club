import MobileLayout from "@/components/mobile-layout";
import { Crown, Check, Star, Sparkles, Calendar, Zap, Wine, Gem } from "lucide-react";
import { useState } from "react";
import { motion } from "framer-motion";
import { hapticFeedback } from "@/lib/haptics";

type BillingCycle = "monthly" | "annual";

export default function Subscription() {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("annual");

  const plans = [
    {
      name: "Enthusiast",
      tagline: "For curious explorers",
      price: {
        monthly: "$0",
        annual: "$0"
      },
      period: "forever",
      current: true,
      features: [
        "Full tequila database",
        "Scan up to 10 bottles/month",
        "Club access",
        "Basic collection tracking",
        "Community ratings & reviews"
      ],
      color: "gray",
      icon: Star
    },
    {
      name: "Premium",
      tagline: "For dedicated enthusiasts",
      price: {
        monthly: "$9.99",
        annual: "$99"
      },
      period: billingCycle === "monthly" ? "month" : "year",
      popular: true,
      features: [
        "Everything in Enthusiast",
        "Unlimited AI bottle scanning",
        "All premium masterclasses",
        "Price alerts & notifications",
        "Advanced collection analytics",
        "Personalized recommendations",
        "Scan history & insights"
      ],
      color: "red",
      icon: Crown
    },
    {
      name: "Aficionado",
      tagline: "For passionate collectors",
      price: {
        monthly: "$29",
        annual: "$290"
      },
      period: billingCycle === "monthly" ? "month" : "year",
      features: [
        "Everything in Premium",
        "Priority customer support",
        "Monthly virtual tastings",
        "Exclusive member discounts (avg. $50/month savings)",
        "Early access to new releases",
        "Quarterly rare bottle raffles",
        "Aficionado badge & recognition"
      ],
      color: "amber",
      icon: Wine
    },
    {
      name: "Collector",
      tagline: "For elite connoisseurs",
      price: {
        monthly: "$99",
        annual: "$999"
      },
      period: billingCycle === "monthly" ? "month" : "year",
      savingsHighlight: "Members save avg. $500+/year on bottles",
      features: [
        "Everything in Aficionado",
        "First access to limited releases before public",
        "Exclusive brand partnerships (save $200+ on bottles)",
        "VIP distillery tours & private tastings",
        "1-on-1 expert consultations (4x/year)",
        "Private collector community & networking",
        "Collector concierge service"
      ],
      color: "purple",
      icon: Gem
    }
  ];

  const getPrice = (plan: typeof plans[0]) => {
    return plan.price[billingCycle];
  };

  const getAnnualSavings = (plan: typeof plans[0]) => {
    if (plan.price.monthly === "$0") return null;
    const monthly = parseFloat(plan.price.monthly.replace("$", ""));
    const annual = parseFloat(plan.price.annual.replace("$", ""));
    const savings = Math.round(((monthly * 12 - annual) / (monthly * 12)) * 100);
    return savings > 0 ? savings : null;
  };

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50 dark:bg-gray-900 min-h-screen">
        {/* Header - Refined & Minimal */}
        <section className="bg-white dark:bg-gray-900 px-4 pt-6 pb-4">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-red to-red-600 mb-4 shadow-lg shadow-red-500/20">
              <Crown className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Choose Your Plan</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm">Unlock premium features and exclusive perks</p>
          </div>

          {/* Billing Toggle - Refined */}
          <div className="mt-5 flex items-center justify-center">
            <div className="bg-gray-100 dark:bg-gray-800 rounded-xl p-1 flex shadow-inner">
              <motion.button
                onClick={() => {
                  setBillingCycle("monthly");
                  hapticFeedback("light");
                }}
                className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  billingCycle === "monthly"
                    ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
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
                    ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                }`}
                whileTap={{ scale: 0.98 }}
              >
                Annual
                <span className="bg-green-500 text-white text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wide">
                  -17%
                </span>
              </motion.button>
            </div>
          </div>
        </section>

        {/* Current Plan Status */}
        <section className="px-4 py-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border-l-4 border-brand-red shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Current Plan</h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm">Enthusiast (Free)</p>
              </div>
              <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-3 py-1 rounded-full text-sm font-medium">
                Active
              </span>
            </div>
          </div>
        </section>

        {/* Plans */}
        <section className="px-4 pb-4">
          <div className="space-y-4">
            {plans.map((plan) => {
              const IconComponent = plan.icon;
              const savings = billingCycle === "annual" ? getAnnualSavings(plan) : null;
              
              return (
                <motion.div 
                  key={plan.name}
                  className={`bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm relative ${
                    plan.popular ? 'ring-2 ring-brand-red' : ''
                  }`}
                  whileTap={{ scale: 0.99 }}
                >
                  {plan.popular && (
                    <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                      <span className="bg-brand-red text-white px-4 py-1 rounded-full text-sm font-semibold flex items-center space-x-1">
                        <Star className="w-3 h-3 fill-current" />
                        <span>Most Popular</span>
                      </span>
                    </div>
                  )}

                  <div className="flex items-start gap-4 mb-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      plan.name === "Enthusiast" ? "bg-gray-100 dark:bg-gray-700" :
                      plan.name === "Premium" ? "bg-red-100 dark:bg-red-900/30" :
                      plan.name === "Aficionado" ? "bg-amber-100 dark:bg-amber-900/30" :
                      "bg-purple-100 dark:bg-purple-900/30"
                    }`}>
                      <IconComponent className={`w-6 h-6 ${
                        plan.name === "Enthusiast" ? "text-gray-600 dark:text-gray-400" :
                        plan.name === "Premium" ? "text-brand-red" :
                        plan.name === "Aficionado" ? "text-amber-600 dark:text-amber-400" :
                        "text-purple-600 dark:text-purple-400"
                      }`} />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white">{plan.name}</h3>
                      <p className="text-gray-500 dark:text-gray-400 text-sm">{plan.tagline}</p>
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="flex items-baseline gap-1 flex-wrap">
                      <span className="text-3xl font-bold text-gray-900 dark:text-white">{getPrice(plan)}</span>
                      {plan.period !== "forever" && (
                        <span className="text-gray-500 dark:text-gray-400">/{plan.period}</span>
                      )}
                      {savings && (
                        <span className="ml-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs px-2 py-0.5 rounded-full font-bold">
                          Save {savings}%
                        </span>
                      )}
                    </div>
                    {billingCycle === "annual" && plan.price.monthly !== "$0" && (
                      <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                        Billed annually
                      </p>
                    )}
                    {'savingsHighlight' in plan && plan.savingsHighlight && (
                      <p className="text-green-600 dark:text-green-400 text-sm font-medium mt-2 flex items-center gap-1">
                        <Sparkles className="w-4 h-4" />
                        {plan.savingsHighlight}
                      </p>
                    )}
                  </div>

                  <ul className="space-y-2.5 mb-6">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-start space-x-3">
                        <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        <span className="text-gray-700 dark:text-gray-300 text-sm">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <motion.button 
                    className={`w-full py-3.5 rounded-xl font-semibold transition-colors ${
                      plan.current
                        ? 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                        : plan.popular
                        ? 'bg-brand-red hover:bg-brand-red-dark text-white shadow-lg shadow-red-500/20'
                        : 'bg-gray-900 dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-100 text-white dark:text-gray-900'
                    }`}
                    disabled={plan.current}
                    whileTap={plan.current ? {} : { scale: 0.98 }}
                    onClick={() => !plan.current && hapticFeedback("medium")}
                  >
                    {plan.current ? 'Current Plan' : `Upgrade to ${plan.name}`}
                  </motion.button>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Why Upgrade */}
        <section className="px-4 py-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
            <h3 className="font-bold text-gray-900 dark:text-white mb-4">Why Upgrade?</h3>
            
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                  <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">AI-Powered Scanning</h4>
                  <p className="text-gray-600 dark:text-gray-400 text-sm">Instantly identify any tequila with our smart camera</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                  <Crown className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">Expert Masterclasses</h4>
                  <p className="text-gray-600 dark:text-gray-400 text-sm">Learn from master distillers and sommeliers</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                  <Star className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">Exclusive Access</h4>
                  <p className="text-gray-600 dark:text-gray-400 text-sm">Get VIP invites and deals on rare bottles</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <section className="px-4 py-4">
          <div className="text-center">
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-2">
              Cancel anytime • 7-day free trial • No hidden fees
            </p>
            <button className="text-brand-red font-medium text-sm">
              View Terms & Conditions
            </button>
          </div>
        </section>
      </main>
    </MobileLayout>
  );
}
