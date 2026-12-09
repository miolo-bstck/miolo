import { useEffect, useRef, useState } from 'react';
import type { ModuloDeAtividade, PropsDaAtividade } from '../contrato';
import { Azulejo } from '../../moldura/Kit';
import { Fecho, tremer, useTeclado } from '../comum/jogo';
import { DICIONARIO } from './dicionario';
import './palavra-de-cinco-letras.css';

// Palavra de cinco letras · caderno 101, aprovado.
// Decidido: seis tentativas; no lugar vai na escura, em outro lugar vai na clara com o canto
// de leque (o azulejo da literatura), fora fica vazado; palavra que não existe não gasta
// tentativa; teclado ABNT com Ç (vale C); acento não conta; o fecho mostra a palavra com acento,
// o significado e a origem só quando houver.

interface Conteudo { palavra: string; normal: string; significado: string; origem?: string; aceitas: Set<string> }
interface Estado { linhas: string[]; inicio?: number }

const TENTATIVAS = 6;
const VIRADA = 700;
const FIM = ['De primeira. Isso tem nome: sorte.', 'Na segunda.', 'Na terceira.', 'Na quarta.', 'Na quinta.', 'Na última.'];
const RECAP = ['de primeira', 'na segunda', 'na terceira', 'na quarta', 'na quinta', 'na última'];
const TECLAS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ç'],
  ['enter', 'z', 'x', 'c', 'v', 'b', 'n', 'm', 'back'],
];

export const semAcento = (p: string) => p.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function conferir(c: unknown): Conteudo | null {
  if (!c || typeof c !== 'object') return null;
  const o = c as Record<string, unknown>;
  if (typeof o.palavra !== 'string' || typeof o.significado !== 'string') return null;
  const normal = semAcento(o.palavra.trim()).replace(/ç/g, 'c');
  if (!/^[a-z]{5}$/.test(normal)) return null;
  const extras = Array.isArray(o.aceitas) ? o.aceitas.map((p) => semAcento(String(p))) : [];
  return {
    palavra: o.palavra.trim(), normal, significado: o.significado,
    origem: typeof o.origem === 'string' && o.origem.trim() ? o.origem : undefined,
    aceitas: new Set([...extras, normal]),
  };
}

// 2 no lugar, 1 em outro lugar, 0 fora. Letra repetida só conta quantas vezes existe na resposta.
export function pontuar(tentativa: string, resposta: string): number[] {
  const r = [0, 0, 0, 0, 0];
  const sobra: Record<string, number> = {};
  for (let i = 0; i < 5; i++) {
    if (tentativa[i] === resposta[i]) r[i] = 2;
    else sobra[resposta[i]] = (sobra[resposta[i]] ?? 0) + 1;
  }
  for (let i = 0; i < 5; i++) if (r[i] !== 2 && sobra[tentativa[i]]) { r[i] = 1; sobra[tentativa[i]]--; }
  return r;
}

const DIZ = ['não está', 'está em outro lugar', 'no lugar'];

function Cartao({ item, conteudo, estado, guardarEstado, terminar }: PropsDaAtividade<Conteudo, Estado>) {
  const linhas = estado?.linhas ?? [];
  const pontos = linhas.map((l) => pontuar(l, conteudo.normal));
  const acertou = pontos.some((p) => p.every((x) => x === 2));
  const acabou = acertou || linhas.length >= TENTATIVAS;
  const [atual, setAtual] = useState('');
  const [aviso, setAviso] = useState('');
  const [mostrarFecho, setMostrarFecho] = useState(acabou);
  const [virando, setVirando] = useState(-1);
  const raiz = useRef<HTMLDivElement>(null);
  const tabuleiro = useRef<HTMLDivElement>(null);
  const relogio = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(relogio.current), []);

  function tentar() {
    const linha = tabuleiro.current?.children[linhas.length] as HTMLElement | undefined;
    if (atual.length < 5) { setAviso('Faltam letras.'); tremer(linha ?? null); return; }
    if (!DICIONARIO.has(atual) && !conteudo.aceitas.has(atual)) { setAviso('Essa não está no nosso dicionário.'); tremer(linha ?? null); return; }
    const novas = [...linhas, atual];
    const inicio = estado?.inicio ?? Date.now();
    guardarEstado({ linhas: novas, inicio });
    setVirando(linhas.length);
    setAtual(''); setAviso('');
    const ganhou = atual === conteudo.normal;
    if (ganhou || novas.length >= TENTATIVAS) {
      terminar({
        resumo: `${item.titulo ?? 'Palavra de cinco letras'}: ${ganhou ? RECAP[novas.length - 1] : 'escapou'}`,
        minutos: Math.max(1, Math.round((Date.now() - inicio) / 60000)),
      });
      relogio.current = window.setTimeout(() => setMostrarFecho(true), VIRADA);
    }
  }

  function tecla(k: string) {
    if (acabou) return;
    setAviso('');
    if (k === 'enter') return tentar();
    if (k === 'back') { setAtual((a) => a.slice(0, -1)); return; }
    const l = semAcento(k === 'ç' ? 'c' : k);
    if (/^[a-z]$/.test(l) && atual.length < 5) setAtual(atual + l);
  }

  useTeclado(raiz, (e) => {
    if (e.key === 'Enter') { tecla('enter'); return true; }
    if (e.key === 'Backspace') { tecla('back'); return true; }
    if (e.key.length === 1 && /\p{L}/u.test(e.key)) { tecla(e.key.toLowerCase()); return true; }
  });

  // A melhor notícia de cada letra vai para o teclado.
  const melhor: Record<string, number> = {};
  linhas.forEach((l, j) => [...l].forEach((ch, i) => { melhor[ch] = Math.max(melhor[ch] ?? -1, pontos[j][i]); }));

  return (
    <div className="jogo p5" ref={raiz}>
      {item.abertura && <p>{item.abertura}</p>}
      <p className="jogo-instrucao">Descubra a palavra em seis tentativas.</p>
      <div className="p5-tabuleiro" ref={tabuleiro} role="grid" aria-label="tentativas">
        {Array.from({ length: TENTATIVAS }, (_, j) => {
          const feita = linhas[j];
          const escrevendo = j === linhas.length && !acabou;
          return (
            <div key={j} className="p5-linha" role="row" onAnimationEnd={(e) => e.currentTarget.classList.remove('tremendo')}>
              {Array.from({ length: 5 }, (_, i) => {
                const ch = feita ? feita[i] : escrevendo ? atual[i] ?? '' : '';
                const p = feita ? pontos[j][i] : -1;
                return (
                  <span key={i} role="gridcell"
                    className={`p5-casa ${p >= 0 ? `s${p}` : ''} ${!feita && ch ? 'tem' : ''} ${feita && j === virando ? 'vira' : ''}`}
                    style={feita && j === virando ? { animationDelay: `${i * 0.12}s` } : undefined}
                    aria-label={feita ? `${ch}: ${DIZ[p]}` : ch || 'vazia'}>
                    {p === 1 && <Azulejo nome="leque" tamanho={15} className="p5-leque" />}
                    <span>{ch.toUpperCase()}</span>
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
      <p className="jogo-aviso" role="status" aria-live="polite">
        {mostrarFecho ? (acertou ? FIM[linhas.length - 1] : 'A palavra era esta:') : aviso}
      </p>

      {!acabou && (
        <div className="p5-teclado" aria-label="teclado">
          {TECLAS.map((fila, n) => (
            <div key={n} className="p5-fila">
              {fila.map((k) => {
                const s = melhor[k === 'ç' ? 'c' : k];
                const grande = k === 'enter' || k === 'back';
                return (
                  <button key={k} className={`p5-tecla ${grande ? 'grande' : ''} ${s !== undefined ? `s${s}` : ''}`}
                    aria-label={k === 'back' ? 'apagar' : k === 'enter' ? 'tentar' : k}
                    onClick={() => tecla(k)}>
                    {k === 'enter' ? 'tentar' : k === 'back' ? 'apagar' : k}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {mostrarFecho && (
        <Fecho rodape="Quantas tentativas você usou fica guardado só para o Recapitulando de sábado.">
          <p className="p5-palavra">{conteudo.palavra}</p>
          <p className="p5-significado">{conteudo.significado}</p>
          {conteudo.origem && <p className="jogo-comentario">{conteudo.origem}</p>}
          {item.praIrAlem && <div className="jogo-caixa"><span className="jogo-rotulo">pra ir além</span><p>{item.praIrAlem}</p></div>}
        </Fecho>
      )}
    </div>
  );
}

const modulo: ModuloDeAtividade<Conteudo, Estado> = { formato: 'palavra-de-cinco-letras', versaoMolde: 1, conferir, Cartao };
export default modulo;
