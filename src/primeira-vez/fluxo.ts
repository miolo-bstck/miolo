// miolo. · a primeira vez (protótipo 058c, aprovado em 9 dez, 5h49).
//
// Primeiro o miolo, depois a conta: ninguém precisa de conta para fazer a estreia.
// Abertura → estreia → (folha, se guardar sem conta) → fim da estreia → conta → e-mail → nome
// → que horas a edição chega → edição de hoje com os menus. Quem não quer conta abre a edição
// de hoje como visitante. Quem já tem conta entra e vai direto para a edição de hoje.
//
// A etapa fica guardada no aparelho, para quem fecha o app no meio (ou abre o link do e-mail
// em outra aba) voltar ao mesmo ponto.

export type Etapa =
  | 'abertura'    // a parede de azulejos e os dois botões
  | 'estreia'     // a edição de estreia, nº 0, sem menus
  | 'conta'       // criar a conta ou entrar
  | 'confirmar'   // conta criada, falta abrir o link do e-mail
  | 'nome'        // como a gente te chama?
  | 'combinado'   // que horas a edição chega?
  | 'visita'      // a edição de hoje sem conta, com a faixa de baixo
  | 'revista';    // a edição de hoje com os menus

// De onde a pessoa chegou na conta: muda o título, o bilhete e para onde ela vai depois.
export type Origem = 'abertura' | 'folha' | 'fecho' | 'visita';

const CHAVE = 'miolo:primeira-vez';
const CHAVE_ORIGEM = 'miolo:primeira-vez:origem';
const CHAVE_EMAIL = 'miolo:primeira-vez:email';
const CHAVE_GUARDADO = 'miolo:guardado-pendente';

const GUARDAVEIS = ['abertura', 'estreia', 'conta', 'confirmar', 'combinado', 'visita'] as const;
type Guardavel = typeof GUARDAVEIS[number];

export function lerEtapaGuardada(): Guardavel | null {
  const e = localStorage.getItem(CHAVE);
  if (e === 'entrar') return 'conta';   // a etapa "entrar" de antes do 058c
  return (GUARDAVEIS as readonly string[]).includes(e ?? '') ? (e as Guardavel) : null;
}

export function guardarEtapa(e: Guardavel, extra: { origem?: Origem; email?: string } = {}) {
  localStorage.setItem(CHAVE, e);
  if (extra.origem) localStorage.setItem(CHAVE_ORIGEM, extra.origem);
  if (extra.email) localStorage.setItem(CHAVE_EMAIL, extra.email);
}

export function origemGuardada(): Origem {
  const o = localStorage.getItem(CHAVE_ORIGEM);
  if (o === 'abertura' || o === 'folha' || o === 'fecho' || o === 'visita') return o;
  return localStorage.getItem(CHAVE) === 'entrar' ? 'abertura' : 'fecho';
}

export const emailGuardado = () => localStorage.getItem(CHAVE_EMAIL) ?? '';

export function terminarPrimeiraVez() {
  [CHAVE, CHAVE_ORIGEM, CHAVE_EMAIL].forEach((k) => localStorage.removeItem(k));
}

// Quem cria a conta pela folha volta à estreia, no cartão da memória, e a cortina para em "guardado.".
export const guardadoPendente = () => !!localStorage.getItem(CHAVE_GUARDADO);
export const marcarGuardadoPendente = () => localStorage.setItem(CHAVE_GUARDADO, '1');
export const limparGuardadoPendente = () => localStorage.removeItem(CHAVE_GUARDADO);

// Para onde vai quem acabou de ter conta.
export function depoisDaConta(origem: Origem): 'estreia' | 'combinado' | 'revista' {
  if (origem === 'folha') return 'estreia';
  if (origem === 'abertura') return 'revista';
  return 'combinado';
}

// Qual tela abre agora. Com conta, quem decide é o nome no banco e o que ficou guardado;
// sem conta, o que ficou guardado no aparelho.
export function etapaAtual(o: {
  comConta: boolean;
  nomeLido: boolean;
  nome: string;
  estreiaFeita: boolean;
  jaTeveConta: boolean;
}): Etapa | null {
  const guardada = lerEtapaGuardada();
  if (o.comConta) {
    if (!o.nomeLido) return null;          // ainda lendo o nome
    if (!o.nome) return 'nome';
    if (guardada === 'conta' || guardada === 'confirmar') return depoisDaConta(origemGuardada());
    if (guardada === 'estreia' || guardada === 'combinado') return guardada;
    return 'revista';
  }
  if (guardada === 'combinado') return 'conta';   // saiu da conta no meio do combinado
  if (guardada) return guardada;
  // Quem já teve conta neste aparelho volta para entrar; quem fez a estreia volta para a conta.
  if (o.jaTeveConta || o.estreiaFeita) return 'conta';
  return 'abertura';
}
