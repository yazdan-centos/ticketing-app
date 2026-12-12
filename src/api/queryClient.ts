import { QueryClient } from '@tanstack/react-query';
import { ApiRequestError } from './errors';

export const createQueryClient = (): QueryClient =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          const status = error instanceof ApiRequestError ? error.status : 0;
          if (status >= 400 && status < 500) return false; // client errors will not heal by retrying
          return failureCount < 2;
        },
      },
      mutations: { retry: false },
    },
  });
