/// <reference types="vite/client" />

declare module '*.css';

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  /**
   * "false" esconde o botão "Continuar com Google".
   * Use true no local (client OAuth de localhost) e em produção.
   * Use false quando o ambiente não tiver credenciais Google configuradas.
   */
  readonly VITE_GOOGLE_AUTH_ENABLED?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
