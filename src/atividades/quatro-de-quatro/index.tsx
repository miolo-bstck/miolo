import { useEffect, useRef, useState } from 'react';
import type { ModuloDeAtividade, PropsDaAtividade } from '../contrato';
import { Azulejado, Assinatura } from '../../moldura/Kit';
import './quatro-de-quatro.css';

// Quatro de quatro · caderno 100, aprovado em 5 dez 2026, 22h14.
// Decidido: confere sozinho ao marcar a quarta, depois de um respiro de meio segundo;
// no erro as palavras se desmarcam; faixa com ladinho de azulejo; quatro tentativas.

interface Grupo { nome: string; palavras: string[]; explicacao: string; nivel: 1 | 2 | 3 | 4 }
interface Conteudo { instrucao: string; grupos: Grupo[]; ordem: string[]; comentario?: string }
interface Estado { feitos: number[]; erros: number; acabou: boolean }

const TENTATIVAS = 4;
const RESPIRO = 500;
const AZULEJO_DO_NIVEL: Record<number, string> = { 1: 'confete', 2: 'degrau', 3: 'confete', 4: 'degrau' };

function conferir(c: unknown): Conteudo | null {
  if (!c || typeof c !== 'object') return null;
  const o = c as Record<string, unknown>;
  if (!Array.isArray(o.grupos) || o.grupos.length !== 4) return null;
  const grupos: Grupo[] = [];
  for (const g of o.grupos as Record<string, unknown>[]) {
    if (typeof g?.nome !== 'string' || !Array.isArray(g.palavras) || g.palavras.length !== 4) return null;
    const nivel = Number(g.nivel);
    if (![1, 2, 3, 4].includes(nivel)) return null;
    grupos.push({ nome: g.nome, palavras: g.palavras.map(String), explicacao: String(g.explicacao ?? ''), nivel: nivel as Grupo['nivel'] });
  }
  const todas = grupos.flatMap((g) => g.palavras);
  if (new Set(todas).size !== 16) return null;
  const ordem = Array.isArray(o.ordem) && o.ordem.length === 16 && o.ordem.every((p) => todas.includes(String(p))) ? o.ordem.map(String) : todas;
  return {
    instrucao: typeof o.instrucao === 'string' ? o.instrucao : 'Separe as palavras em quatro grupos de quatro.',
    grupos, ordem,
    comentario: typeof o.comentario === 'string' ? o.comentario : undefined,
  };
}

function Cartao({ item, conteudo, estado, guardarEstado, terminar }: PropsDaAtividade<Conteudo, Estado>) {
  const feitos = estado?.feitos ?? [];
  const erros = estado?.erros ?? 0;
  const acabou = estado?.acabou ?? false;
  const [ordem, setOrdem] = useState(conteudo.ordem);
  const [marcadas, setMarcadas] = useState<string[]>([]);
  const [pensando, setPensando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [tremendo, setTremendo] = useState(false);
  const relogio = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(relogio.current), []);

  const fechadas = new Set(feitos.flatMap((i) => conteudo.grupos[i].palavras));
  const restantes = ordem.filter((p) => !fechadas.has(p));

  function conferirMarcadas(sel: string[]) {
    const i = conteudo.grupos.findIndex((g, n) => !feitos.includes(n) && sel.every((p) => g.palavras.includes(p)));
    if (i >= 0) {
      const novos = [...feitos, i];
      const fim = novos.length === 4;
      guardarEstado({ feitos: novos, erros, acabou: fim });
      setAviso(fim ? '' : `Grupo fechado: ${conteudo.grupos[i].nome}.`);
      if (fim) terminar({ resumo: `${item.titulo ?? 'Quatro de quatro'}: ${erros === 0 ? 'sem erro' : erros === 1 ? '1 erro' : `${erros} erros`}` });
    } else {
      const melhor = Math.max(...conteudo.grupos.filter((_, n) => !feitos.includes(n)).map((g) => sel.filter((p) => g.palavras.includes(p)).length));
      const novosErros = erros + 1;
      setTremendo(false); requestAnimationFrame(() => setTremendo(true));
      if (novosErros >= TENTATIVAS) {
        guardarEstado({ feitos: feitos.concat([0, 1, 2, 3].filter((n) => !feitos.includes(n))), erros: novosErros, acabou: true });
        setAviso('As tentativas acabaram. Os grupos que faltavam:');
        terminar({ resumo: `${item.titulo ?? 'Quatro de quatro'}: ${feitos.length} de 4 grupos` });
      } else {
        guardarEstado({ feitos, erros: novosErros, acabou: false });
        setAviso(melhor === 3 ? 'Ainda não. Três dessas andam juntas.' : 'Ainda não. Olhe de novo.');
      }
    }
    setMarcadas([]);
  }

  function tocar(p: string) {
    if (acabou || pensando) return;
    setAviso('');
    if (marcadas.includes(p)) { setMarcadas(marcadas.filter((x) => x !== p)); return; }
    if (marcadas.length >= 4) return;
    const sel = [...marcadas, p];
    setMarcadas(sel);
    if (sel.length === 4) {
      setPensando(true);
      relogio.current = window.setTimeout(() => { setPensando(false); conferirMarcadas(sel); }, RESPIRO);
    }
  }

  return (
    <div className="q4">
      {item.abertura && <p className="q4-abertura">{item.abertura}</p>}
      {!acabou && <p className="q4-instrucao corpo-pequeno">{conteudo.instrucao}</p>}

      <div className="q4-feitos" aria-live="polite">
        {feitos.map((i) => {
          const g = conteudo.grupos[i];
          return (
            <div key={i} className={`q4-faixa nivel-${g.nivel}`}>
              <span className="q4-ladinho" aria-hidden><Azulejado nome={AZULEJO_DO_NIVEL[g.nivel]} modulo={20} /></span>
              <b>{g.nome}</b>
              <span className="corpo-pequeno">{g.palavras.join(' · ')}</span>
            </div>
          );
        })}
      </div>

      {!acabou && (
        <>
          <div className={`q4-grade ${pensando ? 'pensando' : ''} ${tremendo ? 'tremendo' : ''}`} role="group"
            aria-label="palavras para separar; ao marcar a quarta, o grupo é conferido" onAnimationEnd={() => setTremendo(false)}>
            {restantes.map((p) => (
              <button key={p} className={`q4-palavra ${marcadas.includes(p) ? 'marcada' : ''}`} aria-pressed={marcadas.includes(p)} onClick={() => tocar(p)}>{p}</button>
            ))}
          </div>
          <div className="q4-barra">
            <div className="q4-chances corpo-pequeno" aria-label={`tentativas: restam ${TENTATIVAS - erros}`}>
              <span>tentativas</span>
              {Array.from({ length: TENTATIVAS }, (_, k) => <i key={k} className={k < erros ? 'gasta' : ''} />)}
            </div>
            <p className="q4-aviso corpo-pequeno" role="status">{aviso}</p>
          </div>
          <div className="q4-acoes">
            <button className="botao secundario" onClick={() => setOrdem([...ordem].sort(() => Math.random() - 0.5))}>embaralhar</button>
            <button className="botao secundario" disabled={!marcadas.length} onClick={() => { setMarcadas([]); setAviso(''); }}>desmarcar</button>
          </div>
        </>
      )}

      {acabou && (
        <section className="q4-fecho">
          {aviso && <p className="q4-aviso corpo-pequeno">{aviso}</p>}
          <div className="q4-vinheta" aria-hidden><i /><Assinatura altura={22} /><i /></div>
          {conteudo.grupos.map((g) => <p key={g.nome} className="q4-resposta"><b>{g.nome}.</b> {g.explicacao}</p>)}
          {conteudo.comentario && <p className="margem q4-comentario">{conteudo.comentario}</p>}
          {item.praIrAlem && <div className="q4-alem"><span className="rotulo">pra ir além</span><p>{item.praIrAlem}</p></div>}
        </section>
      )}
    </div>
  );
}

const modulo: ModuloDeAtividade<Conteudo, Estado> = { formato: 'quatro-de-quatro', versaoMolde: 1, conferir, Cartao };
export default modulo;
