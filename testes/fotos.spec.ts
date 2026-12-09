// miolo. · fotos das telas para a curadoria (não é teste: só roda com FOTOS=pasta).
import { test } from '@playwright/test';
import { estreiaTerminada, simularBanco } from './banco-simulado';

const pasta = process.env.FOTOS;
test.skip(!pasta, 'só quando FOTOS aponta uma pasta');
test.use({ reducedMotion: 'no-preference' });

for (const tema of ['dia', 'noite'] as const) {
  test(`fotos ${tema}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'celular');
    const foto = (n: string) => page.screenshot({ path: `${pasta}/${n}_${tema}.png`, fullPage: true });
    await page.emulateMedia({ colorScheme: tema === 'dia' ? 'light' : 'dark', reducedMotion: 'no-preference' });

    await simularBanco(page);
    await page.goto('/');
    await page.waitForTimeout(700);
    if (tema === 'dia') await page.screenshot({ path: `${pasta}/01b_abertura_se_montando_dia.png` });
    await page.waitForTimeout(2000);
    await foto('01_abertura');
    await page.getByRole('button', { name: 'começar pela estreia' }).click();
    await page.waitForTimeout(330);
    if (tema === 'dia') await page.screenshot({ path: `${pasta}/02b_cortina_de_azulejos_dia.png` });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${pasta}/02_estreia_${tema}.png` });
  });

  test(`fotos conta ${tema}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'celular');
    const foto = (n: string) => page.screenshot({ path: `${pasta}/${n}_${tema}.png`, fullPage: true });
    await page.emulateMedia({ colorScheme: tema === 'dia' ? 'light' : 'dark', reducedMotion: 'reduce' });
    await simularBanco(page, { aparelho: { ...estreiaTerminada(), 'miolo:primeira-vez': 'estreia' } });
    await page.goto('/');
    await page.getByRole('button', { name: 'abrir a edição de hoje' }).scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${pasta}/03_fim_da_estreia_${tema}.png` });
    await page.getByRole('button', { name: 'abrir a edição de hoje' }).click();
    await page.waitForTimeout(300);
    await foto('04_criar_conta');
    await page.getByPlaceholder('seu@email.com').fill('alguem@exemplo.com');
    await page.getByPlaceholder('senha · 8 letras ou mais').fill('uma senha boa');
    await page.getByRole('button', { name: 'criar conta' }).click();
    await page.waitForTimeout(300);
    await foto('05_confira_o_email');
    await page.getByRole('button', { name: 'já confirmei · entrar' }).click();
    await page.waitForTimeout(300);
    await foto('06_entrar');
  });

  test(`fotos com conta ${tema}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'celular');
    await page.emulateMedia({ colorScheme: tema === 'dia' ? 'light' : 'dark', reducedMotion: 'reduce' });
    await simularBanco(page, { conta: { nome: null } });
    await page.goto('/');
    await page.getByRole('heading', { name: 'Como a gente te chama?' }).waitFor();
    await page.getByRole('textbox').fill('Ju');
    await page.screenshot({ path: `${pasta}/07_como_te_chamar_${tema}.png`, fullPage: true });
  });
}
