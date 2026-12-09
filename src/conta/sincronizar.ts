import { banco } from '../dados/supabase';
import { PREFIXO, escrever, ler, type Guardado } from '../moldura/estado';

// miolo. · o que a pessoa faz segue a conta (caderno 201 v2, passo 3).
//
// O aparelho vem sempre primeiro: tudo é gravado ali na hora, com ou sem internet.
// Com conta, esta peça leva para o banco o que mudou (feitos e guardados) e traz de volta
// o que foi feito em outro aparelho. Quem fez algo sem conta (a estreia, por exemplo)
// e depois entrou leva tudo junto para a conta.
//
// Regra da volta: o mais novo vale; um cartão feito nunca volta a ficar por fazer.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DIAS_PARA_TRAS = 60;

interface Local { data: string; item: string; g: Guardado }

// Só vai para o banco o que é de uma edição de verdade (a amostra não está no banco).
function doAparelho(): Local[] {
  const lista: Local[] = [];
  for (const k of Object.keys(localStorage)) {
    if (!k.startsWith(PREFIXO)) continue;
    const [data, item] = k.slice(PREFIXO.length).split(':');
    if (!data || !item || !UUID.test(item)) continue;
    lista.push({ data, item, g: ler(data, item) });
  }
  return lista;
}

async function levar(pessoa: string) {
  const pendentes = doAparelho().filter(({ g }) => g.em && g.em !== g.sinc);
  if (!pendentes.length) return;

  const feitos = pendentes.map(({ data, item, g }) => ({
    pessoa, edicao: data, item,
    estado: { ...(g.estado && typeof g.estado === 'object' ? g.estado : g.estado === undefined ? {} : { valor: g.estado }), ...(g.recap ? { recap: g.recap } : {}) },
    terminado_em: g.feito ? (g.feitoEm ?? g.em) : null,
    minutos: g.recap?.minutos ?? null,
    dicas: g.recap?.dicas ?? 0,
  }));
  let { error: e1 } = await banco.from('feitos').upsert(feitos, { onConflict: 'pessoa,edicao,item' });
  // Um item que o banco não conhece (23503) não pode travar os outros: vai um por um,
  // e o que não entra fica só no aparelho.
  if (e1?.code === '23503') {
    e1 = null;
    for (const f of feitos) {
      const { error } = await banco.from('feitos').upsert(f, { onConflict: 'pessoa,edicao,item' });
      if (error && error.code !== '23503') e1 = error;
    }
  }

  const album = pendentes.filter(({ g }) => g.album).map(({ data, item, g }) => ({ pessoa, edicao: data, item, nota: g.album?.nota ?? null }));
  const { error: e2 } = album.length
    ? await banco.from('guardados').upsert(album, { onConflict: 'pessoa,edicao,item' })
    : { error: null };

  // Sem erro, marca como levado. Com erro de rede, tenta de novo na próxima vez.
  if (!e1 && !e2) for (const { data, item, g } of pendentes) escrever(data, item, { ...ler(data, item), sinc: g.em });
}

async function trazer(pessoa: string) {
  const desde = new Date(Date.now() - DIAS_PARA_TRAS * 86400000).toISOString().slice(0, 10);
  const [{ data: feitos, error: e1 }, { data: album, error: e2 }] = await Promise.all([
    banco.from('feitos').select('edicao, item, estado, terminado_em, atualizado_em').eq('pessoa', pessoa).gte('edicao', desde),
    banco.from('guardados').select('edicao, item, nota, criado_em').eq('pessoa', pessoa).gte('edicao', desde),
  ]);
  if (e1 || e2) return false;
  let mudou = false;

  for (const f of feitos ?? []) {
    const local = ler(f.edicao, f.item);
    const doBancoMaisNovo = !local.em || f.atualizado_em > local.em;
    const { recap, ...estado } = (f.estado ?? {}) as Record<string, unknown> & { recap?: Guardado['recap'] };
    const junto: Guardado = {
      ...local,
      ...(doBancoMaisNovo ? { estado: Object.keys(estado).length ? estado : local.estado, recap: recap ?? local.recap } : {}),
      feito: local.feito || !!f.terminado_em,
      feitoEm: local.feitoEm ?? f.terminado_em ?? undefined,
    };
    if (doBancoMaisNovo) { junto.em = f.atualizado_em; junto.sinc = f.atualizado_em; }
    if (JSON.stringify(junto) !== JSON.stringify(local)) { escrever(f.edicao, f.item, junto); mudou = true; }
  }
  for (const a of album ?? []) {
    const local = ler(a.edicao, a.item);
    if (local.album) continue;
    escrever(a.edicao, a.item, { ...local, album: { nota: a.nota ?? undefined, em: a.criado_em } });
    mudou = true;
  }
  if (mudou) window.dispatchEvent(new CustomEvent('miolo:sincronizado'));
  return true;
}

let correndo: Promise<void> | null = null;
let deNovo = false;

// Leva o que mudou e traz o que veio de outro aparelho. Uma de cada vez.
export function sincronizar(): Promise<void> {
  if (correndo) { deNovo = true; return correndo; }
  correndo = (async () => {
    try {
      const { data } = await banco.auth.getSession();
      const pessoa = data.session?.user.id;
      if (!pessoa || !navigator.onLine) return;
      await levar(pessoa);
      await trazer(pessoa);
    } catch {
      // sem rede: fica tudo no aparelho, e a próxima vez leva
    } finally {
      correndo = null;
      if (deNovo) { deNovo = false; void sincronizar(); }
    }
  })();
  return correndo;
}

// Liga a sincronização: ao entrar, ao voltar a internet, ao voltar para o app
// e um instante depois de cada mudança num cartão.
export function ligarSincronizacao(): () => void {
  let espera: number | undefined;
  const logo = () => { window.clearTimeout(espera); espera = window.setTimeout(() => void sincronizar(), 1200); };
  const agora = () => void sincronizar();
  const aoVoltar = () => { if (document.visibilityState === 'visible') agora(); };
  window.addEventListener('miolo:estado', logo);
  window.addEventListener('online', agora);
  document.addEventListener('visibilitychange', aoVoltar);
  agora();
  return () => {
    window.clearTimeout(espera);
    window.removeEventListener('miolo:estado', logo);
    window.removeEventListener('online', agora);
    document.removeEventListener('visibilitychange', aoVoltar);
  };
}
