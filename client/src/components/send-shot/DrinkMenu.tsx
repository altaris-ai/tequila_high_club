import { Sparkles, Wine, GlassWater, Beer, Crown, Plus, Minus } from "lucide-react";
import { motion } from "framer-motion";
import type { ShotOption, DrinkCategory, CartItem } from "./types";

const drinkCategories: { key: DrinkCategory; label: string }[] = [
  { key: 'shots', label: 'SHOTS' },
  { key: 'cocktails', label: 'COCKTAILS' },
  { key: 'bottles', label: 'BOTTLES' },
];

function getDrinkIcon(category: DrinkCategory, tier: string) {
  if (tier === 'top-shelf') return <Crown className="w-5 h-5 text-[#e05841]" />;
  if (tier === 'premium') return <Sparkles className="w-5 h-5 text-[#e05841]" />;
  if (category === 'cocktails') return <GlassWater className="w-5 h-5 text-[#e05841]" />;
  if (category === 'bottles') return <Beer className="w-5 h-5 text-[#e05841]" />;
  return <Wine className="w-5 h-5 text-[#e05841]" />;
}

export { getDrinkIcon };

interface DrinkMenuProps {
  displayDrinkOptions: ShotOption[];
  selectedCategory: DrinkCategory;
  cart: Map<string, CartItem>;
  onCategoryChange: (category: DrinkCategory) => void;
  onAddToCart: (item: ShotOption) => void;
  onUpdateQuantity: (itemId: string, qty: number) => void;
}

export default function DrinkMenu({
  displayDrinkOptions,
  selectedCategory,
  cart,
  onCategoryChange,
  onAddToCart,
  onUpdateQuantity,
}: DrinkMenuProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-3">
        <Sparkles className="w-4 h-4 inline mr-1" />
        Choose your gifts
      </label>
      <div className="flex border-b border-gray-200 mb-3">
        {drinkCategories.map((cat) => (
          <button
            key={cat.key}
            onClick={() => onCategoryChange(cat.key)}
            className={`flex-1 py-2.5 text-sm font-bold tracking-wide transition-all min-h-[44px] ${
              selectedCategory === cat.key
                ? 'text-[#e05841] border-b-2 border-[#e05841]'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {displayDrinkOptions.filter(d => d.category === selectedCategory).map((shot) => {
          const inCart = cart.get(shot.id);
          return (
            <motion.div
              key={shot.id}
              whileTap={{ scale: 0.98 }}
              className={`p-3 rounded-xl transition-all border-2 ${
                inCart
                  ? 'border-[#e05841] bg-[#e05841]/5'
                  : 'border-gray-100 hover:border-gray-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#e05841]/10 flex items-center justify-center flex-shrink-0">
                    {getDrinkIcon(shot.category, shot.tier)}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-semibold text-gray-900 text-sm truncate">{shot.name}</h4>
                    <p className="text-xs text-gray-500 truncate">{shot.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                  <span className="font-bold text-[#e05841] text-sm">${shot.price}</span>
                  {inCart ? (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onUpdateQuantity(shot.id, inCart.quantity - 1)}
                        className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors"
                      >
                        <Minus className="w-3 h-3 text-gray-700" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold text-gray-900">{inCart.quantity}</span>
                      <button
                        onClick={() => onUpdateQuantity(shot.id, inCart.quantity + 1)}
                        className="w-8 h-8 rounded-full bg-[#e05841] flex items-center justify-center hover:bg-red-600 transition-colors"
                      >
                        <Plus className="w-3 h-3 text-white" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => onAddToCart(shot)}
                      className="w-8 h-8 rounded-full bg-[#e05841] flex items-center justify-center hover:bg-red-600 transition-colors"
                    >
                      <Plus className="w-4 h-4 text-white" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
