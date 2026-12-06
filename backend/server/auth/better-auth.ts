import { betterAuth as createBetterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { hashPassword, verifyPassword } from 'better-auth/crypto';
import bcrypt from 'bcryptjs';
import { getPrismaClient } from '../db/prisma';

// Better Auth é o fluxo oficial (cookie + PostgreSQL + Google).
// Usa o Prisma adapter para operar nas MESMAS tabelas do schema
// (users/accounts/sessions/verifications em snake_case).
// O Pool cru ("pg") usaria tabelas singulares inexistentes e quebrava o login.
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL é obrigatório para o Better Auth.');
}

const secret = process.env.BETTER_AUTH_SECRET;
if (!secret || secret.length < 32) {
  throw new Error('BETTER_AUTH_SECRET deve ter pelo menos 32 caracteres.');
}

const isSecureContext = (process.env.BETTER_AUTH_URL || '').startsWith('https://');

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
// Google é OPCIONAL: o login por e-mail/senha funciona sem ele.
// Assim o ambiente local não depende das credenciais de produção.
const googleEnabled = Boolean(googleClientId && googleClientSecret);

// FRONTEND_URL pode conter várias origens separadas por vírgula.
const frontendOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const betterAuth = createBetterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret,
  database: prismaAdapter(getPrismaClient(), { provider: 'postgresql' }),
  trustedOrigins: [
    ...frontendOrigins,
    process.env.BETTER_AUTH_URL || 'http://localhost:3000',
  ].filter(Boolean) as string[],
  emailAndPassword: {
    enabled: true,
    // Sem provedor de e-mail configurado ainda; exigir verificação
    // bloquearia o login. Reative quando houver Resend/SMTP.
    requireEmailVerification: false,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    password: {
      hash: (password) => hashPassword(password),
      verify: async ({ hash, password }) => {
        // Hashes legados da migração do JSON usam bcrypt ($2a$/$2b$).
        if (hash.startsWith('$2a$') || hash.startsWith('$2b$')) {
          return bcrypt.compare(password, hash);
        }
        return verifyPassword({ hash, password });
      },
    },
  },
  socialProviders: googleEnabled
    ? {
        google: {
          clientId: googleClientId as string,
          clientSecret: googleClientSecret as string,
          // A cada login Google, atualiza nome/foto (users.image) a partir do
          // perfil Google — a foto mostrada na app mantém-se atual e permanente.
          overrideUserInfoOnSignIn: true,
        },
      }
    : {},
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  advanced: {
    useSecureCookies: isSecureContext,
    // Frontend (Netlify) e backend (Render) são sites diferentes.
    // O cookie de state/PKCE é gravado via fetch cross-site (POST do Netlify)
    // e lido no callback (navegação top-level no backend), por isso precisa de
    // SameSite=None + Secure. NÃO usar `partitioned` aqui: cookie particionado
    // fica preso à partição do site de origem (netlify.app) e não é enviado no
    // callback (top-level no backend) — geraria `?error=state_mismatch` sempre.
    // Em dev (http://localhost) mantém o padrão Lax, pois
    // SameSite=None exige Secure/HTTPS.
    ...(isSecureContext
      ? {
          defaultCookieAttributes: {
            sameSite: 'none',
            secure: true,
          },
        }
      : {}),
  },
});
