// miolo. · fotos do painel da casa, passo 1, para a curadoria (não é teste: só roda com FOTOS=pasta).
import { test } from '@playwright/test';
import { casaDeExemplo, simularBanco } from './banco-simulado';

const pasta = process.env.FOTOS;
test.skip(!pasta, 'só quando FOTOS aponta uma pasta');
const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());

for (const tema of ['dia', 'noite'] as const) {
  test(`painel ${tema}`, async ({ page }, info) => {
    const foto = (n: string, inteira = false) => page.screenshot({ path: `${pasta}/${info.project.name}/${n}_${tema}.png`, fullPage: inteira });
    await page.emulateMedia({ colorScheme: tema === 'dia' ? 'light' : 'dark', reducedMotion: 'reduce' });
    await simularBanco(page, { conta: { nome: 'Ju' }, casa: casaDeExemplo(hoje) });
    await page.goto('/');
    await page.waitForTimeout(600);
    await foto('00_revista_com_casa_no_menu');
    await page.getByRole('navigation', { name: 'principal' }).getByRole('button', { name: 'casa' }).click();
    await page.waitForTimeout(500);
    await foto('01_hoje');
    await foto('01b_hoje_inteira', true);
    const cartao = page.getByRole('region', { name: 'amanhã' });
    await cartao.getByRole('button', { name: 'marcar Coisas de feira como revisado' }).click();
    await page.waitForTimeout(300);
    await cartao.getByRole('button', { name: 'marcar O troco a mais como revisado' }).click();
    await page.waitForTimeout(400);
    await foto('02_tudo_revisado');
    await cartao.getByRole('button', { name: /^publicar/ }).click();
    await page.waitForTimeout(300);
    await foto('03_folha_de_publicar');
    await page.getByRole('dialog').getByRole('button', { name: 'ainda não' }).click();
    await page.getByRole('region', { name: 'a semana' }).getByRole('button').nth(4).click();
    await page.waitForTimeout(300);
    await foto('04_dia_sem_edicao');
    await page.getByRole('button', { name: 'edições' }).first().click();
    await foto('05_proximos_passos');
  });
}
