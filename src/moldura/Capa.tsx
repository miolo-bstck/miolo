import type { Edicao } from '../edicao/tipos';
import { dataPorExtenso } from '../edicao/hoje';
import { AREAS } from '../edicao/areas';
import { Assinatura, FaixaDeAzulejo } from './Kit';

// Dia comum: a capa é a manchete; a peça vem da área da atividade chamada (caderno 020).
// Etapa 1: só o molde "empilhado". Os outros moldes entram com o motor.
export function Capa({ edicao }: { edicao: Edicao }) {
  const chamada = edicao.itens.find((i) => i.id === edicao.capa.itemDaManchete);
  const area = chamada ? AREAS[chamada.area] : undefined;
  return (
    <header className="capa">
      <div className="capa-topo">
        <Assinatura altura={34} />
        <span className="rotulo">{edicao.numero > 0 ? `edição ${edicao.numero}` : 'edição de amostra'}</span>
      </div>
      <FaixaDeAzulejo nome={area?.azulejo ?? 'confete'} altura={28} />
      <div className="capa-miolo">
        <p className="rotulo capa-data">{dataPorExtenso(edicao.data)}</p>
        <h1 className="titulo-1 capa-manchete">{edicao.capa.manchete}</h1>
        {edicao.capa.chamada && <p className="margem">{edicao.capa.chamada}</p>}
      </div>
    </header>
  );
}
