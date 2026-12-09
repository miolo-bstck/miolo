import { expect, test, type Page } from '@playwright/test';
import { estreia, estreiaTerminada, simularBanco } from './banco-simulado';

// A primeira vez do 058c (aprovada pela Julia em 9 dez, 5h49).
// abertura → estreia (capa nº 0, seis cartões) → conta → e-mail → nome → combinado → edição de hoje.
// Os quatro caminhos do protótipo estão no fim: A, B, C e D.

const CHEIRO = estreia.itens.find((i) => i.formato === 'memoria-de-cheiro')!.id;
const BILHETE = 'Bolo de fubá saindo do forno na casa da minha avó.';
const naEstreia = { 'miolo:primeira-vez': 'estreia' };

async function guardarOCheiro(page: Page) {
  await page.locator('.linha-e').filter({ hasText: 'Memória de cheiro' }).click();
  await page.locator('.ativ-corpo textarea').fill(BILHETE);
  await page.getByRole('button', { name: 'guardar no álbum' }).click();
  await expect(page.getByRole('heading', { name: 'Guardar no seu álbum?' })).toBeVisible();
}

async function criarConta(page: Page) {
  await page.getByLabel('e-mail').fill('alguem@exemplo.com');
  await page.getByLabel('senha', { exact: true }).fill('uma senha boa');
  await page.getByRole('button', { name: 'criar conta' }).click();
}

async function dizerONome(page: Page) {
  await expect(page.getByRole('heading', { name: 'Como a gente te chama?' })).toBeVisible();
  await page.getByPlaceholder('seu nome ou apelido').fill('Ju');
  await page.getByRole('button', { name: 'é assim' }).click();
}

const menus = (page: Page) => page.getByRole('navigation', { name: 'principal' });

test('sem conta, o app abre na abertura, sem os menus', async ({ page }) => {
  await simularBanco(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'miolo.' })).toBeAttached();
  await expect(page.getByText('uma edição por dia, para ler sem pressa.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'começar pela estreia' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'já tenho conta' })).toBeVisible();
  await expect(menus(page)).toHaveCount(0);
});

test('começar leva à estreia: capa nº 0, carta e seis cartões em momentos', async ({ page }) => {
  await simularBanco(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'começar pela estreia' }).click();
  await expect(page.getByText('edição de estreia · nº 0')).toBeVisible();
  await expect(page.getByText('tiragem única', { exact: false })).toBeVisible();
  await expect(page.getByText('om dia. A edição de hoje já está pronta', { exact: false })).toBeVisible();
  await expect(page.locator('.linha-e')).toHaveCount(6);
  for (const m of ['pra começar', 'pra jogar', 'pra pensar', 'pra levar', 'pra saber']) {
    await expect(page.getByRole('heading', { name: m })).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'fim da estreia.' })).toBeVisible();
  await expect(menus(page)).toHaveCount(0);
});

test('cada cartão abre em tela cheia e volta para a estreia, já feito', async ({ page }) => {
  await simularBanco(page, { aparelho: naEstreia });
  await page.goto('/');
  await page.locator('.linha-e').filter({ hasText: 'Palavra do dia' }).click();
  await expect(page.getByRole('dialog', { name: 'Palavra do dia' })).toBeVisible();
  await page.getByRole('button', { name: '← estreia' }).click();
  await expect(page.locator('.linha-e').filter({ hasText: 'Palavra do dia' })).toHaveClass(/feito/);
});

test('o fim de cada atividade tem o botão de voltar para a estreia', async ({ page }) => {
  await simularBanco(page, { aparelho: naEstreia });
  await page.goto('/');
  for (const titulo of ['As políticas da casa', 'Memória de cheiro']) {
    await page.locator('.linha-e').filter({ hasText: titulo }).click();
    await page.getByRole('button', { name: 'voltar para a estreia' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
  }
});

test('a estreia tem uma chave de dia e noite no topo', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await simularBanco(page, { aparelho: naEstreia });
  await page.goto('/');
  const chave = page.getByRole('switch', { name: 'ver à noite' });
  await expect(chave).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'noite');
  await chave.click();
  await expect(chave).toHaveAttribute('aria-checked', 'false');
  await expect(chave).toHaveText('dia');
  await expect(page.locator('html')).not.toHaveAttribute('data-tema', 'noite');
});

test('a memória de cheiro só fica feita ao guardar', async ({ page }) => {
  await simularBanco(page, { aparelho: naEstreia });
  await page.goto('/');
  await page.locator('.linha-e').filter({ hasText: 'Memória de cheiro' }).click();
  await page.getByRole('button', { name: 'guardar no álbum' }).click();
  await expect(page.getByText('Escreva uma linha antes de guardar.')).toBeVisible();
  await page.getByRole('button', { name: '← estreia' }).click();
  await expect(page.locator('.linha-e').filter({ hasText: 'Memória de cheiro' })).not.toHaveClass(/feito/);
});

test('o experimento mental mostra como o miolo respondeu, contando a sua', async ({ page }) => {
  await simularBanco(page, { aparelho: naEstreia });
  await page.goto('/');
  await page.locator('.linha-e').filter({ hasText: 'Experimento mental' }).click();
  await page.getByRole('button', { name: 'trocar uma peça' }).click();
  await expect(page.getByText('1 peça trocada de 10')).toBeVisible();
  await page.getByRole('button', { name: 'depende' }).click();
  await expect(page.getByText('Como o miolo respondeu hoje, sem nomes.')).toBeVisible();
  await expect(page.getByRole('button', { name: /depende · você 100%/ })).toBeDisabled();
  await page.getByRole('button', { name: 'ver quem pensou nisso' }).click();
  await expect(page.getByRole('heading', { name: 'O navio de Teseu' })).toBeVisible();
});

test('quem foi que…? dá o veredito e só então explica', async ({ page }) => {
  await simularBanco(page, { aparelho: naEstreia });
  await page.goto('/');
  await page.locator('.linha-e').filter({ hasText: 'Quem foi que' }).click();
  await expect(page.getByText('como foi')).toHaveCount(0);
  await page.getByRole('button', { name: 'o sal' }).click();
  await expect(page.getByText('O sal tem álibi', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: 'o fermento' })).toHaveClass(/certo/);
  await expect(page.getByText('o que ainda não se sabe')).toBeVisible();
});

test('quem fecha o app no meio da estreia volta para a estreia', async ({ page }) => {
  await simularBanco(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'começar pela estreia' }).click();
  await expect(page.getByText('edição de estreia · nº 0')).toBeVisible();
  await page.reload();
  await expect(page.getByText('edição de estreia · nº 0')).toBeVisible();
});

test('erros da conta aparecem no campo, sem chamar o banco', async ({ page }) => {
  let chamou = false;
  page.on('request', (r) => { if (r.url().includes('/auth/v1/signup')) chamou = true; });
  await simularBanco(page, { aparelho: { ...estreiaTerminada(), ...naEstreia } });
  await page.goto('/');
  await page.getByRole('button', { name: 'abrir a edição de hoje' }).click();
  await page.getByRole('button', { name: 'criar conta' }).click();
  await expect(page.getByText('Falta o e-mail.')).toBeVisible();
  await page.getByLabel('e-mail').fill('alguem@');
  await page.getByLabel('senha', { exact: true }).fill('curta');
  await page.getByRole('button', { name: 'criar conta' }).click();
  await expect(page.getByText('Esse e-mail parece incompleto.')).toBeVisible();
  await expect(page.getByText('A senha precisa de 8 letras ou números, pelo menos.')).toBeVisible();
  expect(chamou).toBe(false);
});

test('e-mail por confirmar: "já confirmei" em outro aparelho volta para entrar com a senha', async ({ page }) => {
  await simularBanco(page, { aparelho: { ...estreiaTerminada(), ...naEstreia } });
  await page.goto('/');
  await page.getByRole('button', { name: 'abrir a edição de hoje' }).click();
  await criarConta(page);
  await expect(page.getByRole('heading', { name: 'Confira o seu e-mail' })).toBeVisible();
  await expect(page.getByText('alguem@exemplo.com')).toBeVisible();
  await page.getByRole('button', { name: 'já confirmei' }).click();
  await expect(page.getByRole('heading', { name: 'Que bom te ver de volta.' })).toBeVisible();
  await expect(page.getByLabel('e-mail')).toHaveValue('alguem@exemplo.com');
});

test('com conta e nome, o app abre direto, com os menus', async ({ page }) => {
  await simularBanco(page, { conta: { nome: 'Ju' } });
  await page.goto('/');
  await expect(menus(page)).toBeVisible();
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

// ---------- os quatro caminhos do protótipo ----------

test('caminho A: guarda o cheiro e cria a conta no meio; volta à estreia com "guardado."', async ({ page }) => {
  const levado = await simularBanco(page, { aparelho: naEstreia, entra: { nome: null } });
  await page.goto('/');
  await guardarOCheiro(page);
  await page.getByRole('button', { name: 'criar conta com e-mail' }).click();
  await expect(page.getByRole('heading', { name: 'Guarde o seu miolo' })).toBeVisible();
  await expect(page.getByText(BILHETE)).toBeVisible();
  await criarConta(page);
  await dizerONome(page);
  // De volta à estreia, no cartão da memória, que agora está no álbum.
  await expect(page.locator('.linha-e').filter({ hasText: 'Memória de cheiro' })).toContainText('guardada no seu álbum');
  await expect.poll(() => levado.guardados.find((g) => g.item === CHEIRO)?.nota, { timeout: 8000 }).toBe(BILHETE);
  await expect(menus(page)).toHaveCount(0);
  // O fim da estreia leva ao combinado e à edição de hoje, agora com os menus.
  await page.getByRole('button', { name: 'abrir a edição de hoje' }).click();
  await expect(page.getByRole('heading', { name: 'Que horas a edição chega?' })).toBeVisible();
  await page.getByRole('button', { name: 'combinado' }).click();
  await expect(menus(page)).toBeVisible();
});

test('caminho B: diz "agora não" na folha e cria a conta no fim', async ({ page }) => {
  const levado = await simularBanco(page, { aparelho: naEstreia, entra: { nome: null } });
  await page.goto('/');
  await guardarOCheiro(page);
  await page.getByRole('button', { name: 'agora não · fica só neste aparelho' }).click();
  await expect(page.getByText('Guardada só neste aparelho.')).toBeVisible();
  await page.getByRole('button', { name: '← estreia' }).click();
  await expect(page.locator('.linha-e').filter({ hasText: 'Memória de cheiro' })).toContainText('guardada só neste aparelho');
  await page.getByRole('button', { name: 'abrir a edição de hoje' }).click();
  await expect(page.getByRole('heading', { name: 'Para abrir a edição de hoje, guarde o seu miolo.' })).toBeVisible();
  await criarConta(page);
  await dizerONome(page);
  await expect(page.getByRole('heading', { name: 'Que horas a edição chega?' })).toBeVisible();
  await page.getByRole('radio', { name: '8h' }).click();
  await page.getByRole('button', { name: 'combinado' }).click();
  await expect(menus(page)).toBeVisible();
  // O que ficou no aparelho vai para a conta.
  await expect.poll(() => levado.guardados.find((g) => g.item === CHEIRO)?.nota, { timeout: 8000 }).toBe(BILHETE);
});

test('caminho C: recusa tudo e só dá uma olhada', async ({ page }) => {
  const levado = await simularBanco(page, { aparelho: naEstreia });
  await page.goto('/');
  await guardarOCheiro(page);
  await page.getByRole('button', { name: 'agora não · fica só neste aparelho' }).click();
  await page.getByRole('button', { name: '← estreia' }).click();
  await page.getByRole('button', { name: 'abrir a edição de hoje' }).click();
  await page.getByRole('button', { name: 'agora não, só quero dar uma olhada' }).click();
  await expect(page.getByText('O que você fizer hoje fica só neste aparelho.')).toBeVisible();
  await expect(menus(page)).toHaveCount(0);
  expect(levado.feitos.length + levado.guardados.length).toBe(0);
  // A faixa de visitante leva de volta à conta.
  await page.getByRole('button', { name: 'criar conta' }).click();
  await expect(page.getByRole('heading', { name: 'Guarde o seu miolo' })).toBeVisible();
});

test('caminho D: já tem conta e entra direto', async ({ page }) => {
  await simularBanco(page, { entra: { nome: 'Ju' } });
  await page.goto('/');
  await page.getByRole('button', { name: 'já tenho conta' }).click();
  await expect(page.getByRole('heading', { name: 'Que bom te ver de volta.' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'já tenho conta' })).toHaveAttribute('aria-selected', 'true');
  await page.getByLabel('e-mail').fill('alguem@exemplo.com');
  await page.getByLabel('senha', { exact: true }).fill('a senha certa');
  await page.getByRole('button', { name: 'entrar', exact: true }).click();
  await expect(menus(page)).toBeVisible();
});
