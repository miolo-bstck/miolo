import { useEffect, useRef, useState } from 'react';
import { carregarEstreia } from '../edicao/carregar';
import { dataCurta, hojeEmBrasilia } from '../edicao/hoje';
import { AREAS } from '../edicao/areas';
import { MOMENTOS, type Edicao, type ItemDaEdicao } from '../edicao/tipos';
import { AssinaturaNaPlaca, Azulejado, FaixaDeAzulejo, Icone, Ornamento, Selo } from '../moldura/Kit';
import { FatiaDeTempo } from '../moldura/EscolhaTempo';
import { CorpoDaAtividade } from '../moldura/Cartao';
import { useEstadoDoItem } from '../moldura/estado';
import { useConta } from '../conta/sessao';
import { FolhaDeGuardar } from '../conta/FolhaDeGuardar';
import { guardadoPendente, limparGuardadoPendente } from './fluxo';
import { EstadoDeEspera, type Noite } from '../revista/Revista';

// A estreia do 058c: capa nº 0, carta, a lista em momentos, as atividades em tela cheia e o fim.
// A estreia é sempre Anil e Manga. Vá na ordem ou pule: o fim está sempre lá.

// Os textos do protótipo, para a estreia guardada no aparelho antes da capa nova.
const CAPA = {
  rotulo: 'edição de estreia · nº 0',
  palavra: 'miolo',
  saudacao: 'Bom dia. A edição de hoje já está pronta para o seu primeiro uso. Antes dela, esta aqui: a estreia, que só sai uma vez. Uma atividade de cada canto da casa, para você ver como a gente pensa. Vá na ordem ou pule, a casa é sua.',
  fecho: { titulo: 'fim da estreia.', texto: 'A edição de hoje já saiu do forno.' },
};

const SO_FEITO_AO_GUARDAR = new Set(['memoria-de-cheiro']);

interface Props {
  aoFim: () => void;                                  // "abrir a edição de hoje"
  aoCriarConta: (bilhete?: string) => void;           // folha: criar conta com e-mail
  aoEntrarCom: (provedor: 'google' | 'apple', bilhete?: string) => void;
  aoSemEstreia: () => void;
  noite?: Noite;                                      // só para trocar dia e noite na estreia
}

export function Estreia({ aoFim, aoCriarConta, aoEntrarCom, aoSemEstreia, noite }: Props) {
  const [edicao, setEdicao] = useState<Edicao | null>(null);
  const [aberta, setAberta] = useState<ItemDaEdicao | null>(null);
  const [placa, setPlaca] = useState(false);
  const raiz = useRef<HTMLElement>(null);

  useEffect(() => {
    let vivo = true;
    carregarEstreia().then((e) => { if (!vivo) return; if (e) setEdicao(e); else aoSemEstreia(); });
    return () => { vivo = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Quem acabou de criar a conta pela folha volta ao cartão da memória, com "guardado.".
  useEffect(() => {
    if (!edicao || !guardadoPendente()) return;
    limparGuardadoPendente();
    const cartao = raiz.current?.querySelector<HTMLElement>('[data-formato="memoria-de-cheiro"]');
    if (cartao) window.scrollTo(0, cartao.getBoundingClientRect().top + window.scrollY - 60);
    setPlaca(true);
    const t = window.setTimeout(() => setPlaca(false), 900);
    return () => window.clearTimeout(t);
  }, [edicao]);

  if (!edicao) return <EstadoDeEspera />;
  const capa = edicao.capa.molde === 'estreia' ? { ...CAPA, ...edicao.capa, fecho: edicao.capa.fecho ?? CAPA.fecho } : CAPA;
  const itens = MOMENTOS.flatMap((m) => edicao.itens.filter((i) => i.momento === m.chave));
  const hoje = hojeEmBrasilia();

  return (
    <div className="pv app sem-menus">
      <main className="estreia" ref={raiz}>
        {noite && <ChaveDoTema noite={noite} />}
        <header className="capa-e">
          <span className="capa-e-moldura" aria-hidden><Azulejado nome="confete" modulo={34} /></span>
          <div className="capa-e-dentro">
            {(['a', 'b', 'c', 'd'] as const).map((k) => <Ornamento key={k} nome="cantoneira-leque" className={`cant ${k}`} />)}
            <span className="selinho">{capa.rotulo}</span>
            <div className="palco">
              <h1 className="palavra-e" aria-label={capa.palavra}><Mare palavra={capa.palavra ?? CAPA.palavra} /></h1>
              <div className="marebar" aria-hidden><Ornamento nome="ondinha" /><Ornamento nome="ondinha" /></div>
            </div>
            <p className="data-e">{dataCurta(hoje)} · tiragem única</p>
          </div>
        </header>

        <div className="carta">
          <Ornamento nome="capitular-b" className="cap-b" />
          <p><span className="so-leitor">B</span>{(capa.saudacao ?? CAPA.saudacao).replace(/^B/, '')}</p>
        </div>

        {MOMENTOS.map((m) => {
          const doMomento = itens.filter((i) => i.momento === m.chave);
          if (!doMomento.length) return null;
          return (
            <section key={m.chave} aria-labelledby={`m-${m.chave}`}>
              <h2 className="momento-e" id={`m-${m.chave}`}>{m.nome}</h2>
              {doMomento.map((i) => <Linha key={i.id} item={i} data={edicao.data} numero={itens.indexOf(i) + 1} aoAbrir={() => setAberta(i)} />)}
            </section>
          );
        })}

        <section className="fecho-e" aria-labelledby="fecho-e-titulo">
          <Ornamento nome="vinheta-flor" className="vinh" />
          <h2 id="fecho-e-titulo">{capa.fecho.titulo}</h2>
          <p>{capa.fecho.texto}</p>
          <button className="pv-btn cheio" onClick={aoFim}>abrir a edição de hoje</button>
          <span className="ass"><AssinaturaNaPlaca largura={150} /></span>
        </section>
        <div className="barrado" aria-hidden><Azulejado nome="confete" modulo={31} /></div>
      </main>

      <AtividadeAberta item={aberta} data={edicao.data} aoFechar={() => setAberta(null)} />
      <FolhaDeGuardar aoCriar={aoCriarConta} aoEntrarCom={aoEntrarCom} />
      <div className={`guardado-placa ${placa ? 'on' : ''}`} aria-live="polite">{placa ? 'guardado.' : ''}</div>
    </div>
  );
}

// "miolo" sobe como maré, letra por letra; o primeiro O vira medalhão com sol.
function Mare({ palavra }: { palavra: string }) {
  const primeiroO = palavra.indexOf('o');
  return (
    <>
      {Array.from(palavra).map((l, i) => (
        <span key={i} aria-hidden className={`letra ${i === primeiroO ? 'osol' : ''}`} style={{ ['--i' as string]: i }}>
          {l}{i === primeiroO && <Ornamento nome="sol-no-o" className="osvg" />}
        </span>
      ))}
    </>
  );
}

// O cartão em linha que já existe no app: faixa, número, selo, área, título, tempo e o check.
function Linha({ item, data, numero, aoAbrir }: { item: ItemDaEdicao; data: string; numero: number; aoAbrir: () => void }) {
  const area = AREAS[item.area];
  const { feito, noAlbum } = useEstadoDoItem(data, item.id);
  const { sessao } = useConta();
  return (
    <button className={`linha-e ${feito ? 'feito' : ''}`} data-formato={item.formato} onClick={aoAbrir}>
      <FaixaDeAzulejo nome={area?.azulejo} altura={22} className="lfx" />
      <span className="lin">
        <span className="num">{String(numero).padStart(2, '0')}</span>
        {area?.selo && <Selo nome={area.selo} tamanho={48} className="ls" />}
        <span className="lt">
          <small>{area?.nome.toLowerCase() ?? item.area}</small>
          <b>{item.titulo}</b>
          {noAlbum && <span className="chip">{sessao ? 'guardada no seu álbum' : 'guardada só neste aparelho'}</span>}
        </span>
        <span className="lm">
          {feito ? <span className="ok" aria-label="feito">✓</span> : <FatiaDeTempo minutos={item.minutos} />}
          {item.minutos} min
        </span>
      </span>
    </button>
  );
}

// A atividade aberta sobe sobre a estreia (350 ms), com o topo "← estreia".
function AtividadeAberta({ item, data, aoFechar }: { item: ItemDaEdicao | null; data: string; aoFechar: () => void }) {
  const [ultimo, setUltimo] = useState<ItemDaEdicao | null>(item);
  if (item && item !== ultimo) setUltimo(item);
  const mostrado = item ?? ultimo;
  const voltar = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!item) return;
    voltar.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') aoFechar(); };
    window.addEventListener('keydown', esc);
    document.body.classList.add('com-atividade');
    return () => { window.removeEventListener('keydown', esc); document.body.classList.remove('com-atividade'); };
  }, [item, aoFechar]);

  return (
    <div className={`ativ ${item ? 'aberta' : ''}`} role="dialog" aria-modal="true" aria-hidden={!item} aria-label={mostrado?.titulo}>
      <div className="topo">
        <button ref={voltar} onClick={aoFechar} tabIndex={item ? 0 : -1}>← estreia</button>
        <small>{mostrado?.titulo}</small>
      </div>
      {mostrado && <Corpo key={mostrado.id} item={mostrado} data={data} aoVoltar={aoFechar} />}
    </div>
  );
}

function Corpo({ item, data, aoVoltar }: { item: ItemDaEdicao; data: string; aoVoltar: () => void }) {
  const area = AREAS[item.area];
  const { estado, guardar, marcarFeito, noAlbum, guardarNoAlbum } = useEstadoDoItem(data, item.id);
  const [xodo, setXodo] = useState(false);
  // O cartão fica feito ao abrir (regra que já existe). A Memória de cheiro só ao guardar.
  useEffect(() => { if (!SO_FEITO_AO_GUARDAR.has(item.formato)) marcarFeito(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const guardarNoAlbumEFeito = (nota?: string) => { guardarNoAlbum(nota); if (SO_FEITO_AO_GUARDAR.has(item.formato)) marcarFeito(); };
  return (
    <article className="ativ-corpo" aria-labelledby={`ativ-${item.id}`}>
      <FaixaDeAzulejo nome={area?.azulejo} altura={36} className="ativ-faixa" />
      <header className="cab">
        {area?.selo && <Selo nome={area.selo} tamanho={48} />}
        <div className="ct">
          <span className="area">{area?.nome.toLowerCase()}</span>
          <h3 id={`ativ-${item.id}`}>{item.titulo}</h3>
        </div>
        <span className="tm"><FatiaDeTempo minutos={item.minutos} tamanho={16} /><em>{item.minutos} min</em></span>
        <button className="xodo" aria-pressed={xodo} aria-label="virar xodó" onClick={() => setXodo(!xodo)}>
          <Icone nome={xodo ? 'salvo' : 'salvar'} tamanho={22} />
        </button>
      </header>
      <div className="ativ-miolo">
        <CorpoDaAtividade item={item} data={data} estado={estado} guardar={guardar} terminar={marcarFeito}
          album={{ guardar: guardarNoAlbumEFeito, noAlbum }}
          voltar={<button className="ativ-voltar" onClick={aoVoltar} aria-label="voltar para a estreia">← voltar</button>} />
      </div>
    </article>
  );
}

// A chave de dia e noite no topo da estreia: uma pílula com o nome do tema e a bolinha do lado.
function ChaveDoTema({ noite }: { noite: Noite }) {
  return (
    <div className="tema-e">
      <button type="button" role="switch" aria-checked={noite.ehNoite} aria-label="ver à noite"
        className={`chave-tema ${noite.ehNoite ? 'eh-noite' : 'eh-dia'}`} onClick={noite.alternar}>
        <span className="chave-nome">{noite.ehNoite ? 'noite' : 'dia'}</span>
        <span className="chave-bola" aria-hidden>
          {noite.ehNoite
            ? <Icone nome="modo-noite" tamanho={16} />
            : <svg viewBox="0 0 24 24" width="16" height="16"><circle cx="12" cy="12" r="4.5" fill="currentColor" />{[0, 45, 90, 135, 180, 225, 270, 315].map((g) => <rect key={g} x="11" y="2" width="2" height="4" rx="1" fill="currentColor" transform={`rotate(${g} 12 12)`} />)}</svg>}
        </span>
      </button>
    </div>
  );
}
