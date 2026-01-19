import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, TrendingUp, Clock, Sparkles, Wine } from 'lucide-react';
import { useLocation } from 'wouter';
import { hapticFeedback } from '@/lib/haptics';

interface SearchResult {
  id: string;
  type: 'tequila' | 'brand' | 'user' | 'masterclass';
  title: string;
  subtitle: string;
  image?: string;
  href: string;
}

interface GlobalSearchProps {
  isOpen: boolean;
  onClose: () => void;
}

const recentSearches = [
  'Fortaleza Still Strength',
  'Clase Azul',
  'Don Julio 1942',
  'Mezcal recipes',
];

const trendingSearches = [
  'Codigo 1530',
  'Tequila Ocho Plata',
  'Extra Añejo',
  'NOM 1579',
];

const mockResults: SearchResult[] = [
  {
    id: '1',
    type: 'tequila',
    title: 'Fortaleza Still Strength Blanco',
    subtitle: 'Fortaleza • Blanco • 92 points',
    image: '/api/placeholder/60/60',
    href: '/tequila/1',
  },
  {
    id: '2',
    type: 'brand',
    title: 'Fortaleza',
    subtitle: 'NOM 1493 • Jalisco, Mexico',
    image: '/api/placeholder/60/60',
    href: '/brand/fortaleza',
  },
  {
    id: '3',
    type: 'masterclass',
    title: 'Understanding Tequila Production',
    subtitle: 'Masterclass • 45 min',
    image: '/api/placeholder/60/60',
    href: '/masterclass/1',
  },
];

export function GlobalSearch({ isOpen, onClose }: GlobalSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [, navigate] = useLocation();

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (query.length >= 2) {
      setIsSearching(true);
      const timer = setTimeout(() => {
        setResults(mockResults.filter(r => 
          r.title.toLowerCase().includes(query.toLowerCase())
        ));
        setIsSearching(false);
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setResults([]);
    }
  }, [query]);

  const handleResultClick = (result: SearchResult) => {
    hapticFeedback('light');
    onClose();
    navigate(result.href);
  };

  const handleSearchSubmit = (searchTerm: string) => {
    hapticFeedback('light');
    setQuery(searchTerm);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-white dark:bg-gray-900 z-50 safe-area-inset"
        >
          <div className="safe-area-top">
            <div className="flex items-center px-4 py-3 border-b border-gray-100 dark:border-gray-800">
              <div className="flex-1 flex items-center bg-gray-100 dark:bg-gray-800 rounded-full px-4 py-2">
                <Search className="w-5 h-5 text-gray-400 mr-3" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search tequilas, brands, users..."
                  className="flex-1 bg-transparent outline-none text-gray-900 dark:text-white placeholder-gray-400"
                />
                {query && (
                  <motion.button
                    onClick={() => setQuery('')}
                    whileTap={{ scale: 0.9 }}
                  >
                    <X className="w-5 h-5 text-gray-400" />
                  </motion.button>
                )}
              </div>
              <motion.button
                onClick={onClose}
                className="ml-3 text-brand-red font-medium"
                whileTap={{ scale: 0.95 }}
              >
                Cancel
              </motion.button>
            </div>
          </div>

          <div className="overflow-y-auto h-full pb-20">
            {query.length < 2 ? (
              <div className="px-4 py-4 space-y-6">
                <div>
                  <div className="flex items-center space-x-2 mb-3">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase">
                      Recent
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((term) => (
                      <motion.button
                        key={term}
                        onClick={() => handleSearchSubmit(term)}
                        className="px-3 py-2 bg-gray-100 dark:bg-gray-800 rounded-full text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                        whileTap={{ scale: 0.95 }}
                      >
                        {term}
                      </motion.button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center space-x-2 mb-3">
                    <TrendingUp className="w-4 h-4 text-brand-red" />
                    <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase">
                      Trending
                    </h3>
                  </div>
                  <div className="space-y-2">
                    {trendingSearches.map((term, index) => (
                      <motion.button
                        key={term}
                        onClick={() => handleSearchSubmit(term)}
                        className="w-full flex items-center space-x-3 px-3 py-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                        whileTap={{ scale: 0.98 }}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                      >
                        <span className="w-6 h-6 flex items-center justify-center bg-brand-red/10 text-brand-red text-sm font-bold rounded-full">
                          {index + 1}
                        </span>
                        <span className="text-gray-900 dark:text-white">{term}</span>
                      </motion.button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center space-x-2 mb-3">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase">
                      AI Suggestions
                    </h3>
                  </div>
                  <motion.button
                    className="w-full flex items-center justify-between px-4 py-4 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-xl border border-amber-200 dark:border-amber-800"
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="flex items-center space-x-3">
                      <Wine className="w-6 h-6 text-amber-600" />
                      <div className="text-left">
                        <p className="font-medium text-gray-900 dark:text-white">Find your next favorite</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Based on your taste profile</p>
                      </div>
                    </div>
                    <span className="text-brand-red text-sm font-medium">Try</span>
                  </motion.button>
                </div>
              </div>
            ) : isSearching ? (
              <div className="px-4 py-8 flex flex-col items-center justify-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  className="w-8 h-8 border-2 border-brand-red border-t-transparent rounded-full"
                />
                <p className="mt-4 text-gray-500 dark:text-gray-400">Searching...</p>
              </div>
            ) : results.length > 0 ? (
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {results.map((result, index) => (
                  <motion.button
                    key={result.id}
                    onClick={() => handleResultClick(result)}
                    className="w-full flex items-center space-x-4 px-4 py-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    {result.image && (
                      <img
                        src={result.image}
                        alt={result.title}
                        className="w-12 h-12 rounded-lg object-cover"
                      />
                    )}
                    <div className="flex-1 text-left">
                      <p className="font-medium text-gray-900 dark:text-white">{result.title}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{result.subtitle}</p>
                    </div>
                    <span className="text-xs text-gray-400 dark:text-gray-500 capitalize px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-full">
                      {result.type}
                    </span>
                  </motion.button>
                ))}
              </div>
            ) : (
              <div className="px-4 py-12 text-center">
                <Search className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">No results found for "{query}"</p>
                <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Try different keywords</p>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
