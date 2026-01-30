import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Shield, MessageSquare, Scale, Heart, AlertTriangle, Check, X, ChevronDown, ChevronUp } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";

interface Guidelines {
  version: string;
  lastUpdated: string;
  philosophy: string;
  principles: Array<{ title: string; description: string; icon: string }>;
  prohibited: Array<{ category: string; items: string[] }>;
  allowed: string[];
  enforcement: {
    strikes: Array<{ level: number; consequence: string }>;
    exceptions: string;
    appeals: string;
    expiration: string;
  };
  reporting: {
    howTo: string;
    timeline: string;
    anonymous: string;
    falseReports: string;
  };
}

export default function CommunityGuidelines() {
  const [expandedSection, setExpandedSection] = useState<string | null>("principles");
  
  const { data: guidelines, isLoading } = useQuery<Guidelines>({
    queryKey: ["/api/moderation/guidelines"],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-pulse text-gray-500">Loading guidelines...</div>
      </div>
    );
  }

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/club">
            <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
              <ArrowLeft className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            </button>
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">Community Guidelines</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Updated {guidelines?.lastUpdated}
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <section className="bg-[#e05841]/5 dark:bg-[#e05841]/10 rounded-xl p-6 border border-[#e05841]/20">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-[#e05841] flex items-center justify-center flex-shrink-0">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Our Philosophy</h2>
              <p className="text-gray-700 dark:text-gray-300">
                {guidelines?.philosophy}
              </p>
            </div>
          </div>
        </section>

        <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <button
            onClick={() => toggleSection("principles")}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50"
          >
            <div className="flex items-center gap-3">
              <MessageSquare className="w-5 h-5 text-[#e05841]" />
              <span className="font-semibold text-gray-900 dark:text-white">Core Principles</span>
            </div>
            {expandedSection === "principles" ? (
              <ChevronUp className="w-5 h-5 text-gray-500" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-500" />
            )}
          </button>
          
          {expandedSection === "principles" && guidelines?.principles && (
            <div className="px-6 pb-6 space-y-4">
              {guidelines.principles.map((principle, index) => (
                <div key={index} className="flex items-start gap-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                  <span className="text-2xl">{principle.icon}</span>
                  <div>
                    <h3 className="font-medium text-gray-900 dark:text-white">{principle.title}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{principle.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <button
            onClick={() => toggleSection("prohibited")}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50"
          >
            <div className="flex items-center gap-3">
              <X className="w-5 h-5 text-red-500" />
              <span className="font-semibold text-gray-900 dark:text-white">What's Not Allowed</span>
            </div>
            {expandedSection === "prohibited" ? (
              <ChevronUp className="w-5 h-5 text-gray-500" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-500" />
            )}
          </button>
          
          {expandedSection === "prohibited" && guidelines?.prohibited && (
            <div className="px-6 pb-6 space-y-6">
              {guidelines.prohibited.map((category, index) => (
                <div key={index}>
                  <h3 className={`font-medium mb-3 ${
                    category.category.includes("Zero Tolerance") 
                      ? "text-red-600 dark:text-red-400" 
                      : category.category.includes("Warning")
                        ? "text-orange-600 dark:text-orange-400"
                        : "text-yellow-600 dark:text-yellow-400"
                  }`}>
                    {category.category}
                  </h3>
                  <ul className="space-y-2">
                    {category.items.map((item, itemIndex) => (
                      <li key={itemIndex} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                        <span className="text-red-500 mt-0.5">•</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <button
            onClick={() => toggleSection("allowed")}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50"
          >
            <div className="flex items-center gap-3">
              <Check className="w-5 h-5 text-green-500" />
              <span className="font-semibold text-gray-900 dark:text-white">What IS Allowed</span>
            </div>
            {expandedSection === "allowed" ? (
              <ChevronUp className="w-5 h-5 text-gray-500" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-500" />
            )}
          </button>
          
          {expandedSection === "allowed" && guidelines?.allowed && (
            <div className="px-6 pb-6">
              <ul className="space-y-2">
                {guidelines.allowed.map((item, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <button
            onClick={() => toggleSection("enforcement")}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50"
          >
            <div className="flex items-center gap-3">
              <Scale className="w-5 h-5 text-[#e05841]" />
              <span className="font-semibold text-gray-900 dark:text-white">How We Enforce These Rules</span>
            </div>
            {expandedSection === "enforcement" ? (
              <ChevronUp className="w-5 h-5 text-gray-500" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-500" />
            )}
          </button>
          
          {expandedSection === "enforcement" && guidelines?.enforcement && (
            <div className="px-6 pb-6 space-y-6">
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white mb-3">Strike System</h3>
                <div className="space-y-2">
                  {guidelines.enforcement.strikes.map((strike) => (
                    <div 
                      key={strike.level} 
                      className={`flex items-center gap-4 p-3 rounded-lg ${
                        strike.level === 4 
                          ? "bg-red-50 dark:bg-red-900/20" 
                          : "bg-gray-50 dark:bg-gray-700/50"
                      }`}
                    >
                      <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                        strike.level === 4 
                          ? "bg-red-500 text-white" 
                          : "bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300"
                      }`}>
                        {strike.level}
                      </span>
                      <span className={`${strike.level === 4 ? "text-red-700 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}>
                        {strike.consequence}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                  <span>{guidelines.enforcement.exceptions}</span>
                </div>
                <div className="flex items-start gap-2">
                  <Scale className="w-4 h-4 text-[#e05841] mt-0.5 flex-shrink-0" />
                  <span>{guidelines.enforcement.appeals}</span>
                </div>
                <div className="flex items-start gap-2">
                  <Heart className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>{guidelines.enforcement.expiration}</span>
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <button
            onClick={() => toggleSection("reporting")}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50"
          >
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-orange-500" />
              <span className="font-semibold text-gray-900 dark:text-white">How to Report</span>
            </div>
            {expandedSection === "reporting" ? (
              <ChevronUp className="w-5 h-5 text-gray-500" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-500" />
            )}
          </button>
          
          {expandedSection === "reporting" && guidelines?.reporting && (
            <div className="px-6 pb-6 space-y-4">
              <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <h4 className="font-medium text-gray-900 dark:text-white mb-1">How to Report</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">{guidelines.reporting.howTo}</p>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <h4 className="font-medium text-gray-900 dark:text-white mb-1">Review Timeline</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">{guidelines.reporting.timeline}</p>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <h4 className="font-medium text-gray-900 dark:text-white mb-1">Your Privacy</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">{guidelines.reporting.anonymous}</p>
              </div>
              <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
                <h4 className="font-medium text-orange-800 dark:text-orange-300 mb-1">False Reports</h4>
                <p className="text-sm text-orange-700 dark:text-orange-400">{guidelines.reporting.falseReports}</p>
              </div>
            </div>
          )}
        </section>

        <div className="text-center text-sm text-gray-500 dark:text-gray-400 py-4">
          <p>Have questions about these guidelines?</p>
          <a href="mailto:support@tequilahighclub.com" className="text-[#e05841] hover:underline">
            Contact Support
          </a>
        </div>
      </main>
    </div>
  );
}
