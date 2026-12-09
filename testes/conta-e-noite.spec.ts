import { expect, test } from '@playwright/test';
import { simularBanco } from './banco-simulado';

test('já tenho conta: entrar, esqueci a senha e voltar à abertura', async ({ page }) => {
  await simularBanco(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'já tenho conta' }).click();
  await expect(page.getByRole('heading', { name: 'Que bom te ver de volta.' })).toBeVisible();
  await page.getByLabel('e-mail').fill('alguem@exemplo.com');
  await page.getByRole('button', { name: 'esqueci a senha' }).click();
  await expect(page.getByRole('status')).toBeVisible();
  await page.getByRole('button', { name: 'voltar' }).click();
  await expect(page.getByRole('button', { name: 'começar pela estreia' })).toBeVisible();
});

test('senha errada avisa na voz do miolo', async ({ page }) => {
  await simularBanco(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'já tenho conta' }).click();
  await page.getByLabel('e-mail').fill('alguem@exemplo.com');
  await page.getByLabel('senha', { exact: true }).fill('senha errada');
  await page.getByRole('button', { name: 'entrar', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('E-mail ou senha não conferem.');
});

test('a noite troca o tema da página inteira', async ({ page }) => {
  await simularBanco(page, { conta: { nome: 'Ju' } });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'dia');
  await page.getByRole('button', { name: 'ver à noite' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'noite');
});

test('a troca de tela passa pela cortina de azulejos', async ({ page }) => {
  await simularBanco(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.getByRole('button', { name: 'começar pela estreia' }).click();
  await expect(page.locator('.cortina')).toBeVisible();
  await expect(page.getByText('edição de estreia · nº 0')).toBeVisible();
  await expect(page.locator('.cortina')).toHaveCount(0);
});
