/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  /** Legacy JWT “anon” key from Supabase API settings */
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** New publishable key (sb_publishable_…) — used if anon key is unset */
  readonly VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY?: string;
  readonly VITE_API_URL: string;
  /** Set to "true" to show demo login (dev only). */
  readonly VITE_DEMO_LOGIN_ENABLED?: string;
  /** Must match backend DEMO_BEARER_TOKEN when using demo mode. */
  readonly VITE_DEMO_BEARER_TOKEN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
