import { useRef, useState } from 'react';
import type { ModuloDeAtividade, PropsDaAtividade } from '../contrato';
import { diaDaSemana } from '../../edicao/hoje';
import { Fecho, minutosDesde, plural } from '../comum/jogo';
import './contas-cruzadas.css';

// Contas cruzadas · caderno 108, aprovado.
// Decidido: casas de soma na escura, partidas na diagonal; teclado de 1 a 9 sempre à vista;
// a soma do trecho escrita por extenso ("9 em 2 na horizontal"); sem modo rascunho;
// a soma esmaece quando o trecho fecha; o truque da grade só aparece no fim.

type Trecho = { d: 'h' | 'v'; cabeca: [number, number]; casas: [number, number][]; soma: number };
interface Conteudo {
  n: number;
  solucao: number[][];   // 0 = casa escura; 1 a 9 = a resposta
  trechos: Trecho[];     // calculados da solução
  truque?: { casas: number; soma: number; texto: string };
}
interface Estado { val: Record<string, number>; dicas: number; inicio?: number; minutos?: number }

const EXTENSO = ['', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];

function calcularTrechos(sol: number[][]): Trecho[] | null {
  const n = sol.length, t: Trecho[] = [];
  for (const d of ['h', 'v'] as const) {
    for (let a = 0; a < n; a++) {
      let b = 0;
      while (b < n) {
        const [r, c] = d === 'h' ? [a, b] : [b, a];
        if (sol[r][c]) {
          const casas: [number, number][] = [];
          let k = b;
          while (k < n && sol[d === 'h' ? a : k][d === 'h' ? k : a]) { casas.push(d === 'h' ? [a, k] : [k, a]); k++; }
          if (casas.length === 1) return null;         // trecho de uma casa não existe no kakuro
          const cabeca: [number, number] = d === 'h' ? [a, b - 1] : [b - 1, a];
          if (cabeca[0] < 0 || cabeca[1] < 0) return null;
          const vs = casas.map(([y, x]) => sol[y][x]);
          if (new Set(vs).size !== vs.length) return null;
          t.push({ d, cabeca, casas, soma: vs.reduce((s, v) => s + v, 0) });
          b = k;
        } else b++;
      }
    }
  }
  return t;
}

function conferir(c: unknown): Conteudo | null {
  if (!c || typeof c !== 'object') return null;
  const o = c as Record<string, unknown>;
  if (!Array.isArray(o.solucao)) return null;
  const solucao = (o.solucao as unknown[][]).map((l) => (Array.isArray(l) ? l.map((x) => Number(x) || 0) : []));
  const n = solucao.length;
  if (n < 4 || n > 10 || solucao.some((l) => l.length !== n || l.some((v) => v < 0 || v > 9))) return null;
  const trechos = calcularTrechos(solucao);
  if (!trechos || !trechos.length) return null;
  const tq = o.truque as Record<string, unknown> | undefined;
  return {
    n, solucao, trechos,
    truque: tq && typeof tq.texto === 'string' ? { casas: Number(tq.casas), soma: Number(tq.soma), texto: tq.texto } : undefined,
  };
}

function combinacoes(n: number, s: number): number[][] {
  const out: number[][] = [];
  const rec = (de: number, k: number, r: number, acc: number[]) => {
    if (k === 0) { if (r === 0) out.push(acc.slice()); return; }
    for (let v = de; v <= 9 && v <= r; v++) { acc.push(v); rec(v + 1, k - 1, r - v, acc); acc.pop(); }
  };
  rec(1, n, s, []);
  return out;
}

function Cartao({ item, data, conteudo: D, estado, guardarEstado, terminar }: PropsDaAtividade<Conteudo, Estado>) {
  const N = D.n;
  const val = estado?.val ?? {};
  const dicas = estado?.dicas ?? 0;
  const chaves = D.solucao.flatMap((l, r) => l.map((v, c) => (v ? `${r},${c}` : '')).filter(Boolean));
  const acabou = chaves.every((k) => val[k] === D.solucao[+k.split(',')[0]][+k.split(',')[1]]);
  const [sel, setSel] = useState<string | null>(null);
  const [aviso, setAviso] = useState('');
  const casasRef = useRef<HTMLDivElement>(null);

  const trechosDe: Record<string, number[]> = {};
  D.trechos.forEach((t, i) => t.casas.forEach(([a, b]) => (trechosDe[`${a},${b}`] ??= []).push(i)));
  const cabecas: Record<string, { h?: number; v?: number }> = {};
  D.trechos.forEach((t, i) => { (cabecas[t.cabeca.join(',')] ??= {})[t.d] = i; });
  const descreve = (i: number) => {
    const t = D.trechos[i];
    return `o trecho ${t.d === 'h' ? 'na horizontal' : 'na vertical'} que soma ${t.soma} em ${EXTENSO[t.casas.length]} casas`;
  };
  const fechado = (i: number) => {
    const vs = D.trechos[i].casas.map(([a, b]) => val[`${a},${b}`]);
    return vs.every(Boolean) && new Set(vs).size === vs.length && vs.reduce((s, v) => s + v, 0) === D.trechos[i].soma;
  };

  function por(v: number) {
    if (!sel || acabou) return;
    const novo = { ...val };
    if (v) novo[sel] = v; else delete novo[sel];
    const inicio = estado?.inicio ?? Date.now();
    const fim = chaves.every((k) => novo[k] === D.solucao[+k.split(',')[0]][+k.split(',')[1]]);
    const minutos = fim ? minutosDesde(inicio) : undefined;
    guardarEstado({ val: novo, dicas, inicio, minutos });
    if (fim) {
      setSel(null); setAviso('');
      terminar({ resumo: `${item.titulo ?? 'Contas cruzadas'}: ${N} × ${N}, ${dicas ? plural(dicas, 'dica', 'dicas') : 'sem dica'}`, minutos, dicas });
    }
  }

  function dica() {
    if (acabou) return;
    guardarEstado({ val, dicas: dicas + 1, inicio: estado?.inicio ?? Date.now() });
    for (let i = 0; i < D.trechos.length; i++) {
      const t = D.trechos[i], vs = t.casas.map(([a, b]) => val[`${a},${b}`]).filter(Boolean);
      if (new Set(vs).size < vs.length) { setAviso(`Em ${descreve(i)}, tem número repetido. Num mesmo trecho, cada número entra uma vez só.`); return; }
      const sm = vs.reduce((a, b) => a + b, 0);
      if (vs.length === t.casas.length && sm !== t.soma) { const d = descreve(i); setAviso(`${d[0].toUpperCase()}${d.slice(1)} está cheio, mas soma ${sm}. Algum número ali precisa mudar.`); return; }
      if (vs.length < t.casas.length && sm >= t.soma) { setAviso(`Em ${descreve(i)}, o que já está escrito soma ${sm}, e ainda faltam casas. Não cabe: algum número ali está grande demais.`); return; }
    }
    // Propaga o que cada trecho aceita, a partir do que já está escrito.
    const cand: Record<string, Set<number>> = {};
    chaves.forEach((k) => { cand[k] = val[k] ? new Set([val[k]]) : new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]); });
    const passo = () => {
      let mudou = false, porque: { k: string; i: number } | null = null;
      D.trechos.forEach((t, i) => {
        const ks = t.casas.map(([a, b]) => `${a},${b}`);
        const pode: Record<string, Set<number>> = Object.fromEntries(ks.map((k) => [k, new Set<number>()]));
        for (const cb of combinacoes(ks.length, t.soma)) {
          const perm = (j: number, usados: Set<number>, acc: number[]) => {
            if (j === ks.length) { ks.forEach((k, x) => pode[k].add(acc[x])); return; }
            for (const v of cb) if (!usados.has(v) && cand[ks[j]].has(v)) { usados.add(v); acc.push(v); perm(j + 1, usados, acc); acc.pop(); usados.delete(v); }
          };
          perm(0, new Set(), []);
        }
        for (const k of ks) {
          const n = new Set([...cand[k]].filter((v) => pode[k].has(v)));
          if (n.size < cand[k].size) { cand[k] = n; mudou = true; if (!val[k] && n.size === 1 && !porque) porque = { k, i }; }
        }
      });
      return { mudou, porque: porque as { k: string; i: number } | null };
    };
    let achou: { k: string; i: number; volta: number } | null = null;
    for (let volta = 0; volta < 30 && !achou; volta++) {
      const { mudou, porque } = passo();
      if (Object.values(cand).some((s) => s.size === 0)) {
        setAviso('Do jeito que está, alguma conta não fecha mais. Um dos números escritos está no lugar errado: confira os trechos com mais casas preenchidas.');
        return;
      }
      if (porque) achou = { ...porque, volta };
      if (!mudou) break;
    }
    if (achou) {
      const t = D.trechos[achou.i];
      if (combinacoes(t.casas.length, t.soma).length === 1 && achou.volta === 0) {
        setAviso(`Olhe ${descreve(achou.i)}. Só existe um jeito de fazer essa conta sem repetir número: quais números são?`);
      } else {
        const outro = trechosDe[achou.k].find((j) => j !== achou!.i);
        setAviso(outro !== undefined
          ? `Olhe onde ${descreve(achou.i)} cruza com ${descreve(outro)}. Junte o que cada um aceita: na casa do encontro, só um número serve para os dois.`
          : `Olhe ${descreve(achou.i)}. Com o que já está escrito nele, falta pouco para a conta fechar.`);
      }
      return;
    }
    setAviso('Cada conta, sozinha, ainda fecha. Experimente começar pelos trechos de duas casas: eles costumam ter menos jeitos.');
  }

  function mover(dr: number, dc: number) {
    if (!sel) return;
    const [r, c] = sel.split(',').map(Number);
    for (let s = 1; s < N; s++) {
      const y = r + dr * s, x = c + dc * s;
      if (y < 0 || x < 0 || y >= N || x >= N) break;
      if (D.solucao[y][x]) { escolher(`${y},${x}`); break; }
    }
  }
  function escolher(k: string) {
    setSel(k);
    (casasRef.current?.querySelector(`[data-k="${k}"]`) as HTMLElement | null)?.focus();
  }

  const emTrecho = new Set(sel ? trechosDe[sel].flatMap((i) => D.trechos[i].casas.map(([a, b]) => `${a},${b}`)) : []);

  return (
    <div className="jogo cc">
      <p className="jogo-lugar">{N} × {N} · {diaDaSemana(data)}</p>
      {item.abertura && <p>{item.abertura}</p>}
      <p className="jogo-instrucao">Preencha com números de 1 a 9: cada trecho soma o número indicado, sem repetir.</p>
      <div className={`cc-grade ${acabou ? 'pronto' : ''}`} ref={casasRef} role="grid" aria-label="grade de contas cruzadas"
        style={{ ['--n' as string]: N }}
        onKeyDown={(e) => {
          if (!sel || acabou) return;
          if (/^[1-9]$/.test(e.key)) { por(Number(e.key)); e.preventDefault(); return; }
          if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { por(0); e.preventDefault(); return; }
          const mv = ({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] } as Record<string, number[]>)[e.key];
          if (mv) { e.preventDefault(); mover(mv[0], mv[1]); }
        }}>
        {D.solucao.flatMap((l, r) => l.map((v, c) => {
          const k = `${r},${c}`;
          if (v) {
            return (
              <button key={k} data-k={k} role="gridcell" className={`cc-casa ${k === sel ? 'sel' : emTrecho.has(k) ? 'trecho' : ''}`}
                aria-label={val[k] ? `casa com ${val[k]}` : 'casa vazia'} onClick={() => !acabou && escolher(k)}>
                {val[k] ?? ''}
              </button>
            );
          }
          const cb = cabecas[k];
          return (
            <div key={k} className={`cc-parede ${cb ? 'soma' : ''}`} aria-hidden>
              {cb?.h !== undefined && <span className={`cc-sh ${fechado(cb.h) ? 'feito' : ''}`}>{D.trechos[cb.h].soma}</span>}
              {cb?.v !== undefined && <span className={`cc-sv ${fechado(cb.v) ? 'feito' : ''}`}>{D.trechos[cb.v].soma}</span>}
            </div>
          );
        }))}
      </div>

      {!acabou && (
        <>
          <p className="cc-trecho" aria-live="polite">
            {sel ? trechosDe[sel].map((i) => {
              const t = D.trechos[i];
              return <span key={i}><b>{t.soma}</b> em {t.casas.length} {t.d === 'h' ? 'na horizontal' : 'na vertical'}</span>;
            }) : 'Toque numa casa para ver as contas dela.'}
          </p>
          <div className="cc-teclado" role="group" aria-label="números">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <button key={n} onClick={() => { por(n); if (sel) escolher(sel); }}>{n}</button>)}
            <button className="apaga" aria-label="apagar" onClick={() => { por(0); if (sel) escolher(sel); }}>⌫</button>
          </div>
          <div className="jogo-acoes">
            <button className="botao secundario" onClick={dica}>dica</button>
            <button className="botao secundario" onClick={() => { guardarEstado({ val: {}, dicas, inicio: estado?.inicio }); setAviso(''); }}>limpar</button>
          </div>
        </>
      )}
      <p className="jogo-aviso" role="status" aria-live="polite">{acabou ? 'Fechou.' : aviso}</p>

      {acabou && (
        <Fecho rodape="O truque fica guardado e volta no Recapitulando de sábado.">
          {D.truque && (
            <>
              <span className="jogo-rotulo">o truque desta grade</span>
              <div className="cc-truque">
                <div className="cc-truque-n"><b>{D.truque.soma}</b><span>em {D.truque.casas} casas</span></div>
                <p className="jogo-comentario">{D.truque.texto}</p>
              </div>
            </>
          )}
          {estado?.minutos && <p className="jogo-tempo">Em {plural(estado.minutos, 'minuto', 'minutos')}, {dicas ? `com ${plural(dicas, 'dica', 'dicas')}` : 'sem dica'}.</p>}
          {item.praIrAlem && <div className="jogo-caixa"><span className="jogo-rotulo">pra ir além</span><p>{item.praIrAlem}</p></div>}
        </Fecho>
      )}
    </div>
  );
}

const modulo: ModuloDeAtividade<Conteudo, Estado> = { formato: 'contas-cruzadas', versaoMolde: 1, conferir, Cartao };
export default modulo;
