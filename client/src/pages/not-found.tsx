import MobileLayout from "@/components/mobile-layout";
import { Link } from "wouter";
import { Wine, Home, Search } from "lucide-react";
import { motion } from "framer-motion";
import { usePlatform } from "@/lib/platform";

export default function NotFound() {
  const { isWeb } = usePlatform();

  return (
    <MobileLayout>
      <main className="pb-24 min-h-screen flex flex-col items-center justify-center px-6 bg-gray-50 dark:bg-gray-900">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="text-center max-w-sm"
        >
          <div className="w-20 h-20 rounded-2xl bg-brand-red/10 flex items-center justify-center mx-auto mb-5">
            <Wine className="w-10 h-10 text-brand-red" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Page Not Found</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-8 leading-relaxed">
            The page you're looking for doesn't exist or may have been moved.
          </p>
          <div className="flex flex-col gap-3">
            <Link href="/">
              <motion.button
                className="w-full bg-brand-red text-white px-6 py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-sm"
                whileTap={{ scale: 0.97 }}
              >
                <Home className="w-4 h-4" />
                Go Home
              </motion.button>
            </Link>
            <Link href="/discover">
              <motion.button
                className="w-full bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 px-6 py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 border border-gray-200 dark:border-gray-700"
                whileTap={{ scale: 0.97 }}
              >
                <Search className="w-4 h-4" />
                Discover Tequilas
              </motion.button>
            </Link>
          </div>
        </motion.div>
      </main>
    </MobileLayout>
  );
}
