import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { isUnauthorized } from "@/lib/api";

export function createQueryClient(onSessionExpired: () => void) {
  // A 401 only means "session expired" when a user is cached. Anything else
  // (first visit, network error, 500) leaves the cache alone.
  const handleError = (error: Error) => {
    if (!isUnauthorized(error)) return;
    if (!queryClient.getQueryData(["auth", "me"])) return;
    queryClient.clear();
    onSessionExpired();
  };

  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        // A 401 on the login form is a wrong password, not an expired session.
        if (!mutation.meta?.skipSessionCheck) handleError(error);
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        retry: 1,
      },
    },
  });

  return queryClient;
}
