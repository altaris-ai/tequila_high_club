import { useState } from "react";
import { motion } from "framer-motion";
import { User, AtSign, Check, X, Loader2, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ProfileSetupModalProps {
  onComplete: () => void;
  onSkip: () => void;
  authUser: {
    id: string;
    email: string | null;
    firstName: string | null;
    lastName: string | null;
    profileImageUrl: string | null;
  } | null;
}

export default function ProfileSetupModal({ onComplete, onSkip, authUser }: ProfileSetupModalProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    username: "",
    displayName: authUser?.firstName && authUser?.lastName 
      ? `${authUser.firstName} ${authUser.lastName}` 
      : "",
  });
  const [usernameStatus, setUsernameStatus] = useState<"idle" | "checking" | "available" | "taken">("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const checkUsernameMutation = useMutation({
    mutationFn: async (username: string) => {
      const res = await fetch(`/api/check-username?username=${encodeURIComponent(username)}`);
      if (!res.ok) throw new Error("Failed to check username");
      return res.json();
    },
    onSuccess: (data) => {
      setUsernameStatus(data.available ? "available" : "taken");
      if (!data.available) {
        setErrors(prev => ({ ...prev, username: "This username is already taken" }));
      } else {
        setErrors(prev => {
          const { username, ...rest } = prev;
          return rest;
        });
      }
    },
    onError: () => {
      setUsernameStatus("idle");
    }
  });

  const createProfileMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await apiRequest("POST", "/api/profile/setup", {
        username: data.username,
        displayName: data.displayName,
      });
      return res.json();
    },
    onSuccess: (data) => {
      if (data?.existing) {
        onComplete();
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/profile/status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users/me"] });
      toast({
        title: "Profile Created!",
        description: "Welcome to Tequila High Club! You've earned +20 XP",
      });
      onComplete();
    },
    onError: (error: any) => {
      const msg = error?.message || "Failed to create profile";
      if (msg.includes("Username already taken")) {
        setUsernameStatus("taken");
        setErrors(prev => ({ ...prev, username: "This username is already taken" }));
        return;
      }
      toast({
        title: "Something went wrong",
        description: msg,
        variant: "destructive",
      });
    }
  });

  const handleUsernameChange = (value: string) => {
    const sanitized = value.toLowerCase().replace(/[^a-z0-9_]/g, "");
    setFormData(prev => ({ ...prev, username: sanitized }));
    setUsernameStatus("idle");
    setErrors(prev => {
      const { username, ...rest } = prev;
      return rest;
    });

    if (sanitized.length >= 3) {
      setUsernameStatus("checking");
      checkUsernameMutation.mutate(sanitized);
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.username || formData.username.length < 3) {
      newErrors.username = "Username must be at least 3 characters";
    }
    if (formData.username.length > 20) {
      newErrors.username = "Username must be 20 characters or less";
    }
    if (usernameStatus === "taken") {
      newErrors.username = "This username is already taken";
    }

    if (!formData.displayName.trim()) {
      newErrors.displayName = "Please enter your name";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validateForm() && usernameStatus !== "checking") {
      createProfileMutation.mutate(formData);
    }
  };

  return (
    <motion.div 
      className="fixed inset-0 z-50 bg-[#e05841] flex flex-col"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/20">
        <h1 className="text-lg font-semibold text-white">Create Your Profile</h1>
        <button 
          onClick={onSkip}
          className="text-white/70 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="max-w-md mx-auto space-y-8">
          {/* Avatar */}
          <motion.div 
            className="flex flex-col items-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="relative">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center overflow-hidden">
                {authUser?.profileImageUrl ? (
                  <img 
                    src={authUser.profileImageUrl} 
                    alt="Profile" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-12 h-12 text-white" />
                )}
              </div>
              <button className="absolute bottom-0 right-0 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg">
                <Camera className="w-4 h-4 text-gray-700" />
              </button>
            </div>
            {authUser?.email && (
              <p className="text-white/80 text-sm mt-3">{authUser.email}</p>
            )}
          </motion.div>

          {/* Username */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <label className="block text-sm font-medium text-white mb-2">
              Username <span className="text-yellow-300">*</span>
            </label>
            <div className="relative">
              <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                value={formData.username}
                onChange={(e) => handleUsernameChange(e.target.value)}
                placeholder="Choose a unique username"
                className="pl-10 pr-10 bg-white border-white/40 text-gray-900 placeholder:text-gray-400"
                maxLength={20}
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {usernameStatus === "checking" && (
                  <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
                )}
                {usernameStatus === "available" && (
                  <Check className="w-5 h-5 text-green-600" />
                )}
                {usernameStatus === "taken" && (
                  <X className="w-5 h-5 text-red-600" />
                )}
              </div>
            </div>
            {errors.username && (
              <p className="text-yellow-200 text-sm mt-1 font-medium">{errors.username}</p>
            )}
            {usernameStatus === "available" && (
              <p className="text-green-200 text-sm mt-1 font-medium">Username is available!</p>
            )}
            <p className="text-white/70 text-xs mt-1">
              3-20 characters, lowercase letters, numbers, and underscores only
            </p>
          </motion.div>

          {/* Display Name */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <label className="block text-sm font-medium text-white mb-2">
              Full Name <span className="text-yellow-300">*</span>
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                value={formData.displayName}
                onChange={(e) => setFormData(prev => ({ ...prev, displayName: e.target.value }))}
                placeholder="Your full name"
                className="pl-10 bg-white border-white/40 text-gray-900 placeholder:text-gray-400"
              />
            </div>
            {errors.displayName && (
              <p className="text-yellow-200 text-sm mt-1 font-medium">{errors.displayName}</p>
            )}
          </motion.div>

          {/* XP Bonus */}
          <motion.div
            className="bg-white/20 border border-white/30 rounded-xl p-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-md">
                <span className="text-lg">⭐</span>
              </div>
              <div>
                <div className="text-white font-semibold">Complete Your Profile</div>
                <div className="text-white/80 text-sm">Earn +20 XP bonus!</div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-white/20">
        <div className="max-w-md mx-auto flex gap-3">
          <Button
            variant="outline"
            onClick={onSkip}
            className="flex-1 bg-transparent border-white text-white hover:bg-white/20"
          >
            Skip for now
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={createProfileMutation.isPending || usernameStatus === "checking"}
            className="flex-1 bg-white text-[#e05841] font-semibold hover:bg-white/90"
          >
            {createProfileMutation.isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              "Create Profile"
            )}
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
