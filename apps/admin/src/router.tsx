import type { QueryClient } from '@tanstack/react-query';
import { type LoaderFunctionArgs, redirect, type RouteObject } from 'react-router';
import { AppShell } from './components/layout/AppShell';
import { Spinner } from './components/ui';
import { PageError } from './components/layout/PageError';
import { sessionQuery } from './lib/queries/session';
import { safeNextPath } from './lib/safe-next';
import { About } from './routes/About';
import { CreativeMedia } from './routes/CreativeMedia';
import { Experience } from './routes/Experience';
import { ExperienceEntryPage } from './routes/ExperienceEntry';
import { MediaLibrary } from './routes/MediaLibrary';
import { Messages } from './routes/Messages';
import { Overview } from './routes/Overview';
import { ProfileHero } from './routes/ProfileHero';
import { Projects } from './routes/Projects';
import { Settings } from './routes/Settings';
import { SignIn } from './routes/SignIn';
import { Skills } from './routes/Skills';

/**
 * Route table. The signed-in area checks the session first and sends visitors to
 * `/sign-in?next=<where they were going>` (docs/PLAN.md §9).
 */
export function createRoutes(queryClient: QueryClient): RouteObject[] {
  const requireAdmin = async ({ request }: LoaderFunctionArgs) => {
    const admin = await queryClient.ensureQueryData(sessionQuery);
    if (!admin) {
      const url = new URL(request.url);
      const next = url.pathname + url.search;
      throw redirect(next === '/' ? '/sign-in' : `/sign-in?next=${encodeURIComponent(next)}`);
    }
    return null;
  };

  const skipIfSignedIn = async ({ request }: LoaderFunctionArgs) => {
    const admin = await queryClient.fetchQuery(sessionQuery);
    if (admin) throw redirect(safeNextPath(new URL(request.url).searchParams.get('next')));
    return null;
  };

  return [
    {
      path: '/sign-in',
      loader: skipIfSignedIn,
      element: <SignIn />,
      hydrateFallbackElement: <PageLoading />,
    },
    {
      path: '/',
      loader: requireAdmin,
      hydrateFallbackElement: <PageLoading />,
      element: <AppShell />,
      children: [
        {
          // A page whose data can't load shows this inside the shell (sidebar stays usable).
          errorElement: <PageError />,
          children: [
            { index: true, element: <Overview /> },
            { path: 'profile-and-hero', element: <ProfileHero /> },
            { path: 'about', element: <About /> },
            { path: 'experience', element: <Experience /> },
            { path: 'experience/new', element: <ExperienceEntryPage /> },
            { path: 'experience/:id', element: <ExperienceEntryPage /> },
            { path: 'skills', element: <Skills /> },
            { path: 'projects', element: <Projects /> },
            { path: 'creative-and-media', element: <CreativeMedia /> },
            { path: 'media-library', element: <MediaLibrary /> },
            { path: 'messages', element: <Messages /> },
            { path: 'settings', element: <Settings /> },
            { path: '*', loader: () => redirect('/') },
          ],
        },
      ],
    },
  ];
}

/** Shown while the session is checked on first load. */
function PageLoading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="grid min-h-dvh place-items-center bg-bg text-muted"
    >
      <Spinner className="size-6" />
    </div>
  );
}
