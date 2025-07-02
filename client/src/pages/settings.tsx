import MobileLayout from "@/components/mobile-layout";
import { Bell, Shield, Globe, Moon, Smartphone, ChevronRight } from "lucide-react";

export default function Settings() {
  const settingsSections = [
    {
      title: "Notifications",
      icon: Bell,
      items: [
        { name: "Price Alerts", description: "Get notified when wishlist items go on sale", enabled: true },
        { name: "New Masterclasses", description: "Alerts for new educational content", enabled: true },
        { name: "Community Updates", description: "Updates from people you follow", enabled: false }
      ]
    },
    {
      title: "Privacy & Security",
      icon: Shield,
      items: [
        { name: "Profile Visibility", description: "Who can see your profile", value: "Public" },
        { name: "Data Sharing", description: "Share anonymous usage data", enabled: false },
        { name: "Two-Factor Authentication", description: "Add extra security to your account", enabled: false }
      ]
    },
    {
      title: "Preferences",
      icon: Globe,
      items: [
        { name: "Language", description: "App display language", value: "English" },
        { name: "Currency", description: "Price display currency", value: "USD" },
        { name: "Measurement Units", description: "Imperial or Metric", value: "Imperial" }
      ]
    },
    {
      title: "App Settings",
      icon: Smartphone,
      items: [
        { name: "Dark Mode", description: "Use dark theme", enabled: false },
        { name: "Offline Mode", description: "Download content for offline viewing", enabled: true },
        { name: "Auto-Play Videos", description: "Automatically play masterclass previews", enabled: true }
      ]
    }
  ];

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50">
        {/* Header */}
        <section className="bg-white px-4 py-6 border-b border-gray-100">
          <h1 className="text-xl font-bold text-gray-900">Settings</h1>
        </section>

        {/* Settings Sections */}
        <div className="px-4 py-4 space-y-6">
          {settingsSections.map((section) => (
            <div key={section.title} className="bg-white rounded-xl shadow-sm">
              <div className="px-4 py-3 border-b border-gray-100">
                <div className="flex items-center space-x-3">
                  <section.icon className="w-5 h-5 brand-red" />
                  <h2 className="font-semibold text-gray-900">{section.title}</h2>
                </div>
              </div>
              
              <div className="divide-y divide-gray-100">
                {section.items.map((item, index) => (
                  <div key={index} className="px-4 py-4 flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900">{item.name}</h3>
                      <p className="text-gray-600 text-sm mt-1">{item.description}</p>
                    </div>
                    
                    <div className="flex items-center space-x-3">
                      {typeof item.enabled === 'boolean' ? (
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            className="sr-only peer"
                            defaultChecked={item.enabled}
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-red"></div>
                        </label>
                      ) : (
                        <div className="flex items-center space-x-2">
                          <span className="text-gray-500 text-sm">{item.value}</span>
                          <ChevronRight className="w-4 h-4 text-gray-400" />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Account Actions */}
        <section className="px-4 py-4">
          <div className="bg-white rounded-xl shadow-sm">
            <button className="w-full px-4 py-4 text-left flex items-center justify-between border-b border-gray-100">
              <span className="font-medium text-gray-900">Export My Data</span>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>
            <button className="w-full px-4 py-4 text-left flex items-center justify-between border-b border-gray-100">
              <span className="font-medium text-gray-900">Delete Account</span>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>
            <button className="w-full px-4 py-4 text-left">
              <span className="font-medium text-red-600">Sign Out</span>
            </button>
          </div>
        </section>

        {/* App Info */}
        <section className="px-4 py-4">
          <div className="text-center text-gray-500 text-sm space-y-1">
            <p>Tequila High Club</p>
            <p>Version 1.0.0</p>
            <p>© 2025 Tequila High Club. All rights reserved.</p>
          </div>
        </section>
      </main>
    </MobileLayout>
  );
}