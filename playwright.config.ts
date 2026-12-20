import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  timeout: 25000,
  use: {
    viewport: { width: 1366, height: 900 },
    acceptDownloads: true,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH, args: ['--disable-gpu'] },
  },
})
