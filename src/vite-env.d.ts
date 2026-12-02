/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BACKEND_URL: string;
  readonly VITE_API_URL: string;
  readonly VITE_WS_URL: string;
  readonly VITE_CHAIN_ID: string;
  readonly VITE_PREDICTION_REGISTRY_ADDRESS: string;
  readonly VITE_POC_MOCK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
