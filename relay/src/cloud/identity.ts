import { betterAuth } from 'better-auth';
import { emailOTP, jwt } from 'better-auth/plugins';
import { mcp, requireMcpAuth } from '@better-auth/mcp';
import { cimd } from '@better-auth/cimd';
import { fetchClientMetadataResource } from '@better-auth/cimd/node';
import nodemailer from 'nodemailer';
import type { Pool } from 'pg';
import { bearer, type Authenticator } from '../auth.js';
import type { ServerStore } from './servers.js';
import type { CloudSettings } from './settings.js';

/**
 * Accounts (Discord or an emailed code), browser sessions, and the OAuth 2.1 authorization server that MCP
 * clients use: dynamic client registration for 2025-era clients, Client ID Metadata Documents for current ones.
 */
export function createIdentity(settings: CloudSettings, db: Pool, log: (m: string) => void) {
  const mailer = settings.smtpUrl ? nodemailer.createTransport(settings.smtpUrl) : null;
  const resource = `${settings.publicUrl}/mcp`;

  const auth = betterAuth({
    appName: 'CraftMCP',
    baseURL: settings.publicUrl,
    basePath: '/api/auth',
    secret: settings.secret,
    database: db,
    trustedOrigins: [settings.publicUrl],
    socialProviders: settings.discord
      ? { discord: { clientId: settings.discord.clientId, clientSecret: settings.discord.clientSecret } }
      : {},
    session: { expiresIn: 60 * 60 * 24 * 30 },
    advanced: {
      cookiePrefix: 'craftmcp',
      ...(settings.clientIpHeader ? { ipAddress: { ipAddressHeaders: [settings.clientIpHeader] } } : {}),
    },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 600,
        async sendVerificationOTP({ email, otp }) {
          if (!mailer) {
            log(`sign-in code for ${email}: ${otp} (no SMTP_URL set, development only)`);
            return;
          }
          await mailer.sendMail({
            from: settings.mailFrom,
            to: email,
            subject: `CraftMCP sign-in code: ${otp}`,
            text: `Your CraftMCP sign-in code is ${otp}. It expires in 10 minutes.\n\n`
              + `CraftMCP のサインインコードは ${otp} です。10 分で使えなくなります。\n\n`
              + 'If you did not ask for this, ignore this email. / 心当たりがなければ、このメールは無視してください。',
          });
        },
      }),
      jwt(),
      mcp({
        loginPage: '/login',
        consentPage: '/consent',
        resource,
        allowDynamicClientRegistration: true,
        allowUnauthenticatedClientRegistration: true,
        // Desktop clients (Claude Code, Cursor, …) register http://localhost callbacks without saying they are native.
        clientRegistrationDefaultApplicationType: 'infer',
      }),
      cimd({ fetchClientMetadataResource, metadataProfile: 'mcp-2026-07-28' }),
    ],
  });
  return { auth, resource };
}

export type Identity = ReturnType<typeof createIdentity>;

/** MCP clients sign in with OAuth; server plugins use the token they got when paired. */
export function cloudAuthenticator(identity: Identity, servers: ServerStore): Authenticator {
  return {
    mcp: (serve) =>
      requireMcpAuth(identity.auth, async (request, claims) => {
        const owner = typeof claims.sub === 'string' ? claims.sub : '';
        const clientId = String(claims.azp ?? claims.client_id ?? 'oauth');
        return serve(request, { owner, clientId, token: bearer(request.headers.get('authorization')) ?? '' });
      }, { resource: identity.resource }),
    async agent(req) {
      const token = bearer(req.headers.authorization);
      if (!token?.startsWith('cmcp_')) return null;
      const server = await servers.byToken(token);
      return server ? { owner: server.ownerId, name: server.name } : null;
    },
  };
}
