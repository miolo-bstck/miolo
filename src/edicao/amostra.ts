import type { Edicao } from './tipos';

// Edição de amostra: aparece enquanto o banco ainda não tem edição publicada.
// Só a Pergunta de levar tem conteúdo, e é o texto aprovado no caderno 103.
// As outras entram vazias, para a moldura mostrar o sumário completo; o cartão
// delas avisa que a atividade ainda está sendo montada no app.
export const amostra: Edicao = {
  data: '2026-12-09',
  numero: 0,
  tipo: 'comum',
  par: 'anil',
  capa: {
    molde: 'empilhado',
    manchete: 'O que você faria hoje se ninguém fosse saber?',
    destaque: 'ninguém',
    chamada: 'A pergunta de levar de hoje vai com você. No caminho, um jogo de quatro grupos, uma palavra de cinco letras e um sudoku da casa.',
    peca: 'ampulheta',
    itemDaManchete: 'amostra-pergunta',
  },
  itens: [
    { id: 'amostra-quatro', formato: 'quatro-de-quatro', area: 'logica', momento: 'pra_comecar', desde: 15, minutos: 6, titulo: 'Quatro de quatro', conteudo: null, versaoMolde: 1, fontes: [] },
    { id: 'amostra-cinco', formato: 'palavra-de-cinco-letras', area: 'literatura', momento: 'pra_comecar', desde: 15, minutos: 4, titulo: 'Palavra de cinco letras', conteudo: null, versaoMolde: 1, fontes: [] },
    { id: 'amostra-sudoku', formato: 'sudoku-da-casa', area: 'logica', momento: 'pra_jogar', desde: 30, minutos: 14, titulo: 'Sudoku da casa', conteudo: null, versaoMolde: 1, fontes: [] },
    { id: 'amostra-desenho', formato: 'desenho-escondido', area: 'logica', momento: 'pra_jogar', desde: 45, minutos: 12, titulo: 'Desenho escondido', conteudo: null, versaoMolde: 1, fontes: [] },
    { id: 'amostra-contas', formato: 'contas-cruzadas', area: 'logica', momento: 'pra_jogar', desde: 60, minutos: 10, titulo: 'Contas cruzadas', conteudo: null, versaoMolde: 1, fontes: [] },
    { id: 'amostra-cifra', formato: 'mensagem-cifrada', area: 'logica', momento: 'pra_pensar', desde: 60, minutos: 10, titulo: 'Mensagem cifrada', conteudo: null, versaoMolde: 1, fontes: [] },
    {
      id: 'amostra-pergunta', formato: 'pergunta-de-levar', area: 'filosofia', momento: 'pra_levar', desde: 15, minutos: 2,
      titulo: 'Pergunta de levar', versaoMolde: 1, fontes: [],
      conteudo: {
        entrega: 'pensar',
        rotulo: 'pra pensar no caminho',
        pergunta: 'O que você faria hoje se ninguém fosse saber?',
        perguntaDaNoite: 'E aí, fez?',
      },
    },
  ],
};
