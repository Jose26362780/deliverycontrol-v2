import { createAuthClient } from 'better-auth/client';

// Em dev o Vite faz proxy de /api -> http://localhost:3000 (vite.config.ts).
// Em prod, o Netlify faz proxy de /api/* -> Render (netlify.toml), portanto
// também é same-origin — cookies first-party, que o Safari/iOS exige
// (ITP bloqueia cookies de terceiros e a sessão perdia-se após o login).
// NÃO definir VITE_API_URL em produção; só usar em split direto (desktop).
const apiBaseUrl = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '');

export const betterAuthClient = createAuthClient({
  baseURL: apiBaseUrl || window.location.origin,
  fetchOptions: {
    credentials: 'include',
  },
});

/**
 * Controla o botão "Continuar com Google".
 * Local e produção usam clients OAuth separados, mas ambos podem ter o botão.
 * Defina VITE_GOOGLE_AUTH_ENABLED=false em um ambiente sem credenciais Google.
 */
export const isGoogleAuthEnabled = import.meta.env.VITE_GOOGLE_AUTH_ENABLED !== 'false';
