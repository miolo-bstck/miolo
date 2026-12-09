import { useCallback, useEffect, useState } from 'react';
import { estreiaFeitaNoAparelho, levarEstreiaParaConta, marcarEstreiaFeita } from './edicao/carregar';
import { ComoTeChamar } from './conta/SeuMiolo';
import { Entrar } from './conta/Entrar';
import { useConta } from './conta/sessao';
import { Abertura } from './primeira-vez/Abertura';
import { Confirmar } from './primeira-vez/Confirmar';
import { Transicao, useTrocarDeTela } from './primeira-vez/Transicao';
import { emailGuardado, etapaAtual, guardarEtapa, terminarPrimeiraVez, type Etapa } from './primeira-vez/fluxo';
import { EstadoDeEspera, Revista, useTema, type Noite } from './revista/Revista';

export default function App() {
  const [diaDaProva] = useState(() => new URLSearchParams(window.location.search).get('prova'));
  const { tema, setTema, ehNoite } = useTema();
  const noite = { ehNoite, alternar: () => setTema(ehNoite ? 'dia' : 'noite') };
  void tema;
  // A prova é da casa: abre direto a edição, sem o fluxo de primeira vez.
  if (diaDaProva) return <Revista modo="prova" diaDaProva={diaDaProva} noite={noite} />;
  return <PrimeiraVez noite={noite} />;
}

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

