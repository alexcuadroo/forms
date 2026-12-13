/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_NAME?: string;
  readonly NEXT_PUBLIC_AUTH_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
