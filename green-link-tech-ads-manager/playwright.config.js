const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  projects: [
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'chromium-mobile', use: { ...devices['iPhone 13'] } }
  ],
  webServer: {
    command: 'python3 -m http.server 4173 --directory ..',
    cwd: __dirname,
    url: 'http://127.0.0.1:4173/green-link-tech-ads-manager/',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000
  }
});
