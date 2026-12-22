import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/acceptance/slice-4',
  forbidOnly: true,
  fullyParallel: true,
  reporter: 'list',
  use: { viewport: { width: 320, height: 900 } },
})
