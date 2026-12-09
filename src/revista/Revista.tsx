import { useEffect, useState, type ReactNode } from 'react';
import { carregarEdicao, carregarProva, type Origem } from '../edicao/carregar';
import { hojeEmBrasilia } from '../edicao/hoje';
import { FaixaDaProva } from '../edicao/Prova';
import { MOMENTOS, type Edicao, type Versao } from '../edicao/tipos';
import { Capa, FechoDaEdicao } from '../moldura/Capa';
import { EscolhaTempo } from '../moldura/EscolhaTempo';
import { Cartao } from '../moldura/Cartao';
import { Navegacao, type Destino } from '../moldura/Navegacao';
import { Assinatura, Icone } from '../moldura/Kit';
import { SeuMiolo } from '../conta/SeuMiolo';
import { FolhaDeGuardar } from '../conta/FolhaDeGuardar';
import { useConta } from '../conta/sessao';
import { useEhDaCasa } from '../casa/dados';
import { PainelDaCasa } from '../casa/Painel';

// A revista: a edição do dia (ou a prova da casa) com capa, tempo, sumário e cartões.
// O fluxo de primeira vez, que decide quando ela aparece, mora em App.tsx; a estreia, em primeira-vez/Estreia.tsx.
// Com conta, os menus sobem 400 ms depois de a tela abrir. Visitante (sem conta) não tem menus:
// no lugar deles sobe a faixa "O que você fizer hoje fica só neste aparelho." (058c).

type Tema = 'sistema' | 'dia' | 'noite';
export interface Noite { ehNoite: boolean; alternar: () => void }

type ModoRevista = 'dia' | 'prova';

export function Revista({ modo, diaDaProva, noite, visita = false, aoCriarConta }: {
  modo: ModoRevista; diaDaProva?: string; noite: Noite; visita?: boolean; aoCriarConta?: () => void;
}) {
  const [edicao, setEdicao] = useState<Edicao | null | 'sem-edicao'>(null);
  const [origem, setOrigem] = useState<Origem>('banco');
  const [diaCarregado, setDiaCarregado] = useState(hojeEmBrasilia);
  const [tempo, setTempo] = useState<Versao>(() => (Number(localStorage.getItem('miolo:tempo')) || 30) as Versao);
  const [destinoEscolhido, setDestino] = useState<Destino>('hoje');
  // Quem volta do e-mail de "esqueci a senha" cai direto na senha nova.
  const { recuperandoSenha, nome } = useConta();
  const destino: Destino = recuperandoSenha ? 'seu-miolo' : destinoEscolhido;
  const [erroDaProva, setErroDaProva] = useState<string | null>(null);
  const [pendentes, setPendentes] = useState<string[]>([]);
  const daCasa = useEhDaCasa();

  // O app aberto de um dia para o outro troca de edição sozinho quando a pessoa volta a ele.
  useEffect(() => {
    if (modo !== 'dia') return;
    const aoVoltar = () => { if (document.visibilityState === 'visible' && hojeEmBrasilia() !== diaCarregado) setDiaCarregado(hojeEmBrasilia()); };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => document.removeEventListener('visibilitychange', aoVoltar);
  }, [modo, diaCarregado]);

  useEffect(() => {
    let vivo = true;
    const pronto = (e: Edicao | null, o: Origem) => { if (vivo) { setEdicao(e ?? 'sem-edicao'); setOrigem(o); } };
    (async () => {
      if (modo === 'prova' && diaDaProva) {
        const r = await carregarProva(diaDaProva);
        if (r.edicao) { pronto(r.edicao, 'prova'); setPendentes(r.pendentes ?? []); return; }
        setErroDaProva(r.erro ?? null);
      }
      const { edicao, origem } = await carregarEdicao();
      pronto(edicao, origem);
    })();
    return () => { vivo = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modo, diaDaProva, diaCarregado]);

  useEffect(() => { localStorage.setItem('miolo:tempo', String(tempo)); }, [tempo]);

  // O par do dia vem com a edição: o app troca --escura e --clara, e tudo acompanha.
  useEffect(() => { if (edicao && edicao !== 'sem-edicao') document.documentElement.dataset.par = edicao.par; }, [edicao]);

  // A prova abre no cartão que a casa pediu no painel (?prova=dia#item-id).
  useEffect(() => {
    if (origem !== 'prova' || !window.location.hash.startsWith('#item-')) return;
    const t = window.setTimeout(() => document.querySelector(`[data-item="${window.location.hash.slice(6)}"]`)?.scrollIntoView({ block: 'start' }), 200);
    return () => window.clearTimeout(t);
  }, [origem, edicao]);

  const ir = (d: Destino) => { setDestino(d); window.scrollTo(0, 0); };
  if (destino === 'casa' && daCasa) return <PainelDaCasa aoIr={ir} />;
  if (!edicao) return <EstadoDeEspera />;
  if (edicao === 'sem-edicao') return (
    <Moldura destino={destino} aoIr={setDestino} noite={noite} comMenus={!visita} comCasa={daCasa} visita={visita ? aoCriarConta : undefined}>
      {destino === 'hoje' ? <SemEdicao /> : destino === 'seu-miolo' ? <SeuMiolo /> : <EmObra destino={destino} />}
    </Moldura>
  );

  // Numeração na ordem do sumário: por momento, depois pela ordem da edição.
  // A estreia tem os seus dez minutos fixos (026): sem escolha de tempo.
  const ehEstreia = origem === 'estreia' || !!edicao.estreia || edicao.capa.molde === 'palavra-gigante';
  const itens = MOMENTOS.flatMap((m) => edicao.itens.filter((i) => (ehEstreia || i.desde <= tempo) && i.momento === m.chave));
  const numeroDe = new Map(itens.map((i, n) => [i.id, n + 1]));
  return (
    <Moldura destino={destino} aoIr={setDestino} noite={noite} comMenus={!visita} comCasa={daCasa} visita={visita ? aoCriarConta : undefined}>
        {destino === 'hoje' && (
          <>
            {origem === 'prova' && <FaixaDaProva edicao={edicao} pendentes={pendentes} aoConferir={(id) => setPendentes((p) => p.filter((x) => x !== id))} />}
            {erroDaProva && <p className="corpo-pequeno faixa-prova" role="alert">{erroDaProva}</p>}
            {origem === 'amostra' && <p className="corpo-pequeno faixa-prova">Edição de amostra, para conhecer os jogos. A edição de verdade aparece aqui quando sair.</p>}
            <Capa edicao={edicao} nome={nome || undefined} />
            {!ehEstreia && <EscolhaTempo tempo={tempo} aoEscolher={setTempo} />}
            <section className="sumario" aria-label="sumário">
              {MOMENTOS.map((m) => {
                const doMomento = itens.filter((i) => i.momento === m.chave);
                if (!doMomento.length) return null;
                return (
                  <div key={m.chave} className="momento">
                    <h2 className="titulo-2 momento-nome">{m.nome}</h2>
                    {doMomento.map((item) => <Cartao key={item.id} item={item} data={edicao.data} numero={numeroDe.get(item.id) ?? 0} />)}
                  </div>
                );
              })}
            </section>
            <FechoDaEdicao edicao={edicao} />
          </>
        )}
        {destino === 'seu-miolo' && <SeuMiolo />}
        {destino !== 'hoje' && destino !== 'seu-miolo' && <EmObra destino={destino} />}
      <FolhaDeGuardar aoCriar={() => {
        if (aoCriarConta) { aoCriarConta(); return; }
        setDestino('seu-miolo'); window.scrollTo(0, 0);
      }} />
    </Moldura>
  );
}

// A casa em volta de qualquer tela da revista: a página, o rodapé com a noite e os menus.
function Moldura({ destino, aoIr, noite, comMenus, comCasa = false, visita, children }: {
  destino: Destino; aoIr: (d: Destino) => void; noite: Noite; comMenus: boolean; comCasa?: boolean; visita?: () => void; children: ReactNode;
}) {
  const [sobe, setSobe] = useState(false);
  useEffect(() => { const t = window.setTimeout(() => setSobe(true), 400); return () => window.clearTimeout(t); }, []);
  return (
    <div className={`app ${comMenus ? '' : 'sem-menus'} ${visita ? 'com-visita' : ''}`}>
      <main className="pagina">
        {children}
        <footer className="rodape-pagina">
          <button className="botao discreto" onClick={noite.alternar}>
            <Icone nome="modo-noite" tamanho={18} /> {noite.ehNoite ? 'ver de dia' : 'ver à noite'}
          </button>
        </footer>
      </main>
      {comMenus && <div className={`nav-sobe ${sobe ? 'sobe' : ''}`}><Navegacao atual={destino} comCasa={comCasa} aoIr={(d) => { aoIr(d); window.scrollTo(0, 0); }} /></div>}
      {visita && (
        <div className={`pv visita ${sobe ? 'sobe' : ''}`} role="region" aria-label="visitante">
          <span>O que você fizer hoje fica só neste aparelho.</span>
          <button onClick={visita}>criar conta</button>
        </div>
      )}
    </div>
  );
}

// Ainda não há edição publicada (nem guardada no aparelho). Versão de teste: texto e desenho
// ficam para a lapidação com a identidade (caderno 035, estados de espera).
function SemEdicao() {
  return (
    <section className="sem-edicao" aria-labelledby="sem-edicao-titulo">
      <Assinatura altura={40} />
      <h1 id="sem-edicao-titulo" className="titulo-1">A edição de hoje ainda está no forno.</h1>
      <p>Assim que ela sair, aparece aqui. Não precisa fazer nada.</p>
    </section>
  );
}

// Noite: automática pelo sistema, ou escolhida (caderno 050). Troca data-tema.
export function useTema() {
  const [tema, setTema] = useState<Tema>(() => (localStorage.getItem('miolo:tema') as Tema) || 'sistema');
  const [ehNoite, setEhNoite] = useState(false);
  useEffect(() => {
    localStorage.setItem('miolo:tema', tema);
    const noite = window.matchMedia('(prefers-color-scheme: dark)');
    const aplicar = () => {
      const n = tema === 'noite' || (tema === 'sistema' && noite.matches);
      document.documentElement.dataset.tema = n ? 'noite' : 'dia';
      setEhNoite(n);
    };
    aplicar();
    noite.addEventListener('change', aplicar);
    return () => noite.removeEventListener('change', aplicar);
  }, [tema]);
  return { tema, setTema, ehNoite };
}

export function EstadoDeEspera() {
  return <div className="espera" aria-live="polite"><p className="margem">Abrindo a edição de hoje…</p></div>;
}

const NOMES: Record<Destino, string> = { hoje: 'hoje', edicoes: 'Edições anteriores', album: 'Álbum', 'seu-miolo': 'Seu miolo', casa: 'Painel da casa' };

function EmObra({ destino }: { destino: Destino }) {
  return (
    <section className="em-obra">
      <h1 className="titulo-1">{NOMES[destino]}</h1>
      <p>Esta parte ainda está em obra. Chega nas próximas etapas.</p>
    </section>
  );
}
