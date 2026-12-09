import type { ModuloDeAtividade } from './contrato';

// Cada formato pronto no app aparece aqui, carregado só quando a edição pede.
// A chave é o slug da tabela formatos.
type Carregador = () => Promise<{ default: ModuloDeAtividade<any, any> }>;

export const ATIVIDADES: Record<string, Carregador> = {
  'pergunta-de-levar': () => import('./pergunta-de-levar'),
  'quatro-de-quatro': () => import('./quatro-de-quatro'),
  'palavra-do-dia': () => import('./palavra-do-dia'),
  // A primeira vez do 058c.
  'politicas-da-casa': () => import('./politicas-da-casa'),
  'experimento-mental': () => import('./experimento-mental'),
  'quem-foi-que': () => import('./quem-foi-que'),
  'memoria-de-cheiro': () => import('./memoria-de-cheiro'),
  // Estreias guardadas no aparelho antes do 058c ainda chamam por estes.
  'como-funciona-o-miolo': () => import('./como-funciona'),
  // Os cinco jogos automáticos (etapa 4). Por enquanto só aparecem na edição de amostra.
  'palavra-de-cinco-letras': () => import('./palavra-de-cinco-letras'),
  'sudoku-da-casa': () => import('./sudoku-da-casa'),
  'desenho-escondido': () => import('./desenho-escondido'),
  'contas-cruzadas': () => import('./contas-cruzadas'),
  'mensagem-cifrada': () => import('./mensagem-cifrada'),
  // A estreia guardada no aparelho antes da migração 8 ainda chama pelo slug antigo.
  // O "Como funciona" de Política (053) vai ganhar módulo próprio quando for desenhado.
  'como-funciona': () => import('./como-funciona'),
};
