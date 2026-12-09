// miolo. · banco simulado para os testes no navegador.
// Nenhum teste fala com o Supabase de verdade: toda chamada ao banco é respondida aqui.
import type { Page, Route } from '@playwright/test';
import estreia from './fixtures/estreia.json' with { type: 'json' };

export interface Cenario {
  estreiaPublicada?: boolean;          // há estreia no banco (padrão: sim)
  edicaoDoDia?: object | null;         // edição comum publicada (padrão: nenhuma)
  semInternet?: boolean;               // o banco não responde
  conta?: { nome: string | null };     // alguém já está dentro, com este nome (null: ainda não escolheu)
  aparelho?: Record<string, string>;   // o que já estava guardado no aparelho
  feitosNoBanco?: object[];            // feitos de outro aparelho
  albumNoBanco?: object[];             // guardados de outro aparelho
  // A conta passa a existir durante o teste: criar conta já volta com a sessão (e-mail confirmado
  // na hora) e a senha certa entra. O nome é o que o banco devolve depois de entrar.
  entra?: { nome: string | null };
}

// O que o app mandou para o banco, para os testes conferirem.
export interface Levado { feitos: Record<string, unknown>[]; guardados: Record<string, unknown>[] }

export { estreia };

const PROJETO = 'pjoqjwmemzsybrrxpoot';
const PESSOA = '00000000-0000-4000-8000-000000000001';

function responder(route: Route, linhas: object[]) {
  const objeto = (route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object');
  if (!objeto) return route.fulfill({ json: linhas });
  if (linhas.length) return route.fulfill({ json: linhas[0] });
  return route.fulfill({ status: 406, json: { code: 'PGRST116', details: 'The result contains 0 rows', message: 'JSON object requested, multiple (or no) rows returned' } });
}

// Uma sessão de mentira, com validade longe: o app acha que a pessoa está dentro.
function sessaoDeMentira() {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + 3600 * 24;
  const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: PESSOA, exp, role: 'authenticated', aud: 'authenticated', email: 'teste@miolo.dev' })}.assinatura`;
  return {
    access_token: token, token_type: 'bearer', expires_in: 3600 * 24, expires_at: exp, refresh_token: 'renovar',
    user: { id: PESSOA, aud: 'authenticated', role: 'authenticated', email: 'teste@miolo.dev', app_metadata: {}, user_metadata: {}, created_at: '2026-12-09T00:00:00Z' },
  };
}

export async function simularBanco(page: Page, c: Cenario = {}): Promise<Levado> {
  const { estreiaPublicada = true, edicaoDoDia = null, semInternet = false, conta, aparelho = {}, feitosNoBanco = [], albumNoBanco = [], entra } = c;
  let nomeAgora = conta ? conta.nome : entra ? entra.nome : null;
  const levado: Levado = { feitos: [], guardados: [] };
  const guardar: Record<string, string> = { ...aparelho };
  if (conta) guardar[`sb-${PROJETO}-auth-token`] = JSON.stringify(sessaoDeMentira());
  if (Object.keys(guardar).length) {
    await page.addInitScript((g) => {
      if (sessionStorage.getItem('miolo-teste-semeado')) return;   // só na primeira carga
      sessionStorage.setItem('miolo-teste-semeado', '1');
      for (const [k, v] of Object.entries(g)) localStorage.setItem(k, v);
    }, guardar);
  }

  await page.route(/supabase\.co\//, async (route) => {
    if (semInternet) return route.abort('internetdisconnected');
    const url = new URL(route.request().url());
    const metodo = route.request().method();
    if (url.pathname.endsWith('/rest/v1/edicoes')) {
      const querEstreia = url.searchParams.get('estreia') === 'eq.true';
      if (querEstreia) return responder(route, estreiaPublicada ? [{ conteudo: estreia }] : []);
      return responder(route, edicaoDoDia ? [{ conteudo: edicaoDoDia }] : []);
    }
    if (url.pathname.endsWith('/rest/v1/perfis')) {
      if (metodo === 'GET') return responder(route, conta || entra ? [{ nome: nomeAgora, estreia_feita_em: null }] : []);
      const corpo = route.request().postDataJSON() as { nome?: string } | null;
      if (corpo && typeof corpo.nome === 'string') nomeAgora = corpo.nome;
      return route.fulfill({ status: 204, body: '' });
    }
    for (const [tabela, doBanco] of [['feitos', feitosNoBanco], ['guardados', albumNoBanco]] as const) {
      if (!url.pathname.endsWith(`/rest/v1/${tabela}`)) continue;
      if (metodo === 'GET') return route.fulfill({ json: doBanco });
      const corpo = route.request().postDataJSON();
      levado[tabela].push(...(Array.isArray(corpo) ? corpo : [corpo]));
      return route.fulfill({ status: 201, body: '' });
    }
    if (entra && url.pathname.endsWith('/auth/v1/signup')) return route.fulfill({ json: sessaoDeMentira() });
    if (entra && url.pathname.endsWith('/auth/v1/token')) return route.fulfill({ json: sessaoDeMentira() });
    if (url.pathname.endsWith('/auth/v1/user')) return route.fulfill({ json: sessaoDeMentira().user });
    if (url.pathname.endsWith('/auth/v1/signup')) {
      const { email } = route.request().postDataJSON() as { email: string };
      return route.fulfill({ json: { id: PESSOA, aud: 'authenticated', role: '', email, identities: [{ id: '1' }], created_at: '2026-12-09T00:00:00Z' } });
    }
    if (url.pathname.endsWith('/auth/v1/token')) return route.fulfill({ status: 400, json: { error: 'invalid_grant', error_description: 'Invalid login credentials', msg: 'Invalid login credentials' } });
    if (url.pathname.startsWith('/auth/v1/')) return route.fulfill({ json: {} });
    return responder(route, []);
  });
  return levado;
}

// Marca todos os cartões da estreia como feitos, como se a pessoa tivesse terminado.
export const estreiaTerminada = (): Record<string, string> =>
  Object.fromEntries(estreia.itens.map((i) => [`miolo:feito:${estreia.data}:${i.id}`, JSON.stringify({ feito: true })]));
