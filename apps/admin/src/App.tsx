import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { createBrowserRouter, type RouteObject, RouterProvider } from 'react-router';
import { ToastProvider } from './components/ui';
import { ApiError } from './lib/api';
import { sessionQuery } from './lib/queries/session';
import { createRoutes } from './router';

type Router = ReturnType<typeof createBrowserRouter>;

/** One QueryClient per app. A 401 from any query means the session ended: back to sign-in. */
export function createQueryClient(getRouter: () => Router | undefined) {
  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        if (error instanceof ApiError && error.status === 401) {
          queryClient.setQueryData(sessionQuery.queryKey, null);
          const router = getRouter();
          const { pathname, search } = window.location;
          void router?.navigate(`/sign-in?next=${encodeURIComponent(pathname + search)}`);
        }
      },
    }),
    defaultOptions: {
      queries: {
        retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
        refetchOnWindowFocus: false,
        // Nothing to show at all: let the page's error screen take over. A 401 goes to sign-in
        // instead, and a failed refetch keeps the data already on screen.
        throwOnError: (error, query) =>
          !(error instanceof ApiError && error.status === 401) && query.state.data === undefined,
      },
    },
  });
  return queryClient;
}

/** The admin app. `createRouter` lets tests swap in a memory router. */
export function App({
  createRouter = (routes: RouteObject[]) => createBrowserRouter(routes),
}: {
  createRouter?: (routes: RouteObject[]) => Router;
}) {
  const [{ queryClient, router }] = useState(() => {
    // The query client needs the router (to redirect on 401) and the router needs the client.
    const holder: { router?: Router } = {};
    const queryClient = createQueryClient(() => holder.router);
    const router = createRouter(createRoutes(queryClient));
    holder.router = router;
    return { queryClient, router };
  });
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </QueryClientProvider>
  );
}
