import type { Edicao } from '../edicao/tipos';
import { dataPorExtenso } from '../edicao/hoje';
import { AREAS } from '../edicao/areas';
import { Assinatura, Azulejado, FaixaDeAzulejo, PecaDeCapa } from './Kit';

// A capa emoldurada (018, prancha 03) no molde empilhado (020), com peça do kit (023)
// e um movimento só, na palavra em destaque (023, prancha 03: "maré").
// Faixas de azulejo antes da data e depois do resumo fecham a moldura (curadoria de 9 dez).
export function Capa({ edicao }: { edicao: Edicao }) {
  const { capa } = edicao;
  const chamada = edicao.itens.find((i) => i.id === capa.itemDaManchete);
  const area = chamada ? AREAS[chamada.area] : undefined;
  const azulejo = area?.azulejo ?? 'confete';

  return (
    <header className="capa">
      <FaixaDeAzulejo nome={azulejo} altura={24} className="capa-faixa" />
      <p className="rotulo capa-data">
        {dataPorExtenso(edicao.data, false)}<span className="capa-numero"> · {edicao.numero > 0 ? `nº ${edicao.numero}` : 'amostra'}</span>
      </p>

      <div className="capa-moldura">
        <Azulejado nome={azulejo} modulo={22} />
        <div className="capa-painel">
          <div className="capa-painel-topo">
            <Assinatura altura={52} recheio="sol" />
            {area && <span className="rotulo capa-area">{area.nome}</span>}
          </div>
          <h1 className="display capa-manchete">
            <Manchete texto={capa.manchete} destaque={capa.destaque} />
          </h1>
          {capa.peca && <PecaDeCapa nome={capa.peca} tamanho="auto" className="capa-peca" />}
        </div>
      </div>

      {capa.chamada && <p className="capa-resumo">{capa.chamada}</p>}
      <FaixaDeAzulejo nome={azulejo} altura={24} className="capa-faixa" />
    </header>
  );
}

// A palavra em destaque vai na clara e ondula letra por letra, como maré.
function Manchete({ texto, destaque }: { texto: string; destaque?: string }) {
  const i = destaque ? texto.indexOf(destaque) : -1;
  if (!destaque || i < 0) return <>{texto}</>;
  const letras = Array.from(destaque);
  return (
    <>
      {texto.slice(0, i)}
      <span className="capa-destaque" aria-label={destaque}>
        {letras.map((l, n) => (
          <span key={n} aria-hidden className="mare" style={{ animationDelay: `${(n * 0.12).toFixed(2)}s` }}>{l}</span>
        ))}
      </span>
      {texto.slice(i + destaque.length)}
    </>
  );
}
