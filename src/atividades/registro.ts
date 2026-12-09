import type { ModuloDeAtividade } from './contrato';

// Cada formato pronto no app aparece aqui, carregado só quando a edição pede.
// A chave é o slug da tabela formatos.
type Carregador = () => Promise<{ default: ModuloDeAtividade<any, any> }>;

export const ATIVIDADES: Record<string, Carregador> = {
  'pergunta-de-levar': () => import('./pergunta-de-levar'),
};
