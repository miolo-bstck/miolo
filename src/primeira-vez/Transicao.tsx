import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Azulejo } from '../moldura/Kit';

// A cortina de azulejos do 058c: toda troca de lugar passa por ela.
// Uma grade de 7 × 15 azulejos cobre a tela na diagonal, 35 ms por peça, em cerca de 950 ms.
// A tela troca por baixo e a grade descobre na ordem inversa. Quando algo foi guardado,
// a placa "guardado." fica 0,75 s no centro. Os azulejos seguem o par da tela (data-par).
// Com "menos movimento", a cortina vira um esmaecer curto.

// Azulejos sempre quadrados, do tamanho de um sétimo da largura do celular (entre 56 e 120 px),
// em quantas colunas e linhas forem precisas para cobrir a tela inteira, sem fresta.
const LADO_MIN = 56;
const LADO_MAX = 120;
const PASSO = 35;
const ULTIMA = 730;   // a última peça começa até aqui; com os 220 ms dela, fecha em ~950 ms
function grade() {
  const w = window.innerWidth, h = window.innerHeight;
  const lado = Math.round(Math.min(LADO_MAX, Math.max(LADO_MIN, Math.min(w, 430) / 7)));
  const colunas = Math.ceil(w / lado), linhas = Math.ceil(h / lado);
  const diagonal = colunas + linhas - 2;
  return { lado, colunas, linhas, diagonal, passo: Math.min(PASSO, ULTIMA / Math.max(1, diagonal)) };
}
const TEMPO = 950;
const CALMO = 260;
const PLACA = 750;
const PECAS = ['degrau', 'leque', 'onda', 'flor', 'centelha', 'meialua', 'semente', 'quadrinho', 'balanco'];

type Fase = 'parado' | 'cobrindo' | 'coberto' | 'descobrindo';
interface Opcoes { guardado?: boolean }
type Trocar = (depois: () => void, opcoes?: Opcoes) => void;

const Contexto = createContext<Trocar>((depois) => depois());
export const useTrocarDeTela = () => useContext(Contexto);

export const movimentoReduzido = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  document.documentElement.dataset.movimento === 'reduzido';

export function Transicao({ children }: { children: ReactNode }) {
  const [fase, setFase] = useState<Fase>('parado');
  const [placa, setPlaca] = useState(false);
  const relogios = useRef<number[]>([]);
  const depois = (fn: () => void, ms: number) => { relogios.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => relogios.current.forEach((t) => window.clearTimeout(t)), []);

  const trocar = useCallback<Trocar>((fn, opcoes) => {
    const cobrir = movimentoReduzido() ? CALMO : TEMPO;
    setFase('cobrindo');
    depois(() => {
      setFase('coberto');
      fn();
      window.scrollTo(0, 0);
      // A tela nova monta por baixo; depois a cortina descobre (ou para em "guardado.").
      if (opcoes?.guardado) setPlaca(true);
      depois(() => {
        setPlaca(false);
        setFase('descobrindo');
        depois(() => setFase('parado'), cobrir);
      }, opcoes?.guardado ? PLACA : 80);
    }, cobrir);
  }, []);

  return (
    <Contexto.Provider value={trocar}>
      {children}
      {fase !== 'parado' && <Cortina fase={fase} calmo={movimentoReduzido()} />}
      <div className={`guardado-placa ${placa ? 'on' : ''}`} aria-live="polite">{placa ? 'guardado.' : ''}</div>
    </Contexto.Provider>
  );
}

function Cortina({ fase, calmo }: { fase: Fase; calmo: boolean }) {
  const [montada, setMontada] = useState(false);
  const [g] = useState(grade);
  useEffect(() => { const r = requestAnimationFrame(() => setMontada(true)); return () => cancelAnimationFrame(r); }, []);
  const estado = fase === 'descobrindo' ? 'descobre' : montada ? 'cobre' : '';
  return (
    <div className={`cortina ${estado} ${calmo ? 'calma' : ''}`} aria-hidden
      style={{
        gridTemplateColumns: `repeat(${g.colunas}, ${g.lado}px)`, gridTemplateRows: `repeat(${g.linhas}, ${g.lado}px)`,
        ['--passo' as string]: `${g.passo}ms`, ['--diagonal' as string]: g.diagonal,
      }}>
      {Array.from({ length: g.colunas * g.linhas }, (_, n) => {
        const coluna = n % g.colunas, linha = Math.floor(n / g.colunas);
        return (
          <b key={n} className="cortina-peca" style={{ ['--d' as string]: coluna + linha }}>
            <Azulejo nome={PECAS[(linha * 2 + coluna * 5) % PECAS.length]} tamanho="100%" />
          </b>
        );
      })}
    </div>
  );
}
