import { expect, test, type Page } from '@playwright/test';
import { simularBanco } from './banco-simulado';
import { amostra } from '../src/edicao/amostra';

// Etapa 4: os cinco jogos automáticos, jogados até o fim na edição de amostra.
// Tempo de 60 minutos para a amostra mostrar todos os cartões.

const conteudo = (formato: string) => amostra.itens.find((i) => i.formato === formato)!.conteudo as Record<string, any>;

async function abrir(page: Page, titulo: RegExp) {
  await simularBanco(page, { conta: { nome: 'Ju' }, aparelho: { 'miolo:tempo': '60' } });
  await page.goto('/');
  await page.getByRole('button', { name: titulo }).click();
  await expect(page.locator('.cartao.aberto .jogo')).toBeVisible();   // o módulo chega sob demanda
}

test('sem edição publicada, a amostra abre com os cinco jogos', async ({ page }) => {
  await simularBanco(page, { conta: { nome: 'Ju' }, aparelho: { 'miolo:tempo': '60' } });
  await page.goto('/');
  for (const t of ['Palavra de cinco letras', 'Sudoku da casa', 'Desenho escondido', 'Contas cruzadas', 'Mensagem cifrada', 'Pergunta de levar']) {
    await expect(page.getByRole('button', { name: new RegExp(t) })).toBeVisible();
  }
});

test('palavra de cinco letras: avisa, não gasta tentativa, e acha na segunda', async ({ page }) => {
  await abrir(page, /Palavra de cinco letras/);
  await page.keyboard.type('are');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Faltam letras.')).toBeVisible();
  await page.keyboard.type('xy');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Essa não está no nosso dicionário.')).toBeVisible();
  for (let i = 0; i < 5; i++) await page.keyboard.press('Backspace');
  await page.keyboard.type('pra');
  await page.getByRole('button', { name: 'ç', exact: true }).click();   // ç vale c
  await page.keyboard.type('a');
  await page.keyboard.press('Enter');
  await expect(page.locator('.p5-linha').first().locator('.s2')).toHaveCount(0);
  await expect(page.locator('.p5-linha').first().locator('.s1')).toHaveCount(2);   // r e a, fora do lugar
  await page.getByRole('button', { name: 'v', exact: true }).click();
  await page.keyboard.type('erao');
  await page.getByRole('button', { name: 'tentar' }).click();
  await expect(page.getByText('Na segunda.')).toBeVisible();
  await expect(page.locator('.p5-palavra')).toHaveText('verão');
  await expect(page.locator('.cartao.feito')).toHaveCount(1);
});

test('sudoku da casa: grade cheia e errada diz onde olhar; certa, fecha', async ({ page }) => {
  await abrir(page, /Sudoku da casa/);
  const { grade, solucao } = conteudo('sudoku-da-casa') as { grade: number[]; solucao: number[] };
  const casas = page.locator('.sd-casa');
  await page.getByRole('button', { name: 'dica' }).click();
  await expect(page.locator('.sd .jogo-aviso')).not.toBeEmpty();
  const vazias = grade.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  // Troca duas casas da primeira linha que tenham números diferentes: a grade fica cheia e errada.
  const [a, b] = vazias.filter((i) => i < 9);
  for (const i of vazias) {
    const n = i === a ? solucao[b] : i === b ? solucao[a] : solucao[i];
    await casas.nth(i).click();
    await page.keyboard.press(String(n));
  }
  await expect(page.locator('.sd .jogo-aviso')).toContainText('Ainda não.');
  await casas.nth(a).click(); await page.keyboard.press(String(solucao[a]));
  await casas.nth(b).click(); await page.keyboard.press(String(solucao[b]));
  await expect(page.getByText(/^Grade fechada/)).toBeVisible();
  await expect(page.getByText('O tataravô do sudoku', { exact: false })).toBeVisible();
});

test('desenho escondido: pintado o desenho, aparece a peça', async ({ page }) => {
  await abrir(page, /Desenho escondido/);
  const { grade } = conteudo('desenho-escondido') as { grade: number[][] };
  const n = grade.length;
  const casas = page.locator('.de-casa');
  await casas.nth(0).click(); await casas.nth(0).click();          // dois toques: ×
  await expect(casas.nth(0)).toHaveClass(/\bx\b/);
  await casas.nth(0).click();                                       // três: limpa
  for (let k = 0; k < n * n; k++) if (grade[Math.floor(k / n)][k % n]) await casas.nth(k).click();
  await expect(page.getByText('Apareceu.')).toBeVisible();
  await expect(page.getByText('peça nova no seu kit · a xícara')).toBeVisible();
});

test('contas cruzadas: preenchida, fecha e mostra o truque', async ({ page }) => {
  await abrir(page, /Contas cruzadas/);
  const { solucao } = conteudo('contas-cruzadas') as { solucao: number[][] };
  await expect(page.locator('.cc .jogo-lugar')).toContainText('6 × 6 ·');
  await page.locator('.cc-casa[data-k="1,1"]').click();
  await expect(page.locator('.cc-trecho')).toContainText('9 em 2 na horizontal');
  for (let r = 0; r < solucao.length; r++) for (let c = 0; c < solucao.length; c++) {
    if (!solucao[r][c]) continue;
    await page.locator(`.cc-casa[data-k="${r},${c}"]`).click();
    await page.getByRole('group', { name: 'números' }).getByRole('button', { name: String(solucao[r][c]), exact: true }).click();
  }
  await expect(page.getByText('Fechou.')).toBeVisible();
  await expect(page.getByText('o truque desta grade')).toBeVisible();
});

test('mensagem cifrada: letra de presente e frase decifrada', async ({ page }) => {
  await abrir(page, /Mensagem cifrada/);
  await page.getByRole('button', { name: /letra de presente/ }).click();
  await expect(page.locator('.mc .jogo-aviso')).toContainText('Presente: o');
  await expect(page.locator('.mc .jogo-aviso')).toContainText('Sobram 2.');
  await page.getByRole('button', { name: 'contar letras' }).click();
  await expect(page.getByText('quantas vezes cada letra da cifra aparece')).toBeVisible();
  // Cada letra andou uma casa: a cifra B vale A, e assim por diante.
  const cifra = 'BPWFODFEPSBTCBUBUBT';
  for (const ch of new Set(cifra)) {
    await page.locator('.mc-letra').filter({ has: page.locator('small', { hasText: new RegExp(`^${ch}$`) }) }).first().click();
    await page.keyboard.press(String.fromCharCode(ch.charCodeAt(0) - 1));
  }
  await expect(page.getByText('Decifrada.')).toBeVisible();
  await expect(page.getByText('“Ao vencedor, as batatas!”')).toBeVisible();
  await expect(page.getByText('uma cifra de verdade · A cifra de César')).toBeVisible();
});

test('o jogo pela metade continua de onde parou', async ({ page }) => {
  await abrir(page, /Palavra de cinco letras/);
  await page.keyboard.type('areia');
  await page.keyboard.press('Enter');
  await expect(page.locator('.p5-casa.s1, .p5-casa.s2, .p5-casa.s0').first()).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /Palavra de cinco letras/ }).click();
  await expect(page.locator('.p5-linha').first()).toHaveText(/A\s*R\s*E\s*I\s*A/);
});
