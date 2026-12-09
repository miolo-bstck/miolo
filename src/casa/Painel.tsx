import { useEffect, useState, type ReactNode } from 'react';
import { dataCurta, diaDaSemana, hojeEmBrasilia } from '../edicao/hoje';
import { marcarRevisado, publicarEdicao } from '../edicao/carregar';
import { Navegacao, type Destino } from '../moldura/Navegacao';
import { carregarPainel, FOLGA, somarDias, type DiaDoPainel, type Painel, type Situacao } from './dados';
import './casa.css';

// O painel da casa (caderno 205, opção C): no celular cuida do dia, no computador vira mesa.
// Passo 1: hoje e publicar. Edições, banco e estoque chegam nos próximos passos.

type Lugar = 'hoje' | 'edicoes' | 'banco' | 'estoque';
const LUGARES: [Lugar, string][] = [['hoje', 'hoje'], ['edicoes', 'edições'], ['banco', 'banco'], ['estoque', 'estoque']];
const PARES: Record<string, string> = {
  anil: 'Anil e Manga', jabuticaba: 'Jabuticaba e Goiaba', mata: 'Mata e Caju', urucum: 'Urucum e Água-marinha', igarape: 'Igarapé e Cana',
};
const DIA_CURTO = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const diaCurto = (iso: string) => DIA_CURTO[new Date(`${iso}T12:00:00Z`).getUTCDay()];
const numeroDoDia = (iso: string) => Number(iso.slice(8));
const abrirProva = (dia: string, item?: string) => { window.location.href = `/?prova=${dia}${item ? `#item-${item}` : ''}`; };

export function PainelDaCasa({ aoIr }: { aoIr: (d: Destino) => void }) {
  const [lugar, setLugar] = useState<Lugar>('hoje');
  const [painel, setPainel] = useState<Painel | string | null>(null);
  const [vez, setVez] = useState(0);
  const hoje = hojeEmBrasilia();
  const recarregar = () => setVez((n) => n + 1);

  useEffect(() => {
    let vivo = true;
    carregarPainel(hoje).then((p) => { if (vivo) setPainel(p); });
    return () => { vivo = false; };
  }, [hoje, vez]);

  const aRevisar = typeof painel === 'object' && painel ? painel.dias.slice(0, 2).reduce((n, d) => n + d.itens.filter((i) => !i.revisado).length, 0) : 0;

  return (
    <div className="casa">
      <header className="casa-faixa">
        <span className="casa-assin" aria-hidden>m.</span>
        <span className="casa-rot">painel da casa</span>
      </header>
      <nav className="casa-abas" aria-label="painel">
        {LUGARES.map(([k, n]) => <button key={k} className="casa-aba" aria-current={k === lugar ? 'page' : undefined} onClick={() => setLugar(k)}>{n}</button>)}
      </nav>
      <div className="casa-corpo">
        <nav className="casa-trilho" aria-label="painel ao lado">
          {LUGARES.map(([k, n]) => (
            <button key={k} aria-current={k === lugar ? 'page' : undefined} onClick={() => setLugar(k)}>
              {n}{k === 'hoje' && aRevisar > 0 && <span className="casa-cont" aria-label={`${aRevisar} a revisar`}>{aRevisar}</span>}
            </button>
          ))}
          <div className="casa-trilho-pe">
            <p>Só a sua conta vê esta parte.</p>
            <button className="casa-link" onClick={() => aoIr('hoje')}>voltar à revista</button>
          </div>
        </nav>
        <main className="casa-main">
          {lugar !== 'hoje' ? <EmObra lugar={lugar} /> :
            painel === null ? <p className="casa-nota" aria-live="polite">Abrindo o painel…</p> :
            typeof painel === 'string' ? <div className="casa-cartao" role="alert"><p>{painel}</p><div className="casa-acoes"><button className="casa-bt sec" onClick={recarregar}>tentar de novo</button></div></div> :
            <Hoje painel={painel} hoje={hoje} aoMudar={recarregar} aoVerRevista={() => aoIr('hoje')} aoIrEstoque={() => setLugar('estoque')} />}
        </main>
      </div>
      <div className="casa-nav"><Navegacao atual="casa" aoIr={aoIr} comCasa /></div>
    </div>
  );
}

function Hoje({ painel, hoje, aoMudar, aoVerRevista, aoIrEstoque }: {
  painel: Painel; hoje: string; aoMudar: () => void; aoVerRevista: () => void; aoIrEstoque: () => void;
}) {
  const { dias, estoque } = painel;
  const doDia = dias[0];
  // O cartão grande: hoje, se ainda não saiu; senão o primeiro dia com edição por publicar (amanhã, quase sempre).
  const padrao = doDia.situacao !== 'publicada' && doDia.situacao !== 'vazia' ? doDia.data
    : (dias.find((d, k) => k > 0 && d.situacao !== 'publicada' && d.situacao !== 'vazia') ?? dias[1]).data;
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const foco = dias.find((d) => d.data === (escolhido ?? padrao)) ?? dias[1];

  return (
    <>
      <div>
        <p className="casa-rotulo">{dataCurta(hoje)}</p>
        {doDia.situacao === 'publicada' ? (
          <>
            <h1 className="casa-titulo">A edição de hoje está no ar.</h1>
            <p className="casa-peq">nº {doDia.numero} saiu com {doDia.itens.length} cartões. <button className="casa-link" onClick={aoVerRevista}>ver como saiu</button></p>
          </>
        ) : doDia.situacao === 'vazia' ? (
          <>
            <h1 className="casa-titulo">Hoje ainda não tem edição.</h1>
            <p className="casa-peq">Quem abre o app vê a edição guardada no aparelho ou o aviso de que está no forno.</p>
          </>
        ) : (
          <>
            <h1 className="casa-titulo">A edição de hoje ainda não saiu.</h1>
            <p className="casa-peq">Ela está {doDia.situacao}. Revise e publique aqui embaixo.</p>
          </>
        )}
      </div>
      <div className="casa-dois">
        <div className="casa-coluna">
          <CartaoDoDia key={foco.data} dia={foco} hoje={hoje} aoMudar={aoMudar} />
          <Semana dias={dias} hoje={hoje} foco={foco.data} aoEscolher={setEscolhido} />
        </div>
        <aside className="casa-coluna">
          <Atencao dias={dias} estoque={estoque} hoje={hoje} />
          <section className="casa-cartao" aria-label="estoque">
            <div className="casa-entre"><p className="casa-rotulo">estoque</p><button className="casa-bt sec peq" onClick={aoIrEstoque}>ver tudo</button></div>
            <div className="casa-mini-estoque">
              {estoque.slice(0, 3).map((e) => (
                <div key={e.formato} className={`casa-me ${e.prontos < FOLGA ? 'baixo' : ''}`} style={{ ['--v' as string]: `${Math.min(100, (e.prontos / (FOLGA * 2)) * 100)}%` }}>
                  <span>{e.nome}</span><span>{e.prontos} {e.prontos === 1 ? 'pronto' : 'prontos'}</span><i />
                </div>
              ))}
              {!estoque.length && <p className="casa-peq">Nenhum formato com módulo no app ainda.</p>}
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}

const ROTULO: Record<Situacao, string> = { vazia: 'sem edição', montada: 'montada', conferida: 'conferida', publicada: 'publicada' };

function Forma({ situacao, comNome = true }: { situacao: Situacao; comNome?: boolean }) {
  const desenho: Record<Situacao, ReactNode> = {
    vazia: <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.4 2.2" />,
    montada: <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.8" />,
    conferida: <><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M8,1.8 A6.2,6.2 0 0 1 8,14.2 Z" fill="currentColor" /></>,
    publicada: <><circle cx="8" cy="8" r="7" fill="currentColor" /><path d="M4.6,8.3 L7,10.6 L11.4,5.8" fill="none" stroke="var(--fundo)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></>,
  };
  return (
    <span className="casa-est" title={ROTULO[situacao]} aria-label={comNome ? undefined : ROTULO[situacao]} role={comNome ? undefined : 'img'}>
      <svg viewBox="0 0 16 16" aria-hidden>{desenho[situacao]}</svg>{comNome && ROTULO[situacao]}
    </span>
  );
}

function CartaoDoDia({ dia, hoje, aoMudar }: { dia: DiaDoPainel; hoje: string; aoMudar: () => void }) {
  const [revisando, setRevisando] = useState<string | null>(null);
  const [folha, setFolha] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const quando = dia.data === hoje ? 'hoje' : dia.data === somarDias(hoje, 1) ? 'amanhã' : diaDaSemana(dia.data);
  const faltam = dia.itens.filter((i) => !i.revisado);
  // Os que já estavam revisados não aparecem; os que a casa marcou agora ficam na lista, com o visto.
  const [nestaVisita] = useState(() => new Set(faltam.map((i) => i.id)));
  const lista = dia.itens.filter((i) => nestaVisita.has(i.id));

  async function revisar(id: string) {
    setRevisando(id); setErro(null);
    if (await marcarRevisado(id)) aoMudar(); else setErro('Não deu para marcar como revisado agora. Tente de novo.');
    setRevisando(null);
  }

  return (
    <section className="casa-cartao" aria-label={quando}>
      <div className="casa-entre">
        <div>
          <p className="casa-rotulo">{quando}</p>
          <h2 className="casa-titulo-m">{dataCurta(dia.data)}{dia.numero ? ` · nº ${dia.numero}` : ''}</h2>
        </div>
        <Forma situacao={dia.situacao} />
      </div>
      {dia.situacao === 'vazia' ? (
        <p className="casa-peq">Este dia ainda não tem edição. Montar pelo painel chega no próximo passo.</p>
      ) : dia.situacao === 'publicada' ? (
        <p className="casa-peq">Publicada, com {dia.itens.length} cartões.</p>
      ) : (
        <p className="casa-peq">{faltam.length ? `Falta${faltam.length > 1 ? 'm' : ''} revisar ${faltam.length} de ${dia.itens.length} cartões.` : 'Todos os cartões revisados. Pode publicar.'}</p>
      )}
      {lista.length > 0 && dia.situacao !== 'publicada' && (
        <ul className="casa-lista-rev">
          {lista.map((i) => (
            <li key={i.id} className="casa-rev">
              <button className="casa-caixinha" aria-pressed={i.revisado} disabled={i.revisado || revisando === i.id}
                aria-label={`marcar ${i.titulo} como revisado`} onClick={() => revisar(i.id)}>
                {i.revisado && <svg viewBox="0 0 16 16" aria-hidden><path d="M3.8,8.4 L6.8,11.2 L12.2,5.2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </button>
              <span className="casa-rev-t"><b>{i.titulo}</b><span>{i.formato} · {i.minutos} min</span></span>
              <button className="casa-bt sec peq" onClick={() => abrirProva(dia.data, i.id)} aria-label={`abrir ${i.titulo} na prova`}>abrir</button>
            </li>
          ))}
        </ul>
      )}
      {erro && <p className="casa-peq casa-erro" role="alert">{erro}</p>}
      {dia.situacao !== 'vazia' && (
        <div className="casa-acoes">
          <button className="casa-bt sec" onClick={() => abrirProva(dia.data)}>abrir a prova</button>
          {dia.situacao !== 'publicada' && (
            <button className="casa-bt" disabled={faltam.length > 0} onClick={() => setFolha(true)}>publicar {quando === 'hoje' ? 'hoje' : diaDaSemana(dia.data)}</button>
          )}
        </div>
      )}
      {folha && <FolhaDePublicar dia={dia} hoje={hoje} aoFechar={() => setFolha(false)} aoPublicar={aoMudar} />}
    </section>
  );
}

function FolhaDePublicar({ dia, hoje, aoFechar, aoPublicar }: { dia: DiaDoPainel; hoje: string; aoFechar: () => void; aoPublicar: () => void }) {
  const [publicando, setPublicando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const ehHoje = dia.data === hoje;
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') aoFechar(); };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [aoFechar]);

  async function publicar() {
    setPublicando(true); setErro(null);
    const e = await publicarEdicao(dia.data);
    setPublicando(false);
    if (e) { setErro(e); return; }
    aoFechar(); aoPublicar();
  }

  return (
    <>
      <div className="casa-veu" onClick={aoFechar} aria-hidden />
      <div className="casa-folha" role="dialog" aria-modal="true" aria-labelledby="folha-publicar">
        <span className="casa-pega" aria-hidden />
        <h2 id="folha-publicar" className="casa-titulo-m">Publicar a edição de {dataCurta(dia.data)}?</h2>
        <p className="casa-peq">nº {dia.numero} · {PARES[dia.par] ?? dia.par} · {dia.itens.length} cartões, todos revisados.</p>
        <p className="casa-peq">{ehHoje ? 'Ela entra no ar agora, para todo mundo.' : `Ela entra no ar ${diaDaSemana(dia.data)}, quando o dia virar, para todo mundo.`} Depois de publicada, fica igual para todos.</p>
        {erro && <p className="casa-peq casa-erro" role="alert">{erro}</p>}
        <div className="casa-acoes">
          <button className="casa-bt" onClick={publicar} disabled={publicando}>{publicando ? 'publicando…' : 'publicar'}</button>
          <button className="casa-bt sec" onClick={aoFechar}>ainda não</button>
        </div>
      </div>
    </>
  );
}

function Semana({ dias, hoje, foco, aoEscolher }: { dias: DiaDoPainel[]; hoje: string; foco: string; aoEscolher: (d: string) => void }) {
  const vazios = dias.filter((d) => d.situacao === 'vazia').map((d) => diaDaSemana(d.data));
  return (
    <section className="casa-cartao" aria-label="a semana">
      <p className="casa-rotulo">a semana</p>
      <div className="casa-semana">
        {dias.map((d) => (
          <button key={d.data} className={`casa-dia ${d.situacao === 'vazia' ? 'vazia' : ''} ${d.data === hoje ? 'hoje' : ''} ${d.data === foco ? 'foco' : ''}`}
            aria-pressed={d.data === foco} aria-label={`${dataCurta(d.data)}, ${ROTULO[d.situacao]}`} onClick={() => aoEscolher(d.data)}>
            <small>{diaCurto(d.data)}</small><b>{numeroDoDia(d.data)}</b><Forma situacao={d.situacao} comNome={false} />
          </button>
        ))}
      </div>
      <p className="casa-nota">
        {vazios.length ? `${maiuscula(juntar(vazios))} ainda ${vazios.length > 1 ? 'não têm' : 'não tem'} edição. ` : ''}Toque num dia para ver os cartões dele.
      </p>
    </section>
  );
}

function Atencao({ dias, estoque, hoje }: { dias: DiaDoPainel[]; estoque: Painel['estoque']; hoje: string }) {
  const avisos: { chave: string; quem: string; texto: string }[] = [];
  for (const d of dias.slice(0, 3)) {
    const faltam = d.itens.filter((i) => !i.revisado).length;
    const quem = maiuscula(d.data === hoje ? 'hoje' : diaDaSemana(d.data));
    if (d.situacao === 'vazia') avisos.push({ chave: `v${d.data}`, quem, texto: 'ainda sem edição.' });
    else if (faltam) avisos.push({ chave: `r${d.data}`, quem, texto: `falta${faltam > 1 ? 'm' : ''} revisar ${faltam} ${faltam > 1 ? 'cartões' : 'cartão'}.` });
    else if (d.situacao === 'conferida') avisos.push({ chave: `p${d.data}`, quem, texto: 'tudo revisado, falta publicar.' });
  }
  for (const e of estoque.filter((x) => x.prontos < FOLGA).slice(0, 3)) {
    avisos.push({
      chave: `e${e.formato}`, quem: e.nome,
      texto: e.prontos ? `${e.prontos} ${e.prontos > 1 ? 'prontos' : 'pronto'}, abaixo da folga de ${FOLGA}.` : `nenhum pronto no estoque.`,
    });
  }
  return (
    <section className="casa-cartao" aria-label="pede atenção">
      <p className="casa-rotulo">pede atenção</p>
      {avisos.length ? avisos.map((a) => (
        <div key={a.chave} className="casa-aviso"><span className="casa-ponto" aria-hidden /><p className="casa-peq"><b>{a.quem}:</b> {a.texto}</p></div>
      )) : <p className="casa-peq">Nada por agora.</p>}
    </section>
  );
}

function EmObra({ lugar }: { lugar: Lugar }) {
  const nome = LUGARES.find(([k]) => k === lugar)?.[1] ?? lugar;
  return (
    <section className="casa-cartao">
      <p className="casa-rotulo">{nome}</p>
      <h1 className="casa-titulo-m">Esta parte chega nos próximos passos.</h1>
      <p className="casa-peq">O passo 1 é hoje e publicar. Depois vêm edições e montar o dia, o banco com o editor, e o estoque.</p>
    </section>
  );
}

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
function juntar(l: string[]) { return l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`; }
