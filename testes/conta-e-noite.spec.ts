import { expect, test } from '@playwright/test';
import { simularBanco } from './banco-simulado';

test.beforeEach(async ({ page }) => {
  await simularBanco(page);
  await page.addInitScript(() => localStorage.setItem('miolo:estreia-feita', '2026-12-09T10:00:00Z'));
});

test('seu miolo sem conta mostra criar conta, entrar e esqueci a senha', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'seu miolo' }).click();
  await expect(page.getByRole('heading', { name: 'Quem é você?' })).toBeVisible();
  await page.getByRole('button', { name: 'já tenho conta · entrar' }).click();
  await page.getByRole('button', { name: 'esqueci a senha' }).click();
  await expect(page.getByRole('heading', { name: 'Senha nova, então.' })).toBeVisible();
});

test('senha curta não chega ao banco', async ({ page }) => {
  let chamouCadastro = false;
  page.on('request', (r) => { if (r.url().includes('/auth/v1/signup')) chamouCadastro = true; });
  await page.goto('/');
  await page.getByRole('button', { name: 'seu miolo' }).click();
  await page.getByPlaceholder('seu@email.com').fill('alguem@exemplo.com');
  await page.getByPlaceholder('senha · 8 letras ou mais').fill('curta');
  await page.getByRole('button', { name: 'criar conta' }).click();
  await expect(page.locator('#conta-senha:invalid')).toHaveCount(1);
  expect(chamouCadastro).toBe(false);
});

test('a noite troca o tema da página inteira', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'dia');
  await page.getByRole('button', { name: 'ver à noite' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'noite');
});
