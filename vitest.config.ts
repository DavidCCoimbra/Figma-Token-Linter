import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'plugin', include: ['src/**/*.test.ts'], exclude: ['src/panel/**'] } },
      { plugins: [vue()], test: { name: 'panel', include: ['src/panel/**/*.test.ts'], environment: 'happy-dom' } },
    ],
  },
})
