import { banco } from '../../dados/supabase';

// As escolhas de um toque (tabela escolhas): cada pessoa escolhe uma vez por parte.
// A contagem só devolve números somados, sem nomes, para quem tem conta e para quem não tem.

export async function contarEscolhas(item: string): Promise<Record<number, number[]>> {
  try {
    const { data, error } = await banco.rpc('contagem_escolhas', { p_item: item });
    if (error || !Array.isArray(data)) return {};
    const porParte: Record<number, number[]> = {};
    for (const { parte, opcao, total } of data as { parte: number; opcao: number; total: number }[]) {
      (porParte[parte] ??= [])[opcao] = Number(total);
    }
    return porParte;
  } catch {
    return {};
  }
}

// Leva a escolha para o banco. Já escolhida antes (23505) também conta como levada.
export async function levarEscolha(item: string, parte: number, opcao: number): Promise<boolean> {
  const { data: s } = await banco.auth.getSession();
  if (!s.session) return false;
  const { error } = await banco.from('escolhas').insert({ pessoa: s.session.user.id, item, parte, opcao });
  return !error || error.code === '23505';
}
