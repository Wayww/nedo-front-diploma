import { defineConfig, devices } from '@playwright/test'

const port = process.env.DSS_E2E_WEB_PORT ?? '5276'
const apiPort = process.env.DSS_E2E_API_PORT ?? '4276'
export default defineConfig({
  testDir: './tests/e2e',
  outputDir: `test-results/${port}`,
  workers: 2,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: process.env.DSS_E2E_PREVIEW === 'true' ? 'npm run dev:mock -- --preview' : 'npm run dev:mock',
    url: `http://127.0.0.1:${port}`,
    env: { DSS_MOCK_PORT: apiPort, DSS_MOCK_WEB_PORT: String(port), DSS_MOCK_ANALYSIS_MS: '2700', DSS_MOCK_BRIEF: 'true' },
  },
})
