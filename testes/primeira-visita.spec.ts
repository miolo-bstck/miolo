import { expect, test } from '@playwright/test';
import { estreiaTerminada, simularBanco } from './banco-simulado';

// O fluxo de primeira vez (caderno 026; pedido da Julia em 9 dez):
// abertura → estreia → conta → e-mail → nome → app com os menus.
// Quem já tem conta: abertura → entrar → app.

test('sem conta, o app abre na abertura, sem os menus', async ({ page }) => {
  await simularBanco(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'o mundo merece sua curiosidade.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'começar pela estreia' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'já tenho conta · entrar' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'principal' })).toHaveCount(0);
});

test('começar leva à estreia, sem menus e sem escolha de tempo', async ({ page }) => {
  await simularBanco(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'começar pela estreia' }).click();
  await expect(page.getByText('edição de estreia').first()).toBeVisible();
  await expect(page.getByText('nº 1')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'principal' })).toHaveCount(0);
  await expect(page.getByText('15 min')).toHaveCount(0);
  await expect(page.getByText('Termine os cartões da estreia')).toBeVisible();
});

test('quem fecha o app no meio da estreia volta para a estreia', async ({ page }) => {
  await simularBanco(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'começar pela estreia' }).click();
  await expect(page.getByText('edição de estreia').first()).toBeVisible();
  await page.reload();
  await expect(page.getByText('edição de estreia').first()).toBeVisible();
});

test('estreia terminada pede a conta; criar a conta pede o e-mail', async ({ page }) => {
  await simularBanco(page, { aparelho: { ...estreiaTerminada(), 'miolo:primeira-vez': 'estreia' } });
  await page.goto('/');
  await page.getByRole('button', { name: 'abrir a edição de hoje' }).click();
  await expect(page.getByRole('heading', { name: 'Agora, a sua conta.' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'principal' })).toHaveCount(0);

  await page.getByPlaceholder('seu@email.com').fill('alguem@exemplo.com');
  await page.getByPlaceholder('senha · 8 letras ou mais').fill('uma senha boa');
  await page.getByRole('button', { name: 'criar conta' }).click();
  await expect(page.getByRole('heading', { name: 'Confira o seu e-mail.' })).toBeVisible();
  await expect(page.getByText('alguem@exemplo.com')).toBeVisible();

  // Quem confirmou em outro lugar (no iPhone, o link abre no Safari) entra com a senha.
  await page.getByRole('button', { name: 'já confirmei · entrar' }).click();
  await expect(page.getByRole('heading', { name: 'Que bom te ver.' })).toBeVisible();
  await expect(page.getByPlaceholder('seu@email.com')).toHaveValue('alguem@exemplo.com');
});

test('conta nova sem nome: "como a gente te chama?" antes do app', async ({ page }) => {
  await simularBanco(page, { conta: { nome: null } });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Como a gente te chama?' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'principal' })).toHaveCount(0);
});

test('com conta e nome, o app abre direto, com os menus', async ({ page }) => {
  await simularBanco(page, { conta: { nome: 'Ju' } });
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'principal' })).toBeVisible();
  await expect(page.getByText('Edição de amostra')).toBeVisible();
});

test('sem internet, quem já tem conta abre o app mesmo assim', async ({ page }) => {
  await simularBanco(page, { conta: { nome: 'Ju' }, semInternet: true, aparelho: { 'miolo:nome': 'Ju' } });
  await page.goto('/');
  await expect(page.locator('.capa')).toBeVisible({ timeout: 10_000 });
});
