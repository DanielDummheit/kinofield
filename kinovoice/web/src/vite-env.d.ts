/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_KV_API_BASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
