import { useEffect } from 'react';
import type { ModuloDeAtividade, PropsDaAtividade } from '../contrato';
import { Icone } from '../../moldura/Kit';
import './politicas-da-casa.css';

// As políticas da casa · o card antigo do Como funciona, agora de política (058c, na moldura do 102).
// Só na estreia. Ler já basta para ficar feito.

interface Politica { icone: string; titulo: string; texto: string }
interface Conteudo { abertura?: string; politicas: Politica[]; fecho?: string }

function conferir(c: unknown): Conteudo | null {
  if (!c || typeof c !== 'object') return null;
  const o = c as Conteudo;
  if (!Array.isArray(o.politicas) || !o.politicas.length) return null;
  if (!o.politicas.every((p) => typeof p?.titulo === 'string' && typeof p?.texto === 'string')) return null;
  return o;
}

function Cartao({ conteudo, terminar }: PropsDaAtividade<Conteudo, undefined>) {
  useEffect(() => { terminar({ resumo: 'As políticas da casa' }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="pol">
      {conteudo.abertura && <p className="pol-sig">{conteudo.abertura}</p>}
      <ul className="pol-lista">
        {conteudo.politicas.map((p) => (
          <li key={p.titulo}>
            <span className="pol-icone" aria-hidden><Icone nome={p.icone} tamanho={22} /></span>
            <div><b>{p.titulo}</b><p>{p.texto}</p></div>
          </li>
        ))}
      </ul>
      {conteudo.fecho && <p className="pol-fecho">{conteudo.fecho}</p>}
    </div>
  );
}

const modulo: ModuloDeAtividade<Conteudo, undefined> = { formato: 'politicas-da-casa', versaoMolde: 1, conferir, Cartao };
export default modulo;
