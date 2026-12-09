// miolo. · fotos dos cinco jogos da etapa 4 para a curadoria (não é teste: só roda com FOTOS=pasta).
import { test, type Page } from '@playwright/test';
import { simularBanco } from './banco-simulado';
import { amostra } from '../src/edicao/amostra';

const pasta = process.env.FOTOS;
test.skip(!pasta, 'só quando FOTOS aponta uma pasta');

const conteudo = (formato: string) => amostra.itens.find((i) => i.formato === formato)!.conteudo as Record<string, any>;

for (const tema of ['dia', 'noite'] as const) {
  test(`jogos ${tema}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'celular');
    await page.emulateMedia({ colorScheme: tema === 'dia' ? 'light' : 'dark', reducedMotion: 'reduce' });
    await simularBanco(page, { conta: { nome: 'Ju' }, aparelho: { 'miolo:tempo': '60' } });
    await page.goto('/');
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${pasta}/01_amostra_${tema}.png`, fullPage: true });

    const cartao = (n: string) => page.locator('.cartao.aberto').screenshot({ path: `${pasta}/${n}_${tema}.png` });
    const abrir = async (t: RegExp) => {
      await page.getByRole('button', { name: t }).click();
      await page.locator('.cartao.aberto .jogo').waitFor();
    };
    const fechar = (t: RegExp) => page.getByRole('button', { name: t }).click();

    // 101
    await abrir(/Palavra de cinco letras/);
    await escrever(page, 'pra'); await page.getByRole('button', { name: 'ç', exact: true }).click(); await escrever(page, 'a'); await page.keyboard.press('Enter');
    await escrever(page, 'areia'); await page.keyboard.press('Enter');
    await escrever(page, 'ver');
    await cartao('02_palavra_jogando');
    await escrever(page, 'ao'); await page.keyboard.press('Enter');
    await page.waitForTimeout(900);
    await cartao('03_palavra_fecho');
    await fechar(/Palavra de cinco letras/);

    // 104
    await abrir(/Sudoku da casa/);
    const sd = conteudo('sudoku-da-casa') as { grade: number[]; solucao: number[] };
    const casas = page.locator('.sd-casa');
    const vazias = sd.grade.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    for (const i of vazias.slice(0, 12)) { await casas.nth(i).click(); await page.keyboard.press(String(sd.solucao[i])); }
    await page.getByRole('button', { name: 'lápis' }).click();
    await casas.nth(vazias[12]).click(); await page.keyboard.press('4'); await page.keyboard.press('7');
    await page.getByRole('button', { name: 'lápis' }).click();
    await casas.nth(vazias[14]).click();
    await cartao('04_sudoku_jogando');
    await page.getByRole('button', { name: 'dica' }).click();
    await cartao('05_sudoku_dica');
    for (const i of vazias.slice(12)) { await casas.nth(i).click(); await page.keyboard.press(String(sd.solucao[i])); }
    await cartao('06_sudoku_fecho');
    await fechar(/Sudoku da casa/);

    // 107
    await abrir(/Desenho escondido/);
    const de = conteudo('desenho-escondido') as { grade: number[][] };
    const n = de.grade.length, quadros = page.locator('.de-casa');
    const pintadas: number[] = [];
    for (let k = 0; k < n * n; k++) if (de.grade[Math.floor(k / n)][k % n]) pintadas.push(k);
    for (const k of pintadas.slice(0, 60)) await quadros.nth(k).click();
    for (const k of [56, 57, 58]) { await quadros.nth(k).click(); await quadros.nth(k).click(); }
    await cartao('07_desenho_jogando');
    for (const k of [56, 57, 58]) await quadros.nth(k).click();
    for (const k of pintadas.slice(60)) await quadros.nth(k).click();
    await page.waitForTimeout(900);
    await cartao('08_desenho_fecho');
    await fechar(/Desenho escondido/);

    // 108
    await abrir(/Contas cruzadas/);
    const cc = conteudo('contas-cruzadas') as { solucao: number[][] };
    const teclado = page.getByRole('group', { name: 'números' });
    const pares: [number, number][] = [];
    cc.solucao.forEach((l, r) => l.forEach((v, c) => { if (v) pares.push([r, c]); }));
    for (const [r, c] of pares.slice(0, 7)) { await page.locator(`.cc-casa[data-k="${r},${c}"]`).click(); await teclado.getByRole('button', { name: String(cc.solucao[r][c]), exact: true }).click(); }
    await page.locator('.cc-casa[data-k="4,3"]').click();
    await cartao('09_contas_jogando');
    for (const [r, c] of pares.slice(7)) { await page.locator(`.cc-casa[data-k="${r},${c}"]`).click(); await teclado.getByRole('button', { name: String(cc.solucao[r][c]), exact: true }).click(); }
    await cartao('10_contas_fecho');
    await fechar(/Contas cruzadas/);

    // 109
    await abrir(/Mensagem cifrada/);
    const cifra = [...new Set('BPWFODFEPSBTCBUBUBT')];
    for (const ch of cifra.slice(0, 4)) {
      await page.locator('.mc-letra').filter({ has: page.locator('small', { hasText: new RegExp(`^${ch}$`) }) }).first().click();
      await page.keyboard.press(String.fromCharCode(ch.charCodeAt(0) - 1));
    }
    await page.getByRole('button', { name: /letra de presente/ }).click();
    await page.getByRole('button', { name: 'contar letras' }).click();
    await cartao('11_cifra_jogando');
    for (const ch of cifra) {
      await page.locator('.mc-letra').filter({ has: page.locator('small', { hasText: new RegExp(`^${ch}$`) }) }).first().click();
      await page.keyboard.press(String.fromCharCode(ch.charCodeAt(0) - 1));
    }
    await cartao('12_cifra_fecho');
  });
}

async function escrever(page: Page, texto: string) {
  for (const ch of texto) await page.keyboard.press(ch);
}
