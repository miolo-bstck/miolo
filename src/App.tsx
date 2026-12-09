import { useEffect, useState } from 'react';
import { carregarEdicao, carregarEstreia, carregarProva, estreiaFeitaNaConta, estreiaFeitaNoAparelho, levarEstreiaParaConta, marcarEstreiaFeita, type Origem } from './edicao/carregar';
import { estaFeito } from './moldura/estado';
import { FaixaDaProva } from './edicao/Prova';
import { MOMENTOS, type Edicao, type Versao } from './edicao/tipos';
import { Capa, FechoDaEdicao } from './moldura/Capa';
import { EscolhaTempo } from './moldura/EscolhaTempo';
import { Cartao } from './moldura/Cartao';
import { Navegacao, type Destino } from './moldura/Navegacao';
import { Icone } from './moldura/Kit';
import { SeuMiolo } from './conta/SeuMiolo';
import { FolhaDeGuardar } from './conta/FolhaDeGuardar';
import { useConta } from './conta/sessao';

type Tema = 'sistema' | 'dia' | 'noite';

export default function App() {
  const [edicao, setEdicao] = useState<Edicao | null>(null);
  const [origem, setOrigem] = useState<Origem>('amostra');
  const [tempo, setTempo] = useState<Versao>(() => (Number(localStorage.getItem('miolo:tempo')) || 30) as Versao);
  const [tema, setTema] = useState<Tema>(() => (localStorage.getItem('miolo:tema') as Tema) || 'sistema');
  const [destinoEscolhido, setDestino] = useState<Destino>('hoje');
  // Quem volta do e-mail de "esqueci a senha" cai direto na senha nova.
  const { recuperandoSenha, nome, sessao } = useConta();
  const destino: Destino = recuperandoSenha ? 'seu-miolo' : destinoEscolhido;
  const [ehNoite, setEhNoite] = useState(false);

  const [diaDaProva] = useState(() => new URLSearchParams(window.location.search).get('prova'));
  const [erroDaProva, setErroDaProva] = useState<string | null>(null);
  const [pendentes, setPendentes] = useState<string[]>([]);
  useEffect(() => {
    if (diaDaProva) {
      carregarProva(diaDaProva).then(({ edicao, pendentes, erro }) => {
        if (edicao) { setEdicao(edicao); setOrigem('prova'); setPendentes(pendentes ?? []); return; }
        setErroDaProva(erro ?? null);
        carregarEdicao().then(({ edicao, origem }) => { setEdicao(edicao); setOrigem(origem); });
      });
      return;
    }
    // Quem ainda não fez a estreia recebe a estreia, em qualquer dia (curadoria de 9 dez, 3h08).
    (async () => {
      if (!estreiaFeitaNoAparelho() && !(await estreiaFeitaNaConta())) {
        const estreia = await carregarEstreia();
        if (estreia) { setEdicao(estreia); setOrigem('estreia'); return; }
      }
      const { edicao, origem } = await carregarEdicao();
      setEdicao(edicao); setOrigem(origem);
    })();
  }, [diaDaProva]);

  const pessoa = sessao?.user.id;
  useEffect(() => { if (pessoa) levarEstreiaParaConta(pessoa); }, [pessoa]);

  // Os cartões avisam quando ficam feitos; a estreia só abre a edição do dia com os quatro feitos.
  const [, setFeitos] = useState(0);
  useEffect(() => {
    const contar = () => setFeitos((n) => n + 1);
    window.addEventListener('miolo:feito', contar);
    return () => window.removeEventListener('miolo:feito', contar);
  }, []);

  async function abrirEdicaoDoDia() {
    await marcarEstreiaFeita();
    setEdicao(null);
    const { edicao, origem } = await carregarEdicao();
    setEdicao(edicao); setOrigem(origem);
    window.scrollTo(0, 0);
  }
  useEffect(() => { localStorage.setItem('miolo:tempo', String(tempo)); }, [tempo]);

  // Noite: automática pelo sistema, ou escolhida (caderno 050). Troca data-tema.
  useEffect(() => {
    localStorage.setItem('miolo:tema', tema);
    const noite = window.matchMedia('(prefers-color-scheme: dark)');
    const aplicar = () => {
      const ehNoite = tema === 'noite' || (tema === 'sistema' && noite.matches);
      document.documentElement.dataset.tema = ehNoite ? 'noite' : 'dia';
      setEhNoite(ehNoite);
    };
    aplicar();
    noite.addEventListener('change', aplicar);
    return () => noite.removeEventListener('change', aplicar);
  }, [tema]);

  // O par do dia vem com a edição: o app troca --escura e --clara, e tudo acompanha.
  useEffect(() => { if (edicao) document.documentElement.dataset.par = edicao.par; }, [edicao]);

  if (!edicao) return <EstadoDeEspera />;

  // Numeração na ordem do sumário: por momento, depois pela ordem da edição.
  // A estreia tem os seus dez minutos fixos (026): sem escolha de tempo.
  const ehEstreia = edicao.capa.molde === 'palavra-gigante';
  const itens = MOMENTOS.flatMap((m) => edicao.itens.filter((i) => (ehEstreia || i.desde <= tempo) && i.momento === m.chave));
  const numeroDe = new Map(itens.map((i, n) => [i.id, n + 1]));

  return (
    <div className="app">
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
                {edicao.itens.every((i) => estaFeito(edicao.data, i.id))
                  ? <button className="botao" onClick={abrirEdicaoDoDia}>abrir a edição de hoje</button>
                  : <p className="margem">Termine os cartões da estreia para abrir a edição de hoje.</p>}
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
          <button className="botao discreto" onClick={() => setTema(ehNoite ? 'dia' : 'noite')}>
            <Icone nome="modo-noite" tamanho={18} /> {ehNoite ? 'ver de dia' : 'ver à noite'}
          </button>
        </footer>
      </main>
      <Navegacao atual={destino} aoIr={setDestino} />
      <FolhaDeGuardar aoCriar={() => { setDestino('seu-miolo'); window.scrollTo(0, 0); }} />
    </div>
  );
}

function EstadoDeEspera() {
  return <div className="espera" aria-live="polite"><p className="margem">Abrindo a edição de hoje…</p></div>;
}

const NOMES: Record<Destino, string> = { hoje: 'hoje', edicoes: 'Edições anteriores', album: 'Álbum', 'seu-miolo': 'Seu miolo' };

function EmObra({ destino }: { destino: Destino }) {
  return (
    <section className="em-obra">
      <h1 className="titulo-1">{NOMES[destino]}</h1>
      <p>Esta parte chega na etapa 3, quando o miolo ganhar conta e memória.</p>
    </section>
  );
}
