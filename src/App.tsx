import { useCallback, useEffect, useState } from 'react';
import { banco } from './dados/supabase';
import { estreiaFeitaNoAparelho, levarEstreiaParaConta, marcarEstreiaFeita } from './edicao/carregar';
import { ComoTeChamar } from './conta/SeuMiolo';
import { Entrar } from './conta/Entrar';
import { useConta } from './conta/sessao';
import { Abertura } from './primeira-vez/Abertura';
import { Combinado } from './primeira-vez/Combinado';
import { Confirmar } from './primeira-vez/Confirmar';
import { Estreia } from './primeira-vez/Estreia';
import { Transicao, useTrocarDeTela } from './primeira-vez/Transicao';
import {
  depoisDaConta, emailGuardado, etapaAtual, guardarEtapa, lerEtapaGuardada, marcarGuardadoPendente, origemGuardada,
  terminarPrimeiraVez, type Etapa, type Origem,
} from './primeira-vez/fluxo';
import { EstadoDeEspera, Revista, useTema, type Noite } from './revista/Revista';

export default function App() {
  const [diaDaProva] = useState(() => new URLSearchParams(window.location.search).get('prova'));
  const { tema, setTema, ehNoite } = useTema();
  const noite = { ehNoite, alternar: () => setTema(ehNoite ? 'dia' : 'noite') };
  void tema;
  // A prova é da casa: abre direto a edição, sem o fluxo de primeira vez.
  if (diaDaProva) return <Revista modo="prova" diaDaProva={diaDaProva} noite={noite} />;
  return <Transicao><PrimeiraVez noite={noite} /></Transicao>;
}

const BILHETE = 'miolo:bilhete';
const ABA = 'miolo:primeira-vez:aba-entrar';   // voltou do "já confirmei" sem a conta aberta: entra com a senha

// A primeira vez do 058c. Os menus só aparecem na edição de hoje, para quem tem conta.
function PrimeiraVez({ noite }: { noite: Noite }) {
  const { sessao, carregando, nome, nomeLido, mudarNome } = useConta();
  const trocar = useTrocarDeTela();
  const [, setMexeu] = useState(0);
  // Enquanto entra, a tela fica onde está; com a conta aberta, a cortina leva para a próxima.
  const [segura, setSegura] = useState<Etapa | null>(null);
  const jaTeveConta = !!localStorage.getItem('miolo:ja-teve-conta');
  const calculada = carregando ? null : etapaAtual({ comConta: !!sessao, nomeLido, nome, estreiaFeita: estreiaFeitaNoAparelho(), jaTeveConta });
  const etapa = segura ?? calculada;
  const guardada = lerEtapaGuardada();
  const origem: Origem = !guardada && jaTeveConta ? 'abertura' : origemGuardada();
  const pessoa = sessao?.user.id;

  const ir = useCallback((e: Etapa, extra: { origem?: Origem; email?: string; guardado?: boolean } = {}) => {
    trocar(() => {
      if (e === 'revista') terminarPrimeiraVez();
      else if (e !== 'nome') guardarEtapa(e, extra);
      setMexeu((n) => n + 1);
    }, { guardado: extra.guardado });
  }, [trocar]);

  // Acabou de ter conta (pelo e-mail, por Google ou Apple, ou entrando): segue para onde a origem manda.
  // Quem veio da folha volta à estreia, no cartão da memória, com "guardado.".
  useEffect(() => {
    if (!pessoa || !nomeLido || !nome) return;
    if (guardada === 'conta' || guardada === 'confirmar') {
      const destino = depoisDaConta(origemGuardada());
      if (destino === 'estreia') marcarGuardadoPendente();
      if (destino === 'revista') terminarPrimeiraVez(); else guardarEtapa(destino);
      localStorage.removeItem(BILHETE);
    }
  }, [pessoa, nomeLido, nome, guardada]);

  // A edição de hoje com conta: a primeira vez acabou, e a conta passa a lembrar a estreia.
  useEffect(() => {
    if (etapa === 'revista' && pessoa) { terminarPrimeiraVez(); levarEstreiaParaConta(pessoa); }
  }, [etapa, pessoa]);

  // A estreia e a conta são sempre Anil e Manga; a edição de hoje usa o par do dia (Revista troca).
  useEffect(() => {
    if (etapa && etapa !== 'revista' && etapa !== 'visita') document.documentElement.dataset.par = 'anil';
  }, [etapa]);

  if (!etapa) return <EstadoDeEspera />;

  const abrirConta = (de: Origem, bilhete?: string) => {
    if (bilhete) localStorage.setItem(BILHETE, bilhete); else if (de !== 'folha') localStorage.removeItem(BILHETE);
    ir('conta', { origem: de });
  };
  const fimDaEstreia = () => {
    marcarEstreiaFeita();
    if (sessao) ir('combinado'); else abrirConta('fecho');
  };

  if (etapa === 'revista') return <Revista modo="dia" noite={noite} />;
  if (etapa === 'visita') return <Revista modo="dia" noite={noite} visita aoCriarConta={() => abrirConta('visita')} />;
  if (etapa === 'estreia') {
    return (
      <Estreia
        aoFim={fimDaEstreia}
        aoCriarConta={(b) => abrirConta('folha', b)}
        aoEntrarCom={async (provider, b) => {
          if (b) localStorage.setItem(BILHETE, b);
          guardarEtapa('conta', { origem: 'folha' });
          await banco.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.origin } });
        }}
        aoSemEstreia={() => abrirConta('fecho')}
        noite={noite} />
    );
  }

  return (
    <div className="app sem-menus">
      <main className="pagina-pv">
        {etapa === 'abertura' && <Abertura aoComecar={() => ir('estreia')} aoEntrar={() => abrirConta('abertura')} />}
        {etapa === 'conta' && (
          <Entrar key={origem} deOnde={origem} emailInicial={emailGuardado()}
            bilhete={origem === 'folha' ? localStorage.getItem(BILHETE) ?? undefined : undefined}
            aoVoltar={() => {
              if (origem === 'abertura') ir('abertura');
              else if (origem === 'visita') ir('visita');
              else ir('estreia');
            }}
            aoSoOlhar={origem === 'fecho' ? () => ir('visita') : undefined}
            aoAntesDeSair={() => guardarEtapa('conta', { origem })}
            abaInicial={localStorage.getItem(ABA) ? 'entrar' : undefined}
            aoComecarAEntrar={() => { localStorage.removeItem(ABA); setSegura('conta'); }}
            aoEntrou={() => trocar(() => setSegura(null))}
            aoFalhou={() => setSegura(null)}
            aoPedirConfirmacao={(email) => ir('confirmar', { email })} />
        )}
        {etapa === 'confirmar' && (
          <Confirmar email={emailGuardado()}
            aoJaConfirmei={async () => {
              // Confirmou neste aparelho: a sessão já veio e a tela segue sozinha. Em outro: entra com a senha.
              const { data } = await banco.auth.getSession();
              if (data.session) { setMexeu((n) => n + 1); return; }
              localStorage.setItem(ABA, '1');
              ir('conta', { origem });
            }}
            aoTrocarEmail={() => ir('conta', { origem })} />
        )}
        {etapa === 'nome' && sessao && (
          <ComoTeChamar pessoa={sessao.user.id} aoTerminar={(n) => trocar(() => mudarNome(n))} />
        )}
        {etapa === 'combinado' && sessao && <Combinado pessoa={sessao.user.id} aoCombinar={() => ir('revista')} />}
      </main>
    </div>
  );
}
