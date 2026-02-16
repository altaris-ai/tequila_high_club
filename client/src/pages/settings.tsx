import MobileLayout from "@/components/mobile-layout";
import { Bell, Shield, Globe, Moon, Sun, Smartphone, ChevronRight, Monitor, Loader2 } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { hapticFeedback } from "@/lib/haptics";
import { motion } from "framer-motion";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAppUser } from "@/hooks/use-app-user";
import type { UserAppSetting } from "@shared/schema";

type SettingsKey = keyof Omit<UserAppSetting, 'id' | 'userId' | 'updatedAt'>;

export default function Settings() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const { toast } = useToast();
  const { userId } = useAppUser();

  const { data: settings, isLoading } = useQuery<UserAppSetting>({
    queryKey: ["/api/user-settings"],
    enabled: !!userId,
  });

  const updateMutation = useMutation({
    mutationFn: async (updates: Partial<UserAppSetting>) => {
      return apiRequest('PATCH', '/api/user-settings', updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user-settings"] });
    },
    onError: () => {
      toast({ title: "Failed to save setting", variant: "destructive" });
    },
  });

  const toggleSetting = (key: SettingsKey) => {
    if (!settings) return;
    hapticFeedback('light');
    const current = settings[key] as boolean;
    updateMutation.mutate({ [key]: !current });
  };

  const defaults: UserAppSetting = {
    id: 0,
    userId: 0,
    priceAlerts: true,
    newMasterclasses: true,
    clubUpdates: false,
    profileVisibility: "public",
    dataSharing: false,
    twoFactorAuth: false,
    language: "English",
    currency: "USD",
    measurementUnits: "Imperial",
    offlineMode: true,
    autoPlayVideos: true,
    reduceMotion: false,
    updatedAt: null,
  };

  const s = settings || defaults;

  const settingsSections = [
    {
      title: "Notifications",
      icon: Bell,
      items: [
        { name: "Price Alerts", description: "Get notified when wishlist items go on sale", key: "priceAlerts" as SettingsKey, enabled: s.priceAlerts },
        { name: "New Masterclasses", description: "Alerts for new educational content", key: "newMasterclasses" as SettingsKey, enabled: s.newMasterclasses },
        { name: "Club Updates", description: "Updates from people you follow", key: "clubUpdates" as SettingsKey, enabled: s.clubUpdates }
      ]
    },
    {
      title: "Privacy & Security",
      icon: Shield,
      items: [
        { name: "Profile Visibility", description: "Who can see your profile", value: s.profileVisibility === "public" ? "Public" : "Private" },
        { name: "Data Sharing", description: "Share anonymous usage data", key: "dataSharing" as SettingsKey, enabled: s.dataSharing },
        { name: "Two-Factor Authentication", description: "Add extra security to your account", key: "twoFactorAuth" as SettingsKey, enabled: s.twoFactorAuth }
      ]
    },
    {
      title: "Preferences",
      icon: Globe,
      items: [
        { name: "Language", description: "App display language", value: s.language },
        { name: "Currency", description: "Price display currency", value: s.currency },
        { name: "Measurement Units", description: "Imperial or Metric", value: s.measurementUnits }
      ]
    }
  ];

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50 dark:bg-gray-900 min-h-screen">
        <section className="bg-white dark:bg-gray-800 px-4 py-6 border-b border-gray-100 dark:border-gray-700">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Settings</h1>
        </section>

        {isLoading && userId ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
          </div>
        ) : (
          <div className="px-4 py-4 space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm">
              <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                <div className="flex items-center space-x-3">
                  {resolvedTheme === 'dark' ? (
                    <Moon className="w-5 h-5 text-blue-400" />
                  ) : (
                    <Sun className="w-5 h-5 text-amber-500" />
                  )}
                  <h2 className="font-semibold text-gray-900 dark:text-white">Appearance</h2>
                </div>
              </div>
              
              <div className="p-4">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Choose your preferred theme</p>
                <div className="flex space-x-2">
                  {(['light', 'dark', 'system'] as const).map((t) => (
                    <motion.button
                      key={t}
                      onClick={() => {
                        hapticFeedback('light');
                        setTheme(t);
                      }}
                      className={`flex-1 flex flex-col items-center justify-center py-4 rounded-xl border-2 transition-all ${
                        theme === t
                          ? 'border-brand-red bg-brand-red/10 dark:bg-brand-red/20'
                          : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                      }`}
                      whileTap={{ scale: 0.95 }}
                    >
                      {t === 'light' && <Sun className={`w-6 h-6 mb-2 ${theme === t ? 'text-amber-500' : 'text-gray-400 dark:text-gray-500'}`} />}
                      {t === 'dark' && <Moon className={`w-6 h-6 mb-2 ${theme === t ? 'text-blue-400' : 'text-gray-400 dark:text-gray-500'}`} />}
                      {t === 'system' && <Monitor className={`w-6 h-6 mb-2 ${theme === t ? 'text-brand-red' : 'text-gray-400 dark:text-gray-500'}`} />}
                      <span className={`text-sm font-medium capitalize ${
                        theme === t ? 'text-brand-red' : 'text-gray-600 dark:text-gray-400'
                      }`}>
                        {t}
                      </span>
                    </motion.button>
                  ))}
                </div>
              </div>
            </div>

            {settingsSections.map((section) => (
              <div key={section.title} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm">
                <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                  <div className="flex items-center space-x-3">
                    <section.icon className="w-5 h-5 brand-red" />
                    <h2 className="font-semibold text-gray-900 dark:text-white">{section.title}</h2>
                  </div>
                </div>
                
                <div className="divide-y divide-gray-100 dark:divide-gray-700">
                  {section.items.map((item, index) => (
                    <div key={index} className="px-4 py-4 flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900 dark:text-white">{item.name}</h3>
                        <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">{item.description}</p>
                      </div>
                      
                      <div className="flex items-center space-x-3">
                        {'key' in item && typeof item.enabled === 'boolean' ? (
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              className="sr-only peer"
                              checked={item.enabled ?? false}
                              onChange={() => toggleSetting(item.key!)}
                            />
                            <div className="w-11 h-6 bg-gray-200 dark:bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-red"></div>
                          </label>
                        ) : (
                          <div className="flex items-center space-x-2">
                            <span className="text-gray-500 dark:text-gray-400 text-sm">{item.value}</span>
                            <ChevronRight className="w-4 h-4 text-gray-400" />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm">
              <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                <div className="flex items-center space-x-3">
                  <Smartphone className="w-5 h-5 brand-red" />
                  <h2 className="font-semibold text-gray-900 dark:text-white">App Settings</h2>
                </div>
              </div>
              <div className="divide-y divide-gray-100 dark:divide-gray-700">
                <div className="px-4 py-4 flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900 dark:text-white">Offline Mode</h3>
                    <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">Download content for offline viewing</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={s.offlineMode ?? true}
                      onChange={() => toggleSetting('offlineMode')}
                    />
                    <div className="w-11 h-6 bg-gray-200 dark:bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-red"></div>
                  </label>
                </div>
                <div className="px-4 py-4 flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900 dark:text-white">Auto-Play Videos</h3>
                    <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">Automatically play masterclass previews</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={s.autoPlayVideos ?? true}
                      onChange={() => toggleSetting('autoPlayVideos')}
                    />
                    <div className="w-11 h-6 bg-gray-200 dark:bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-red"></div>
                  </label>
                </div>
                <div className="px-4 py-4 flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900 dark:text-white">Reduce Motion</h3>
                    <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">Minimize animations for accessibility</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={s.reduceMotion ?? false}
                      onChange={() => toggleSetting('reduceMotion')}
                    />
                    <div className="w-11 h-6 bg-gray-200 dark:bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-red"></div>
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        <section className="px-4 py-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm">
            <button className="w-full px-4 py-4 text-left flex items-center justify-between border-b border-gray-100 dark:border-gray-700">
              <span className="font-medium text-gray-900 dark:text-white">Export My Data</span>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>
            <button className="w-full px-4 py-4 text-left flex items-center justify-between border-b border-gray-100 dark:border-gray-700">
              <span className="font-medium text-gray-900 dark:text-white">Delete Account</span>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>
            <button className="w-full px-4 py-4 text-left">
              <span className="font-medium text-red-600">Sign Out</span>
            </button>
          </div>
        </section>

        <section className="px-4 py-4">
          <div className="text-center text-gray-500 dark:text-gray-400 text-sm space-y-1">
            <p>Tequila High Club</p>
            <p>Version 1.0.0</p>
            <p>© 2025 Tequila High Club. All rights reserved.</p>
          </div>
        </section>
      </main>
    </MobileLayout>
  );
}
