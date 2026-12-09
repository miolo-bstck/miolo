import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Azulejo } from '../moldura/Kit';

// A8 do caderno 026: a troca de tela em azulejo. Os azulejos cobrem a tela em diagonal,
// a tela troca por baixo, e eles saem na mesma ordem. Versão de teste: o desenho
// e o ritmo ficam para a lapidação com a identidade.
// Quem pede menos movimento não vê azulejo nenhum: a tela só troca.

const COBRIR_MS = 420;
const LADO = 72;

type Fase = 'parado' | 'cobrindo' | 'coberto' | 'descobrindo';

const Contexto = createContext<(depois: () => void) => void>((depois) => depois());

export const useTrocarDeTela = () => useContext(Contexto);

const movimentoReduzido = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  document.documentElement.dataset.movimento === 'reduzido';

export function Transicao({ chave, azulejo = 'flor', children }: { chave: string; azulejo?: string; children: ReactNode }) {
  const [fase, setFase] = useState<Fase>('parado');
  const anterior = useRef(chave);
  const pendente = useRef<(() => void) | null>(null);

  const trocar = useCallback((depois: () => void) => {
    if (movimentoReduzido()) { depois(); window.scrollTo(0, 0); return; }
    pendente.current = depois;
    setFase('cobrindo');
    window.setTimeout(() => {
      setFase('coberto');
      const fn = pendente.current; pendente.current = null;
      fn?.();
      window.scrollTo(0, 0);
    }, COBRIR_MS + 160);
  }, []);

  // Toda vez que a tela muda (por um trocar ou sozinha, como na volta do e-mail), os azulejos saem.
  useEffect(() => {
    if (anterior.current === chave) return;
    anterior.current = chave;
    if (movimentoReduzido()) { setFase('parado'); return; }
    setFase('descobrindo');
    const t = window.setTimeout(() => setFase('parado'), COBRIR_MS + 260);
    return () => window.clearTimeout(t);
  }, [chave]);

  return (
    <Contexto.Provider value={trocar}>
      {children}
      {fase !== 'parado' && <Cortina fase={fase} azulejo={azulejo} />}
    </Contexto.Provider>
  );
}

function Cortina({ fase, azulejo }: { fase: Fase; azulejo: string }) {
  const colunas = Math.ceil(window.innerWidth / LADO);
  const linhas = Math.ceil(window.innerHeight / LADO);
  const total = colunas + linhas;
  return (
    <div className={`cortina cortina-${fase}`} aria-hidden
      style={{ gridTemplateColumns: `repeat(${colunas}, ${LADO}px)`, gridAutoRows: `${LADO}px` }}>
      {Array.from({ length: colunas * linhas }, (_, n) => {
        const diagonal = (n % colunas) + Math.floor(n / colunas);
        return (
          <span key={n} className="cortina-peca" style={{ animationDelay: `${Math.round((diagonal / total) * COBRIR_MS * 0.6)}ms` }}>
            <Azulejo nome={azulejo} tamanho={LADO} />
          </span>
        );
      })}
    </div>
  );
}
