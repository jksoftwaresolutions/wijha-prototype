import { defineConfig } from '@playwright/test'

/**
 * End-to-end tests run against the production build, served by `vite preview`.
 * They use the browser already installed on the machine (Edge on Windows,
 * Chrome elsewhere via PW_CHANNEL), so nothing is downloaded.
 */
const PORT = 4173

export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.PW_CHANNEL ?? 'msedge',
    viewport: { width: 1440, height: 900 },
    locale: 'ar',
    trace: 'retain-on-failure',
    // Software WebGL keeps the 3D scene stable in headless runs.
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 180_000,
  },
})
