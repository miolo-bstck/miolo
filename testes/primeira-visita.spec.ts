import { expect, test } from '@playwright/test';
import { estreia, estreiaTerminada, simularBanco } from './banco-simulado';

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
  await expect(page.getByText('Para abrir a edição de hoje, falta')).toBeVisible();
});

test('ler e levar bastam: os cartões ficam feitos e a estreia abre a edição de hoje', async ({ page }) => {
  await simularBanco(page, { aparelho: { 'miolo:primeira-vez': 'estreia' } });
  await page.goto('/');
  // Palavra: só ler.
  await page.getByRole('button', { name: /A palavra miolo/ }).click();
  await expect(page.getByText('falta os cartões Coisas que têm miolo, Pergunta de levar e Como funciona.')).toBeVisible();
  // Pergunta de levar: levar comigo.
  await page.getByRole('button', { name: /Pergunta de levar/ }).click();
  await page.getByRole('button', { name: 'levar comigo' }).click();
  // Como funciona: entendi.
  await page.getByRole('button', { name: /Como funciona/ }).click();
  await page.getByRole('button', { name: 'entendi' }).click();
  await expect(page.getByText('falta o cartão Coisas que têm miolo.')).toBeVisible();
  // Coisas que têm miolo é um jogo: fica feito ao terminar. Aqui, simulamos o fim.
  await page.evaluate((id) => {
    localStorage.setItem(`miolo:feito:2026-12-09:${id}`, JSON.stringify({ feito: true }));
    window.dispatchEvent(new CustomEvent('miolo:feito'));
  }, 'a1f4d771-a267-4e54-b1f3-d0f2e91b3f0a');
  await page.getByRole('button', { name: 'abrir a edição de hoje' }).click();
  await expect(page.getByRole('heading', { name: 'Agora, a sua conta.' })).toBeVisible();
});

test('guardar sem conta e fechar a folha não diz que foi para o álbum', async ({ page }) => {
  await simularBanco(page, { aparelho: { 'miolo:primeira-vez': 'estreia' } });
  await page.goto('/');
  await page.getByRole('button', { name: /A palavra miolo/ }).click();
  await page.getByRole('button', { name: 'guardar no álbum' }).click();
  await page.getByRole('button', { name: 'agora não' }).click();
  await expect(page.getByText('Guardada no seu álbum.')).toHaveCount(0);
  await expect(page.getByText('Guardada neste aparelho.', { exact: false })).toBeVisible();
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
  // Sem edição publicada, a tela inicial é a edição de amostra (curadoria de 9 dez).
  await expect(page.getByText('Edição de amostra, para conhecer os jogos.', { exact: false })).toBeVisible();
});

test('sem internet, quem já tem conta abre a edição guardada no aparelho', async ({ page }) => {
  const guardada = { ...estreia, estreia: false, numero: 1 };
  await simularBanco(page, { conta: { nome: 'Ju' }, semInternet: true, aparelho: { 'miolo:nome': 'Ju', 'miolo:edicao:v2': JSON.stringify(guardada) } });
  await page.goto('/');
  await expect(page.locator('.capa')).toBeVisible({ timeout: 10_000 });
});

test('o app aberto de um dia para o outro busca a edição nova ao voltar', async ({ page }) => {
  let pedidos = 0;
  page.on('request', (r) => { if (r.url().includes('/rest/v1/edicoes') && r.url().includes('estreia=eq.false')) pedidos++; });
  await page.clock.install({ time: new Date('2026-12-09T10:00:00-03:00') });
  await simularBanco(page, { conta: { nome: 'Ju' } });
  await page.goto('/');
  await expect(page.getByText('Edição de amostra, para conhecer os jogos.', { exact: false })).toBeVisible();
  const antes = pedidos;
  await page.clock.setSystemTime(new Date('2026-12-10T07:05:00-03:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(() => pedidos).toBeGreaterThan(antes);
});
