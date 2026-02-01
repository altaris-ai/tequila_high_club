import { useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import thcLogo from "@assets/thc_logo_transparent_v2_1769695276142.png";

interface WebAgeGateProps {
  onVerified: () => void;
}

const COUNTRIES = [
  { code: "US", name: "United States", age: 21 },
  { code: "MX", name: "Mexico", age: 18 },
  { code: "CA", name: "Canada", age: 19 },
  { code: "GB", name: "United Kingdom", age: 18 },
  { code: "DE", name: "Germany", age: 18 },
  { code: "FR", name: "France", age: 18 },
  { code: "ES", name: "Spain", age: 18 },
  { code: "IT", name: "Italy", age: 18 },
  { code: "JP", name: "Japan", age: 20 },
  { code: "KR", name: "South Korea", age: 19 },
  { code: "AU", name: "Australia", age: 18 },
  { code: "NZ", name: "New Zealand", age: 18 },
  { code: "BR", name: "Brazil", age: 18 },
  { code: "AR", name: "Argentina", age: 18 },
  { code: "OTHER", name: "Other", age: 18 },
];

const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const currentYear = new Date().getFullYear();
const years = Array.from({ length: 100 }, (_, i) => currentYear - i);
const days = Array.from({ length: 31 }, (_, i) => i + 1);

export default function WebAgeGate({ onVerified }: WebAgeGateProps) {
  const [ageBlocked, setAgeBlocked] = useState(false);
  const [birthMonth, setBirthMonth] = useState<string>("");
  const [birthDay, setBirthDay] = useState<string>("");
  const [birthYear, setBirthYear] = useState<string>("");
  const [country, setCountry] = useState<string>("");

  const selectedCountry = COUNTRIES.find(c => c.code === country);
  const requiredAge = selectedCountry?.age || 18;

  const verifyAge = () => {
    if (!birthMonth || !birthDay || !birthYear || !country) return;
    
    const monthIndex = months.indexOf(birthMonth);
    const day = parseInt(birthDay);
    const year = parseInt(birthYear);
    const birthDate = new Date(year, monthIndex, day);
    const today = new Date();
    
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    if (age >= requiredAge) {
      localStorage.setItem('userCountry', country);
      onVerified();
    } else {
      setAgeBlocked(true);
    }
  };

  const canVerify = birthMonth && birthDay && birthYear && country;

  if (ageBlocked) {
    return (
      <motion.div 
        className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <motion.div
          className="bg-gray-900 rounded-2xl p-8 max-w-md w-full text-center"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
        >
          <div className="w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-10 h-10 text-red-500" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-3">
            Age Requirement Not Met
          </h2>
          <p className="text-white/70 mb-6">
            We're sorry, but you must be of legal drinking age in your country to access this website.
          </p>
          <p className="text-white/50 text-sm">
            This website contains alcohol-related content.
          </p>
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-sm"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.7)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <motion.div
        className="rounded-2xl p-8 max-w-md w-full shadow-2xl"
        style={{ backgroundColor: '#e05841' }}
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      >
        <div className="text-center mb-6">
          <div 
            className="w-24 h-24 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ backgroundColor: '#ffffff', boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}
          >
            <img 
              src={thcLogo} 
              alt="Tequila High Club" 
              className="w-20 h-20 object-contain"
              style={{ imageRendering: 'auto' }}
            />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">
            Age Verification
          </h2>
          <p className="text-white/70 text-sm">
            This website contains alcohol-related content. Please verify you're of legal drinking age.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-white text-sm font-bold mb-2">Country</label>
            <Select value={country} onValueChange={setCountry}>
              <SelectTrigger className="bg-white/20 border-white/30 text-white font-medium [&>span]:text-white">
                <SelectValue placeholder="Select your country" />
              </SelectTrigger>
              <SelectContent>
                {COUNTRIES.map(c => (
                  <SelectItem key={c.code} value={c.code}>
                    {c.name} ({c.age}+)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="block text-white text-sm font-bold mb-2">Date of Birth</label>
            <div className="grid grid-cols-3 gap-2">
              <Select value={birthMonth} onValueChange={setBirthMonth}>
                <SelectTrigger className="bg-white/20 border-white/30 text-white font-medium [&>span]:text-white">
                  <SelectValue placeholder="Month" />
                </SelectTrigger>
                <SelectContent>
                  {months.map(m => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={birthDay} onValueChange={setBirthDay}>
                <SelectTrigger className="bg-white/20 border-white/30 text-white font-medium [&>span]:text-white">
                  <SelectValue placeholder="Day" />
                </SelectTrigger>
                <SelectContent>
                  {days.map(d => (
                    <SelectItem key={d} value={d.toString()}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={birthYear} onValueChange={setBirthYear}>
                <SelectTrigger className="bg-white/20 border-white/30 text-white font-medium [&>span]:text-white">
                  <SelectValue placeholder="Year" />
                </SelectTrigger>
                <SelectContent>
                  {years.map(y => (
                    <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {country && (
            <p className="text-white/60 text-xs text-center">
              You must be {requiredAge}+ to access this website in {selectedCountry?.name}
            </p>
          )}
        </div>

        <button
          onClick={verifyAge}
          disabled={!canVerify}
          style={{
            width: '100%',
            marginTop: '1.5rem',
            padding: '1rem 2rem',
            backgroundColor: '#ffffff',
            color: '#e05841',
            fontWeight: 'bold',
            fontSize: '1rem',
            borderRadius: '0.5rem',
            border: 'none',
            cursor: canVerify ? 'pointer' : 'not-allowed',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            opacity: canVerify ? 1 : 0.6,
          }}
        >
          Enter Site
        </button>
        
        <p className="text-white/40 text-xs text-center mt-4">
          By entering, you confirm you are of legal drinking age in your country.
        </p>
      </motion.div>
    </motion.div>
  );
}