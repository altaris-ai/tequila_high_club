import MobileLayout from "@/components/mobile-layout";
import { HelpCircle, Mail, MessageCircle, Book, ChevronRight } from "lucide-react";

export default function Help() {
  const faqItems = [
    {
      question: "How do I scan a tequila bottle?",
      answer: "Use the Scan feature to take a photo of your bottle's label. Make sure the label is clearly visible and well-lit for best results."
    },
    {
      question: "What's included in Premium?",
      answer: "Premium includes unlimited scanning, full database access, all masterclasses, price alerts, and advanced collection features."
    },
    {
      question: "Can I export my collection data?",
      answer: "Yes! Go to Settings > Export My Data to download your complete collection and review history."
    },
    {
      question: "How accurate are the ratings?",
      answer: "Our ratings combine expert reviews, community feedback, and verified purchase data for the most comprehensive scores."
    }
  ];

  const helpCategories = [
    {
      title: "Getting Started",
      icon: Book,
      description: "Learn the basics of using Tequila High Club"
    },
    {
      title: "Scanning & Recognition",
      icon: HelpCircle,
      description: "How to scan bottles and troubleshoot issues"
    },
    {
      title: "Masterclasses",
      icon: Book,
      description: "Access and manage your learning content"
    },
    {
      title: "Account & Billing",
      icon: HelpCircle,
      description: "Manage subscriptions and account settings"
    }
  ];

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50">
        {/* Header */}
        <section className="bg-white px-4 py-6 border-b border-gray-100">
          <div className="text-center">
            <HelpCircle className="w-12 h-12 brand-red mx-auto mb-3" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Help & Support</h1>
            <p className="text-gray-600">We're here to help you get the most out of Tequila High Club</p>
          </div>
        </section>

        {/* Quick Actions */}
        <section className="px-4 py-4">
          <div className="bg-white rounded-xl shadow-sm">
            <button className="w-full px-4 py-4 text-left flex items-center space-x-4 border-b border-gray-100">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <MessageCircle className="w-5 h-5 text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900">Live Chat</h3>
                <p className="text-gray-600 text-sm">Get instant help from our team</p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>
            
            <button className="w-full px-4 py-4 text-left flex items-center space-x-4">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                <Mail className="w-5 h-5 text-green-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900">Email Support</h3>
                <p className="text-gray-600 text-sm">Send us a detailed message</p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>
          </div>
        </section>

        {/* Help Categories */}
        <section className="px-4 py-4">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Browse Help Topics</h2>
          
          <div className="space-y-3">
            {helpCategories.map((category, index) => (
              <button
                key={index}
                className="w-full bg-white rounded-xl p-4 shadow-sm text-left flex items-center space-x-4"
              >
                <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                  <category.icon className="w-5 h-5 brand-red" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{category.title}</h3>
                  <p className="text-gray-600 text-sm">{category.description}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </button>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="px-4 py-4">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Frequently Asked Questions</h2>
          
          <div className="space-y-3">
            {faqItems.map((item, index) => (
              <div key={index} className="bg-white rounded-xl p-4 shadow-sm">
                <h3 className="font-semibold text-gray-900 mb-2">{item.question}</h3>
                <p className="text-gray-600 text-sm">{item.answer}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Contact Info */}
        <section className="px-4 py-4">
          <div className="bg-white rounded-xl p-6 text-center">
            <h3 className="font-bold text-gray-900 mb-2">Still Need Help?</h3>
            <p className="text-gray-600 text-sm mb-4">
              Our support team is available 24/7 to assist you
            </p>
            
            <div className="space-y-2 text-sm text-gray-600">
              <p>📧 support@tequilahighclub.com</p>
              <p>📱 1-800-TEQUILA</p>
              <p>🕒 Available 24/7</p>
            </div>
            
            <button className="mt-4 bg-brand-red text-white px-6 py-3 rounded-full font-semibold">
              Contact Support
            </button>
          </div>
        </section>

        {/* App Version */}
        <section className="px-4 py-4">
          <div className="text-center text-gray-500 text-sm">
            <p>App Version 1.0.0</p>
            <p>Last Updated: January 1, 2025</p>
          </div>
        </section>
      </main>
    </MobileLayout>
  );
}