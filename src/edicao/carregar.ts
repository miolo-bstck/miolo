import { banco } from '../dados/supabase';
import { hojeEmBrasilia } from './hoje';
import type { Edicao } from './tipos';
import { amostra } from './amostra';

// A edição é lançada dentro do app (caderno 200, decisão 2):
// mora no banco, o app baixa uma vez e guarda no aparelho para a manhã sem internet.
// v2: desde que a estreia saiu da série (9 dez), a edição guardada antes pode ser a estreia.
const CHAVE = 'miolo:edicao:v2';

export type Origem = 'banco' | 'aparelho' | 'prova' | 'estreia' | 'amostra';

// Sem edição publicada e sem nada no aparelho, abre a edição de amostra (curadoria de 9 dez):
// os jogos que já existem no app, com a data de hoje, para recomeçarem a cada dia.
export async function carregarEdicao(): Promise<{ edicao: Edicao | null; origem: Origem }> {
  const hoje = hojeEmBrasilia();
  const guardada = lerGuardada();
  if (guardada?.data === hoje && !guardada.estreia) return { edicao: guardada, origem: 'aparelho' };

  // Manhã sem internet não pode virar tela em branco: o banco tem 4 segundos.
  const relogio = new AbortController();
  const prazo = setTimeout(() => relogio.abort(), 4000);
  try {
    const { data, error } = await banco
      .from('edicoes')
      .select('conteudo')
      .eq('situacao', 'publicada')
      .eq('estreia', false)
      .lte('data', hoje)
      .order('data', { ascending: false })
      .limit(1)
      .abortSignal(relogio.signal)
      .maybeSingle();
    if (error) throw error;
    if (data?.conteudo) {
      const edicao = data.conteudo as Edicao;
      localStorage.setItem(CHAVE, JSON.stringify(edicao));
      return { edicao, origem: 'banco' };
    }
  } catch {
    // Sem internet ou sem banco: segue com o que houver no aparelho.
  } finally {
    clearTimeout(prazo);
  }

  if (guardada && !guardada.estreia) return { edicao: guardada, origem: 'aparelho' };
  return { edicao: { ...amostra, data: hoje }, origem: 'amostra' };
}

function lerGuardada(): Edicao | null {
  try {
    const bruto = localStorage.getItem(CHAVE);
    return bruto ? (JSON.parse(bruto) as Edicao) : null;
  } catch {
    return null;
  }
}

// A prova (caderno 200, "prova e banca"): a casa abre ?prova=AAAA-MM-DD e vê a edição
// como vai sair, antes de publicar. Nada disso vai para o aparelho de ninguém.
export async function carregarProva(dia: string): Promise<{ edicao: Edicao | null; pendentes?: string[]; erro?: string }> {
  await banco.auth.getSession();
  const { data, error } = await banco.rpc('ver_prova', { dia });
  if (error) return { edicao: null, erro: error.message.includes('casa') ? 'A prova é só para a casa. Entre com a conta da casa.' : 'Não deu para abrir a prova agora.' };
  if (!data) return { edicao: null, erro: `Não há edição montada para ${dia}.` };
  const { pendentes, ...edicao } = data as Edicao & { pendentes?: string[] };
  return { edicao, pendentes: pendentes ?? [] };
}

export async function marcarRevisado(item: string): Promise<boolean> {
  const { error } = await banco.rpc('marcar_revisado', { qual: item });
  return !error;
}

export async function publicarEdicao(dia: string): Promise<string | null> {
  const { error } = await banco.rpc('publicar_edicao', { dia });
  if (!error) { localStorage.removeItem(CHAVE); return null; }
  return error.message;
}

// A estreia (026; curadoria de 9 dez, 3h08): quem chega faz a estreia antes da edição do dia.
// Fica guardada no aparelho como a edição. Feita, o aparelho e a conta lembram.
const CHAVE_ESTREIA = 'miolo:estreia';
const CHAVE_ESTREIA_FEITA = 'miolo:estreia-feita';

export function estreiaFeitaNoAparelho(): boolean {
  return !!localStorage.getItem(CHAVE_ESTREIA_FEITA);
}

export async function estreiaFeitaNaConta(): Promise<boolean> {
  const { data: s } = await banco.auth.getSession();
  if (!s.session) return false;
  const { data } = await banco.from('perfis').select('estreia_feita_em').maybeSingle();
  if (data?.estreia_feita_em) { localStorage.setItem(CHAVE_ESTREIA_FEITA, data.estreia_feita_em); return true; }
  return false;
}

export async function marcarEstreiaFeita(): Promise<void> {
  const quando = new Date().toISOString();
  localStorage.setItem(CHAVE_ESTREIA_FEITA, quando);
  const { data: s } = await banco.auth.getSession();
  if (s.session) await banco.from('perfis').update({ estreia_feita_em: quando }).eq('pessoa', s.session.user.id);
}

// Quem fez a estreia sem conta e depois entrou: a conta passa a lembrar também.
export async function levarEstreiaParaConta(pessoa: string): Promise<void> {
  const quando = localStorage.getItem(CHAVE_ESTREIA_FEITA);
  if (quando) await banco.from('perfis').update({ estreia_feita_em: quando }).eq('pessoa', pessoa).is('estreia_feita_em', null);
}

export async function carregarEstreia(): Promise<Edicao | null> {
  const relogio = new AbortController();
  const prazo = setTimeout(() => relogio.abort(), 4000);
  try {
    const { data } = await banco
      .from('edicoes')
      .select('conteudo')
      .eq('situacao', 'publicada')
      .eq('estreia', true)
      .order('data', { ascending: false })
      .limit(1)
      .abortSignal(relogio.signal)
      .maybeSingle();
    if (data?.conteudo) {
      localStorage.setItem(CHAVE_ESTREIA, JSON.stringify(data.conteudo));
      return data.conteudo as Edicao;
    }
  } catch {
    // sem internet: segue com a do aparelho
  } finally {
    clearTimeout(prazo);
  }
  try { const b = localStorage.getItem(CHAVE_ESTREIA); return b ? (JSON.parse(b) as Edicao) : null; } catch { return null; }
}
