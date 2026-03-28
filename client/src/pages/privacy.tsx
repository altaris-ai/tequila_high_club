import { ChevronLeft } from "lucide-react";
import { useLocation } from "wouter";
import MobileLayout from "@/components/mobile-layout";

export default function Privacy() {
  const [, setLocation] = useLocation();

  return (
    <MobileLayout>
      <main className="pb-20 bg-white min-h-screen">
        <section className="px-4 py-4 border-b border-gray-100">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setLocation("/")}
              className="p-2 -ml-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-xl font-bold text-gray-900">Privacy Policy</h1>
          </div>
        </section>

        <div className="px-4 py-6 space-y-6 text-sm text-gray-700 leading-relaxed">
          <p className="text-xs text-gray-400">Last updated: March 28, 2026</p>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">1. Information We Collect</h2>
            <p className="mb-2"><strong>Account Information:</strong> When you create an account, we collect your username, email address, and profile information provided through Replit authentication.</p>
            <p className="mb-2"><strong>Usage Data:</strong> We collect information about how you interact with the Service, including pages visited, features used, tequilas scanned, reviews written, and engagement metrics (XP points, badges).</p>
            <p className="mb-2"><strong>Device Information:</strong> We collect device type, browser type, operating system, and screen resolution to optimize the mobile experience.</p>
            <p><strong>Camera & Photos:</strong> When you use the bottle scanner, we access your camera or photo library only with your permission. Scanned images are processed for identification and are not stored permanently unless you save them to your collection.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">2. How We Use Your Information</h2>
            <p>We use collected information to:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Provide and improve the Service</li>
              <li>Process transactions and send related information</li>
              <li>Personalize your experience and recommendations</li>
              <li>Send notifications about activity, messages, and updates</li>
              <li>Moderate content and enforce Community Guidelines</li>
              <li>Analyze usage patterns to improve features</li>
              <li>Prevent fraud and ensure platform security</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">3. AI & Third-Party Processing</h2>
            <p>Our bottle scanning feature uses third-party AI services (Google Cloud Vision, Anthropic Claude, OpenAI) to identify tequila products. Images submitted for scanning are sent to these services for processing. These providers have their own privacy policies and data handling practices. We do not use your scan data to train AI models.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">4. Payment Information</h2>
            <p>Payment processing is handled by Stripe. We do not store credit card numbers or bank account details on our servers. Stripe's collection and use of your information is governed by Stripe's Privacy Policy.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">5. Information Sharing</h2>
            <p>We do not sell your personal information. We may share information with:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong>Service Providers:</strong> Third parties that help us operate (hosting, payment processing, AI services)</li>
              <li><strong>Other Users:</strong> Your public profile, reviews, posts, and community activity are visible to other users</li>
              <li><strong>Sellers:</strong> When you make a Live Shopping purchase, your shipping information is shared with the seller</li>
              <li><strong>Legal Requirements:</strong> When required by law, regulation, or legal process</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">6. Data Storage & Security</h2>
            <p>Your data is stored on secure cloud infrastructure. We implement industry-standard security measures including encrypted connections (TLS), secure session management, CSRF protection, and access controls. However, no method of electronic transmission or storage is 100% secure.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">7. Data Retention</h2>
            <p>We retain your account data for as long as your account is active. If you delete your account, we will remove your personal information within 30 days, except where retention is required by law or for legitimate business purposes (e.g., transaction records).</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">8. Your Rights</h2>
            <p>Depending on your jurisdiction, you may have the right to:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Access the personal data we hold about you</li>
              <li>Request correction of inaccurate data</li>
              <li>Request deletion of your data</li>
              <li>Object to or restrict processing of your data</li>
              <li>Data portability</li>
              <li>Withdraw consent</li>
            </ul>
            <p className="mt-2">To exercise these rights, contact us at <a href="mailto:hello@tequilahighclub.com" className="text-[#e05841] underline">hello@tequilahighclub.com</a>.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">9. Children's Privacy</h2>
            <p>The Service is not intended for anyone under 21 years of age. We do not knowingly collect personal information from individuals under 21. If we become aware that we have collected data from someone under 21, we will delete it.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">10. Cookies & Tracking</h2>
            <p>We use session cookies for authentication and to maintain your login state. We do not use third-party advertising cookies. Analytics data is collected in aggregate to improve the Service.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">11. International Data Transfers</h2>
            <p>Your information may be transferred to and processed in countries other than your own. We ensure appropriate safeguards are in place for such transfers in compliance with applicable data protection laws.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">12. Changes to This Policy</h2>
            <p>We may update this Privacy Policy from time to time. We will notify you of material changes by posting the new policy on this page and updating the "Last updated" date.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">13. Contact Us</h2>
            <p>For privacy-related questions or requests, contact us at <a href="mailto:hello@tequilahighclub.com" className="text-[#e05841] underline">hello@tequilahighclub.com</a>.</p>
          </section>
        </div>
      </main>
    </MobileLayout>
  );
}
