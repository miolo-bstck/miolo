import { useEffect, useRef, useState } from 'react';
import type { ModuloDeAtividade, PropsDaAtividade } from '../contrato';
import { PecaDeCapa } from '../../moldura/Kit';
import { Fecho, ORDINAIS, emLista, minutosDesde, plural } from '../comum/jogo';
import './desenho-escondido.css';

// Desenho escondido · caderno 107, aprovado.
// Decidido: um toque pinta, dois marcam ×, três limpam; arrastar pinta várias;
// os números de uma linha esmaecem quando ela fecha; confere sozinho e, pronto,
// o desenho acende na clara sobre a escura e revela uma peça do kit.
// Erro só aparece pela dica, nunca como alarme.

interface Conteudo {
  grade: number[][];   // 1 = pintada no desenho
  peca: string;        // a peça do kit que o desenho revela (src/kit/pecas)
  nome: string;        // "a xícara"
  linha: string;       // a frase do fecho
  n: number;
  linhas: number[][];  // pistas, calculadas da grade
  colunas: number[][];
}
interface Estado { casas: number[]; dicas: number; inicio?: number; minutos?: number }

export function pistas(l: number[]): number[] {
  const r: number[] = [];
  let n = 0;
  for (const v of l) { if (v === 1) n++; else if (n) { r.push(n); n = 0; } }
  if (n) r.push(n);
  return r.length ? r : [0];
}

function conferir(c: unknown): Conteudo | null {
  if (!c || typeof c !== 'object') return null;
  const o = c as Record<string, unknown>;
  if (!Array.isArray(o.grade) || typeof o.peca !== 'string') return null;
  const grade = (o.grade as unknown[][]).map((l) => (Array.isArray(l) ? l.map((x) => (Number(x) === 1 ? 1 : 0)) : []));
  const n = grade.length;
  if (n < 5 || n > 15 || grade.some((l) => l.length !== n)) return null;
  return {
    grade, peca: o.peca, n,
    nome: typeof o.nome === 'string' ? o.nome : 'o desenho',
    linha: typeof o.linha === 'string' ? o.linha : '',
    linhas: grade.map(pistas),
    colunas: grade.map((_, c) => pistas(grade.map((l) => l[c]))),
  };
}

// Cabe? Os blocos pedidos ainda têm jeito de entrar na linha, do jeito que ela está (null = não sei).
function cabe(blocos: number[], atual: (number | null)[]): boolean {
  const b = blocos.filter((x) => x);
  const L = atual.length, memo = new Map<number, boolean>();
  const ok = (i: number, j: number): boolean => {
    const k = i * 100 + j;
    if (memo.has(k)) return memo.get(k)!;
    let res = false;
    if (j === b.length) res = atual.slice(i).every((v) => v !== 1);
    else {
      for (let s = i; s <= L - b[j]; s++) {
        if (atual.slice(i, s).some((v) => v === 1)) break;
        if (atual.slice(s, s + b[j]).some((v) => v === 0)) continue;
        if ((s + b[j] === L || atual[s + b[j]] !== 1) && ok(Math.min(s + b[j] + 1, L), j + 1)) { res = true; break; }
      }
    }
    memo.set(k, res);
    return res;
  };
  return ok(0, 0);
}

function resolverLinha(blocos: number[], atual: (number | null)[]): (number | null)[] {
  return atual.map((v, k) => {
    if (v !== null) return v;
    const servem = [0, 1].filter((x) => { const t = atual.slice(); t[k] = x; return cabe(blocos, t); });
    return servem.length === 1 ? servem[0] : null;
  });
}

function Cartao({ item, conteudo: D, estado, guardarEstado, terminar }: PropsDaAtividade<Conteudo, Estado>) {
  const N = D.n;
  const [casas, setCasas] = useState<number[]>(() => estado?.casas ?? Array(N * N).fill(0));
  const certo = (cs: number[]) => cs.every((v, k) => (v === 1) === (D.grade[Math.floor(k / N)][k % N] === 1));
  const [pronto, setPronto] = useState(() => certo(casas));
  const [mostrarFecho, setMostrarFecho] = useState(pronto);
  const [aviso, setAviso] = useState('');
  const arrasto = useRef<{ v: number; de: number } | null>(null);
  const atual = useRef(casas);
  useEffect(() => { atual.current = casas; }, [casas]);
  const inicio = useRef(estado?.inicio);
  const dicas = estado?.dicas ?? 0;

  function guardar(cs: number[], nd = dicas, minutos?: number) {
    guardarEstado({ casas: cs, dicas: nd, inicio: inicio.current, minutos });
  }

  function conferirAgora(cs: number[]) {
    guardar(cs);
    if (!certo(cs)) return;
    const limpas = cs.map((v) => (v === 2 ? 0 : v));
    const minutos = minutosDesde(inicio.current);
    setCasas(limpas); setPronto(true); setAviso('Apareceu.');
    guardar(limpas, dicas, minutos);
    terminar({ resumo: `${item.titulo ?? 'Desenho escondido'}: ${D.nome}`, minutos, dicas });
    window.setTimeout(() => setMostrarFecho(true), 700);
  }

  function pintar(k: number, v: number) {
    setCasas((cs) => { const n = cs.slice(); n[k] = v; return n; });
  }

  useEffect(() => {
    const soltar = () => { if (arrasto.current) { arrasto.current = null; conferirAgora(atual.current); } };
    window.addEventListener('pointerup', soltar);
    return () => window.removeEventListener('pointerup', soltar);
  });

  const linhaDe = (t: 'r' | 'c', i: number) => (t === 'r' ? casas.slice(i * N, i * N + N) : casas.filter((_, k) => k % N === i));
  const fechou = (t: 'r' | 'c', i: number) =>
    JSON.stringify(pistas(linhaDe(t, i).map((v) => (v === 1 ? 1 : 0)))) === JSON.stringify(t === 'r' ? D.linhas[i] : D.colunas[i]);

  function dica() {
    if (pronto) return;
    const nd = dicas + 1;
    guardar(casas, nd);
    const nome = (t: 'r' | 'c', i: number) => `A ${ORDINAIS[i]} ${t === 'r' ? 'linha, de cima para baixo,' : 'coluna, da esquerda para a direita,'}`;
    const lida = (t: 'r' | 'c', i: number) => linhaDe(t, i).map((v) => (v === 1 ? 1 : v === 2 ? 0 : null));
    const pede = (t: 'r' | 'c', i: number) => (t === 'r' ? D.linhas[i] : D.colunas[i]);
    const todas: ['r' | 'c', number][] = [];
    for (let i = 0; i < N; i++) { todas.push(['r', i]); todas.push(['c', i]); }
    for (const [t, i] of todas) {
      if (!cabe(pede(t, i), lida(t, i))) {
        setAviso(`${nome(t, i)} pede ${emLista(pede(t, i))}. Do jeito que está agora, esses blocos não cabem nela: alguma casa pintada ou algum × está sobrando ali.`);
        return;
      }
    }
    let melhor: { t: 'r' | 'c'; i: number; novo: number; antes: (number | null)[] } | null = null;
    for (const [t, i] of todas) {
      const antes = lida(t, i), depois = resolverLinha(pede(t, i), antes);
      const novo = depois.filter((v, k) => v !== null && antes[k] === null).length;
      if (novo && (!melhor || novo > melhor.novo)) melhor = { t, i, novo, antes };
    }
    if (!melhor) {
      setAviso('Cada linha, sozinha, ainda fecha. Mas uma casa pintada está fora do desenho: siga as últimas que você pintou e veja qual delas uma coluna não aceita.');
      return;
    }
    const { t, i, antes } = melhor, b = pede(t, i);
    const soma = b.reduce((a, x) => a + x, 0) + b.length - 1, vazia = antes.every((v) => v === null);
    let texto: string;
    if (b[0] === 0) texto = `${nome(t, i)} pede zero: nenhuma casa ali é pintada. Pode marcar × em todas.`;
    else if (vazia && soma === N && b.length === 1) texto = `${nome(t, i)} pede ${b[0]}, o tamanho dela inteira: é um bloco só, de ponta a ponta.`;
    else if (vazia && soma === N) texto = `${nome(t, i)} pede ${emLista(b)}. Somando os blocos com um espaço entre cada um, dá exatamente ${N}: ela só tem um jeito de ser.`;
    else if (vazia) texto = `${nome(t, i)} pede ${emLista(b)}. Imagine os blocos todos encostados à esquerda e depois todos à direita: as casas pintadas nos dois jeitos são certas.`;
    else {
      const cheia = antes.filter((v) => v === 1).length === b.reduce((a, x) => a + x, 0);
      texto = cheia ? `${nome(t, i)} já tem todas as casas pintadas que pede. O que sobrou nela só pode ser ×.`
        : `${nome(t, i)} pede ${emLista(b)}. Com o que já está marcado nela, algumas casas só têm um jeito de ser. Veja até onde cada bloco consegue ir.`;
    }
    setAviso(texto);
  }

  const maxL = Math.max(...D.linhas.map((l) => l.length));
  const grande = N >= 15;
  const minutos = estado?.minutos;

  return (
    <div className="jogo de">
      {item.abertura && <p>{item.abertura}</p>}
      <p className="jogo-instrucao">Pinte as casas: os números dizem quantas seguidas há em cada linha e coluna.</p>
      <p className="de-legenda">
        <span><i className="de-amostra p" />um toque pinta</span>
        <span><i className="de-amostra x">×</i>dois marcam ×</span>
        <span>arraste para pintar várias</span>
      </p>
      <div className={`de-nono ${grande ? 'grande' : ''} ${pronto ? 'pronto' : ''}`} role="grid" aria-label={`nonograma ${N} por ${N}`}
        style={{ ['--n' as string]: N, ['--mr' as string]: maxL }}>
        <div />
        <div className="de-colunas">
          {D.colunas.map((c, i) => <div key={i} className={`de-pc ${fechou('c', i) ? 'feito' : ''}`}>{c.map((x, k) => <span key={k}>{x}</span>)}</div>)}
        </div>
        <div className="de-linhas">
          {D.linhas.map((l, i) => <div key={i} className={`de-pl ${fechou('r', i) ? 'feito' : ''}`}>{l.map((x, k) => <span key={k}>{x}</span>)}</div>)}
        </div>
        <div className="de-casas">
          {casas.map((v, k) => {
            const r = Math.floor(k / N), c = k % N;
            return (
              <button key={k} role="gridcell" data-k={k}
                className={`de-casa ${c % 5 === 4 && c < N - 1 ? 'br5' : ''} ${r % 5 === 4 && r < N - 1 ? 'bb5' : ''} ${v === 1 ? 'p' : v === 2 ? 'x' : ''}`}
                aria-label={`linha ${r + 1}, coluna ${c + 1}, ${['vazia', 'pintada', 'com ×'][v]}`}
                onPointerDown={(e) => {
                  if (pronto) return;
                  e.preventDefault();
                  inicio.current ??= Date.now();
                  const novo = (v + 1) % 3;
                  arrasto.current = { v: novo, de: v };
                  pintar(k, novo);
                  try { (e.target as HTMLElement).releasePointerCapture(e.pointerId); } catch { /* sem captura */ }
                }}
                onPointerEnter={() => {
                  const a = arrasto.current;
                  if (a && !pronto && atual.current[k] === a.de) pintar(k, a.v);
                }}
                onKeyDown={(e) => {
                  const mv = ({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] } as Record<string, number[]>)[e.key];
                  if (mv) {
                    e.preventDefault();
                    const nr = Math.max(0, Math.min(N - 1, r + mv[0])), nc = Math.max(0, Math.min(N - 1, c + mv[1]));
                    (e.currentTarget.parentElement?.children[nr * N + nc] as HTMLElement | undefined)?.focus();
                  } else if ((e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'x') && !pronto) {
                    e.preventDefault();
                    inicio.current ??= Date.now();
                    const novo = e.key.toLowerCase() === 'x' ? (v === 2 ? 0 : 2) : (v + 1) % 3;
                    const cs = casas.slice(); cs[k] = novo; setCasas(cs); conferirAgora(cs);
                  }
                }} />
            );
          })}
        </div>
      </div>

      {!pronto && (
        <div className="jogo-acoes">
          <button className="botao secundario" onClick={dica}>dica</button>
          <button className="botao secundario" onClick={() => { const cs = Array(N * N).fill(0); setCasas(cs); guardar(cs); setAviso(''); }}>limpar</button>
        </div>
      )}
      <p className="jogo-aviso" role="status" aria-live="polite">{pronto ? 'Apareceu.' : aviso}</p>

      {mostrarFecho && (
        <Fecho rodape="O desenho fica guardado no seu kit e aparece no Recapitulando de sábado.">
          <div className="de-revela">
            <div className="de-peca"><PecaDeCapa nome={D.peca} tamanho="100%" /></div>
            <div>
              <span className="jogo-rotulo">peça nova no seu kit · {D.nome}</span>
              {D.linha && <p className="jogo-comentario">{D.linha}</p>}
            </div>
          </div>
          {minutos && <p className="jogo-tempo">{N} × {N}, em {plural(minutos, 'minuto', 'minutos')}, {dicas ? plural(dicas, 'dica', 'dicas') : 'sem dica'}.</p>}
          {item.praIrAlem && <div className="jogo-caixa"><span className="jogo-rotulo">pra ir além</span><p>{item.praIrAlem}</p></div>}
        </Fecho>
      )}
    </div>
  );
}

const modulo: ModuloDeAtividade<Conteudo, Estado> = { formato: 'desenho-escondido', versaoMolde: 1, conferir, Cartao };
export default modulo;
