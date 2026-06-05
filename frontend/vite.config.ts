/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  // WU4: add Vitest config so React component tests can run.
  // - environment: jsdom so the DOM exists for render() and @testing-library.
  // - setupFiles: register @testing-library/jest-dom matchers
  //   (toBeInTheDocument, toHaveTextContent, ...) and call cleanup() after
  //   each test so DOM nodes do not leak between tests.
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    globals: false,
    css: false,
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'mask-icon.svg'],
      manifest: {
        name: 'Fósiles Urbanos Corrientes',
        short_name: 'Fósiles Urbanos',
        description: 'Plataforma de ciencia ciudadana para registro de fósiles urbanos',
        theme_color: '#8B7355',
        background_color: '#F5F5DC',
        display: 'standalone',
        icons: [
          {
            src: '/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      }
    }
  }
})
