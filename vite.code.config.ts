import { defineConfig } from 'vite'

export default defineConfig({
  publicDir: false,
  build: {
    target: 'es2020',
    outDir: 'dist',
    emptyOutDir: false,
    minify: false,
    lib: { entry: 'src/main.ts', formats: ['iife'], name: 'tokenLinter', fileName: () => 'code.js' },
  },
})
