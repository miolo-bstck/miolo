import { useRef, useState } from 'react';
import type { ModuloDeAtividade, PropsDaAtividade } from '../contrato';
import { Fecho, ORDINAIS, minutosDesde, plural, tremer, useTeclado } from '../comum/jogo';
import './sudoku-da-casa.css';

// Sudoku da casa · caderno 104, aprovado.
// Decidido: variantes clássico, diagonal, com letras e assassino; lápis, apagar e dica;
// a dica explica o porquê sem dar o número; nada de aviso de repetição enquanto se joga:
// o "ainda não" só aparece com a grade cheia, apontando onde olhar.
// Números dados em Charis, os da pessoa em Caprasimo.

type Variante = 'classico' | 'diagonal' | 'letras' | 'assassino';
type Gaiola = { casas: number[]; soma: number };
interface Conteudo {
  variante: Variante;
  grade: number[];          // 81 casas, 0 = vazia
  solucao: number[];        // 81 casas
  simbolos: string[];       // 1 a 9, ou as nove letras
  gaiolas: Gaiola[];        // só no assassino
  linhaDaPalavra?: number;  // só no com letras: a linha que guarda a palavra (0 a 8)
  fecho?: string;
}
interface Estado { v: number[]; notas: number[][]; dicas: number; inicio?: number }

const NOMES: Record<Variante, string> = { classico: 'clássico', diagonal: 'diagonal', letras: 'com letras', assassino: 'assassino' };
const QUADRADOS = ['primeiro', 'segundo', 'terceiro', 'quarto', 'quinto', 'sexto', 'sétimo', 'oitavo', 'nono'];
type Unidade = { t: 'linha' | 'coluna' | 'quadrado' | 'diagonal'; i: number; c: number[] };

function unidades(diagonal: boolean): Unidade[] {
  const U: Unidade[] = [];
  const nove = [...Array(9).keys()];
  for (let r = 0; r < 9; r++) U.push({ t: 'linha', i: r, c: nove.map((c) => r * 9 + c) });
  for (let c = 0; c < 9; c++) U.push({ t: 'coluna', i: c, c: nove.map((r) => r * 9 + c) });
  for (let b = 0; b < 9; b++) {
    const br = Math.floor(b / 3) * 3, bc = (b % 3) * 3;
    U.push({ t: 'quadrado', i: b, c: nove.map((k) => (br + Math.floor(k / 3)) * 9 + bc + (k % 3)) });
  }
  if (diagonal) {
    U.push({ t: 'diagonal', i: 0, c: nove.map((i) => i * 10) });
    U.push({ t: 'diagonal', i: 1, c: nove.map((i) => i * 9 + 8 - i) });
  }
  return U;
}

function conferir(c: unknown): Conteudo | null {
  if (!c || typeof c !== 'object') return null;
  const o = c as Record<string, unknown>;
  const variante = (['classico', 'diagonal', 'letras', 'assassino'] as Variante[]).find((v) => v === o.variante) ?? 'classico';
  const nums = (x: unknown) => (Array.isArray(x) && x.length === 81 ? x.map(Number) : null);
  const grade = nums(o.grade), solucao = nums(o.solucao);
  if (!grade || !solucao || solucao.some((n) => !(n >= 1 && n <= 9))) return null;
  if (grade.some((n, i) => n !== 0 && n !== solucao[i])) return null;
  // A solução tem de cumprir as regras da variante.
  if (unidades(variante === 'diagonal').some((u) => new Set(u.c.map((k) => solucao[k])).size !== 9)) return null;
  const simbolos = Array.isArray(o.simbolos) && o.simbolos.length === 9 ? o.simbolos.map(String) : ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const gaiolas: Gaiola[] = Array.isArray(o.gaiolas)
    ? (o.gaiolas as { casas: number[]; soma: number }[]).map((g) => ({ casas: g.casas.map(Number), soma: Number(g.soma) }))
    : [];
  if (variante === 'assassino') {
    const todas = gaiolas.flatMap((g) => g.casas);
    if (todas.length !== 81 || new Set(todas).size !== 81) return null;
    if (gaiolas.some((g) => g.casas.reduce((a, k) => a + solucao[k], 0) !== g.soma)) return null;
  }
  return {
    variante, grade, solucao, simbolos, gaiolas,
    linhaDaPalavra: typeof o.linhaDaPalavra === 'number' ? o.linhaDaPalavra : undefined,
    fecho: typeof o.fecho === 'string' ? o.fecho : undefined,
  };
}

function Cartao({ item, conteudo: D, estado, guardarEstado, terminar }: PropsDaAtividade<Conteudo, Estado>) {
  const U = unidades(D.variante === 'diagonal');
  const v = estado?.v ?? D.grade.slice();
  const notas = estado?.notas ?? Array.from({ length: 81 }, () => [] as number[]);
  const dicas = estado?.dicas ?? 0;
  const acabou = v.every((x, i) => x === D.solucao[i]);
  const [sel, setSel] = useState(() => (acabou ? -1 : D.grade.indexOf(0)));
  const [lapis, setLapis] = useState(false);
  const [aviso, setAviso] = useState('');
  const [olha, setOlha] = useState(-1);
  const raiz = useRef<HTMLDivElement>(null);
  const gradeEl = useRef<HTMLDivElement>(null);

  const gaiolaDe: number[] = [];
  D.gaiolas.forEach((g, k) => g.casas.forEach((c) => { gaiolaDe[c] = k; }));
  const rotulo = (n: number) => D.simbolos[n - 1];
  const vizinhos = (i: number) => {
    const s = new Set<number>();
    U.forEach((u) => { if (u.c.includes(i)) u.c.forEach((c) => s.add(c)); });
    s.delete(i);
    return s;
  };

  function salvar(nv: number[], nn: number[][], nd = dicas) {
    const inicio = estado?.inicio ?? Date.now();
    guardarEstado({ v: nv, notas: nn, dicas: nd, inicio });
    if (nv.every((x) => x)) conferirGrade(nv, nd, inicio);
  }

  function conferirGrade(nv: number[], nd: number, inicio: number) {
    if (nv.every((x, i) => x === D.solucao[i])) {
      setSel(-1);
      setAviso(nd ? `Grade fechada, com ${plural(nd, 'dica', 'dicas')}.` : 'Grade fechada.');
      terminar({
        resumo: `${item.titulo ?? 'Sudoku da casa'}, ${NOMES[D.variante]}: ${nd ? plural(nd, 'dica', 'dicas') : 'sem dica'}`,
        minutos: minutosDesde(inicio), dicas: nd,
      });
      return;
    }
    tremer(gradeEl.current);
    const ruim = U.find((u) => new Set(u.c.map((c) => nv[c])).size < 9);
    if (ruim) {
      const onde = ruim.t === 'diagonal' ? 'a diagonal' : ruim.t === 'quadrado' ? `o ${QUADRADOS[ruim.i]} quadrado` : `a ${ORDINAIS[ruim.i]} ${ruim.t}`;
      setAviso(`Ainda não. Olhe de novo ${onde}.`);
    } else {
      const w = nv.findIndex((x, i) => x !== D.solucao[i]);
      setAviso(D.gaiolas.length ? `Ainda não. Confira a soma das gaiolas na ${ORDINAIS[w % 9]} coluna.` : `Ainda não. Olhe de novo a ${ORDINAIS[w % 9]} coluna.`);
    }
  }

  function por(n: number) {
    if (acabou || sel < 0 || D.grade[sel]) return;
    setAviso(''); setOlha(-1);
    const nv = v.slice(), nn = notas.map((x) => x.slice());
    if (lapis) {
      if (nv[sel]) return;
      nn[sel] = nn[sel].includes(n) ? nn[sel].filter((x) => x !== n) : [...nn[sel], n];
    } else {
      nv[sel] = nv[sel] === n ? 0 : n;
      nn[sel] = [];
      if (nv[sel]) vizinhos(sel).forEach((p) => { nn[p] = nn[p].filter((x) => x !== n); });
    }
    salvar(nv, nn);
  }

  function apagar() {
    if (acabou || sel < 0 || D.grade[sel]) return;
    const nv = v.slice(), nn = notas.map((x) => x.slice());
    nv[sel] = 0; nn[sel] = [];
    salvar(nv, nn);
  }

  // A dica aponta uma casa e diz por que olhar para ela. Nunca diz o número.
  function dica() {
    if (acabou) return;
    const ir = (i: number, texto: string) => {
      setOlha(i); setSel(-1); setAviso(texto);
      guardarEstado({ v, notas, dicas: dicas + 1, inicio: estado?.inicio ?? Date.now() });
    };
    const nome = (u: Unidade) => (u.t === 'quadrado' ? 'neste quadrado' : u.t === 'diagonal' ? 'nesta diagonal' : `nesta ${u.t}`);
    const Nome = (u: Unidade) => (u.t === 'quadrado' ? 'Neste quadrado' : u.t === 'diagonal' ? 'Nesta diagonal' : `Nesta ${u.t}`);
    for (let i = 0; i < 81; i++) {
      if (!v[i] || D.grade[i]) continue;
      const u = U.find((u) => u.c.includes(i) && u.c.some((c) => c !== i && v[c] === v[i]));
      if (u) return ir(i, `O ${rotulo(v[i])} da casa marcada já aparece ${nome(u)}. Um dos dois está sobrando.`);
    }
    for (const g of D.gaiolas) {
      const vs = g.casas.map((c) => v[c]);
      const soma = vs.reduce((a, b) => a + b, 0);
      if (vs.every(Boolean) && soma !== g.soma) return ir(Math.min(...g.casas), `Esta gaiola precisa somar ${g.soma}, e as casas dela somam ${soma}.`);
    }
    const w = v.findIndex((x, i) => x && !D.grade[i] && x !== D.solucao[i]);
    if (w >= 0) return ir(w, 'A casa marcada não fecha com o resto da grade. Confira o quadrado dela.');
    if (!D.gaiolas.length) {
      for (const u of U) for (let n = 1; n <= 9; n++) {
        if (u.c.some((c) => v[c] === n)) continue;
        const cabe = u.c.filter((c) => !v[c] && ![...vizinhos(c)].some((p) => v[p] === n));
        if (cabe.length === 1) return ir(cabe[0], `${Nome(u)}, um dos números que faltam não cabe em nenhuma outra casa vazia. Qual?`);
      }
      for (let i = 0; i < 81; i++) {
        if (v[i]) continue;
        const usados = new Set([...vizinhos(i)].map((p) => v[p]).filter(Boolean));
        if (usados.size === 8) return ir(i, 'Os vizinhos desta casa já usam oito números. Sobra um.');
      }
    } else {
      const quase = D.gaiolas.find((g) => g.casas.filter((c) => !v[c]).length === 1);
      if (quase) {
        const falta = quase.casas.find((c) => !v[c])!;
        const tem = quase.casas.reduce((a, c) => a + v[c], 0);
        return ir(falta, `Esta gaiola soma ${quase.soma} e já tem ${tem}. A conta diz o resto.`);
      }
      const dupla = D.gaiolas.find((g) => g.casas.length === 2 && g.casas.some((c) => !v[c]));
      if (dupla) return ir(Math.min(...dupla.casas), `Gaiola de duas casas somando ${dupla.soma}: quantos pares de números diferentes dão essa conta?`);
    }
    const e = v.findIndex((x) => !x);
    if (e >= 0) ir(e, 'Comece por esta casa: olhe a linha, a coluna e o quadrado dela juntos.');
  }

  useTeclado(raiz, (e) => {
    if (acabou) return;
    const k = e.key;
    let n = /^[1-9]$/.test(k) ? Number(k) : D.simbolos.indexOf(k.toUpperCase()) + 1;
    if (D.variante === 'letras' && /^[1-9]$/.test(k)) n = Number(k);
    if (n > 0) { por(n); return true; }
    if (k === 'Backspace' || k === 'Delete') { apagar(); return true; }
    const passo = ({ ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 } as Record<string, number>)[k];
    if (passo !== undefined) { setSel(Math.min(80, Math.max(0, (sel < 0 ? 0 : sel) + passo))); setOlha(-1); return true; }
  });

  const viz = sel >= 0 ? vizinhos(sel) : new Set<number>();
  const teclas = D.simbolos.map((s, k) => [s, k + 1] as const).sort((a, b) => a[0].localeCompare(b[0]));
  const instrucao = D.variante === 'letras'
    ? 'Complete a grade: cada linha, coluna e quadrado leva as nove letras, sem repetir.'
    : 'Complete a grade: cada linha, coluna e quadrado leva os números de 1 a 9, sem repetir.';

  return (
    <div className="jogo sd" ref={raiz}>
      <p><b className="sd-variante">{NOMES[D.variante]}.</b>{item.abertura ? ` ${item.abertura}` : ''}</p>
      <p className="jogo-instrucao">{instrucao}</p>
      <div className="sd-moldura">
        <div className="sd-grade" ref={gradeEl} role="grid" aria-label="grade de sudoku" onAnimationEnd={(e) => e.currentTarget.classList.remove('tremendo')}>
          {v.map((x, i) => {
            const r = Math.floor(i / 9), c = i % 9;
            const g = D.gaiolas.length ? D.gaiolas[gaiolaDe[i]] : undefined;
            const borda = g ? ([[i - 9, 'gt'], [i + 9, 'gb'], [c ? i - 1 : -1, 'gl'], [c < 8 ? i + 1 : -1, 'gr']] as const)
              .filter(([n]) => n < 0 || n > 80 || gaiolaDe[n] !== gaiolaDe[i]).map(([, s]) => s).join(' ') : '';
            const cabeca = g && Math.min(...g.casas) === i;
            const classes = ['sd-casa',
              c % 3 === 2 && c < 8 ? 'bR' : '', r % 3 === 2 && r < 8 ? 'bB' : '',
              D.grade[i] ? 'dado' : '', i === sel ? 'sel' : viz.has(i) ? 'viz' : '',
              sel >= 0 && v[sel] && x === v[sel] && i !== sel ? 'igual' : '', i === olha ? 'olha' : '',
              D.variante === 'diagonal' && (r === c || r + c === 8) ? 'dg' : '',
              acabou && D.linhaDaPalavra === r ? 'pal' : ''].filter(Boolean).join(' ');
            return (
              <button key={i} className={classes} onClick={() => { setSel(i); setOlha(-1); }}
                aria-label={`linha ${r + 1}, coluna ${c + 1}: ${x ? rotulo(x) + (D.grade[i] ? ', dado' : '') : 'vazia'}${cabeca ? `, gaiola soma ${g!.soma}` : ''}`}>
                {g && <i className={`sd-gaiola ${borda}`} />}
                {cabeca && <small className="sd-soma">{g!.soma}</small>}
                {x ? <span className="sd-valor">{rotulo(x)}</span>
                  : notas[i].length > 0 && <span className="sd-notas">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <em key={n}>{notas[i].includes(n) ? rotulo(n) : ''}</em>)}</span>}
              </button>
            );
          })}
        </div>
      </div>
      <p className="jogo-aviso" role="status" aria-live="polite">{aviso || (acabou ? (dicas ? `Grade fechada, com ${plural(dicas, 'dica', 'dicas')}.` : 'Grade fechada.') : '')}</p>

      {!acabou && (
        <div className="sd-teclado">
          <div className="sd-numeros">
            {teclas.map(([s, n]) => <button key={s} className="sd-num" aria-label={`escrever ${s}`} onClick={() => por(n)}>{s}</button>)}
          </div>
          <div className="jogo-acoes">
            <button className="botao secundario" aria-pressed={lapis} onClick={() => setLapis(!lapis)}>lápis</button>
            <button className="botao secundario" onClick={apagar}>apagar</button>
            <button className="botao secundario" onClick={dica}>dica</button>
          </div>
        </div>
      )}

      {acabou && (
        <Fecho rodape="Tempo e dicas ficam guardados só para o Recapitulando de sábado.">
          {D.fecho && <p className="jogo-comentario">{D.fecho}</p>}
          {item.praIrAlem && <div className="jogo-caixa"><span className="jogo-rotulo">pra ir além</span><p>{item.praIrAlem}</p></div>}
        </Fecho>
      )}
    </div>
  );
}

const modulo: ModuloDeAtividade<Conteudo, Estado> = { formato: 'sudoku-da-casa', versaoMolde: 1, conferir, Cartao };
export default modulo;
