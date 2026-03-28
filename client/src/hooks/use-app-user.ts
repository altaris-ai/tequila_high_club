import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./use-auth";
import { apiRequest } from "@/lib/queryClient";

export interface AppUser {
  id: number;
  username: string;
  displayName: string | null;
  avatar: string | null;
  email: string | null;
  bio: string | null;
  location: string | null;
  website: string | null;
  favoriteTequila: string | null;
  isVerified: boolean;
  category: string;
  xp: number;
  level: number;
  streakDays: number;
  subscriptionTier: string;
  postCount: number;
  followerCount: number;
  followingCount: number;
}

export function useAppUser() {
  const { user: authUser, isLoading: authLoading, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const { data: appUser, isLoading: profileLoading, error } = useQuery<AppUser>({
    queryKey: ["/api/users/me"],
    queryFn: async () => {
      const res = await fetch("/api/users/me", { credentials: "include" });
      if (res.status === 404) {
        return null as any;
      }
      if (res.status === 401) {
        return null as any;
      }
      if (!res.ok) throw new Error("Failed to load profile");
      return res.json();
    },
    enabled: isAuthenticated,
    retry: false,
    staleTime: 1000 * 60 * 2,
  });

  const updateProfile = useMutation({
    mutationFn: async (updates: Partial<AppUser>) => {
      const res = await apiRequest("PATCH", "/api/users/me", updates);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users/me"] });
    },
  });

  const needsProfileSetup = isAuthenticated && !authLoading && !profileLoading && !appUser;

  return {
    user: appUser ?? null,
    authUser: authUser ?? null,
    userId: appUser?.id ?? null,
    isLoading: authLoading || (isAuthenticated && profileLoading),
    isAuthenticated,
    hasProfile: !!appUser,
    needsProfileSetup,
    error,
    updateProfile,
  };
}
