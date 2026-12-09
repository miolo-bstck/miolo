import { useEffect, useState } from 'react';
import type { ModuloDeAtividade, PropsDaAtividade } from '../contrato';
import { Assinatura } from '../../moldura/Kit';
import { contarEscolhas, levarEscolha } from './escolhas';
import './experimento-mental.css';

// Experimento mental · caderno 139, aprovado em 8 dez 2026.
// A pessoa mexe no caso, responde antes de ler os filósofos (um toque, sem volta, mais uma linha
// se quiser) e só então descobre quem propôs, a volta do parafuso e as respostas mais fortes.
// As porcentagens são de como o miolo respondeu, sem nomes (escolhas, somadas no banco).

interface Lado { titulo: string; texto: string }
interface Conteudo {
  caso: string;
  abertura: string;
  mexer?: 'jangada';
  instrucao?: string;
  pergunta: string;
  opcoes: string[];
  quem: { titulo: string; autores: string; texto: string[] };
  volta?: { texto: string; opcoes: string[]; desfecho: string };
  lados: Lado[];
  alem?: { titulo: string; url: string }[];
  licenca?: string;
}
interface Estado { trocadas?: number; escolha?: number; linha?: string; aberto?: boolean; volta?: number; levadas?: number[] }

// A ordem em que as peças da jangada são trocadas (139).
const ORDEM = ['t2', 't6', 'v', 't0', 't4', 'm', 't7', 't1', 't5', 't3'];

function conferir(c: unknown): Conteudo | null {
  if (!c || typeof c !== 'object') return null;
  const o = c as Conteudo;
  if (typeof o.caso !== 'string' || typeof o.pergunta !== 'string' || !Array.isArray(o.opcoes) || o.opcoes.length < 2) return null;
  if (!o.quem || typeof o.quem.titulo !== 'string' || !Array.isArray(o.quem.texto)) return null;
  if (!Array.isArray(o.lados)) return null;
  return o;
}

function Cartao({ item, conteudo, estado, guardarEstado, pessoa }: PropsDaAtividade<Conteudo, Estado>) {
  const e: Estado = estado ?? {};
  const salvar = (novo: Partial<Estado>) => guardarEstado({ ...e, ...novo });
  const [linha, setLinha] = useState('');
  const [contagem, setContagem] = useState<Record<number, number[]>>({});

  // Respondeu: busca como o miolo respondeu. Com conta, a escolha vai para o banco (uma vez).
  const respondeu = e.escolha !== undefined;
  const virou = e.volta !== undefined;
  useEffect(() => {
    if (!respondeu && !virou) return;
    let vivo = true;
    (async () => {
      if (pessoa.comConta) {
        const levadas = new Set(e.levadas ?? []);
        for (const [parte, opcao] of [[0, e.escolha], [1, e.volta]] as const) {
          if (opcao === undefined || levadas.has(parte)) continue;
          if (await levarEscolha(item.id, parte, opcao)) levadas.add(parte);
        }
        if (levadas.size !== (e.levadas ?? []).length) salvar({ levadas: [...levadas] });
      }
      const c = await contarEscolhas(item.id);
      if (vivo) setContagem(c);
    })();
    return () => { vivo = false; };
  }, [respondeu, virou, pessoa.comConta]); // eslint-disable-line react-hooks/exhaustive-deps

  // A escolha da própria pessoa entra na conta, mesmo antes de chegar ao banco (ou sem conta).
  function porcentagens(parte: number, total: number, minha?: number): number[] {
    const n = Array.from({ length: total }, (_, i) => contagem[parte]?.[i] ?? 0);
    const jaLevada = (e.levadas ?? []).includes(parte);
    if (minha !== undefined && !jaLevada) n[minha] += 1;
    const soma = n.reduce((a, b) => a + b, 0) || 1;
    return n.map((x) => Math.round((x / soma) * 100));
  }

  const trocadas = e.trocadas ?? 0;
  const novas = new Set(ORDEM.slice(0, trocadas));
  const pc = porcentagens(0, conteudo.opcoes.length, e.escolha);
  const pv = conteudo.volta ? porcentagens(1, conteudo.volta.opcoes.length, e.volta) : [];
  const guardarLinha = () => { const t = linha.trim(); if (t) salvar({ linha: t }); };

  return (
    <div className="exm">
      <h4 className="exm-caso">{conteudo.caso}</h4>
      <p className="exm-abertura">{conteudo.abertura}</p>
      {conteudo.instrucao && <p className="exm-instr">{conteudo.instrucao}</p>}

      {conteudo.mexer === 'jangada' && (
        <div className="exm-mx">
          <Jangada novas={novas} />
          <div className="exm-mx-l">
            <span className="exm-cont" role="status" aria-live="polite">
              {trocadas === 0 ? 'nenhuma peça trocada' : trocadas === ORDEM.length ? 'Nenhuma peça do primeiro dia.' : `${trocadas} ${trocadas === 1 ? 'peça trocada' : 'peças trocadas'} de 10`}
            </span>
            <button className="exm-b2" disabled={trocadas >= ORDEM.length} onClick={() => salvar({ trocadas: trocadas + 1 })}>
              {trocadas >= ORDEM.length ? 'todas trocadas' : 'trocar uma peça'}
            </button>
          </div>
        </div>
      )}

      <div className="exm-perg">
        <p className="exm-pq">{conteudo.pergunta}</p>
        <p className="exm-pq-s">{respondeu ? 'Como o miolo respondeu hoje, sem nomes.' : 'Responda antes de ler os filósofos. Um toque, sem volta.'}</p>
        <Opcoes opcoes={conteudo.opcoes} escolha={e.escolha} pct={pc} aoEscolher={(i) => salvar({ escolha: i })} />
        {respondeu && (e.linha || !e.aberto) && (
          <div className="exm-linha">
            {e.linha ? <p className="exm-li-g">“{e.linha}”</p> : (
              <>
                <label className="exm-bk" htmlFor={`exm-l-${item.id}`}>por quê, numa linha (se quiser)</label>
                <div className="exm-li-r">
                  <input id={`exm-l-${item.id}`} type="text" maxLength={140} placeholder="porque…" autoComplete="off" value={linha}
                    onChange={(ev) => setLinha(ev.target.value)} onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); guardarLinha(); } }} />
                  <button className="exm-b2" onClick={guardarLinha}>guardar</button>
                </div>
              </>
            )}
          </div>
        )}
        {respondeu && !e.aberto && <div className="exm-acoes"><button className="exm-b1" onClick={() => salvar({ aberto: true })}>ver quem pensou nisso</button></div>}
      </div>

      {e.aberto && (
        <section className="exm-fecho">
          <div className="exm-vinh" aria-hidden><i /><Assinatura altura={19} /><i /></div>
          <span className="exm-pk">quem pensou nisso primeiro</span>
          <h4 className="exm-rt">{conteudo.quem.titulo}</h4>
          <p className="exm-art">{conteudo.quem.autores}</p>
          {conteudo.quem.texto.map((t) => <p key={t} className="exm-tx">{t}</p>)}
          {conteudo.volta && (
            <div className="exm-volta">
              <span className="exm-pk">a volta do parafuso</span>
              <p className="exm-vp">{conteudo.volta.texto}</p>
              <Opcoes opcoes={conteudo.volta.opcoes} escolha={e.volta} pct={pv} aoEscolher={(i) => salvar({ volta: i })} />
              {virou && <p className="exm-vd">{conteudo.volta.desfecho}</p>}
            </div>
          )}
          <span className="exm-pk">as respostas mais fortes</span>
          <div className="exm-lados">
            {conteudo.lados.map((l, i) => <div key={l.titulo} className={`exm-lado l${i}`}><b>{l.titulo}</b><p>{l.texto}</p></div>)}
          </div>
          {conteudo.alem && conteudo.alem.length > 0 && (
            <div className="exm-alem"><span>pra ir além</span>
              <p>{conteudo.alem.map((a) => <span key={a.url}><a href={a.url} target="_blank" rel="noopener noreferrer">{a.titulo} ↗</a><br /></span>)}</p>
            </div>
          )}
          {conteudo.licenca && <p className="exm-lic">{conteudo.licenca}</p>}
        </section>
      )}
    </div>
  );
}

// Um toque, sem volta: depois do toque, cada opção mostra a porcentagem, e a sua leva "você".
function Opcoes({ opcoes, escolha, pct, aoEscolher }: { opcoes: string[]; escolha?: number; pct: number[]; aoEscolher: (i: number) => void }) {
  const dado = escolha !== undefined;
  return (
    <div className="exm-ops">
      {opcoes.map((o, i) => (
        <button key={o} className={`exm-op ${dado ? 'dado' : ''} ${escolha === i ? 'voce' : ''}`} disabled={dado}
          style={dado ? { ['--w' as string]: `${pct[i]}%` } : undefined} onClick={() => aoEscolher(i)}>
          <span className="ol">{o}{escolha === i && <small> · você</small>}</span>
          <span className="ob">{pct[i]}%</span>
        </button>
      ))}
    </div>
  );
}

// A jangada do 139: dez peças (oito tábuas, o mastro e a vela) trocadas uma a uma.
function Jangada({ novas }: { novas: Set<string> }) {
  const tabuas = Array.from({ length: 8 }, (_, i) => {
    const x = 34 + i * 31;
    return { k: `t${i}`, pontos: `${x},150 ${x + 31},150 ${x + 55},126 ${x + 24},126`, veio: `M${x + 12},148 L${x + 33},128` };
  });
  const c = (k: string) => `pc ${novas.has(k) ? 'nova' : ''}`;
  return (
    <svg viewBox="0 0 340 190" className="exm-ilu" role="img" aria-label="jangada de tábuas, com mastro e vela, sobre o mar">
      <rect className="ceu" width="340" height="190" rx="12" />
      <circle className="sol" cx="292" cy="42" r="18" />
      <path className="mar" d="M-20,162 q14,-7 28,0 t28,0 t28,0 t28,0 t28,0 t28,0 t28,0 t28,0 t28,0 t28,0 t28,0 t28,0 t28,0" />
      <path className="mar" d="M-6,172 q14,-7 28,0 t28,0 t28,0 t28,0 t28,0 t28,0 t28,0 t28,0 t28,0 t28,0 t28,0 t28,0 t28,0" />
      <g className="contorno" strokeWidth="2.2" strokeLinejoin="round">
        {tabuas.map((t) => <g key={t.k}><polygon className={c(t.k)} points={t.pontos} /><path className="veio" d={t.veio} /></g>)}
        <rect className={c('m')} x="176" y="22" width="7" height="108" rx="2" />
        <path className={c('v')} d="M186,26 C214,44 250,78 266,108 L186,112 Z" />
        <path className="veio" d="M192,60 L236,90 M192,86 L250,100" />
      </g>
    </svg>
  );
}

const modulo: ModuloDeAtividade<Conteudo, Estado> = { formato: 'experimento-mental', versaoMolde: 1, conferir, Cartao };
export default modulo;
