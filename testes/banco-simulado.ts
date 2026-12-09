// miolo. · banco simulado para os testes no navegador.
// Nenhum teste fala com o Supabase de verdade: toda chamada ao banco é respondida aqui.
import type { Page, Route } from '@playwright/test';
import estreia from './fixtures/estreia.json' with { type: 'json' };

export interface Cenario {
  estreiaPublicada?: boolean;     // há estreia no banco (padrão: sim)
  edicaoDoDia?: object | null;    // edição comum publicada (padrão: nenhuma)
  semInternet?: boolean;          // o banco não responde
}

export { estreia };

function responder(route: Route, linhas: object[]) {
  const objeto = (route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object');
  if (!objeto) return route.fulfill({ json: linhas });
  if (linhas.length) return route.fulfill({ json: linhas[0] });
  return route.fulfill({ status: 406, json: { code: 'PGRST116', details: 'The result contains 0 rows', message: 'JSON object requested, multiple (or no) rows returned' } });
}

export async function simularBanco(page: Page, c: Cenario = {}) {
  const { estreiaPublicada = true, edicaoDoDia = null, semInternet = false } = c;
  await page.route(/supabase\.co\//, async (route) => {
    if (semInternet) return route.abort('internetdisconnected');
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/rest/v1/edicoes')) {
      const querEstreia = url.searchParams.get('estreia') === 'eq.true';
      if (querEstreia) return responder(route, estreiaPublicada ? [{ conteudo: estreia }] : []);
      return responder(route, edicaoDoDia ? [{ conteudo: edicaoDoDia }] : []);
    }
    if (url.pathname.startsWith('/auth/v1/')) return route.fulfill({ status: 401, json: { message: 'sem sessão no teste' } });
    return responder(route, []);
  });
}
