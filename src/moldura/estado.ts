import { useCallback, useState } from 'react';

// Onde a pessoa parou, guardado no aparelho.
// Na etapa 3, com conta, isto passa a ir também para a tabela feitos.
const chave = (data: string, item: string) => `miolo:feito:${data}:${item}`;

interface Guardado { estado?: unknown; feito?: boolean }

function ler(data: string, item: string): Guardado {
  try { return JSON.parse(localStorage.getItem(chave(data, item)) ?? '{}'); } catch { return {}; }
}

export function useEstadoDoItem(data: string, item: string) {
  const [g, setG] = useState<Guardado>(() => ler(data, item));
  // Grava no aparelho na hora, antes de avisar: quem escuta o "miolo:feito" (o fim da estreia)
  // lê o aparelho logo em seguida e precisa encontrar o feito já guardado.
  const gravar = useCallback((novo: Guardado) => {
    const junto = { ...ler(data, item), ...novo };
    localStorage.setItem(chave(data, item), JSON.stringify(junto));
    setG(junto);
  }, [data, item]);
  const guardar = useCallback((estado: unknown) => gravar({ estado }), [gravar]);
  const marcarFeito = useCallback(() => {
    gravar({ feito: true });
    window.dispatchEvent(new CustomEvent('miolo:feito', { detail: { data, item } }));
  }, [gravar, data, item]);
  return { estado: g.estado, feito: !!g.feito, guardar, marcarFeito };
}

export const estaFeito = (data: string, item: string) => !!ler(data, item).feito;
