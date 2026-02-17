import { Gift, MapPin, Users, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { getDrinkIcon } from "./DrinkMenu";
import type { Venue, CartItem, RecipientUser, OccasionTag } from "./types";

const occasionOptions: { key: OccasionTag; label: string }[] = [
  { key: 'none', label: 'No Occasion' },
  { key: 'birthday', label: 'Birthday' },
  { key: 'celebration', label: 'Celebration' },
  { key: 'congrats', label: 'Congrats' },
  { key: 'thank-you', label: 'Thank You' },
  { key: 'just-because', label: 'Just Because' },
];

const tipOptions = [0, 10, 15, 20, 25];

interface OrderReviewProps {
  selectedVenue: Venue;
  selectedRecipient: RecipientUser | null;
  selectedOccasion: OccasionTag;
  cartItems: CartItem[];
  cartTotal: number;
  cartCount: number;
  tipPercent: number;
  customTip: string;
  tipAmount: number;
  grandTotal: number;
  message: string;
  onTipPercentChange: (pct: number) => void;
  onCustomTipChange: (value: string) => void;
}

export default function OrderReview({
  selectedVenue,
  selectedRecipient,
  selectedOccasion,
  cartItems,
  cartTotal,
  cartCount,
  tipPercent,
  customTip,
  tipAmount,
  grandTotal,
  message,
  onTipPercentChange,
  onCustomTipChange,
}: OrderReviewProps) {
  return (
    <motion.div
      key="review-step"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="space-y-5"
    >
      <div className="bg-gradient-to-br from-[#e05841] to-red-600 rounded-2xl p-5 text-white">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
            <Gift className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-lg">Order Review</h3>
            <p className="text-white/70 text-sm">Confirm before sending</p>
          </div>
        </div>
        {selectedOccasion !== 'none' && (
          <div className="bg-white/10 rounded-lg px-3 py-2 mt-2">
            <p className="text-white/80 text-xs font-medium">
              {occasionOptions.find(o => o.key === selectedOccasion)?.label}
            </p>
          </div>
        )}
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-4">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Sending to</p>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#e05841]/10 flex items-center justify-center overflow-hidden">
            {selectedRecipient?.profileImage ? (
              <img loading="lazy" src={selectedRecipient.profileImage} alt="" className="w-full h-full object-cover rounded-full" />
            ) : (
              <Users className="w-5 h-5 text-[#e05841]" />
            )}
          </div>
          <div>
            <p className="font-semibold text-gray-900">@{selectedRecipient?.username}</p>
            {selectedRecipient?.firstName && <p className="text-xs text-gray-500">{selectedRecipient.firstName}</p>}
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Venue</p>
          <MapPin className="w-4 h-4 text-[#e05841]" />
        </div>
        <p className="font-semibold text-gray-900">{selectedVenue.name}</p>
        <p className="text-xs text-gray-500">{selectedVenue.address}, {selectedVenue.city}</p>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-4">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Order Items</p>
        <div className="space-y-3">
          {cartItems.map(({ item, quantity }) => (
            <div key={item.id} className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#e05841]/10 flex items-center justify-center">
                  {getDrinkIcon(item.category, item.tier)}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{item.name}</p>
                  <p className="text-xs text-gray-400">{quantity} x ${item.price.toFixed(2)}</p>
                </div>
              </div>
              <p className="font-semibold text-gray-900">${(item.price * quantity).toFixed(2)}</p>
            </div>
          ))}
        </div>
      </div>

      {message && (
        <div className="bg-gray-50 rounded-xl p-4 border-l-4 border-[#e05841]">
          <p className="text-xs text-gray-400 mb-1 font-medium">Your Message</p>
          <p className="text-gray-700 text-sm italic">"{message}"</p>
        </div>
      )}

      <div className="bg-white border border-gray-100 rounded-xl p-4">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Add a Tip for Staff</p>
        <div className="flex gap-2 mb-2">
          {tipOptions.map((pct) => (
            <button
              key={pct}
              onClick={() => { onTipPercentChange(pct); }}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all min-h-[40px] ${
                tipPercent === pct && !customTip
                  ? 'bg-[#e05841] text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {pct === 0 ? 'None' : `${pct}%`}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">Custom:</span>
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
            <Input
              type="number"
              placeholder="0.00"
              value={customTip}
              onChange={(e) => onCustomTipChange(e.target.value)}
              className="pl-7 text-sm"
              min="0"
              step="0.50"
            />
          </div>
        </div>
        {tipAmount > 0 && (
          <p className="text-xs text-[#e05841] font-medium mt-2">
            Tip: ${tipAmount.toFixed(2)} - Thank you for supporting the staff!
          </p>
        )}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Payment Summary</p>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Subtotal ({cartCount} items)</span>
            <span className="text-gray-900">${cartTotal.toFixed(2)}</span>
          </div>
          {tipAmount > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Tip</span>
              <span className="text-gray-900">${tipAmount.toFixed(2)}</span>
            </div>
          )}
          <div className="border-t border-dashed border-gray-200 pt-2 mt-2 flex justify-between">
            <span className="font-bold text-gray-900">Total</span>
            <span className="font-bold text-xl text-[#e05841]">${grandTotal.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div className="bg-gray-50 rounded-xl p-3 flex items-start gap-2">
        <Clock className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-gray-500">
          This voucher will be valid for 90 days. The recipient will be notified instantly and can redeem at {selectedVenue.name}.
        </p>
      </div>
    </motion.div>
  );
}
