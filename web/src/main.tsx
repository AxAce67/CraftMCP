import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Outlet, ScrollRestoration } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import './styles.css';
import './errorTracking';
import { I18nProvider, initialLang, loadLang } from './i18n';
import { DashboardLayout, PublicLayout } from './components/layout';
import { InAddressLang, ToAddressLang } from './components/links';
import Home from './pages/Home';
import Docs from './pages/Docs';
import Download from './pages/Download';
import Status from './pages/Status';
import { Privacy, Terms } from './pages/Legal';
import { Consent, Login, NotFound, Pair, Welcome } from './pages/Auth';
import { ActivityPage, Apps, ApprovalsPage, Overview, ServerPage, SettingsPage, ProjectsPage } from './pages/Dashboard';
import { AdminPage } from './pages/Admin';

// After a deploy, a page opened before it asks for code files that are gone (or briefly missing while the site
// restarts). Load the page again once instead of showing it empty.
window.addEventListener('vite:preloadError', (e) => {
  const last = Number(sessionStorage.getItem('craftmcp-reloaded') ?? 0);
  if (Date.now() - last < 30_000) return;
  e.preventDefault();
  sessionStorage.setItem('craftmcp-reloaded', String(Date.now()));
  location.reload();
});

/** Every page: a new page starts at the top, going back returns to where you were. */
function Root() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}

const router = createBrowserRouter([{ element: <Root />, children: [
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
] }]);

// The text of the language shown first is loaded before anything is drawn (English if that fails).
void loadLang(initialLang()).catch(() => undefined).then(() => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <RouterProvider router={router} />
    </I18nProvider>
  </StrictMode>,
));
