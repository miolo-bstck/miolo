import { defineConfig, devices } from '@playwright/test';

// miolo. · testes no navegador. Rodam contra o app compilado (npm run build + preview),
// com o banco simulado em testes/banco-simulado.ts. Celular primeiro, como o miolo.
export default defineConfig({
  testDir: 'testes',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    serviceWorkers: 'block',
    // Sem animação por padrão, para os testes não esperarem azulejo; um teste liga de propósito.
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    // Fora do GitHub, dá para apontar um Chrome já instalado: CHROME_PATH=/caminho/do/chrome
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  projects: [
    { name: 'celular', use: { ...devices['Pixel 7'] } },
    { name: 'computador', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
