// miolo. · o fluxo de primeira vez (caderno 026; pedido da Julia em 9 dez).
//
// Sem conta, o app abre na abertura 1B, com "já tenho conta · entrar".
// Quem não tem conta faz a estreia, cria a conta e só então vê o app com os menus.
// Quem tem conta entra e vai direto para o app.
//
// A etapa sem conta fica guardada no aparelho, para quem fecha o app no meio
// (ou abre o link do e-mail em outra aba) voltar ao mesmo ponto.

export type Etapa =
  | 'abertura'    // 1B: o azulejo se monta, "começar" ou "já tenho conta"
  | 'entrar'      // quem já tem conta
  | 'estreia'     // a edição de estreia, sem menus
  | 'conta'       // estreia feita: criar a conta
  | 'confirmar'   // conta criada, falta abrir o link do e-mail
  | 'nome'        // A6: como a gente te chama?
  | 'revista';    // o app de todo dia, com os menus

const CHAVE = 'miolo:primeira-vez';
const CHAVE_EMAIL = 'miolo:primeira-vez:email';

type EtapaSemConta = 'abertura' | 'entrar' | 'estreia' | 'conta' | 'confirmar';

export function lerEtapaGuardada(): EtapaSemConta | null {
  const e = localStorage.getItem(CHAVE);
  return e === 'abertura' || e === 'entrar' || e === 'estreia' || e === 'conta' || e === 'confirmar' ? e : null;
}

export function guardarEtapa(e: EtapaSemConta, email?: string) {
  localStorage.setItem(CHAVE, e);
  if (email) localStorage.setItem(CHAVE_EMAIL, email);
}

export const emailGuardado = () => localStorage.getItem(CHAVE_EMAIL) ?? '';

export function terminarPrimeiraVez() {
  localStorage.removeItem(CHAVE);
  localStorage.removeItem(CHAVE_EMAIL);
}

// Qual tela abre agora. Com conta, a decisão é do banco (tem nome ou não);
// sem conta, do que ficou guardado no aparelho.
export function etapaAtual(o: {
  comConta: boolean;
  nomeLido: boolean;
  nome: string;
  estreiaFeita: boolean;
  jaTeveConta: boolean;
}): Etapa | null {
  if (o.comConta) {
    if (!o.nomeLido) return null;          // ainda lendo o nome
    return o.nome ? 'revista' : 'nome';
  }
  const guardada = lerEtapaGuardada();
  if (guardada) return guardada;
  // Quem saiu da conta neste aparelho volta para o entrar; quem fez a estreia sem
  // terminar a conta volta para a conta; o resto começa pela abertura.
  if (o.jaTeveConta) return 'entrar';
  if (o.estreiaFeita) return 'conta';
  return 'abertura';
}
