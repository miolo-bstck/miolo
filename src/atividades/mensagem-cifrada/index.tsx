import { useRef, useState } from 'react';
import type { ModuloDeAtividade, PropsDaAtividade } from '../contrato';
import { diaDaSemana } from '../../edicao/hoje';
import { Fecho, ORDINAIS, minutosDesde, plural, useTeclado } from '../comum/jogo';
import './mensagem-cifrada.css';

// Mensagem cifrada · caderno 109, aprovado.
// Decidido: trocar uma letra troca todas as iguais; três letras de presente; "contar letras"
// abre o gráfico de frequência; acento some na cifra; deslocamento no começo da semana,
// letras embaralhadas do meio para o fim; no fecho, a frase, de onde ela vem e uma cifra de verdade.

const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
type Tipo = 'deslocamento' | 'embaralhada';
interface Conteudo {
  frase: string; autor: string; obra?: string; ano?: number;
  tipo: Tipo;
  clara: string;      // a frase em maiúsculas, sem acento
  cifrada: string;
  chave: Record<string, string>;   // letra da cifra -> letra certa
  historia?: { titulo: string; texto: string };
}
interface Estado { palpites: Record<string, string>; dadas: string[]; dicas: number; inicio?: number; minutos?: number }

export const emMaiusculas = (f: string) => f.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

function conferir(c: unknown): Conteudo | null {
  if (!c || typeof c !== 'object') return null;
  const o = c as Record<string, unknown>;
  if (typeof o.frase !== 'string' || typeof o.cifrada !== 'string' || typeof o.autor !== 'string') return null;
  const clara = emMaiusculas(o.frase), cifrada = o.cifrada.toUpperCase();
  if (clara.length !== cifrada.length) return null;
  const chave: Record<string, string> = {}, volta: Record<string, string> = {};
  for (let i = 0; i < clara.length; i++) {
    const a = cifrada[i], b = clara[i];
    if (AB.includes(a) !== AB.includes(b)) return null;
    if (!AB.includes(a)) { if (a !== b) return null; continue; }
    if ((chave[a] && chave[a] !== b) || (volta[b] && volta[b] !== a)) return null;   // cada letra vira uma só
    chave[a] = b; volta[b] = a;
  }
  const h = o.historia as Record<string, unknown> | undefined;
  return {
    frase: o.frase, autor: o.autor, clara, cifrada, chave,
    obra: typeof o.obra === 'string' ? o.obra : undefined,
    ano: typeof o.ano === 'number' ? o.ano : undefined,
    tipo: o.tipo === 'embaralhada' ? 'embaralhada' : 'deslocamento',
    historia: h && typeof h.titulo === 'string' && typeof h.texto === 'string' ? { titulo: h.titulo, texto: h.texto } : undefined,
  };
}

function Cartao({ item, data, conteudo: D, estado, guardarEstado, terminar }: PropsDaAtividade<Conteudo, Estado>) {
  const palpites = estado?.palpites ?? {};
  const dadas = new Set(estado?.dadas ?? []);
  const dicas = estado?.dicas ?? 0;
  const presentes = 3 - dadas.size;
  const ordem = [...new Set([...D.cifrada].filter((ch) => AB.includes(ch)))];
  const acabou = ordem.every((k) => palpites[k] === D.chave[k]);
  const [sel, setSel] = useState<string | null>(() => (acabou ? null : ordem.find((k) => !palpites[k]) ?? ordem[0]));
  const [aviso, setAviso] = useState('');
  const [contando, setContando] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);

  const freq: Record<string, number> = {};
  for (const ch of D.cifrada) if (AB.includes(ch)) freq[ch] = (freq[ch] ?? 0) + 1;
  const ranking = Object.entries(freq).sort((a, b) => b[1] - a[1]);
  const palavras = D.cifrada.split(' ').map((w) => [...w].filter((ch) => AB.includes(ch)).join('')).filter(Boolean);

  function salvar(np: Record<string, string>, nd: Set<string>, ndicas = dicas) {
    const inicio = estado?.inicio ?? Date.now();
    const fim = ordem.every((k) => np[k] === D.chave[k]);
    const minutos = fim ? minutosDesde(inicio) : undefined;
    guardarEstado({ palpites: np, dadas: [...nd], dicas: ndicas, inicio, minutos });
    if (fim) {
      setSel(null);
      const usados = nd.size;
      terminar({ resumo: `${item.titulo ?? 'Mensagem cifrada'}: ${usados ? plural(usados, 'letra de presente', 'letras de presente') : 'sem letra de presente'}`, minutos, dicas: ndicas });
    }
  }

  function por(l: string) {
    if (!sel || acabou || dadas.has(sel)) return;
    const np = { ...palpites };
    if (l) {
      for (const k in np) if (np[k] === l && !dadas.has(k)) delete np[k];
      np[sel] = l;
      const proxima = [...ordem.slice(ordem.indexOf(sel) + 1), ...ordem].find((k) => !np[k]);
      setSel(proxima ?? sel);
    } else delete np[sel];
    salvar(np, dadas);
  }

  function presente() {
    if (acabou || !presentes) return;
    const c = sel && palpites[sel] !== D.chave[sel] && !dadas.has(sel) ? sel : ranking.map((x) => x[0]).find((k) => palpites[k] !== D.chave[k]);
    if (!c) return;
    const np = { ...palpites };
    for (const k in np) if (np[k] === D.chave[c] && k !== c) delete np[k];
    np[c] = D.chave[c];
    const nd = new Set(dadas); nd.add(c);
    const restam = 3 - nd.size;
    setAviso(restam ? `Presente: o ${c} da cifra é ${D.chave[c]}. ${restam === 1 ? 'Sobra uma.' : `Sobram ${restam}.`}` : `Presente: o ${c} da cifra é ${D.chave[c]}. Era a última.`);
    setSel(null);
    salvar(np, nd);
  }

  function dica() {
    if (acabou) return;
    const nd = dicas + 1;
    guardarEstado({ palpites, dadas: [...dadas], dicas: nd, inicio: estado?.inicio ?? Date.now() });
    const erradas = Object.keys(palpites).filter((k) => palpites[k] !== D.chave[k]);
    if (erradas.length) {
      const w = palavras.findIndex((p) => [...p].some((ch) => erradas.includes(ch)) && [...p].every((ch) => palpites[ch]));
      setAviso(w >= 0 ? `Leia a ${ORDINAIS[w]} palavra como está agora. Ela não existe em português: alguma troca ali está errada.`
        : 'Uma das letras que você pôs não é a certa. Ela ainda não fechou nenhuma palavra inteira, mas vai travar adiante: desconfie da troca mais recente.');
      return;
    }
    const um = palavras.findIndex((p) => p.length === 1 && !palpites[p]);
    if (um >= 0) { setAviso(`A ${ORDINAIS[um]} palavra tem uma letra só. Em português, palavra de uma letra quase sempre é A, E ou O.`); return; }
    if (D.tipo === 'deslocamento') {
      const feitas = Object.keys(palpites);
      if (feitas.length) {
        const c = feitas[0], d = (AB.indexOf(c) - AB.indexOf(palpites[c]) + 26) % 26;
        setAviso(`Você já sabe que o ${c} vale ${palpites[c]}: a letra andou ${plural(d, 'casa', 'casas')} no alfabeto. Nesta cifra, todas andaram o mesmo tanto.`);
      } else setAviso('Nesta cifra, todas as letras andaram o mesmo número de casas no alfabeto. Descobrindo uma, descobre-se todas. Comece por uma palavra curta.');
      return;
    }
    const f = ranking[0][0];
    if (!palpites[f]) { setAviso(`Toque em "contar letras". A letra que mais aparece na cifra é o ${f}. Em português, as campeãs costumam ser A, E e O.`); return; }
    const dois = palavras.findIndex((p) => p.length === 2 && [...p].some((ch) => !palpites[ch]));
    if (dois >= 0) { setAviso(`Olhe a ${ORDINAIS[dois]} palavra, de duas letras. Pense nas palavras curtas que mais aparecem: de, do, da, um, se, os, as.`); return; }
    setAviso('Procure uma palavra que já está quase toda preenchida. Leia em voz alta: falta pouco para ela aparecer.');
  }

  useTeclado(raiz, (e) => {
    if (acabou || !sel) return;
    const k = emMaiusculas(e.key);
    if (/^[A-Z]$/.test(k)) { por(k); return true; }
    if (e.key === 'Backspace' || e.key === 'Delete') { por(''); return true; }
  });

  const usadas = new Set(Object.values(palpites));

  return (
    <div className="jogo mc" ref={raiz}>
      <p className="jogo-lugar">{diaDaSemana(data)} · {D.tipo === 'deslocamento' ? 'cada letra andou algumas casas' : 'letras embaralhadas'}</p>
      <div>
        <p className="mc-cifra" aria-label="frase cifrada">{D.cifrada}</p>
        <p className="mc-autor">{D.autor}</p>
      </div>
      <p className="jogo-instrucao">Cada letra foi trocada por outra. Descubra qual é qual.</p>
      <div className={`mc-frase ${acabou ? 'pronto' : ''}`} role="group" aria-label="frase para decifrar">
        {D.cifrada.split(' ').map((w, n) => (
          <span key={n} className="mc-palavra">
            {[...w].map((ch, i) => AB.includes(ch) ? (
              <button key={i} className={`mc-letra ${ch === sel ? 'sel' : ''} ${dadas.has(ch) ? 'dada' : ''}`}
                aria-label={`letra cifrada ${ch}${palpites[ch] ? `, você pôs ${palpites[ch]}` : ''}`}
                onClick={() => { if (!acabou) setSel(ch); }}>
                <b>{palpites[ch] ?? ''}</b><small>{ch}</small>
              </button>
            ) : <span key={i} className="mc-sinal">{ch}</span>)}
          </span>
        ))}
      </div>

      {!acabou && (
        <>
          <div className="mc-teclado" role="group" aria-label="letras">
            {[...AB].map((l) => <button key={l} className={usadas.has(l) ? 'usada' : ''} onClick={() => por(l)}>{l}</button>)}
            <button className="apaga" aria-label="apagar" onClick={() => por('')}>⌫</button>
          </div>
          <div className="jogo-acoes">
            <button className="botao secundario" aria-pressed={contando} onClick={() => setContando(!contando)}>contar letras</button>
            <button className="botao secundario" onClick={dica}>dica</button>
            <button className="botao" disabled={!presentes} onClick={presente}>letra de presente <span className="mc-presentes">{presentes}</span></button>
          </div>
          {contando && (
            <div className="mc-freq">
              <span className="jogo-rotulo">quantas vezes cada letra da cifra aparece</span>
              <div className="mc-barras">
                {ranking.map(([c, n]) => (
                  <div key={c}><i style={{ height: `${(n / ranking[0][1]) * 44 + 6}px` }} /><b>{c}</b><em>{n}</em></div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
      <p className="jogo-aviso" role="status" aria-live="polite">{acabou ? 'Decifrada.' : aviso}</p>

      {acabou && (
        <Fecho rodape="A frase fica guardada e volta no Recapitulando de sábado.">
          <blockquote className="mc-citacao">“{D.frase}”</blockquote>
          <p className="mc-ref">{D.autor}{D.obra && <>, <i>{D.obra}</i></>}{D.ano && `, ${D.ano}`}</p>
          {D.historia && (
            <div className="jogo-caixa">
              <span className="jogo-rotulo">uma cifra de verdade · {D.historia.titulo}</span>
              <p>{D.historia.texto}</p>
            </div>
          )}
          {estado?.minutos && (
            <p className="jogo-tempo">
              Em {plural(estado.minutos, 'minuto', 'minutos')}, {dadas.size ? plural(dadas.size, 'letra de presente', 'letras de presente') : 'sem letra de presente'}{dicas ? `, ${plural(dicas, 'dica', 'dicas')}` : ''}.
            </p>
          )}
        </Fecho>
      )}
    </div>
  );
}

const modulo: ModuloDeAtividade<Conteudo, Estado> = { formato: 'mensagem-cifrada', versaoMolde: 1, conferir, Cartao };
export default modulo;
