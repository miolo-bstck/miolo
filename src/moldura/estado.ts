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
  const gravar = useCallback((novo: Guardado) => {
    setG((atual) => {
      const junto = { ...atual, ...novo };
      localStorage.setItem(chave(data, item), JSON.stringify(junto));
      return junto;
    });
  }, [data, item]);
  const guardar = useCallback((estado: unknown) => gravar({ estado }), [gravar]);
  const marcarFeito = useCallback(() => {
    gravar({ feito: true });
    window.dispatchEvent(new CustomEvent('miolo:feito', { detail: { data, item } }));
  }, [gravar, data, item]);
  return { estado: g.estado, feito: !!g.feito, guardar, marcarFeito };
}

export const estaFeito = (data: string, item: string) => !!ler(data, item).feito;
