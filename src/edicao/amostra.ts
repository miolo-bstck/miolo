import type { Edicao } from './tipos';

// Edição de amostra: a tela inicial enquanto não há edição publicada (curadoria de 9 dez).
// Mostra os jogos que já têm módulo no app, com o conteúdo das páginas aprovadas
// (cadernos 101, 103, 104, 107, 108 e 109). Não é edição de verdade: não vai para o banco,
// não conta como feita na conta, e nenhuma edição de produção usa estes jogos por enquanto.
// Os ids começam com "amostra-": a sincronização só leva o que tem id do banco.
export const amostra: Edicao = {
  data: '2026-12-09',
  numero: null,
  tipo: 'comum',
  par: 'anil',
  capa: {
    molde: 'empilhado',
    manchete: 'O que você faria hoje se ninguém fosse saber?',
    destaque: 'ninguém',
    chamada: 'Uma edição de amostra, para conhecer os jogos da casa: uma palavra de cinco letras, um sudoku, um desenho escondido, contas cruzadas e uma mensagem cifrada. A pergunta de levar vai com você.',
    peca: 'ampulheta',
    itemDaManchete: 'amostra-pergunta',
  },
  itens: [
    {
      id: 'amostra-cinco', formato: 'palavra-de-cinco-letras', area: 'literatura', momento: 'pra_comecar', desde: 15, minutos: 4,
      titulo: 'Palavra de cinco letras', versaoMolde: 1, fontes: [],
      conteudo: { palavra: 'verão', significado: 'A estação mais quente do ano. Por aqui, ela começa no fim de dezembro.' },
    },
    {
      id: 'amostra-sudoku', formato: 'sudoku-da-casa', area: 'logica', momento: 'pra_jogar', desde: 15, minutos: 14,
      titulo: 'Sudoku da casa', versaoMolde: 1, fontes: [],
      abertura: 'Sábado é dia de sudoku clássico: só as três regras de sempre.',
      conteudo: {
        variante: 'classico',
        grade: [
          2, 0, 0, 3, 6, 0, 1, 9, 0,
          3, 0, 0, 0, 9, 0, 0, 0, 0,
          0, 8, 1, 0, 0, 0, 3, 0, 7,
          0, 0, 2, 8, 0, 0, 0, 0, 0,
          7, 0, 0, 9, 0, 6, 0, 0, 2,
          0, 0, 0, 0, 0, 1, 8, 0, 0,
          4, 0, 5, 0, 0, 0, 2, 8, 0,
          0, 0, 0, 0, 5, 0, 0, 0, 6,
          0, 3, 9, 0, 8, 2, 0, 0, 5,
        ],
        solucao: [
          2, 5, 4, 3, 6, 7, 1, 9, 8,
          3, 7, 6, 1, 9, 8, 5, 2, 4,
          9, 8, 1, 2, 4, 5, 3, 6, 7,
          5, 9, 2, 8, 7, 4, 6, 3, 1,
          7, 1, 8, 9, 3, 6, 4, 5, 2,
          6, 4, 3, 5, 2, 1, 8, 7, 9,
          4, 6, 5, 7, 1, 9, 2, 8, 3,
          8, 2, 7, 4, 5, 3, 9, 1, 6,
          1, 3, 9, 6, 8, 2, 7, 4, 5,
        ],
        fecho: 'O tataravô do sudoku é o quadrado latino, que Euler estudou no século XVIII. A grade de nove com quadrados de três apareceu em 1979, numa revista americana de passatempos, com o nome de Number Place.',
      },
    },
    {
      id: 'amostra-desenho', formato: 'desenho-escondido', area: 'logica', momento: 'pra_jogar', desde: 30, minutos: 12,
      titulo: 'Desenho escondido', versaoMolde: 1, fontes: [],
      abertura: 'Tem um desenho do miolo escondido aqui.',
      conteudo: {
        peca: 'xicara', nome: 'a xícara',
        linha: 'A xícara, peça da memória e percepção. O cheiro do café passado lembra a casa de alguém antes de a gente lembrar o endereço.',
        grade: [
          [0,0,0,1,0,0,0,1,0,0,0,1,0,0],
          [0,0,0,0,1,0,0,0,1,0,0,0,1,0],
          [0,0,0,1,0,0,0,1,0,0,0,1,0,0],
          [0,0,0,1,1,0,0,1,1,0,0,1,1,0],
          [0,0,0,0,0,0,0,0,0,0,0,0,0,0],
          [0,1,1,1,1,1,1,1,1,1,1,1,0,0],
          [0,1,1,1,1,1,1,1,1,1,1,1,1,0],
          [0,1,1,1,1,1,1,1,1,1,1,0,1,1],
          [0,1,1,1,1,1,1,1,1,1,1,0,1,1],
          [0,0,1,1,1,1,1,1,1,1,1,0,1,0],
          [0,0,1,1,1,1,1,1,1,1,1,1,0,0],
          [0,0,0,1,1,1,1,1,1,1,0,0,0,0],
          [0,0,0,0,0,0,0,0,0,0,0,0,0,0],
          [1,1,1,1,1,1,1,1,1,1,1,1,1,0],
        ],
      },
    },
    {
      id: 'amostra-contas', formato: 'contas-cruzadas', area: 'logica', momento: 'pra_jogar', desde: 45, minutos: 10,
      titulo: 'Contas cruzadas', versaoMolde: 1, fontes: [],
      abertura: 'Uma cruzadinha em que as respostas são somas.',
      conteudo: {
        solucao: [
          [0,0,0,0,0,0],
          [0,7,2,0,6,8],
          [0,9,8,5,2,1],
          [0,0,4,6,1,0],
          [0,7,6,8,5,2],
          [0,9,5,0,3,1],
        ],
        truque: { casas: 2, soma: 4, texto: 'Duas casas, soma 4: só pode ser 1 e 3. O 2 e 2 daria 4 também, mas não vale, porque no mesmo trecho nada se repete.' },
      },
    },
    {
      id: 'amostra-cifra', formato: 'mensagem-cifrada', area: 'logica', momento: 'pra_pensar', desde: 45, minutos: 10,
      titulo: 'Mensagem cifrada', versaoMolde: 1, fontes: [],
      conteudo: {
        frase: 'Ao vencedor, as batatas!', autor: 'Machado de Assis', obra: 'Quincas Borba', ano: 1891,
        tipo: 'deslocamento', cifrada: 'BP WFODFEPS, BT CBUBUBT!',
        historia: {
          titulo: 'A cifra de César',
          texto: 'Suetônio conta que Júlio César escrevia as cartas mais delicadas trocando cada letra pela que vinha três casas depois no alfabeto. Quem não sabia o truque lia uma algaravia; quem sabia, só andava três casas para trás. É a cifra de deslocamento, a de segunda-feira no miolo.',
        },
      },
    },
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
