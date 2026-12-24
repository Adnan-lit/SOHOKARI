import { QueryClient } from "@tanstack/react-query";

/** The website's one query cache. The auth store clears it whenever the signed-in person changes. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
  },
});
