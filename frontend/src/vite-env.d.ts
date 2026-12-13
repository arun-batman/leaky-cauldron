/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SCORE_MODE?: 'auto' | 'local' | 'remote';
  readonly VITE_API_BASE?: string;
  readonly VITE_BASE_PATH?: string;
}
