import { useCallback, useEffect, useState } from 'react';
import type { ParaRecapitular } from '../atividades/contrato';

// Onde a pessoa parou em cada cartão. Fica sempre no aparelho primeiro (a manhã sem internet
// não pode perder nada); com conta, vai também para o banco (feitos e guardados) e volta
// em qualquer aparelho. Quem cuida da ida e da volta é src/conta/sincronizar.ts.
export const PREFIXO = 'miolo:feito:';
export const chave = (data: string, item: string) => `${PREFIXO}${data}:${item}`;

export interface Guardado {
  estado?: unknown;
  feito?: boolean;
  feitoEm?: string;                          // quando ficou feito
  recap?: ParaRecapitular;                   // para o Recapitulando de sábado
  album?: { nota?: string; em: string };     // a pessoa escolheu guardar no álbum
  em?: string;                               // última mudança neste aparelho
  sinc?: string;                             // o "em" que já foi para o banco
}

export function ler(data: string, item: string): Guardado {
  try { return JSON.parse(localStorage.getItem(chave(data, item)) ?? '{}'); } catch { return {}; }
}

export function escrever(data: string, item: string, g: Guardado) {
  localStorage.setItem(chave(data, item), JSON.stringify(g));
}

export function useEstadoDoItem(data: string, item: string) {
  const [g, setG] = useState<Guardado>(() => ler(data, item));

  // Quando o banco traz algo de outro aparelho, o cartão se atualiza.
  useEffect(() => {
    // E quando outro pedaço da tela mexe no mesmo cartão (a linha da estreia e a atividade aberta).
    const reler = () => setG(ler(data, item));
    const doCartao = (e: Event) => {
      const d = (e as CustomEvent<{ data: string; item: string }>).detail;
      if (d?.data === data && d?.item === item) reler();
    };
    window.addEventListener('miolo:sincronizado', reler);
    window.addEventListener('miolo:estado', doCartao);
    window.addEventListener('miolo:feito', doCartao);
    return () => {
      window.removeEventListener('miolo:sincronizado', reler);
      window.removeEventListener('miolo:estado', doCartao);
      window.removeEventListener('miolo:feito', doCartao);
    };
  }, [data, item]);

  // Grava no aparelho na hora, antes de avisar: quem escuta o "miolo:feito" (o fim da estreia)
  // lê o aparelho logo em seguida e precisa encontrar o feito já guardado.
  const gravar = useCallback((novo: Guardado) => {
    const junto: Guardado = { ...ler(data, item), ...novo, em: new Date().toISOString() };
    escrever(data, item, junto);
    setG(junto);
    window.dispatchEvent(new CustomEvent('miolo:estado', { detail: { data, item } }));
  }, [data, item]);

  const guardar = useCallback((estado: unknown) => gravar({ estado }), [gravar]);

  const marcarFeito = useCallback((recap?: ParaRecapitular) => {
    const antes = ler(data, item);
    if (antes.feito && !recap) return;     // ler de novo não muda nada
    gravar({ feito: true, feitoEm: antes.feitoEm ?? new Date().toISOString(), recap: recap ?? antes.recap });
    window.dispatchEvent(new CustomEvent('miolo:feito', { detail: { data, item } }));
  }, [gravar, data, item]);

  const guardarNoAlbum = useCallback((nota?: string) => {
    gravar({ album: { nota, em: new Date().toISOString() } });
  }, [gravar]);

  return { estado: g.estado, feito: !!g.feito, noAlbum: !!g.album, guardar, marcarFeito, guardarNoAlbum };
}

export const estaFeito = (data: string, item: string) => !!ler(data, item).feito;
