import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/acceptance',
  testMatch: '**/*.spec.ts',
  forbidOnly: true,
  fullyParallel: true,
  reporter: 'list',
  use: { viewport: { width: 320, height: 900 } },
})
