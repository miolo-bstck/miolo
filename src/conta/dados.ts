import { banco } from '../dados/supabase';

// O que é da pessoa, lido e apagado sempre com as regras dela (RLS): ninguém vê o de ninguém.

const TABELAS_DA_PESSOA = [
  'perfis', 'ajustes', 'xodos', 'feitos', 'guardados', 'criacoes', 'escolhas', 'relatos', 'livros', 'inscricoes_aviso',
] as const;
const COFRES = ['criacoes', 'livros'] as const;

// O nome fica também no aparelho: de manhã, sem internet, a capa ainda diz bom dia pelo nome
// e a pessoa não volta para a tela de "como a gente te chama?".
const CHAVE_NOME = 'miolo:nome';

export async function lerNome(): Promise<string> {
  const doAparelho = () => localStorage.getItem(CHAVE_NOME) || 'você';
  // Sem internet, o banco tem 4 segundos; depois vale o nome guardado no aparelho.
  const relogio = new AbortController();
  const prazo = setTimeout(() => relogio.abort(), 4000);
  let resposta;
  try {
    resposta = await banco.from('perfis').select('nome').abortSignal(relogio.signal).maybeSingle();
  } catch {
    return doAparelho();
  } finally {
    clearTimeout(prazo);
  }
  const { data, error } = resposta;
  if (error) return doAparelho();
  const nome = data?.nome ?? '';
  if (nome) localStorage.setItem(CHAVE_NOME, nome); else localStorage.removeItem(CHAVE_NOME);
  return nome;
}

export async function salvarNome(pessoa: string, nome: string): Promise<boolean> {
  const { error } = await banco.from('perfis').update({ nome: nome.trim() || null }).eq('pessoa', pessoa);
  if (!error) localStorage.setItem(CHAVE_NOME, nome.trim());
  return !error;
}

export function esquecerNomeNoAparelho() { localStorage.removeItem(CHAVE_NOME); }

async function arquivosDoCofre(cofre: string, pessoa: string, pasta = pessoa): Promise<string[]> {
  const { data } = await banco.storage.from(cofre).list(pasta, { limit: 1000 });
  if (!data) return [];
  const caminhos: string[] = [];
  for (const f of data) {
    const caminho = `${pasta}/${f.name}`;
    if (f.id === null) caminhos.push(...await arquivosDoCofre(cofre, pessoa, caminho)); // é pasta
    else caminhos.push(caminho);
  }
  return caminhos;
}

// "Baixar tudo o que é meu" (042, LGPD art. 18): um arquivo com todas as tabelas da pessoa
// e a lista dos arquivos nos cofres, cada um com um link que vale por 7 dias.
export async function baixarTudo(pessoa: string, email: string | undefined): Promise<boolean> {
  const tudo: Record<string, unknown> = { miolo: 'tudo o que é seu', baixado_em: new Date().toISOString(), email };
  for (const t of TABELAS_DA_PESSOA) {
    const { data, error } = await banco.from(t).select('*');
    if (error) return false;
    tudo[t] = data;
  }
  const cofres: Record<string, { arquivo: string; link?: string | null }[]> = {};
  for (const c of COFRES) {
    const caminhos = await arquivosDoCofre(c, pessoa);
    const { data } = caminhos.length ? await banco.storage.from(c).createSignedUrls(caminhos, 60 * 60 * 24 * 7) : { data: [] };
    cofres[c] = caminhos.map((arquivo, i) => ({ arquivo, link: data?.[i]?.signedUrl }));
  }
  tudo.cofres = cofres;

  const blob = new Blob([JSON.stringify(tudo, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `miolo-tudo-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  return true;
}

// Apagar a conta: primeiro os arquivos dos cofres, depois a conta (que leva as tabelas junto).
export async function apagarConta(pessoa: string): Promise<boolean> {
  for (const c of COFRES) {
    const caminhos = await arquivosDoCofre(c, pessoa);
    if (caminhos.length) {
      const { error } = await banco.storage.from(c).remove(caminhos);
      if (error) return false;
    }
  }
  const { error } = await banco.rpc('apagar_minha_conta');
  if (error) return false;
  await banco.auth.signOut({ scope: 'local' });
  // O que ficou no aparelho também vai embora.
  // Quem apaga a conta volta para a abertura, como quem chega pela primeira vez.
  Object.keys(localStorage)
    .filter((k) => k.startsWith('miolo:feito:') || ['miolo:nome', 'miolo:estreia-feita', 'miolo:primeira-vez', 'miolo:ja-teve-conta'].includes(k))
    .forEach((k) => localStorage.removeItem(k));
  return true;
}
