import { Icone } from './Kit';

export type Destino = 'hoje' | 'edicoes' | 'album' | 'seu-miolo';

const DESTINOS: { chave: Destino; nome: string; icone: string }[] = [
  { chave: 'hoje', nome: 'hoje', icone: 'inicio' },
  { chave: 'edicoes', nome: 'edições', icone: 'edicoes-anteriores' },
  { chave: 'album', nome: 'álbum', icone: 'salvo' },
  { chave: 'seu-miolo', nome: 'seu miolo', icone: 'perfil' },
];

// Quatro destinos no rodapé (caderno 050): o ativo na marca, com rótulo em Caprasimo.
export function Navegacao({ atual, aoIr }: { atual: Destino; aoIr: (d: Destino) => void }) {
  return (
    <nav className="navegacao" aria-label="principal">
      {DESTINOS.map((d) => (
        <button key={d.chave} className={`nav-item ${d.chave === atual ? 'ativo' : ''}`}
          aria-current={d.chave === atual ? 'page' : undefined} onClick={() => aoIr(d.chave)}>
          <Icone nome={d.icone} tamanho={24} />
          <span>{d.nome}</span>
        </button>
      ))}
    </nav>
  );
}
