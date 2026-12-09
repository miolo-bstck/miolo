import type { ModuloDeAtividade } from './contrato';

// Cada formato pronto no app aparece aqui, carregado só quando a edição pede.
// A chave é o slug da tabela formatos.
type Carregador = () => Promise<{ default: ModuloDeAtividade<any, any> }>;

export const ATIVIDADES: Record<string, Carregador> = {
  'pergunta-de-levar': () => import('./pergunta-de-levar'),
  'quatro-de-quatro': () => import('./quatro-de-quatro'),
  'palavra-do-dia': () => import('./palavra-do-dia'),
  'como-funciona-o-miolo': () => import('./como-funciona'),
  // A estreia guardada no aparelho antes da migração 8 ainda chama pelo slug antigo.
  // O "Como funciona" de Política (053) vai ganhar módulo próprio quando for desenhado.
  'como-funciona': () => import('./como-funciona'),
};
