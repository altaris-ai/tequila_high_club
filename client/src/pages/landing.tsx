import { motion } from "framer-motion";
import { SiApple, SiGoogle, SiGithub } from "react-icons/si";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-gray-900 to-black flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 safe-area-inset">
        <motion.div
          className="w-full max-w-sm flex flex-col items-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <motion.div 
            className="w-24 h-24 bg-gradient-to-br from-red-500 to-orange-500 rounded-3xl flex items-center justify-center mb-6 shadow-2xl shadow-red-500/30"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <span className="text-5xl">🥃</span>
          </motion.div>

          <motion.h1 
            className="text-3xl font-bold text-white text-center mb-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            Tequila High Club
          </motion.h1>
          
          <motion.p 
            className="text-white/60 text-center mb-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            Discover, Learn & Experience
          </motion.p>

          <motion.div 
            className="w-full space-y-3"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Button 
              className="w-full h-14 bg-white text-black hover:bg-white/90 rounded-xl text-base font-medium"
              onClick={handleLogin}
            >
              <SiApple className="w-5 h-5 mr-3" />
              Continue with Apple
            </Button>

            <Button 
              className="w-full h-14 bg-[#4285F4] hover:bg-[#3574E0] text-white rounded-xl text-base font-medium"
              onClick={handleLogin}
            >
              <SiGoogle className="w-5 h-5 mr-3" />
              Continue with Google
            </Button>

            <Button 
              className="w-full h-14 bg-[#333] hover:bg-[#444] text-white rounded-xl text-base font-medium"
              onClick={handleLogin}
            >
              <SiGithub className="w-5 h-5 mr-3" />
              Continue with GitHub
            </Button>

            <div className="relative py-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-gradient-to-b from-gray-900 to-black text-white/40">or</span>
              </div>
            </div>

            <Button 
              variant="outline"
              className="w-full h-14 border-white/20 text-white hover:bg-white/10 rounded-xl text-base font-medium"
              onClick={handleLogin}
            >
              <Mail className="w-5 h-5 mr-3" />
              Continue with Email
            </Button>
          </motion.div>
        </motion.div>
      </div>

      <motion.footer 
        className="px-6 pb-8 pt-4 text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
      >
        <p className="text-xs text-white/30 leading-relaxed">
          By continuing, you agree to our{" "}
          <span className="text-white/50 underline">Terms of Service</span>
          {" "}and{" "}
          <span className="text-white/50 underline">Privacy Policy</span>
        </p>
      </motion.footer>
    </div>
  );
}
