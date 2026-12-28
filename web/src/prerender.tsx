import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from 'react-router';
import { I18nProvider, type Lang } from './i18n';
import { SITE_ORIGIN } from './origin';
import { preloadPage, routes } from './routes';

/** The HTML of a public page, as the browser draws it first. Runs during the build (scripts/prerender.mjs). */
export async function render(lang: Lang, path: string): Promise<string> {
  await preloadPage(path, lang);
  const { query, dataRoutes } = createStaticHandler(routes);
  const context = await query(new Request(`${SITE_ORIGIN}/${lang}${path === '/' ? '' : path}`));
  if (context instanceof Response) throw new Error(`${lang} ${path} leads to another page`);
  return renderToString(
    <StrictMode>
      <I18nProvider initial={() => lang}>
        <StaticRouterProvider router={createStaticRouter(dataRoutes, context)} context={context} hydrate={false} />
      </I18nProvider>
    </StrictMode>,
  );
}
