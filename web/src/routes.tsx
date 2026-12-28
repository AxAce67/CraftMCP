import { Outlet, ScrollRestoration, type RouteObject } from 'react-router';
import { DashboardLayout, PublicLayout } from './components/layout';
import { InAddressLang, ToAddressLang } from './components/links';
import Home from './pages/Home';
import { loadLang, type Lang } from './i18n';
import Docs, { preloadDocs } from './pages/Docs';
import Download from './pages/Download';
import Status from './pages/Status';
import { preloadLegal, Privacy, Terms } from './pages/Legal';
import { Consent, Login, NotFound, Pair, Welcome } from './pages/Auth';
import { ActivityPage, Apps, ApprovalsPage, Overview, ServerPage, SettingsPage, ProjectsPage } from './pages/Dashboard';
import { AdminPage } from './pages/Admin';

/** Every page: a new page starts at the top, going back returns to where you were. */
function Root() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}

export const routes: RouteObject[] = [{ element: <Root />, children: [
  {
    element: <PublicLayout />,
    children: [
      {
        path: '/:lang',
        element: <InAddressLang />,
        children: [
          { index: true, element: <Home /> },
          { path: 'docs', element: <Docs /> },
          { path: 'docs/:slug', element: <Docs /> },
          { path: 'download', element: <Download /> },
          { path: 'status', element: <Status /> },
          { path: 'terms', element: <Terms /> },
          { path: 'privacy', element: <Privacy /> },
          { path: '*', element: <NotFound /> },
        ],
      },
      ...['/', '/docs', '/docs/:slug', '/download', '/status', '/terms', '/privacy']
        .map((path) => ({ path, element: <ToAddressLang /> })),
      { path: '*', element: <NotFound /> },
    ],
  },
  { path: '/login', element: <Login /> },
  { path: '/pair', element: <Pair /> },
  { path: '/consent', element: <Consent /> },
  { path: '/welcome', element: <Welcome /> },
  {
    path: '/dashboard',
    element: <DashboardLayout />,
    children: [
      { index: true, element: <Overview /> },
      { path: 'servers/:id', element: <ServerPage /> },
      { path: 'servers/:id/:tab', element: <ServerPage /> },
      { path: 'approvals', element: <ApprovalsPage /> },
      { path: 'activity', element: <ActivityPage /> },
      { path: 'apps', element: <Apps /> },
      { path: 'admin', element: <AdminPage /> },
      { path: 'projects', element: <ProjectsPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'settings/:tab', element: <SettingsPage /> },
    ],
  },
] }];

/** Loads what the page at this address (without its language) shows from the start, so it is drawn whole at once. */
export async function preloadPage(path: string, lang: Lang): Promise<void> {
  await loadLang(lang);
  if (/^\/docs(\/|$)/.test(path)) await preloadDocs(lang);
  if (path === '/terms' || path === '/privacy') await preloadLegal(lang);
}
