// miolo. · fotos da primeira vez do 058c para a curadoria (não é teste: só roda com FOTOS=pasta).
// Uma foto por tela, de dia e de noite, no celular e no computador (formato do caderno 202).
import { test, type Page } from '@playwright/test';
import { estreiaTerminada, simularBanco } from './banco-simulado';

const pasta = process.env.FOTOS;
test.skip(!pasta, 'só quando FOTOS aponta uma pasta');

const ATIVIDADES: [string, RegExp][] = [
  ['palavra', /Palavra do dia/], ['quatro', /Quatro de quatro/], ['experimento', /Experimento mental/],
  ['quem_foi', /Quem foi que/], ['cheiro', /Memória de cheiro/], ['politicas', /As políticas da casa/],
];

for (const tema of ['dia', 'noite'] as const) {
  const preparar = async (page: Page, movimento: 'reduce' | 'no-preference' = 'reduce') =>
    page.emulateMedia({ colorScheme: tema === 'dia' ? 'light' : 'dark', reducedMotion: movimento });

  test(`abertura e estreia ${tema}`, async ({ page }, info) => {
    const p = info.project.name;
    const foto = (n: string, inteira = false) => page.screenshot({ path: `${pasta}/${p}/${n}_${tema}.png`, fullPage: inteira });
    await preparar(page, 'no-preference');
    await simularBanco(page);
    await page.goto('/');
    await page.waitForTimeout(800);
    if (tema === 'dia') await foto('01b_abertura_se_montando');
    await page.waitForTimeout(1600);
    await foto('01_abertura');
    await page.getByRole('button', { name: 'começar pela estreia' }).click();
    await page.waitForTimeout(500);
    if (tema === 'dia') await foto('02b_cortina');
    await page.waitForTimeout(500);
    if (tema === 'dia') await foto('02b_cortina_coberta');
    await page.waitForTimeout(1900);
    await foto('02_estreia_capa');
    await foto('02c_estreia_inteira', true);
  });

  test(`atividades ${tema}`, async ({ page }, info) => {
    const p = info.project.name;
    const foto = (n: string) => page.screenshot({ path: `${pasta}/${p}/${n}_${tema}.png` });
    await preparar(page);
    await simularBanco(page, { aparelho: { 'miolo:primeira-vez': 'estreia' } });
    await page.goto('/');
    let n = 3;
    for (const [nome, titulo] of ATIVIDADES) {
      await page.locator('.linha-e').filter({ hasText: titulo }).click();
      await page.waitForTimeout(250);
      await foto(`${String(n).padStart(2, '0')}_${nome}`);
      const corpo = page.locator('.ativ-corpo');
      if (nome === 'palavra' || nome === 'politicas') {
        await corpo.evaluate((e) => e.scrollTo(0, e.scrollHeight));
        await foto(`${String(n).padStart(2, '0')}c_${nome}_fim`);
      }
      if (nome === 'experimento') {
        for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'trocar uma peça' }).click();
        await page.getByRole('button', { name: 'depende' }).click();
        await page.getByRole('button', { name: 'ver quem pensou nisso' }).click();
        await corpo.evaluate((e) => e.scrollTo(0, e.scrollHeight));
        await foto(`${String(n).padStart(2, '0')}b_${nome}_respondido`);
      }
      if (nome === 'quem_foi') {
        await page.getByRole('button', { name: 'o fermento' }).click();
        await corpo.evaluate((e) => e.scrollTo(0, 420));
        await foto(`${String(n).padStart(2, '0')}b_${nome}_respondido`);
      }
      if (nome === 'cheiro') {
        await page.locator('.ativ-corpo textarea').fill('Bolo de fubá saindo do forno na casa da minha avó.');
        await page.getByRole('button', { name: 'guardar no álbum' }).click();
        await page.waitForTimeout(450);
        await foto('09_folha_de_guardar');
        await page.getByRole('button', { name: 'agora não · fica só neste aparelho' }).click();
        await page.waitForTimeout(400);
      }
      await page.getByRole('button', { name: '← estreia' }).click();
      await page.waitForTimeout(400);
      n++;
    }
    await page.locator('.linha-e').first().scrollIntoViewIfNeeded();
    await foto('10_estreia_lista_com_feitos');
  });

  test(`conta e combinado ${tema}`, async ({ page }, info) => {
    const p = info.project.name;
    const foto = (n: string, inteira = true) => page.screenshot({ path: `${pasta}/${p}/${n}_${tema}.png`, fullPage: inteira });
    await preparar(page);
    await simularBanco(page, { aparelho: { ...estreiaTerminada(), 'miolo:primeira-vez': 'estreia' } });
    await page.goto('/');
    await page.getByRole('button', { name: 'abrir a edição de hoje' }).scrollIntoViewIfNeeded();
    await foto('11_fim_da_estreia', false);
    await page.getByRole('button', { name: 'abrir a edição de hoje' }).click();
    await page.waitForTimeout(700);
    await foto('12_conta');
    await page.getByRole('button', { name: 'criar conta' }).click();
    await page.waitForTimeout(500);
    await foto('12b_conta_com_erro');
    await page.getByRole('tab', { name: 'já tenho conta' }).click();
    await page.waitForTimeout(400);
    await foto('13_entrar');
    await page.getByRole('tab', { name: 'sou nova aqui' }).click();
    await page.getByLabel('e-mail').fill('alguem@exemplo.com');
    await page.getByLabel('senha', { exact: true }).fill('uma senha boa');
    await page.getByRole('button', { name: 'criar conta' }).click();
    await page.waitForTimeout(700);
    await foto('14_confira_o_email');
  });

  test(`nome, combinado e hoje ${tema}`, async ({ page }, info) => {
    const p = info.project.name;
    const foto = (n: string, inteira = false) => page.screenshot({ path: `${pasta}/${p}/${n}_${tema}.png`, fullPage: inteira });
    await preparar(page);
    await simularBanco(page, { conta: { nome: null }, aparelho: { ...estreiaTerminada(), 'miolo:primeira-vez': 'combinado' } });
    await page.goto('/');
    await page.waitForTimeout(700);
    await page.getByPlaceholder('seu nome ou apelido').fill('Julia');
    await foto('15_como_te_chamar');
    await page.getByRole('button', { name: 'é assim' }).click();
    await page.waitForTimeout(900);
    await foto('16_combinado');
    await page.getByRole('button', { name: 'combinado' }).click();
    await page.waitForTimeout(1200);
    await foto('17_edicao_de_hoje');
  });

  test(`visita ${tema}`, async ({ page }, info) => {
    const p = info.project.name;
    await preparar(page);
    await simularBanco(page, { aparelho: { ...estreiaTerminada(), 'miolo:primeira-vez': 'visita' } });
    await page.goto('/');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${pasta}/${p}/18_visita_${tema}.png` });
  });
}

