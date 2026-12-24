import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { apiClient, isUnauthorized } from "@/lib/api";
import type { User } from "@/types";

export function useAuth() {
  const queryClient = useQueryClient();
  const router = useRouter();

  const {
    data: user,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => apiClient.get<User>("/auth/me"),
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const logout = async () => {
    try {
      await apiClient.post("/auth/logout", {});
    } catch (logoutError) {
      // An already expired session is as good as logged out.
      if (!isUnauthorized(logoutError)) throw logoutError;
    }
    queryClient.clear();
    router.push("/login");
  };

  return {
    user: user ?? null,
    isLoading,
    isAuthenticated: !!user,
    // The API could not say whether there is a session (network error, 500).
    isUnavailable: !user && !!error && !isUnauthorized(error),
    retry: () => refetch(),
    logout,
  };
}
