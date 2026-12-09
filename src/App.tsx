import { useCallback, useEffect, useState } from 'react';
import { carregarEdicao, carregarEstreia, carregarProva, estreiaFeitaNoAparelho, levarEstreiaParaConta, marcarEstreiaFeita, type Origem } from './edicao/carregar';
import { estaFeito } from './moldura/estado';
import { FaixaDaProva } from './edicao/Prova';
import { MOMENTOS, type Edicao, type Versao } from './edicao/tipos';
import { Capa, FechoDaEdicao } from './moldura/Capa';
import { EscolhaTempo } from './moldura/EscolhaTempo';
import { Cartao } from './moldura/Cartao';
import { Navegacao, type Destino } from './moldura/Navegacao';
import { Icone } from './moldura/Kit';
import { ComoTeChamar, SeuMiolo } from './conta/SeuMiolo';
import { Entrar } from './conta/Entrar';
import { FolhaDeGuardar } from './conta/FolhaDeGuardar';
import { useConta } from './conta/sessao';
import { Abertura } from './primeira-vez/Abertura';
import { Confirmar } from './primeira-vez/Confirmar';
import { Transicao, useTrocarDeTela } from './primeira-vez/Transicao';
import { emailGuardado, etapaAtual, guardarEtapa, terminarPrimeiraVez, type Etapa } from './primeira-vez/fluxo';

type Tema = 'sistema' | 'dia' | 'noite';

export default function App() {
  const [diaDaProva] = useState(() => new URLSearchParams(window.location.search).get('prova'));
  const { tema, setTema, ehNoite } = useTema();
  const noite = { ehNoite, alternar: () => setTema(ehNoite ? 'dia' : 'noite') };
  void tema;
  // A prova é da casa: abre direto a edição, sem o fluxo de primeira vez.
  if (diaDaProva) return <Revista modo="prova" diaDaProva={diaDaProva} noite={noite} />;
  return <PrimeiraVez noite={noite} />;
}

interface Noite { ehNoite: boolean; alternar: () => void }

// O fluxo de primeira vez (caderno 026; pedido da Julia em 9 dez). Os menus só aparecem na revista.
function PrimeiraVez({ noite }: { noite: Noite }) {
  const { sessao, carregando, nome, nomeLido } = useConta();
  const [, setMexeu] = useState(0);
  const etapa = carregando ? null : etapaAtual({
    comConta: !!sessao, nomeLido, nome,
    estreiaFeita: estreiaFeitaNoAparelho(),
    jaTeveConta: !!localStorage.getItem('miolo:ja-teve-conta'),
  });

  const ir = useCallback((e: Etapa, email?: string) => {
    if (e === 'abertura' || e === 'entrar' || e === 'estreia' || e === 'conta' || e === 'confirmar') guardarEtapa(e, email);
    setMexeu((n) => n + 1);
  }, []);

  // Chegou na revista com conta: a primeira vez acabou, e a conta passa a lembrar a estreia.
  const pessoa = sessao?.user.id;
  useEffect(() => {
    if (etapa === 'revista' && pessoa) { terminarPrimeiraVez(); levarEstreiaParaConta(pessoa); }
  }, [etapa, pessoa]);

  if (!etapa) return <EstadoDeEspera />;
  return (
    <Transicao chave={etapa}>
      <Tela etapa={etapa} ir={ir} noite={noite} />
    </Transicao>
  );
}

function Tela({ etapa, ir, noite }: { etapa: Etapa; ir: (e: Etapa, email?: string) => void; noite: Noite }) {
  const trocar = useTrocarDeTela();
  const { sessao, mudarNome } = useConta();
  const irCom = (e: Etapa, email?: string) => trocar(() => ir(e, email));
  const pedirConfirmacao = (email: string) => irCom('confirmar', email);

  if (etapa === 'revista') return <Revista modo="dia" noite={noite} />;
  if (etapa === 'estreia') {
    return (
      <Revista modo="estreia" noite={noite}
        aoFimDaEstreia={() => trocar(() => { marcarEstreiaFeita(); ir('conta'); })}
        aoSemEstreia={() => ir('conta')}
        aoPedirConta={() => irCom('conta')} />
    );
  }
  return (
    <div className="app">
      <main className="pagina pagina-primeira-vez">
        {etapa === 'abertura' && <Abertura aoComecar={() => irCom('estreia')} aoEntrar={() => irCom('entrar')} />}
        {etapa === 'entrar' && (
          <Entrar key="entrar" modoInicial="entrar" emailInicial={emailGuardado()}
            aoVoltar={() => irCom('abertura')} aoPedirConfirmacao={pedirConfirmacao} />
        )}
        {etapa === 'conta' && (
          <>
            <Entrar key="conta" modoInicial="criar" rotulo="estreia feita" titulo="Agora, a sua conta."
              aoPedirConfirmacao={pedirConfirmacao} />
            <p className="margem conta-nota">A conta guarda o que você faz e leva o seu miolo para qualquer aparelho.</p>
          </>
        )}
        {etapa === 'confirmar' && (
          <Confirmar email={emailGuardado()} aoEntrar={() => irCom('entrar')} aoTrocarEmail={() => irCom('conta')} />
        )}
        {etapa === 'nome' && sessao && (
          <ComoTeChamar pessoa={sessao.user.id} aoTerminar={(n) => trocar(() => mudarNome(n))} />
        )}
      </main>
    </div>
  );
}

type ModoRevista = 'dia' | 'estreia' | 'prova';

function Revista({ modo, diaDaProva, noite, aoFimDaEstreia, aoSemEstreia, aoPedirConta }: {
  modo: ModoRevista; diaDaProva?: string; noite: Noite;
  aoFimDaEstreia?: () => void; aoSemEstreia?: () => void; aoPedirConta?: () => void;
}) {
  const [edicao, setEdicao] = useState<Edicao | null>(null);
  const [origem, setOrigem] = useState<Origem>('amostra');
  const [tempo, setTempo] = useState<Versao>(() => (Number(localStorage.getItem('miolo:tempo')) || 30) as Versao);
  const [destinoEscolhido, setDestino] = useState<Destino>('hoje');
  // Quem volta do e-mail de "esqueci a senha" cai direto na senha nova.
  const { recuperandoSenha, nome } = useConta();
  const destino: Destino = recuperandoSenha ? 'seu-miolo' : destinoEscolhido;
  const [erroDaProva, setErroDaProva] = useState<string | null>(null);
  const [pendentes, setPendentes] = useState<string[]>([]);

  useEffect(() => {
    let vivo = true;
    const pronto = (e: Edicao, o: Origem) => { if (vivo) { setEdicao(e); setOrigem(o); } };
    (async () => {
      if (modo === 'prova' && diaDaProva) {
        const r = await carregarProva(diaDaProva);
        if (r.edicao) { pronto(r.edicao, 'prova'); setPendentes(r.pendentes ?? []); return; }
        setErroDaProva(r.erro ?? null);
      }
      if (modo === 'estreia') {
        const estreia = await carregarEstreia();
        if (estreia) { pronto(estreia, 'estreia'); return; }
        aoSemEstreia?.();
        return;
      }
      const { edicao, origem } = await carregarEdicao();
      pronto(edicao, origem);
    })();
    return () => { vivo = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modo, diaDaProva]);

  // Os cartões avisam quando ficam feitos; a estreia só segue com todos feitos.
  const [, setFeitos] = useState(0);
  useEffect(() => {
    const contar = () => setFeitos((n) => n + 1);
    window.addEventListener('miolo:feito', contar);
    return () => window.removeEventListener('miolo:feito', contar);
  }, []);

  useEffect(() => { localStorage.setItem('miolo:tempo', String(tempo)); }, [tempo]);

  // O par do dia vem com a edição: o app troca --escura e --clara, e tudo acompanha.
  useEffect(() => { if (edicao) document.documentElement.dataset.par = edicao.par; }, [edicao]);

  if (!edicao) return <EstadoDeEspera />;

  // Numeração na ordem do sumário: por momento, depois pela ordem da edição.
  // A estreia tem os seus dez minutos fixos (026): sem escolha de tempo.
  const ehEstreia = origem === 'estreia' || !!edicao.estreia || edicao.capa.molde === 'palavra-gigante';
  const itens = MOMENTOS.flatMap((m) => edicao.itens.filter((i) => (ehEstreia || i.desde <= tempo) && i.momento === m.chave));
  const numeroDe = new Map(itens.map((i, n) => [i.id, n + 1]));
  const comMenus = modo !== 'estreia';

  return (
    <div className={`app ${comMenus ? '' : 'sem-menus'}`}>
      <main className="pagina">
        {destino === 'hoje' && (
          <>
            {origem === 'prova' && <FaixaDaProva edicao={edicao} pendentes={pendentes} aoConferir={(id) => setPendentes((p) => p.filter((x) => x !== id))} />}
            {erroDaProva && <p className="corpo-pequeno faixa-prova" role="alert">{erroDaProva}</p>}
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
            {origem === 'estreia' && (
              <div className="fim-da-estreia">
                {(() => {
                  const faltam = edicao.itens.filter((i) => !estaFeito(edicao.data, i.id));
                  if (!faltam.length) return <button className="botao" onClick={aoFimDaEstreia}>abrir a edição de hoje</button>;
                  return (
                    <p className="margem">
                      Para abrir a edição de hoje, falta {faltam.length === 1 ? 'o cartão' : 'os cartões'}{' '}
                      {faltam.map((i) => i.titulo).join(', ').replace(/, ([^,]*)$/, ' e $1')}.
                    </p>
                  );
                })()}
              </div>
            )}
            {origem === 'amostra' && (
              <p className="margem aviso-amostra">Edição de amostra: o banco ainda não publicou a primeira edição de verdade.</p>
            )}
          </>
        )}
        {destino === 'seu-miolo' && <SeuMiolo />}
        {destino !== 'hoje' && destino !== 'seu-miolo' && <EmObra destino={destino} />}
        <footer className="rodape-pagina">
          <button className="botao discreto" onClick={noite.alternar}>
            <Icone nome="modo-noite" tamanho={18} /> {noite.ehNoite ? 'ver de dia' : 'ver à noite'}
          </button>
        </footer>
      </main>
      {comMenus && <Navegacao atual={destino} aoIr={(d) => { setDestino(d); window.scrollTo(0, 0); }} />}
      <FolhaDeGuardar aoCriar={() => {
        if (aoPedirConta) { aoPedirConta(); return; }
        setDestino('seu-miolo'); window.scrollTo(0, 0);
      }} />
    </div>
  );
}

// Noite: automática pelo sistema, ou escolhida (caderno 050). Troca data-tema.
function useTema() {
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

function EstadoDeEspera() {
  return <div className="espera" aria-live="polite"><p className="margem">Abrindo a edição de hoje…</p></div>;
}

const NOMES: Record<Destino, string> = { hoje: 'hoje', edicoes: 'Edições anteriores', album: 'Álbum', 'seu-miolo': 'Seu miolo' };

function EmObra({ destino }: { destino: Destino }) {
  return (
    <section className="em-obra">
      <h1 className="titulo-1">{NOMES[destino]}</h1>
      <p>Esta parte ainda está em obra. Chega nas próximas etapas.</p>
    </section>
  );
}
