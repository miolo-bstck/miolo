// As dez áreas, igual à tabela areas do banco (migração 2).
export interface Area { slug: string; nome: string; azulejo?: string; selo?: string }

export const AREAS: Record<string, Area> = {
  logica: { slug: 'logica', nome: 'Lógica e dedução', azulejo: 'degrau', selo: 'domino' },
  literatura: { slug: 'literatura', nome: 'Literatura e linguagem', azulejo: 'leque', selo: 'cordel' },
  mundo: { slug: 'mundo', nome: 'Conhecimento de mundo', azulejo: 'onda', selo: 'rosa-dos-ventos' },
  arte: { slug: 'arte', nome: 'Arte e cultura', azulejo: 'flor', selo: 'pincel' },
  criacao: { slug: 'criacao', nome: 'Criação', azulejo: 'centelha', selo: 'tesoura' },
  filosofia: { slug: 'filosofia', nome: 'Filosofia e reflexão', azulejo: 'meialua', selo: 'rede' },
  ciencia: { slug: 'ciencia', nome: 'Ciência e natureza', azulejo: 'semente', selo: 'lupa' },
  memoria: { slug: 'memoria', nome: 'Memória e percepção', azulejo: 'quadrinho', selo: 'monoculo' },
  politica: { slug: 'politica', nome: 'Política', azulejo: 'balanco', selo: 'coreto' },
  gente: { slug: 'gente', nome: 'Gente e conversa' },
  miolo: { slug: 'miolo', nome: 'O miolo', azulejo: 'confete' },   // a casa explicando a casa (026)
};
