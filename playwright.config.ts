import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'

const hasChrome = existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe')
  || existsSync('C:/Program Files (x86)/Google/Chrome/Application/chrome.exe')

export default defineConfig({
  testDir: './tests',
  timeout: 90_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'artifacts/playwright-report', open: 'never' }]],
  outputDir: 'artifacts/test-results',
  use: {
    baseURL: 'http://localhost:5173',
    channel: process.env.PLAYWRIGHT_CHANNEL || (hasChrome ? 'chrome' : 'msedge'),
    headless: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop-chrome',
      testMatch: '**/invitation.desktop.spec.ts',
      use: { viewport: { width: 1440, height: 1000 }, reducedMotion: 'no-preference' },
    },
    {
      name: 'mobile-chrome',
      testMatch: '**/invitation.mobile.spec.ts',
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' },
    },
  ],
  webServer: {
    command: 'npm run dev -- --host localhost --port 5173 --strictPort',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 25_000,
  },
})
