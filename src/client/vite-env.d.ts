/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "true" when running `npm run dev:client` (local UI work against the mock server). */
  readonly VITE_MOCK?: string;
}
