import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import './styles.css';
import './errorTracking';
import { I18nProvider, initialLang, splitLang } from './i18n';
import { preloadPage, routes } from './routes';

// After a deploy, a page opened before it asks for code files that are gone (or briefly missing while the site
// restarts). Load the page again once instead of showing it empty.
window.addEventListener('vite:preloadError', (e) => {
  const last = Number(sessionStorage.getItem('craftmcp-reloaded') ?? 0);
  if (Date.now() - last < 30_000) return;
  e.preventDefault();
  sessionStorage.setItem('craftmcp-reloaded', String(Date.now()));
  location.reload();
});

const router = createBrowserRouter(routes);
const root = document.getElementById('root')!;
const app = (
  <StrictMode>
    <I18nProvider initial={initialLang}>
      <RouterProvider router={router} />
    </I18nProvider>
  </StrictMode>
);

// What the page shows first is loaded before it is drawn (in English if that fails). The public pages come with
// their content in the HTML (prerender.tsx), which React then takes over as it is.
void preloadPage(splitLang(location.pathname).path, initialLang()).catch(() => undefined).then(() => {
  if (root.hasChildNodes()) hydrateRoot(root, app);
  else createRoot(root).render(app);
});
