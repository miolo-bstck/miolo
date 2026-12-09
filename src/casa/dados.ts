import { useEffect, useState } from 'react';
import { banco } from '../dados/supabase';
import { useConta } from '../conta/sessao';
import { ATIVIDADES } from '../atividades/registro';

// O painel da casa (caderno 205), passo 1: hoje e publicar.
// Tudo aqui lê as tabelas de produção, que o RLS só abre para a casa. Nada vai para o aparelho de ninguém.

export type Situacao = 'vazia' | 'montada' | 'conferida' | 'publicada';
export const FOLGA = 14;                         // dias de itens prontos por formato (205, pergunta 3)

export interface ItemDoDia { id: string; titulo: string; formato: string; minutos: number; revisado: boolean }
export interface DiaDoPainel {
  data: string; numero: number | null; par: string; situacao: Situacao; publicadaEm: string | null; itens: ItemDoDia[];
}
export interface Estoque { formato: string; nome: string; prontos: number }
export interface Painel { dias: DiaDoPainel[]; estoque: Estoque[] }

// Quem é da casa: a tabela equipe só mostra a linha da própria casa.
export function useEhDaCasa(): boolean {
  const { sessao } = useConta();
  const pessoa = sessao?.user.id;
  const [eh, setEh] = useState<{ pessoa: string; eh: boolean } | null>(null);
  useEffect(() => {
    if (!pessoa) return;
    let vivo = true;
    banco.from('equipe').select('pessoa').eq('pessoa', pessoa).limit(1)
      .then(({ data }) => { if (vivo) setEh({ pessoa, eh: !!data?.length }); });
    return () => { vivo = false; };
  }, [pessoa]);
  return !!pessoa && eh?.pessoa === pessoa && eh.eh;
}

export function somarDias(iso: string, n: number): string {
  const [a, m, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(a, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

interface LinhaEdicao {
  data: string; numero: number | null; par: string; situacao: 'montada' | 'conferida' | 'publicada'; publicada_em: string | null;
  edicao_itens: { ordem: number; itens: { id: string; titulo: string | null; situacao: string; formato: string; formatos: { nome: string; minutos: number } | null } | null }[];
}

const REVISADO = new Set(['revisado', 'no_estoque', 'publicado']);

// A semana a partir de hoje: sete dias, com ou sem edição. A estreia fica de fora (não é da série).
export async function carregarPainel(hoje: string): Promise<Painel | string> {
  const ate = somarDias(hoje, 6);
  const [ed, it, fo] = await Promise.all([
    banco.from('edicoes')
      .select('data,numero,par,situacao,publicada_em,edicao_itens(ordem,itens(id,titulo,situacao,formato,formatos(nome,minutos)))')
      .eq('estreia', false).gte('data', hoje).lte('data', ate).order('data'),
    banco.from('itens').select('id,formato,situacao,edicao_itens(edicao)').in('situacao', ['revisado', 'no_estoque']),
    banco.from('formatos').select('slug,nome,producao,situacao').neq('producao', 'automatico').in('situacao', ['aprovado', 'ativo']),
  ]);
  if (ed.error || it.error || fo.error) return 'Não deu para abrir o painel agora. Confira a internet e tente de novo.';

  const linhas = (ed.data ?? []) as unknown as LinhaEdicao[];
  const dias: DiaDoPainel[] = Array.from({ length: 7 }, (_, k) => {
    const data = somarDias(hoje, k);
    const e = linhas.find((l) => l.data === data);
    if (!e) return { data, numero: null, par: 'anil', situacao: 'vazia', publicadaEm: null, itens: [] };
    const itens = [...e.edicao_itens].sort((a, b) => a.ordem - b.ordem).flatMap(({ itens: i }) => i ? [{
      id: i.id, titulo: i.titulo ?? '(sem título)', formato: i.formatos?.nome ?? i.formato, minutos: i.formatos?.minutos ?? 0,
      revisado: REVISADO.has(i.situacao),
    }] : []);
    const situacao: Situacao = e.situacao === 'publicada' ? 'publicada'
      : itens.length && itens.every((i) => i.revisado) ? 'conferida' : 'montada';
    return { data, numero: e.numero, par: e.par, situacao, publicadaEm: e.publicada_em, itens };
  });

  // Estoque: itens revisados que ainda não entraram em edição nenhuma, por formato. Os automáticos ficam de fora.
  const livres = ((it.data ?? []) as { formato: string; edicao_itens: unknown[] }[]).filter((i) => !i.edicao_itens?.length);
  // Só os formatos que já têm módulo no app (205, pergunta 5).
  const estoque = ((fo.data ?? []) as { slug: string; nome: string }[]).filter((f) => f.slug in ATIVIDADES)
    .map((f) => ({ formato: f.slug, nome: f.nome, prontos: livres.filter((i) => i.formato === f.slug).length }))
    .sort((a, b) => a.prontos - b.prontos || a.nome.localeCompare(b.nome));
  return { dias, estoque };
}
