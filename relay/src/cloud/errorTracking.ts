import type { ErrorEvent } from '@sentry/node';

function scrub(event: ErrorEvent): ErrorEvent {
  delete event.user;
  delete event.breadcrumbs;
  delete event.extra;
  if (event.request) event.request = { method: event.request.method, url: event.request.url?.split(/[?#]/)[0] };
  for (const e of event.exception?.values ?? []) if (e.value) e.value = e.value.slice(0, 300);
  return event;
}

/** Off unless SENTRY_DSN is set, so self-hosted relays send nothing anywhere. */
export async function startErrorTracking(dsn: string | undefined) {
  if (!dsn) return;
  const Sentry = await import('@sentry/node');
  Sentry.init({
    dsn,
    environment: process.env.SENTRY_ENVIRONMENT || 'production',
    initialScope: { tags: { service: 'relay' } },
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
    maxBreadcrumbs: 0,
    tracesSampleRate: 0,
    beforeSend: scrub,
  });
}

export function reportError(error: unknown) {
  if (process.env.SENTRY_DSN) void import('@sentry/node').then((Sentry) => Sentry.captureException(error));
}
