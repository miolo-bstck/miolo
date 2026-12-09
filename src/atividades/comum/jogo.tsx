import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { Assinatura } from '../../moldura/Kit';
import './jogo.css';

// O que os jogos automáticos (101, 104, 107, 108, 109) têm em comum nas telas aprovadas:
// a vinheta com a assinatura no fecho, a linha do Recapitulando, o tempo em Kalam,
// e o teclado do computador valendo só para o cartão em que a pessoa mexeu por último.

export const ORDINAIS = ['primeira', 'segunda', 'terceira', 'quarta', 'quinta', 'sexta', 'sétima', 'oitava', 'nona', 'décima',
  'décima primeira', 'décima segunda', 'décima terceira', 'décima quarta', 'décima quinta'];

export function Vinheta() {
  return <div className="jogo-vinheta" aria-hidden><i /><Assinatura altura={22} /><i /></div>;
}

export function Fecho({ children, rodape }: { children: ReactNode; rodape?: string }) {
  return (
    <section className="jogo-fecho">
      <Vinheta />
      {children}
      {rodape && <p className="jogo-rec">{rodape}</p>}
    </section>
  );
}

// "1, 2 e 7"
export function emLista(xs: (string | number)[]): string {
  return xs.length === 1 ? String(xs[0]) : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`;
}

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

// Minutos desde a primeira jogada, para o Recapitulando. Nunca vira placar.
export function minutosDesde(inicio?: number): number {
  return Math.max(1, Math.round((Date.now() - (inicio ?? Date.now())) / 60000));
}

// O teclado físico vai para o último cartão tocado (como o "foco" das páginas aprovadas).
// Assim dois jogos abertos na mesma edição não disputam a mesma tecla.
let ativo: symbol | null = null;

export function useTeclado(raiz: RefObject<HTMLElement | null>, aoTeclar: (e: KeyboardEvent) => boolean | void) {
  const eu = useRef(Symbol('cartao'));
  const atual = useRef(aoTeclar);
  atual.current = aoTeclar;
  useEffect(() => {
    const id = eu.current;
    ativo = id;
    const el = raiz.current;
    const tomar = () => { ativo = id; };
    el?.addEventListener('pointerdown', tomar);
    el?.addEventListener('focusin', tomar);
    const tecla = (e: KeyboardEvent) => {
      if (ativo !== id || e.ctrlKey || e.metaKey || e.altKey) return;
      const alvo = e.target as HTMLElement | null;
      if (alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'TEXTAREA')) return;
      if (atual.current(e)) e.preventDefault();
    };
    document.addEventListener('keydown', tecla);
    return () => {
      el?.removeEventListener('pointerdown', tomar);
      el?.removeEventListener('focusin', tomar);
      document.removeEventListener('keydown', tecla);
      if (ativo === id) ativo = null;
    };
  }, [raiz]);
}

// Tremor de "ainda não": reinicia a animação mesmo se a pessoa errar duas vezes seguidas.
export function tremer(el: HTMLElement | null) {
  if (!el) return;
  el.classList.remove('tremendo');
  void el.offsetWidth;
  el.classList.add('tremendo');
}
