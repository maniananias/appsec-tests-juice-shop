import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;

// ATENÇÃO: aponte apenas para uma instância local do Juice Shop.
// Executar estes testes contra sistemas de terceiros sem autorização é crime.
const BASE_URL = process.env.JUICE_SHOP_URL ?? 'http://localhost:3000';

if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(BASE_URL) && !process.env.ALLOW_REMOTE_TARGET) {
  throw new Error(
    `Alvo recusado: ${BASE_URL}. Os testes só rodam contra localhost. ` +
      'Defina ALLOW_REMOTE_TARGET=1 apenas se você tiver autorização por escrito para testar esse alvo.',
  );
}

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: 1,
  timeout: 45_000,

  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },

  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
