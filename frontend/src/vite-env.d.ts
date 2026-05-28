/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_MAP_TILE_LAYER: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
