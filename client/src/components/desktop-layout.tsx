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
    { href: "/discover", label: "Discover" },
    { href: "/events", label: "Events" },
    { href: "/podcast", label: "Podcast" },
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

      <footer className="bg-gray-900 text-white mt-12">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-12">
          <div className="grid md:grid-cols-3 gap-8 mb-8">
            <div>
              <img 
                src="/attached_assets/Crop THC_1751565329757.png" 
                alt="Tequila High Club" 
                className="h-10 w-auto mb-4 brightness-0 invert"
              />
              <p className="text-gray-400 text-sm">
                This is tequila, evolved. Bringing together drinkers, venues, and producers in one global community.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Quick Links</h4>
              <div className="flex flex-col gap-2 text-sm text-gray-400">
                <Link href="/discover" className="hover:text-white transition-colors">Discover</Link>
                <Link href="/podcast" className="hover:text-white transition-colors">Podcast</Link>
                <Link href="/about" className="hover:text-white transition-colors">About Us</Link>
                <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Follow Us</h4>
              <div className="flex flex-wrap gap-3">
                <a href="https://www.tiktok.com/@tequilahighclub" target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-gray-800 hover:bg-brand-red rounded-full flex items-center justify-center transition-colors" aria-label="TikTok">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-5.2 1.74 2.89 2.89 0 012.31-4.64 2.93 2.93 0 01.88.13V9.4a6.84 6.84 0 00-1-.05A6.33 6.33 0 005 20.1a6.34 6.34 0 0010.86-4.43v-7a8.16 8.16 0 004.77 1.52v-3.4a4.85 4.85 0 01-1-.1z"/></svg>
                </a>
                <a href="https://www.instagram.com/tequilahighclub" target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-gray-800 hover:bg-brand-red rounded-full flex items-center justify-center transition-colors" aria-label="Instagram">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
                </a>
                <a href="https://www.youtube.com/@tequilahighclub" target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-gray-800 hover:bg-brand-red rounded-full flex items-center justify-center transition-colors" aria-label="YouTube">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
                </a>
                <a href="https://www.linkedin.com/company/tequilahighclub" target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-gray-800 hover:bg-brand-red rounded-full flex items-center justify-center transition-colors" aria-label="LinkedIn">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
                </a>
                <a href="https://x.com/tequilahighclub" target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-gray-800 hover:bg-brand-red rounded-full flex items-center justify-center transition-colors" aria-label="X">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                </a>
                <a href="https://medium.com/@tequilahighclub" target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-gray-800 hover:bg-brand-red rounded-full flex items-center justify-center transition-colors" aria-label="Medium">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M13.54 12a6.8 6.8 0 01-6.77 6.82A6.8 6.8 0 010 12a6.8 6.8 0 016.77-6.82A6.8 6.8 0 0113.54 12zM20.96 12c0 3.54-1.51 6.42-3.38 6.42-1.87 0-3.39-2.88-3.39-6.42s1.52-6.42 3.39-6.42 3.38 2.88 3.38 6.42M24 12c0 3.17-.53 5.75-1.19 5.75-.66 0-1.19-2.58-1.19-5.75s.53-5.75 1.19-5.75C23.47 6.25 24 8.83 24 12z"/></svg>
                </a>
              </div>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <span className="text-gray-400 text-sm">
              © 2026 Tequila High Club. All rights reserved.
            </span>
            <div className="flex items-center gap-6 text-sm text-gray-400">
              <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
              <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
