import { banco } from '../dados/supabase';
import { amostra } from './amostra';
import { hojeEmBrasilia } from './hoje';
import type { Edicao } from './tipos';

// A edição é lançada dentro do app (caderno 200, decisão 2):
// mora no banco, o app baixa uma vez e guarda no aparelho para a manhã sem internet.
const CHAVE = 'miolo:edicao';

export type Origem = 'banco' | 'aparelho' | 'amostra';

export async function carregarEdicao(): Promise<{ edicao: Edicao; origem: Origem }> {
  const hoje = hojeEmBrasilia();
  const guardada = lerGuardada();
  if (guardada?.data === hoje) return { edicao: guardada, origem: 'aparelho' };

  // Manhã sem internet não pode virar tela em branco: o banco tem 4 segundos.
  const relogio = new AbortController();
  const prazo = setTimeout(() => relogio.abort(), 4000);
  try {
    const { data, error } = await banco
      .from('edicoes')
      .select('conteudo')
      .eq('situacao', 'publicada')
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

  if (guardada) return { edicao: guardada, origem: 'aparelho' };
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
