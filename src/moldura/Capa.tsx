import { MOMENTOS, type Edicao } from '../edicao/tipos';
import { dataPorExtenso } from '../edicao/hoje';
import { AREAS } from '../edicao/areas';
import { Assinatura, FaixaDeAzulejo, PecaDeCapa } from './Kit';

// A capa emoldurada (018, prancha 03) no molde empilhado (020), com peça do kit (023)
// e um movimento só, na palavra em destaque (023, prancha 03: "maré").
// Faixas de azulejo antes da data e depois do resumo fecham a moldura; o painel fica sem
// azulejo em volta e a peça entra do tamanho da letra, depois da manchete (curadoria de 9 dez, 2h05).
export function Capa({ edicao, nome }: { edicao: Edicao; nome?: string }) {
  const { capa } = edicao;
  if (capa.molde === 'palavra-gigante') return <CapaDaEstreia edicao={edicao} nome={nome} />;
  const chamada = edicao.itens.find((i) => i.id === capa.itemDaManchete);
  const area = chamada ? AREAS[chamada.area] : undefined;
  const azulejo = area?.azulejo ?? 'confete';

  return (
    <header className="capa">
      <FaixaDeAzulejo nome={azulejo} altura={24} className="capa-faixa" />
      <p className="rotulo capa-data">
        {dataPorExtenso(edicao.data, false)}<span className="capa-numero"> · {edicao.numero && edicao.numero > 0 ? `nº ${edicao.numero}` : 'amostra'}</span>
      </p>

      <div className="capa-painel">
          <div className="capa-painel-topo">
            <Assinatura altura={52} recheio="sol" />
            {area && <span className="rotulo capa-area">{area.nome}</span>}
          </div>
          <h1 className="display capa-manchete">
            <Manchete texto={capa.manchete} destaque={capa.destaque} />
            {capa.peca && <>{' '}<PecaDeCapa nome={capa.peca} tamanho="auto" className="capa-peca" /></>}
          </h1>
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

// A capa da estreia (026, prancha 03, E1): a palavra "miolo" gigante com o verbete,
// uma frase de boas-vindas e o sumário numerado. As duas faixas de azulejo seguem a regra da capa.
function CapaDaEstreia({ edicao, nome }: { edicao: Edicao; nome?: string }) {
  const { capa } = edicao;
  const palavra = capa.palavra ?? 'miolo';
  const itens = MOMENTOS.flatMap((m) => edicao.itens.filter((i) => i.momento === m.chave));
  return (
    <header className="capa">
      <FaixaDeAzulejo nome="confete" altura={24} className="capa-faixa" />
      <div className="capa-painel capa-estreia">
        <p className="rotulo capa-estreia-rotulo">
          <span>{capa.rotulo ?? 'edição de estreia'}</span>
          {/* A estreia não tem número (curadoria de 9 dez, 3h08). */}
          {edicao.numero ? <span className="capa-estreia-numero">nº {edicao.numero}</span> : null}
        </p>
        <h1 className="capa-estreia-palavra" aria-label={palavra}>
          {Array.from(palavra).map((l, n) => (
            <span key={n} aria-hidden className="mare" style={{ animationDelay: `${(n * 0.15).toFixed(2)}s` }}>{l}</span>
          ))}
        </h1>
        {capa.verbete && (
          <p className="capa-estreia-verbete">
            <b>{capa.verbete.silabas}</b> <i>{capa.verbete.classe}</i> {capa.verbete.definicao}
          </p>
        )}
      </div>
      {capa.saudacao && <p className="capa-resumo">{nome ? `Bom dia, ${nome}.` : 'Bom dia.'} {capa.saudacao}</p>}
      <nav className="capa-sumario" aria-label="nesta edição">
        <p className="rotulo capa-sumario-titulo">nesta edição</p>
        <ol>
          {itens.map((i, n) => (
            <li key={i.id}><span className="capa-sumario-n">{n + 1}</span><span className="capa-sumario-t">{i.titulo}</span><span className="corpo-pequeno">{i.minutos} min</span></li>
          ))}
        </ol>
      </nav>
      <FaixaDeAzulejo nome="confete" altura={24} className="capa-faixa" />
    </header>
  );
}

// O fecho da edição (026, rolagem 3): a última palavra e um barrado de azulejo.
export function FechoDaEdicao({ edicao }: { edicao: Edicao }) {
  const f = edicao.capa.fecho;
  if (!f) return null;
  return (
    <footer className="fecho-edicao">
      <p className="titulo-2">{f.titulo}</p>
      <p className="margem">{f.texto}</p>
      <FaixaDeAzulejo nome="confete" altura={32} className="capa-faixa" />
    </footer>
  );
}
