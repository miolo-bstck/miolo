import type { ComponentType, ReactNode } from 'react';
import type { ItemDaEdicao } from '../edicao/tipos';

// O combinado entre a moldura e cada atividade (caderno 200, "As telas").
// Toda atividade nova entra assim: um módulo que cumpre este contrato,
// registrado em registro.ts, e uma linha na tabela formatos. Nada mais muda.

export interface ParaRecapitular {
  resumo: string;            // uma linha para o Recapitulando de sábado
  minutos?: number;          // só para o Recapitulando, nunca vira placar
  dicas?: number;
}

export interface PropsDaAtividade<C, E> {
  item: ItemDaEdicao;
  data: string;              // o dia da edição (AAAA-MM-DD): alguns jogos dizem o dia da semana
  conteudo: C;
  estado: E | undefined;     // onde a pessoa parou (fica no aparelho; com conta, também no banco)
  guardarEstado: (estado: E) => void;
  terminar: (recap?: ParaRecapitular) => void;
  // Quem está do outro lado. Sem conta, o que a pessoa guarda fica no aparelho
  // e a atividade pode chamar pedirConta() para abrir a folha "guardar no seu álbum?" (026, A4).
  pessoa: { comConta: boolean; pedirConta: (nota?: string) => void };
  // Guardar no álbum é escolha da pessoa, nunca condição para o cartão ficar feito.
  // A moldura guarda no aparelho e, com conta, no banco (tabela guardados). A nota é opcional
  // (a resposta da Pergunta de levar, por exemplo). noAlbum diz se já foi guardado.
  album: { guardar: (nota?: string) => void; noAlbum: boolean };
  // O botão de voltar que a moldura manda quando a atividade abre em tela cheia (a estreia).
  // O módulo que tem uma fileira de ações no fim (guardar, por exemplo) o põe à esquerda dela
  // e declara poeVoltar; nos outros, a moldura põe o botão sozinho no fim.
  voltar?: ReactNode;
}

export interface ModuloDeAtividade<C = unknown, E = unknown> {
  formato: string;
  versaoMolde: number;
  // Confere o conteúdo que veio do banco. Devolve null se não serve:
  // aí a moldura mostra um aviso gentil no lugar do cartão, sem quebrar a edição.
  conferir: (conteudo: unknown) => C | null;
  Cartao: ComponentType<PropsDaAtividade<C, E>>;
  poeVoltar?: boolean;
}
