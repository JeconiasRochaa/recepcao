/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_DATABASE_URL?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
  /** Duração máxima da sessão, em horas (padrão 12). */
  readonly VITE_SESSION_HOURS?: string;
  readonly VITE_APPCHECK_SITE_KEY?: string;
  readonly VITE_LOGIN_DOMAIN?: string;
}
