import { motion } from "framer-motion";
import { SiApple, SiGoogle, SiGithub } from "react-icons/si";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import logoImage from "@assets/Crop THC_1751565329757.png";

export default function LandingPage() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-brand-red flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-8 py-12 safe-area-inset">
        <motion.div
          className="w-full max-w-sm flex flex-col items-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <motion.img
            src={logoImage}
            alt="Tequila High Club"
            className="w-72 h-auto mb-12"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          />

          <motion.div 
            className="w-full space-y-3"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Button 
              className="w-full h-14 bg-white text-gray-900 hover:bg-white/95 rounded-xl text-base font-semibold shadow-lg"
              onClick={handleLogin}
            >
              <SiApple className="w-5 h-5 mr-3" />
              Continue with Apple
            </Button>

            <Button 
              className="w-full h-14 bg-white text-gray-900 hover:bg-white/95 rounded-xl text-base font-semibold shadow-lg"
              onClick={handleLogin}
            >
              <SiGoogle className="w-5 h-5 mr-3" />
              Continue with Google
            </Button>

            <Button 
              className="w-full h-14 bg-white text-gray-900 hover:bg-white/95 rounded-xl text-base font-semibold shadow-lg"
              onClick={handleLogin}
            >
              <SiGithub className="w-5 h-5 mr-3" />
              Continue with GitHub
            </Button>

            <div className="relative py-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/30"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-brand-red text-white/70">or</span>
              </div>
            </div>

            <Button 
              variant="outline"
              className="w-full h-14 bg-transparent border-2 border-white text-white hover:bg-white/10 rounded-xl text-base font-semibold"
              onClick={handleLogin}
            >
              <Mail className="w-5 h-5 mr-3" />
              Continue with Email
            </Button>
          </motion.div>
        </motion.div>
      </div>

      <motion.footer 
        className="px-8 pb-8 pt-4 text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <p className="text-xs text-white/60 leading-relaxed">
          By continuing, you agree to our{" "}
          <span className="text-white/80 underline">Terms of Service</span>
          {" "}and{" "}
          <span className="text-white/80 underline">Privacy Policy</span>
        </p>
      </motion.footer>
    </div>
  );
}
