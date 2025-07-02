import { Link } from "wouter";
import MobileLayout from "@/components/mobile-layout";
import { ArrowLeft, MapPin, Search } from "lucide-react";

export default function FindStore() {
  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50">
        {/* Header */}
        <section className="bg-white">
          <div className="flex items-center justify-between p-4 border-b border-gray-100">
            <Link href="/discover">
              <button className="p-2 -ml-2">
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
            </Link>
            <h1 className="font-bold text-gray-900">Find a Store</h1>
            <div className="w-9"></div>
          </div>
        </section>

        {/* Search Section */}
        <section className="bg-white p-6">
          <div className="text-center mb-6">
            <h2 className="text-xl font-bold text-gray-900 mb-2">Find Tequila Near You</h2>
            <p className="text-gray-600">Search for stores that carry your favorite tequilas</p>
          </div>

          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by tequila name or brand..."
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent"
              />
            </div>
            
            <div className="relative">
              <MapPin className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Enter your location..."
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent"
              />
            </div>

            <button className="w-full bg-brand-red hover:bg-brand-red-dark text-white py-3 rounded-xl font-semibold transition-colors">
              Search Stores
            </button>
          </div>
        </section>

        {/* Coming Soon */}
        <section className="bg-white mt-1 p-6">
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <MapPin className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Coming Soon</h3>
            <p className="text-gray-600 mb-4">We're working on partnering with local retailers to help you find your favorite tequilas nearby.</p>
            <p className="text-sm text-gray-500">In the meantime, check with your local liquor stores or online retailers.</p>
          </div>
        </section>

        {/* Popular Retailers */}
        <section className="bg-white mt-1 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Popular Online Retailers</h3>
          <div className="space-y-3">
            {[
              { name: "Total Wine & More", description: "Large selection of premium tequilas" },
              { name: "BevMo!", description: "Specialty spirits and wine retailer" },
              { name: "ABC Fine Wine & Spirits", description: "Premium spirits collection" },
              { name: "Local Liquor Stores", description: "Support your local businesses" }
            ].map((retailer, index) => (
              <div key={index} className="p-4 border border-gray-200 rounded-xl">
                <h4 className="font-semibold text-gray-900">{retailer.name}</h4>
                <p className="text-sm text-gray-600">{retailer.description}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </MobileLayout>
  );
}