import { expect, test } from '@playwright/test';
import { estreia, simularBanco } from './banco-simulado';

// O que a pessoa faz segue a conta (caderno 201 v2, passo 3).
const PALAVRA = estreia.itens[0].id;
const PERGUNTA = estreia.itens[2].id;
const aindaNaEstreia = { 'miolo:primeira-vez': 'estreia' };

test('com conta, ler e guardar vão para o banco', async ({ page }) => {
  // A estreia faz aqui o papel de edição do dia: é a única edição com itens de verdade nos testes.
  const levado = await simularBanco(page, { conta: { nome: 'Ju' }, edicaoDoDia: estreia });
  await page.goto('/');
  await page.getByRole('button', { name: /A palavra miolo/ }).click();
  await page.getByRole('button', { name: 'guardar no álbum' }).click();
  await expect(page.getByText('Guardada no seu álbum.')).toBeVisible();
  await expect.poll(() => levado.guardados.length, { timeout: 8000 }).toBeGreaterThan(0);
  expect(levado.guardados[0]).toMatchObject({ edicao: estreia.data, item: PALAVRA });
  expect(levado.feitos.some((f) => f.item === PALAVRA && f.terminado_em)).toBe(true);
});

test('o que foi feito em outro aparelho aparece feito aqui', async ({ page }) => {
  await simularBanco(page, {
    conta: { nome: 'Ju' }, edicaoDoDia: estreia,
    feitosNoBanco: [{ edicao: estreia.data, item: PERGUNTA, estado: { fase: 'levando', resposta: '' }, terminado_em: '2026-12-09T09:00:00Z', atualizado_em: '2026-12-09T09:00:00Z' }],
    albumNoBanco: [{ edicao: estreia.data, item: PALAVRA, nota: null, criado_em: '2026-12-09T09:00:00Z' }],
  });
  await page.goto('/');
  await expect(page.locator('.cartao.feito')).toHaveCount(1);
  await page.getByRole('button', { name: /Pergunta de levar/ }).click();
  await expect(page.getByText('Levando.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: /A palavra miolo/ }).click();
  await expect(page.getByText('Guardada no seu álbum.')).toBeVisible();
});

test('sem conta, nada vai para o banco; fica no aparelho', async ({ page }) => {
  const levado = await simularBanco(page, { aparelho: aindaNaEstreia });
  await page.goto('/');
  await page.getByRole('button', { name: /A palavra miolo/ }).click();
  await page.waitForTimeout(2000);
  expect(levado.feitos.length + levado.guardados.length).toBe(0);
  const noAparelho = await page.evaluate((k) => localStorage.getItem(k), `miolo:feito:${estreia.data}:${PALAVRA}`);
  expect(noAparelho).toContain('"feito":true');
});

test('quem fez a estreia sem conta e depois entrou leva tudo para a conta', async ({ page }) => {
  const levado = await simularBanco(page, {
    conta: { nome: 'Ju' },
    aparelho: { [`miolo:feito:${estreia.data}:${PALAVRA}`]: JSON.stringify({ feito: true, feitoEm: '2026-12-09T08:00:00Z', em: '2026-12-09T08:00:00Z', album: { em: '2026-12-09T08:00:00Z' } }) },
  });
  await page.goto('/');
  await expect.poll(() => levado.feitos.length, { timeout: 8000 }).toBeGreaterThan(0);
  expect(levado.feitos[0]).toMatchObject({ item: PALAVRA, terminado_em: '2026-12-09T08:00:00Z' });
  expect(levado.guardados[0]).toMatchObject({ item: PALAVRA });
});
