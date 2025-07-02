import MobileLayout from "@/components/mobile-layout";
import { Heart, Star, Plus } from "lucide-react";

export default function Wishlist() {
  // Mock wishlist data
  const wishlistItems = [
    {
      id: 1,
      name: "Clase Azul Reposado",
      type: "Reposado",
      brand: "Clase Azul",
      rating: 4.9,
      priceRange: "$180 - $220",
      imageUrl: "https://pixabay.com/get/g4bd2d6f359f032a6f93f030e7913e8e214adcf8fa78bc9975d7bddf4e2c942a62ec72462a3d93e0e64a377ea08243ec45204cf464155677a590e8986acc38dc6_1280.jpg",
      addedDate: "3 days ago"
    },
    {
      id: 2,
      name: "Don Julio Real",
      type: "Extra Añejo",
      brand: "Don Julio",
      rating: 4.8,
      priceRange: "$400 - $450",
      imageUrl: "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=200",
      addedDate: "1 week ago"
    }
  ];

  return (
    <MobileLayout>
      <main className="pb-20 bg-gray-50">
        {/* Wishlist Header */}
        <section className="bg-white px-4 py-6 border-b border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold text-gray-900">My Wishlist</h1>
            <button className="bg-brand-red text-white p-2 rounded-full">
              <Plus className="w-5 h-5" />
            </button>
          </div>
          
          {/* Wishlist Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">{wishlistItems.length}</div>
              <div className="text-xs text-gray-500">Items</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">$620</div>
              <div className="text-xs text-gray-500">Total Value</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">4.8</div>
              <div className="text-xs text-gray-500">Avg Rating</div>
            </div>
          </div>
        </section>

        {/* Filter Options */}
        <section className="bg-white px-4 py-3 border-b border-gray-100">
          <div className="flex space-x-3 overflow-x-auto scrollbar-hide">
            {['All', 'Under $100', '$100-$200', '$200+', 'Blanco', 'Reposado', 'Añejo'].map((filter, index) => (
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

        {/* Wishlist Items */}
        <section className="px-4 py-4 space-y-4">
          {wishlistItems.map((item) => (
            <div key={item.id} className="bg-white rounded-xl p-4 shadow-sm">
              <div className="flex items-start space-x-4">
                <img 
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-20 h-20 object-cover rounded-lg"
                />
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="font-semibold text-gray-900">{item.name}</h3>
                      <p className="text-gray-600 text-sm">{item.brand} • {item.type}</p>
                    </div>
                    <button className="p-1">
                      <Heart className="w-5 h-5 brand-red fill-current" />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-1">
                      <span className="brand-red font-bold text-sm">{item.rating}</span>
                      <Star className="brand-red w-4 h-4 fill-current" />
                    </div>
                    <span className="text-gray-900 font-semibold text-sm">{item.priceRange}</span>
                  </div>
                  
                  <p className="text-gray-500 text-xs mb-3">Added {item.addedDate}</p>
                  
                  <div className="flex space-x-3">
                    <button className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg py-2 text-sm font-medium transition-colors">
                      View Details
                    </button>
                    <button className="flex-1 bg-brand-red hover:bg-brand-red-dark text-white rounded-lg py-2 text-sm font-medium transition-colors">
                      Find Store
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* Price Alert Section */}
        <section className="px-4 mb-4">
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl p-4 text-white">
            <h3 className="font-bold mb-2">Price Alerts</h3>
            <p className="text-white/90 text-sm mb-3">Get notified when wishlist items go on sale</p>
            <button className="bg-white text-blue-600 px-4 py-2 rounded-full font-semibold text-sm">
              Enable Alerts
            </button>
          </div>
        </section>

        {/* Empty State */}
        {wishlistItems.length === 0 && (
          <section className="px-4 py-8 text-center">
            <div className="bg-white rounded-xl p-8">
              <Heart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-900 mb-2">Your Wishlist is Empty</h3>
              <p className="text-gray-600 mb-4">Start adding tequilas you want to try or purchase</p>
              <button className="bg-brand-red text-white px-6 py-3 rounded-full font-semibold">
                Explore Tequilas
              </button>
            </div>
          </section>
        )}
      </main>
    </MobileLayout>
  );
}