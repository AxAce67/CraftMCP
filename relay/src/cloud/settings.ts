import { fileURLToPath } from 'node:url';

export interface OAuthApp { clientId: string; clientSecret: string }

/** Settings of the hosted relay, from environment variables. */
export interface CloudSettings {
  /** Public origin, e.g. https://craftmcp.aki.sh (no trailing slash). */
  publicUrl: string;
  databaseUrl: string;
  /** Signs sessions and tokens. At least 32 characters. */
  secret: string;
  discord?: OAuthApp;
  github?: OAuthApp;
  google?: OAuthApp;
  /** smtps://user:pass@host:465. Without it, sign-in codes are written to the log (development only). */
  smtpUrl?: string;
  mailFrom: string;
  /** Header with the client's address set by the reverse proxy in front (e.g. cf-connecting-ip). Empty: the socket's. */
  clientIpHeader?: string;
  /** The built website (web/dist). */
  webRoot?: string;
  sentryDsn?: string;
  umami?: { src: string; websiteId: string };
  /** GitHub repository (owner/name) whose releases the download page lists. */
  releasesRepo?: string;
  /** Accounts (verified email addresses, lower case) that see the site's own numbers, such as downloads. */
  admins?: string[];
  /** The status checks (Kener) the status page reads. */
  statusUrl?: string;
  /** Modrinth project (id or slug) whose downloads the admin page shows. */
  modrinthProject?: string;
  /** How long a server must stay disconnected before it is reported offline (tests use a short one). */
  offlineAfterMs?: number;
}

export function cloudSettings(env: NodeJS.ProcessEnv): CloudSettings {
  const need = (name: string) => {
    const v = env[name]?.trim();
    if (!v) throw new Error(`${name} is required in cloud mode`);
    return v;
  };
  const publicUrl = need('CRAFTMCP_PUBLIC_URL').replace(/\/+$/, '');
  const secret = need('BETTER_AUTH_SECRET');
  if (secret.length < 32) throw new Error('BETTER_AUTH_SECRET must be at least 32 characters');
  // Each sign-in provider is on when both of its variables are set.
  const app = (prefix: string): OAuthApp | undefined => {
    const clientId = env[`${prefix}_CLIENT_ID`]?.trim();
    const clientSecret = env[`${prefix}_CLIENT_SECRET`]?.trim();
    return clientId && clientSecret ? { clientId, clientSecret } : undefined;
  };
  return {
    publicUrl,
    databaseUrl: need('DATABASE_URL'),
    secret,
    discord: app('DISCORD'),
    github: app('GITHUB'),
    google: app('GOOGLE'),
    smtpUrl: env.SMTP_URL?.trim() || undefined,
    mailFrom: env.MAIL_FROM?.trim() || 'CraftMCP <noreply@craftmcp.aki.sh>',
    clientIpHeader: env.CRAFTMCP_CLIENT_IP_HEADER?.trim().toLowerCase() || undefined,
    releasesRepo: env.CRAFTMCP_RELEASES_REPO?.trim() || undefined,
    statusUrl: env.CRAFTMCP_STATUS_URL?.trim().replace(/\/+$/, '') || undefined,
    modrinthProject: env.CRAFTMCP_MODRINTH_PROJECT?.trim() || undefined,
    admins: (env.CRAFTMCP_ADMIN_EMAILS ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean),
    webRoot: env.CRAFTMCP_WEB_ROOT?.trim() || fileURLToPath(new URL('../../../web/dist', import.meta.url)),
    sentryDsn: env.SENTRY_DSN?.trim() || undefined,
    umami: env.UMAMI_SRC?.trim() && env.UMAMI_WEBSITE_ID?.trim()
      ? { src: env.UMAMI_SRC.trim(), websiteId: env.UMAMI_WEBSITE_ID.trim() }
      : undefined,
  };
}
