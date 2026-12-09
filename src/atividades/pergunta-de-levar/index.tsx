import { useState } from 'react';
import type { ModuloDeAtividade, PropsDaAtividade } from '../contrato';
import './pergunta-de-levar.css';

// Pergunta de levar · caderno 103, aprovado em 5 dez 2026, 22h46.
// Decidido: sem notificação extra; botão opcional "quero responder agora" desde a manhã;
// bilhete fixo; "hoje não" deixa a página em branco no diário.

interface Conteudo {
  entrega: 'pensar' | 'fazer-a-alguem' | 'contar';
  rotulo: string;            // "pra pensar no caminho", "pra fazer a alguém"...
  pergunta: string;
  perguntaDaNoite: string;   // "E aí, fez?", "O que você ouviu?", "Quantas foram?"
}

type Fase = 'manha' | 'levando' | 'noite' | 'guardada' | 'hoje-nao';
interface Estado { fase: Fase; resposta?: string; contagem?: number }

const HORA_DA_NOITE = 18; // proposta da etapa 1: às 18h o bilhete vira caderno sozinho

function conferir(c: unknown): Conteudo | null {
  if (!c || typeof c !== 'object') return null;
  const o = c as Record<string, unknown>;
  const entregas = ['pensar', 'fazer-a-alguem', 'contar'];
  if (typeof o.pergunta !== 'string' || !o.pergunta.trim()) return null;
  if (typeof o.entrega !== 'string' || !entregas.includes(o.entrega)) return null;
  return {
    entrega: o.entrega as Conteudo['entrega'],
    rotulo: typeof o.rotulo === 'string' ? o.rotulo : 'pra pensar no caminho',
    pergunta: o.pergunta,
    perguntaDaNoite: typeof o.perguntaDaNoite === 'string' ? o.perguntaDaNoite : 'E aí?',
  };
}

const contarPalavras = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);

function Cartao({ conteudo, estado, guardarEstado, terminar, pessoa, album }: PropsDaAtividade<Conteudo, Estado>) {
  const [ehNoite] = useState(() => new Date().getHours() >= HORA_DA_NOITE);
  const faseSalva = estado?.fase ?? 'manha';
  const fase: Fase = (faseSalva === 'manha' || faseSalva === 'levando') && ehNoite ? 'noite' : faseSalva;
  const [resposta, setResposta] = useState(estado?.resposta ?? '');
  const [contagem, setContagem] = useState(estado?.contagem ?? 0);

  const ir = (f: Fase, extra: Partial<Estado> = {}) => guardarEstado({ fase: f, resposta, contagem, ...extra });

  return (
    <div className="pdl">
      <div className={`pdl-bilhete ${fase === 'levando' ? 'levando' : ''}`}>
        <span className="rotulo pdl-rotulo">{conteudo.rotulo}</span>
        <p className="pdl-pergunta">{conteudo.pergunta}</p>
      </div>

      {fase === 'manha' && (
        <div className="pdl-acoes">
          <button className="botao" onClick={() => { ir('levando'); terminar({ resumo: conteudo.pergunta }); }}>levar comigo</button>
          <button className="botao discreto" onClick={() => ir('noite')}>quero responder agora</button>
        </div>
      )}

      {fase === 'levando' && (
        <div className="pdl-acoes" aria-live="polite">
          <p className="corpo-pequeno">Levando. Volte à noite para anotar. Se esquecer, ela espera até amanhã, sem cobrança.</p>
          <button className="botao discreto" onClick={() => ir('noite')}>quero responder agora</button>
        </div>
      )}

      {fase === 'noite' && (
        <div className="pdl-caderno">
          <label className="titulo-cartao pdl-noite" htmlFor="pdl-resposta">{conteudo.perguntaDaNoite}</label>
          {conteudo.entrega === 'contar' && (
            <div className="pdl-contador" role="group" aria-label="contador">
              <button className="botao secundario" aria-label="menos um" onClick={() => setContagem(Math.max(0, contagem - 1))}>−</button>
              <span className="display" aria-live="polite">{contagem}</span>
              <button className="botao secundario" aria-label="mais um" onClick={() => setContagem(contagem + 1)}>+</button>
            </div>
          )}
          <textarea id="pdl-resposta" className="campo" rows={4} value={resposta}
            onChange={(e) => setResposta(e.target.value)} />
          <div className="pdl-linha corpo-pequeno">
            <span>{contarPalavras(resposta)} {contarPalavras(resposta) === 1 ? 'palavra' : 'palavras'}</span>
            <span>só você vê</span>
          </div>
          <div className="pdl-acoes">
            <button className="botao" onClick={() => { ir('guardada', { resposta, contagem }); album.guardar(conteudo.entrega === 'contar' ? `${contagem} · ${resposta}`.trim() : resposta); terminar({ resumo: conteudo.pergunta }); if (!pessoa.comConta) pessoa.pedirConta(); }}>
              guardar no diário
            </button>
            <button className="botao discreto" onClick={() => { ir('hoje-nao', { resposta: '' }); terminar({ resumo: conteudo.pergunta }); }}>
              hoje não
            </button>
          </div>
        </div>
      )}

      {fase === 'guardada' && pessoa.comConta && <p className="margem" aria-live="polite">Guardada no seu diário de perguntas.</p>}
      {fase === 'guardada' && !pessoa.comConta && (
        <p className="margem" aria-live="polite">
          Guardada neste aparelho. Com a conta, ela vai para o seu diário de perguntas.{' '}
          <button className="botao discreto" onClick={() => pessoa.pedirConta()}>criar a conta</button>
        </p>
      )}
      {fase === 'hoje-nao' && <p className="margem" aria-live="polite">Página em branco no diário. Amanhã tem outra.</p>}
    </div>
  );
}

const modulo: ModuloDeAtividade<Conteudo, Estado> = {
  formato: 'pergunta-de-levar',
  versaoMolde: 1,
  conferir,
  Cartao,
};
export default modulo;
