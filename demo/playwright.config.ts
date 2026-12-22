import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  outputDir: 'out/results',
  fullyParallel: true,
  use: { viewport: { width: 1920, height: 1100 } },
})
