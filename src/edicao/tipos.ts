// O formato da edição publicada: é este objeto que fica em edicoes.conteudo,
// que o app baixa uma vez por dia e guarda no aparelho.
// Mudou este arquivo? Mude junto a função que congela a edição no banco.

export type Par = 'anil' | 'jabuticaba' | 'mata' | 'urucum' | 'igarape';
export type Versao = 15 | 30 | 45 | 60;
export const VERSOES: Versao[] = [15, 30, 45, 60];
export type Momento = 'pra_comecar' | 'pra_jogar' | 'pra_pensar' | 'pra_levar' | 'pra_saber';
export type TipoEdicao = 'comum' | 'sexta' | 'sabado' | 'domingo';

export const MOMENTOS: { chave: Momento; nome: string }[] = [
  { chave: 'pra_comecar', nome: 'pra começar' },
  { chave: 'pra_jogar', nome: 'pra jogar' },
  { chave: 'pra_pensar', nome: 'pra pensar' },
  { chave: 'pra_levar', nome: 'pra levar' },
  { chave: 'pra_saber', nome: 'pra saber' },   // só na estreia (026)
];

export type SeloCerteza = 'tem_fonte' | 'hipotese' | 'disputada' | 'lenda';

export interface Fonte {
  url: string;
  titulo?: string;
  tipo: 'oficial' | 'cientifica' | 'acervo' | 'referencia';
  selo: SeloCerteza;
  consultadoEm: string; // AAAA-MM-DD
}

export interface ItemDaEdicao {
  id: string;
  formato: string;        // slug do formato, igual ao da tabela formatos
  area: string;           // slug da área
  momento: Momento;
  desde: Versao;          // a partir de qual versão o item aparece
  minutos: number;
  titulo?: string;
  abertura?: string;
  miolo?: string;
  fecho?: string;
  praIrAlem?: string;
  conteudo: unknown;      // o próprio do formato, conferido pelo molde do módulo
  versaoMolde: number;
  fontes: Fonte[];
}

export interface Capa {
  molde: 'empilhado' | 'palavra-gigante' | 'titulo-na-faixa' | 'em-arco' | 'estreia';
  manchete: string;
  destaque?: string;      // a palavra da manchete que vai na clara e ganha o movimento
  chamada?: string;       // o resumo da edição, logo abaixo da capa
  peca?: string;          // peça do kit, da área da manchete (caderno 023)
  itemDaManchete?: string;
  // Só no molde palavra-gigante (a estreia do 026): a palavra em letras grandes e o verbete.
  // Na estreia do 058c (molde estreia): rótulo, palavra, a carta (saudacao) e o fecho.
  rotulo?: string;        // "edição de estreia"
  palavra?: string;       // "miolo"
  verbete?: { silabas: string; classe: string; definicao: string };
  saudacao?: string;      // o texto depois de "Bom dia, <nome>."
  fecho?: { titulo: string; texto: string };   // "fim da estreia."
}

export interface Edicao {
  data: string;           // AAAA-MM-DD, horário de Brasília
  numero: number | null;  // a estreia não tem número: não entra na série
  estreia?: boolean;      // a edição à parte de quem chega (026), sempre a mesma
  tipo: TipoEdicao;
  par: Par;
  capa: Capa;
  itens: ItemDaEdicao[];
}

export const NOMES_DOS_PARES: Record<Par, string> = {
  anil: 'Anil e Manga',
  jabuticaba: 'Jabuticaba e Goiaba',
  mata: 'Mata e Caju',
  urucum: 'Urucum e Água-marinha',
  igarape: 'Igarapé e Cana',
};
