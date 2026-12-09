import { expect, test, type Page } from '@playwright/test';
import { casaDeExemplo, simularBanco, type Casa } from './banco-simulado';

// O painel da casa, passo 1 (caderno 205): hoje e publicar. Só a conta da casa vê.

const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const amanha = (() => { const [a, m, d] = hoje.split('-').map(Number); return new Date(Date.UTC(a, m - 1, d + 1)).toISOString().slice(0, 10); })();
const menus = (page: Page) => page.getByRole('navigation', { name: 'principal' });

async function abrirPainel(page: Page, casa: Casa) {
  await simularBanco(page, { conta: { nome: 'Ju' }, casa });
  await page.goto('/');
  await menus(page).getByRole('button', { name: 'casa' }).click();
  await expect(page.getByText('painel da casa')).toBeVisible();
}

test('quem não é da casa não vê a casa no menu', async ({ page }) => {
  await simularBanco(page, { conta: { nome: 'Ju' } });
  await page.goto('/');
  await expect(menus(page)).toBeVisible();
  await expect(menus(page).getByRole('button')).toHaveCount(4);
  await expect(menus(page).getByRole('button', { name: 'casa' })).toHaveCount(0);
});

test('a casa vê hoje no ar, amanhã por revisar e a semana', async ({ page }) => {
  await abrirPainel(page, casaDeExemplo(hoje));
  await expect(page.getByRole('heading', { name: 'A edição de hoje está no ar.' })).toBeVisible();
  const amanhaCartao = page.getByRole('region', { name: 'amanhã' });
  await expect(amanhaCartao.getByText('Faltam revisar 2 de 5 cartões.')).toBeVisible();
  await expect(amanhaCartao.getByText('Coisas de feira')).toBeVisible();
  await expect(amanhaCartao.getByRole('button', { name: /^publicar/ })).toBeDisabled();
  const semana = page.getByRole('region', { name: 'a semana' });
  await expect(semana.getByRole('button')).toHaveCount(7);
  await expect(semana.locator('.casa-dia.vazia')).toHaveCount(4);
  await expect(page.getByRole('region', { name: 'pede atenção' }).getByText('2 prontos, abaixo da folga de 14.')).toBeVisible();
});

test('revisar os dois cartões acende publicar; a folha pergunta e publica', async ({ page }) => {
  const casa = casaDeExemplo(hoje);
  await abrirPainel(page, casa);
  const cartao = page.getByRole('region', { name: 'amanhã' });
  await cartao.getByRole('button', { name: 'marcar Coisas de feira como revisado' }).click();
  await expect(cartao.getByText('Falta revisar 1 de 5 cartões.')).toBeVisible();
  await cartao.getByRole('button', { name: 'marcar O troco a mais como revisado' }).click();
  await expect(cartao.getByText('Todos os cartões revisados. Pode publicar.')).toBeVisible();
  await expect(cartao.getByRole('button', { name: 'marcar Coisas de feira como revisado' })).toHaveAttribute('aria-pressed', 'true');
  await cartao.getByRole('button', { name: /^publicar/ }).click();
  const folha = page.getByRole('dialog');
  await expect(folha.getByText('nº 12 · Mata e Caju · 5 cartões, todos revisados.')).toBeVisible();
  await folha.getByRole('button', { name: 'ainda não' }).click();
  await expect(folha).toBeHidden();
  await cartao.getByRole('button', { name: /^publicar/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'publicar' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(casa.chamadas).toEqual(['marcar_revisado:b3', 'marcar_revisado:b6', `publicar_edicao:${amanha}`]);
  await expect(page.getByRole('region', { name: 'a semana' }).getByRole('button', { name: /publicada/ })).toHaveCount(2);
});

test('um dia da semana abre os cartões dele; abrir leva à prova no cartão', async ({ page }) => {
  await abrirPainel(page, casaDeExemplo(hoje));
  await page.getByRole('region', { name: 'a semana' }).getByRole('button').nth(2).click();
  await expect(page.locator('.casa-cartao').first().getByText('Todos os cartões revisados. Pode publicar.')).toBeVisible();
  await page.getByRole('region', { name: 'a semana' }).getByRole('button').nth(1).click();
  await page.getByRole('button', { name: 'abrir Coisas de feira na prova' }).click();
  await expect(page).toHaveURL(new RegExp(`\\?prova=${amanha}#item-b3$`));
});

test('ver como saiu volta para a revista', async ({ page }) => {
  await abrirPainel(page, casaDeExemplo(hoje));
  await page.getByRole('button', { name: 'ver como saiu' }).click();
  await expect(page.getByText('painel da casa')).toBeHidden();
  await expect(menus(page).getByRole('button', { name: 'hoje' })).toHaveAttribute('aria-current', 'page');
});
