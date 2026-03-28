import { ChevronLeft } from "lucide-react";
import { useLocation } from "wouter";
import MobileLayout from "@/components/mobile-layout";

export default function Terms() {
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
            <h1 className="text-xl font-bold text-gray-900">Terms of Service</h1>
          </div>
        </section>

        <div className="px-4 py-6 space-y-6 text-sm text-gray-700 leading-relaxed">
          <p className="text-xs text-gray-400">Last updated: March 28, 2026</p>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">1. Acceptance of Terms</h2>
            <p>By accessing or using the Tequila High Club application ("Service"), you agree to be bound by these Terms of Service. If you do not agree, do not use the Service.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">2. Eligibility</h2>
            <p>You must be at least 21 years of age (or the legal drinking age in your jurisdiction) to use this Service. By using the Service, you represent and warrant that you meet this requirement.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">3. Account Registration</h2>
            <p>You may be required to create an account to access certain features. You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">4. User Content</h2>
            <p>You retain ownership of content you submit. By posting content, you grant Tequila High Club a non-exclusive, worldwide, royalty-free license to use, display, and distribute your content in connection with the Service. You agree not to post content that is unlawful, harmful, or violates our Community Guidelines.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">5. Purchases & Subscriptions</h2>
            <p>Certain features require payment. All purchases are processed through Stripe. Subscription fees are billed in advance on a recurring basis. You may cancel at any time, but refunds are subject to our refund policy. "Send a Shot" gift purchases are non-refundable once redeemed.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">6. Live Shopping</h2>
            <p>Purchases made through Live Shopping are transactions between you and the seller. Tequila High Club facilitates the transaction but is not the seller of record. Disputes should first be addressed with the seller. Platform fees are non-refundable.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">7. Bottle Scanning & AI Features</h2>
            <p>The bottle scanning feature uses AI to identify tequila products. Results are provided for informational purposes only and may not be 100% accurate. We do not guarantee the completeness or accuracy of scan results.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">8. Intellectual Property</h2>
            <p>The Service, including its design, features, and content (excluding user content), is owned by Tequila High Club and protected by intellectual property laws. You may not copy, modify, or distribute any part of the Service without prior written consent.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">9. Prohibited Conduct</h2>
            <p>You agree not to: (a) use the Service for any unlawful purpose; (b) attempt to gain unauthorized access to any part of the Service; (c) interfere with or disrupt the Service; (d) scrape or harvest data from the Service; (e) impersonate another person or entity; (f) promote underage or irresponsible drinking.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">10. Disclaimer of Warranties</h2>
            <p>THE SERVICE IS PROVIDED "AS IS" WITHOUT WARRANTIES OF ANY KIND. WE DO NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED, ERROR-FREE, OR FREE OF HARMFUL COMPONENTS.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">11. Limitation of Liability</h2>
            <p>TO THE MAXIMUM EXTENT PERMITTED BY LAW, TEQUILA HIGH CLUB SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, OR CONSEQUENTIAL DAMAGES ARISING FROM YOUR USE OF THE SERVICE.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">12. Governing Law</h2>
            <p>These Terms shall be governed by and construed in accordance with the laws of the State of Jalisco, Mexico, without regard to conflict of law principles.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">13. Changes to Terms</h2>
            <p>We reserve the right to modify these Terms at any time. We will notify users of material changes via the Service or email. Continued use after changes constitutes acceptance of the new Terms.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">14. Contact</h2>
            <p>Questions about these Terms should be directed to <a href="mailto:hello@tequilahighclub.com" className="text-[#e05841] underline">hello@tequilahighclub.com</a>.</p>
          </section>
        </div>
      </main>
    </MobileLayout>
  );
}
