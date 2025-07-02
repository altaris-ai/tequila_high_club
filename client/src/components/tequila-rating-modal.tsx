import { useState } from "react";
import { X, Star } from "lucide-react";

interface TequilaRatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  tequilaName: string;
  onSubmitRating: (ratings: TequilaRatings) => void;
}

interface TequilaRatings {
  aroma: number;
  flavor: number;
  finish: number;
  recommend: number;
  value: number;
}

export default function TequilaRatingModal({ isOpen, onClose, tequilaName, onSubmitRating }: TequilaRatingModalProps) {
  const [ratings, setRatings] = useState<TequilaRatings>({
    aroma: 0,
    flavor: 0,
    finish: 0,
    recommend: 0,
    value: 0,
  });

  const maxPoints = {
    aroma: 20,
    flavor: 25,
    finish: 20,
    recommend: 20,
    value: 15,
  };

  const totalScore = Object.entries(ratings).reduce((sum, [key, value]) => {
    return sum + value;
  }, 0);

  const handleRatingChange = (category: keyof TequilaRatings, value: number) => {
    setRatings(prev => ({
      ...prev,
      [category]: value
    }));
  };

  const handleSubmit = () => {
    onSubmitRating(ratings);
    onClose();
    setRatings({
      aroma: 0,
      flavor: 0,
      finish: 0,
      recommend: 0,
      value: 0,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Rate This Tequila</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Tequila Name */}
          <div className="text-center mb-6">
            <h3 className="text-lg font-semibold text-gray-800">{tequilaName}</h3>
            <p className="text-sm text-gray-500">Rate each aspect out of 100 total points</p>
          </div>

          {/* Rating Categories */}
          <div className="space-y-6">
            {Object.entries(maxPoints).map(([category, maxValue]) => (
              <div key={category} className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-medium text-gray-700 capitalize">
                    {category}
                  </label>
                  <span className="text-sm text-gray-500">
                    {ratings[category as keyof TequilaRatings]}/{maxValue}
                  </span>
                </div>
                
                {/* Slider */}
                <div className="relative">
                  <input
                    type="range"
                    min="0"
                    max={maxValue}
                    value={ratings[category as keyof TequilaRatings]}
                    onChange={(e) => handleRatingChange(category as keyof TequilaRatings, parseInt(e.target.value))}
                    className="w-full h-3 bg-gray-200 rounded-lg appearance-none cursor-pointer agave-slider"
                    style={{
                      background: `linear-gradient(to right, #e2664b 0%, #e2664b ${(ratings[category as keyof TequilaRatings] / maxValue) * 100}%, #e5e7eb ${(ratings[category as keyof TequilaRatings] / maxValue) * 100}%, #e5e7eb 100%)`
                    }}
                  />
                </div>
                
                {/* Points Display */}
                <div className="flex justify-between text-xs text-gray-400">
                  <span>0</span>
                  <span>{maxValue}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Total Score */}
          <div className="mt-6 p-4 bg-gray-50 rounded-xl">
            <div className="flex justify-between items-center">
              <span className="text-lg font-semibold text-gray-700">Total Score</span>
              <span className={`text-2xl font-bold ${totalScore === 100 ? 'text-green-600' : 'text-gray-600'}`}>
                {totalScore}/100
              </span>
            </div>
            {totalScore !== 100 && (
              <p className="text-xs text-gray-500 mt-1">
                Adjust ratings to reach exactly 100 points
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3 mt-6">
            <button
              onClick={onClose}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-xl font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={totalScore !== 100}
              className={`flex-1 py-3 rounded-xl font-semibold transition-colors ${
                totalScore === 100
                  ? 'bg-brand-red hover:bg-brand-red-dark text-white'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              Submit Rating
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}