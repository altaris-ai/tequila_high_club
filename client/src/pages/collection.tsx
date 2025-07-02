import MobileLayout from "@/components/mobile-layout";
import { Star, Plus } from "lucide-react";

export default function Collection() {
  // Mock data for user's collection
  const userTequilas = [
    {
      id: 1,
      name: "Don Julio 1942",
      type: "Añejo",
      rating: 4.8,
      userRating: 5,
      dateAdded: "2 weeks ago",
      imageUrl: "https://images.unsplash.com/photo-1613743983303-b3e89f8a2b80?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=200"
    },
    {
      id: 2,
      name: "Fortaleza Blanco",
      type: "Blanco",
      rating: 4.7,
      userRating: 4,
      dateAdded: "1 month ago",
      imageUrl: "https://pixabay.com/get/ge011567b5cb4cb0738f66eae7d01e9d2cfb433c15dab0f00fb72d32a88c3908b808704c5019557244472fb4759c62fcd5393b5ecb1974c6f534bc6cae53141b8_1280.jpg"
    }
  ];

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50">
        {/* Collection Header */}
        <section className="bg-white px-4 py-6 border-b border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold text-gray-900">My Collection</h1>
            <button className="bg-brand-red text-white p-2 rounded-full">
              <Plus className="w-5 h-5" />
            </button>
          </div>
          
          {/* Collection Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">{userTequilas.length}</div>
              <div className="text-xs text-gray-500">Bottles</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">4.4</div>
              <div className="text-xs text-gray-500">Avg Rating</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">$580</div>
              <div className="text-xs text-gray-500">Total Value</div>
            </div>
          </div>
        </section>

        {/* Filter Options */}
        <section className="bg-white px-4 py-3 border-b border-gray-100">
          <div className="flex space-x-3 overflow-x-auto scrollbar-hide">
            {['All', 'Blanco', 'Reposado', 'Añejo', 'Extra Añejo'].map((filter, index) => (
              <button
                key={filter}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap ${
                  index === 0 
                    ? 'bg-brand-red text-white' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </section>

        {/* Collection List */}
        <section className="px-4 py-4 space-y-4">
          {userTequilas.map((tequila) => (
            <div key={tequila.id} className="bg-white rounded-xl p-4 shadow-sm">
              <div className="flex items-center space-x-4">
                <img 
                  src={tequila.imageUrl}
                  alt={tequila.name}
                  className="w-16 h-16 object-cover rounded-lg"
                />
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{tequila.name}</h3>
                  <p className="text-gray-600 text-sm">{tequila.type}</p>
                  <p className="text-gray-500 text-xs">Added {tequila.dateAdded}</p>
                </div>
                <div className="text-right">
                  <div className="flex items-center space-x-1 mb-1">
                    <span className="brand-red font-bold text-sm">{tequila.userRating}</span>
                    <Star className="brand-red w-4 h-4 fill-current" />
                  </div>
                  <p className="text-gray-500 text-xs">Community: {tequila.rating}</p>
                </div>
              </div>
              
              <div className="mt-4 flex space-x-3">
                <button className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg py-2 text-sm font-medium transition-colors">
                  View Details
                </button>
                <button className="flex-1 bg-brand-red hover:bg-brand-red-dark text-white rounded-lg py-2 text-sm font-medium transition-colors">
                  Rate & Review
                </button>
              </div>
            </div>
          ))}
        </section>

        {/* Empty State for New Users */}
        {userTequilas.length === 0 && (
          <section className="px-4 py-8 text-center">
            <div className="bg-white rounded-xl p-8">
              <h3 className="text-lg font-bold text-gray-900 mb-2">Start Your Collection</h3>
              <p className="text-gray-600 mb-4">Scan bottles or search to add tequilas to your personal collection</p>
              <button className="bg-brand-red text-white px-6 py-3 rounded-full font-semibold">
                Add Your First Bottle
              </button>
            </div>
          </section>
        )}
      </main>
    </MobileLayout>
  );
}