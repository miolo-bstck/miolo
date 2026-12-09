import { Icone } from './Kit';

export type Destino = 'hoje' | 'edicoes' | 'album' | 'seu-miolo' | 'casa';

const DESTINOS: { chave: Destino; nome: string; icone: string }[] = [
  { chave: 'hoje', nome: 'hoje', icone: 'inicio' },
  { chave: 'edicoes', nome: 'edições', icone: 'edicoes-anteriores' },
  { chave: 'album', nome: 'álbum', icone: 'salvo' },
  { chave: 'seu-miolo', nome: 'seu miolo', icone: 'perfil' },
];
// O quinto lugar, só na conta da casa (205). O kit não tem ícone de casa: por ora, o de menu.
const CASA = { chave: 'casa' as Destino, nome: 'casa', icone: 'menu' };

// Quatro destinos no rodapé (caderno 050): o ativo na marca, com rótulo em Caprasimo.
export function Navegacao({ atual, aoIr, comCasa = false }: { atual: Destino; aoIr: (d: Destino) => void; comCasa?: boolean }) {
  return (
    <nav className={`navegacao ${comCasa ? 'com-casa' : ''}`} aria-label="principal">
      {(comCasa ? [...DESTINOS, CASA] : DESTINOS).map((d) => (
        <button key={d.chave} className={`nav-item ${d.chave === atual ? 'ativo' : ''}`}
          aria-current={d.chave === atual ? 'page' : undefined} onClick={() => aoIr(d.chave)}>
          <Icone nome={d.icone} tamanho={24} />
          <span>{d.nome}</span>
        </button>
      ))}
    </nav>
  );
}
