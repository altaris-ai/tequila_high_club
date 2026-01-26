import { Link, useLocation } from "wouter";
import { Download, Menu, X } from "lucide-react";
import { SiApple, SiGoogleplay } from "react-icons/si";
import { useState } from "react";

interface DesktopLayoutProps {
  children: React.ReactNode;
}

export default function DesktopLayout({ children }: DesktopLayoutProps) {
  const [location] = useLocation();
  const [showAppDropdown, setShowAppDropdown] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const navItems = [
    { href: "/", label: "Home" },
    { href: "/discover", label: "Discover Agave Products" },
    { href: "/club-news", label: "Club News" },
    { href: "/about", label: "About Us" },
    { href: "/contact", label: "Contact" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-[#e05841] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-3 md:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 relative">
            <div className="flex items-center gap-4 md:gap-8">
              <button 
                onClick={() => setShowMobileMenu(!showMobileMenu)}
                className="md:hidden p-2 -ml-2 text-white hover:bg-white/10 rounded-lg"
                aria-label="Toggle menu"
              >
                {showMobileMenu ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
              
              <Link href="/" className="hidden md:block">
                <img 
                  src="/attached_assets/Crop THC_1751565329757.png" 
                  alt="Tequila High Club" 
                  className="h-10 w-auto cursor-pointer"
                />
              </Link>
              
              <nav className="hidden md:flex items-center gap-1">
                {navItems.map(({ href, label }) => {
                  const isActive = location === href;
                  return (
                    <Link key={href} href={href}>
                      <button
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "text-white/90 hover:bg-white/10 hover:text-white"
                        }`}
                        data-testid={`nav-${label.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        {label}
                      </button>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <Link href="/" className="md:hidden absolute left-1/2 -translate-x-1/2">
              <img 
                src="/attached_assets/Crop THC_1751565329757.png" 
                alt="Tequila High Club" 
                className="h-10 w-auto cursor-pointer"
              />
            </Link>

            <div className="flex items-center gap-2 md:gap-4">
              <div className="relative">
                <button
                  onClick={() => setShowAppDropdown(!showAppDropdown)}
                  onBlur={() => setTimeout(() => setShowAppDropdown(false), 200)}
                  className="flex items-center gap-1.5 md:gap-2 bg-white hover:bg-gray-100 text-brand-red px-3 md:px-5 py-2 md:py-2.5 rounded-lg font-semibold text-sm md:text-base transition-colors"
                  data-testid="button-get-app"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden sm:inline">Get the App</span>
                  <span className="sm:hidden">App</span>
                </button>
                
                {showAppDropdown && (
                  <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
                    <div className="p-4 bg-gradient-to-br from-brand-red to-orange-500 text-white">
                      <h4 className="font-bold text-lg">Tequila High Club</h4>
                      <p className="text-white/90 text-sm">Get the full experience on mobile</p>
                    </div>
                    <div className="p-3 space-y-2">
                      <button 
                        className="w-full flex items-center gap-3 px-4 py-3 bg-black text-white rounded-lg hover:bg-gray-900 transition-colors"
                        onClick={() => window.open('https://apps.apple.com', '_blank')}
                      >
                        <SiApple className="w-6 h-6" />
                        <div className="text-left">
                          <div className="text-xs text-gray-400">Download on the</div>
                          <div className="font-semibold">App Store</div>
                        </div>
                      </button>
                      <button 
                        className="w-full flex items-center gap-3 px-4 py-3 bg-gray-100 text-gray-900 rounded-lg hover:bg-gray-200 transition-colors"
                        onClick={() => window.open('https://play.google.com', '_blank')}
                      >
                        <SiGoogleplay className="w-6 h-6" />
                        <div className="text-left">
                          <div className="text-xs text-gray-500">Get it on</div>
                          <div className="font-semibold">Google Play</div>
                        </div>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {showMobileMenu && (
        <div className="md:hidden fixed inset-0 top-16 z-40 bg-white border-t">
          <nav className="p-4 space-y-2">
            {navItems.map(({ href, label }) => {
              const isActive = location === href;
              return (
                <Link key={href} href={href}>
                  <button
                    onClick={() => setShowMobileMenu(false)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                      isActive
                        ? "bg-brand-red/10 text-brand-red"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    {label}
                  </button>
                </Link>
              );
            })}
          </nav>
          
          <div className="absolute bottom-0 left-0 right-0 p-4 border-t bg-gray-50">
            <p className="text-center text-gray-600 font-semibold mb-3">Download the App</p>
            <div className="flex gap-3">
              <button 
                className="flex-1 flex items-center justify-center gap-2 bg-black text-white px-4 py-3 rounded-lg"
                onClick={() => window.open('https://apps.apple.com', '_blank')}
              >
                <SiApple className="w-5 h-5" />
                <span className="text-sm font-medium">App Store</span>
              </button>
              <button 
                className="flex-1 flex items-center justify-center gap-2 bg-gray-200 text-gray-900 px-4 py-3 rounded-lg"
                onClick={() => window.open('https://play.google.com', '_blank')}
              >
                <SiGoogleplay className="w-5 h-5" />
                <span className="text-sm font-medium">Google Play</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto">
        {children}
      </main>

      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img 
                src="/attached_assets/Crop THC_1751565329757.png" 
                alt="Tequila High Club" 
                className="h-8 w-auto"
              />
              <span className="text-gray-500 text-sm">
                © 2026 Tequila High Club. All rights reserved.
              </span>
            </div>
            <div className="flex items-center gap-6 text-sm text-gray-500">
              <a href="#" className="hover:text-gray-900">Privacy Policy</a>
              <a href="#" className="hover:text-gray-900">Terms of Service</a>
              <Link href="/contact" className="hover:text-gray-900">Contact</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
