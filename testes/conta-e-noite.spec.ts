import { expect, test } from '@playwright/test';
import { simularBanco } from './banco-simulado';

test('já tenho conta: entrar, esqueci a senha e voltar à abertura', async ({ page }) => {
  await simularBanco(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'já tenho conta · entrar' }).click();
  await expect(page.getByRole('heading', { name: 'Que bom te ver.' })).toBeVisible();
  await page.getByRole('button', { name: 'esqueci a senha' }).click();
  await expect(page.getByRole('heading', { name: 'Senha nova, então.' })).toBeVisible();
  await page.getByRole('button', { name: 'voltar para entrar' }).click();
  await page.getByRole('button', { name: 'voltar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'o mundo merece sua curiosidade.' })).toBeVisible();
});

test('senha errada avisa na voz do miolo', async ({ page }) => {
  await simularBanco(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'já tenho conta · entrar' }).click();
  await page.getByPlaceholder('seu@email.com').fill('alguem@exemplo.com');
  await page.getByPlaceholder('senha · 8 letras ou mais').fill('senha errada');
  await page.getByRole('button', { name: 'entrar', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('E-mail ou senha não conferem.');
});

test('senha curta e e-mail torto avisam na voz do miolo, sem chamar o banco', async ({ page }) => {
  let chamouCadastro = false;
  page.on('request', (r) => { if (r.url().includes('/auth/v1/signup')) chamouCadastro = true; });
  await simularBanco(page, { aparelho: { 'miolo:primeira-vez': 'conta' } });
  await page.goto('/');
  await page.getByPlaceholder('seu@email.com').fill('alguem@');
  await page.getByPlaceholder('senha · 8 letras ou mais').fill('uma senha boa');
  await page.getByRole('button', { name: 'criar conta' }).click();
  await expect(page.getByRole('alert')).toHaveText('Confira o e-mail. Parece que falta alguma coisa.');
  await page.getByPlaceholder('seu@email.com').fill('alguem@exemplo.com');
  await page.getByPlaceholder('senha · 8 letras ou mais').fill('curta');
  await page.getByRole('button', { name: 'criar conta' }).click();
  await expect(page.getByRole('alert')).toHaveText('A senha precisa de 8 letras ou mais.');
  expect(chamouCadastro).toBe(false);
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
  await expect(page.getByText('edição de estreia').first()).toBeVisible();
  await expect(page.locator('.cortina')).toHaveCount(0);
});
