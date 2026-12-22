import type { ErrorEvent } from '@sentry/react';

// The relay adds this tag only when SENTRY_DSN is set.
const dsn = document.querySelector<HTMLMetaElement>('meta[name="sentry-dsn"]')?.content;
const sentry = dsn ? import('@sentry/react') : null;

function scrub(event: ErrorEvent): ErrorEvent {
  delete event.user;
  delete event.breadcrumbs;
  delete event.extra;
  if (event.request) event.request = { url: event.request.url?.split(/[?#]/)[0] };
  for (const e of event.exception?.values ?? []) if (e.value) e.value = e.value.slice(0, 300);
  return event;
}

void sentry?.then((Sentry) =>
  Sentry.init({
    dsn,
    initialScope: { tags: { service: 'web' } },
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
    maxBreadcrumbs: 0,
    tracesSampleRate: 0,
    beforeSend: scrub,
  }),
);
