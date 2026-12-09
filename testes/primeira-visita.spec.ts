import { expect, test } from '@playwright/test';
import { simularBanco } from './banco-simulado';

test('quem chega pela primeira vez recebe a estreia, sem escolha de tempo', async ({ page }) => {
  await simularBanco(page);
  await page.goto('/');
  await expect(page.getByText('edição de estreia').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'pra começar' })).toBeVisible();
  await expect(page.getByText('15 min')).toHaveCount(0);
});

test('quem já fez a estreia e não tem edição publicada vê a amostra', async ({ page }) => {
  await simularBanco(page);
  await page.addInitScript(() => localStorage.setItem('miolo:estreia-feita', '2026-12-09T10:00:00Z'));
  await page.goto('/');
  await expect(page.getByText('Edição de amostra')).toBeVisible();
});

test('sem internet, o app abre mesmo assim (nunca tela em branco)', async ({ page }) => {
  await simularBanco(page, { semInternet: true });
  await page.addInitScript(() => localStorage.setItem('miolo:estreia-feita', '2026-12-09T10:00:00Z'));
  await page.goto('/');
  await expect(page.locator('.capa')).toBeVisible({ timeout: 10_000 });
});
