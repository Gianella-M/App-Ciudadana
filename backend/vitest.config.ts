import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    // Never pick up compiled artifacts under dist/ — they are stale
    // build output, not source tests.
    exclude: ['dist/**', 'node_modules/**'],
  },
})
