import MobileLayout from "@/components/mobile-layout";
import { Crown, Check, Star } from "lucide-react";

export default function Subscription() {
  const plans = [
    {
      name: "Free",
      price: "$0",
      period: "forever",
      current: true,
      features: [
        "Basic tequila database access",
        "Scan up to 5 bottles/month",
        "Limited masterclass content",
        "Community access"
      ],
      color: "gray"
    },
    {
      name: "Premium",
      price: "$9.99",
      period: "month",
      popular: true,
      features: [
        "Full tequila database",
        "Unlimited bottle scanning",
        "All premium masterclasses",
        "Price alerts & notifications",
        "Personal collection tracking",
        "Wishlist management"
      ],
      color: "orange"
    },
    {
      name: "Pro",
      price: "$19.99",
      period: "month",
      features: [
        "Everything in Premium",
        "Exclusive pro masterclasses",
        "Expert 1-on-1 consultations",
        "Early access to new features",
        "VIP community access",
        "Detailed analytics"
      ],
      color: "purple"
    }
  ];

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50">
        {/* Header */}
        <section className="bg-white px-4 py-6 border-b border-gray-100">
          <div className="text-center">
            <Crown className="w-12 h-12 brand-red mx-auto mb-3" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Choose Your Plan</h1>
            <p className="text-gray-600">Unlock the full Tequila High Club experience</p>
          </div>
        </section>

        {/* Current Plan Status */}
        <section className="px-4 py-4">
          <div className="bg-white rounded-xl p-4 border-l-4 border-brand-red">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">Current Plan</h3>
                <p className="text-gray-600 text-sm">Free Tier</p>
              </div>
              <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm font-medium">
                Active
              </span>
            </div>
          </div>
        </section>

        {/* Plans */}
        <section className="px-4 pb-4">
          <div className="space-y-4">
            {plans.map((plan) => (
              <div 
                key={plan.name}
                className={`bg-white rounded-xl p-6 shadow-sm relative ${
                  plan.popular ? 'ring-2 ring-brand-red' : ''
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <span className="bg-brand-red text-white px-4 py-1 rounded-full text-sm font-semibold flex items-center space-x-1">
                      <Star className="w-3 h-3 fill-current" />
                      <span>Most Popular</span>
                    </span>
                  </div>
                )}

                <div className="text-center mb-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                  <div className="flex items-baseline justify-center space-x-1">
                    <span className="text-3xl font-bold text-gray-900">{plan.price}</span>
                    <span className="text-gray-600">/{plan.period}</span>
                  </div>
                </div>

                <ul className="space-y-3 mb-6">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700 text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>

                <button 
                  className={`w-full py-3 rounded-xl font-semibold transition-colors ${
                    plan.current
                      ? 'bg-gray-100 text-gray-500 cursor-not-allowed'
                      : plan.popular
                      ? 'bg-brand-red hover:bg-brand-red-dark text-white'
                      : 'bg-gray-900 hover:bg-gray-800 text-white'
                  }`}
                  disabled={plan.current}
                >
                  {plan.current ? 'Current Plan' : `Upgrade to ${plan.name}`}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Features Comparison */}
        <section className="px-4 py-4">
          <div className="bg-white rounded-xl p-6">
            <h3 className="font-bold text-gray-900 mb-4">Why Upgrade?</h3>
            
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <Crown className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">Expert Knowledge</h4>
                  <p className="text-gray-600 text-sm">Learn from master distillers and sommeliers</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                  <Star className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">Premium Content</h4>
                  <p className="text-gray-600 text-sm">Access exclusive reviews and tasting guides</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                  <Check className="w-4 h-4 text-purple-600" />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">Smart Tracking</h4>
                  <p className="text-gray-600 text-sm">Organize your collection with advanced features</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <section className="px-4 py-4">
          <div className="text-center">
            <p className="text-gray-500 text-sm mb-2">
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