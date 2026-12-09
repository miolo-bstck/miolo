import type { ModuloDeAtividade, PropsDaAtividade } from '../contrato';
import { FatiaDeTempo } from '../../moldura/EscolhaTempo';
import { Icone } from '../../moldura/Kit';
import './como-funciona.css';

// Como funciona · só na edição de estreia (caderno 026, prancha 03, cartão 4, "pra saber").
// Ensina que amanhã é diferente: tempo, xodó, sexta e sábado.

type Marca = 'tempo' | 'xodo' | 'sexta' | 'sabado';
interface Bloco { marca: Marca; titulo: string; texto: string }
interface Conteudo { blocos: Bloco[]; fecho?: string }
interface Estado { lido: boolean }

function conferir(c: unknown): Conteudo | null {
  if (!c || typeof c !== 'object') return null;
  const o = c as Conteudo;
  if (!Array.isArray(o.blocos) || !o.blocos.length) return null;
  if (!o.blocos.every((b) => typeof b?.titulo === 'string' && typeof b?.texto === 'string')) return null;
  return o;
}

function MarcaDoBloco({ marca }: { marca: Marca }) {
  if (marca === 'tempo') return <FatiaDeTempo minutos={30} />;
  if (marca === 'xodo') return <Icone nome="salvo" tamanho={22} />;
  if (marca === 'sexta') return <span className="cf-dia">6ª</span>;
  return <span className="cf-dia">sáb</span>;
}

function Cartao({ conteudo, estado, guardarEstado, terminar }: PropsDaAtividade<Conteudo, Estado>) {
  return (
    <div className="cf">
      <dl className="cf-blocos">
        {conteudo.blocos.map((b) => (
          <div key={b.titulo} className="cf-bloco">
            <dt><span className="cf-marca" aria-hidden><MarcaDoBloco marca={b.marca} /></span><span className="titulo-cartao">{b.titulo}</span></dt>
            <dd>{b.texto}</dd>
          </div>
        ))}
      </dl>
      {estado?.lido
        ? <p className="margem cf-fecho">{conteudo.fecho ?? 'Combinado.'}</p>
        : <button className="botao" onClick={() => { guardarEstado({ lido: true }); terminar({ resumo: 'Como funciona' }); }}>entendi</button>}
    </div>
  );
}

const modulo: ModuloDeAtividade<Conteudo, Estado> = { formato: 'como-funciona', versaoMolde: 1, conferir, Cartao };
export default modulo;
