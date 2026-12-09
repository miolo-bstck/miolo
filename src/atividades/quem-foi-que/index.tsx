import type { ReactNode } from 'react';
import type { ModuloDeAtividade, PropsDaAtividade } from '../contrato';
import '../experimento-mental/experimento-mental.css';

// Quem foi que…? · tela nova do 058c, na moldura do Experimento mental (139).
// A pessoa escolhe um suspeito (um toque, sem volta), lê o veredito e então vem a explicação:
// como foi, com o esquema, e o que ainda não se sabe.

interface Suspeito { nome: string; veredito: string; certo?: boolean }
interface Conteudo {
  caso: string;
  abertura: string;
  pergunta: string;
  instrucao?: string;
  suspeitos: Suspeito[];
  esquema?: 'pao';
  comoFoi: string;
  naoSeSabe?: string;
}
interface Estado { escolha?: number }

function conferir(c: unknown): Conteudo | null {
  if (!c || typeof c !== 'object') return null;
  const o = c as Conteudo;
  if (typeof o.caso !== 'string' || typeof o.pergunta !== 'string' || typeof o.comoFoi !== 'string') return null;
  if (!Array.isArray(o.suspeitos) || o.suspeitos.length < 2 || !o.suspeitos.some((s) => s?.certo)) return null;
  if (!o.suspeitos.every((s) => typeof s?.nome === 'string' && typeof s?.veredito === 'string')) return null;
  return o;
}

// Nome científico vai em itálico, como no protótipo.
const ESPECIES = /(Saccharomyces cerevisiae)/;
function comItalico(t: string): ReactNode[] {
  return t.split(ESPECIES).map((p, i) => (i % 2 ? <i key={i}>{p}</i> : p));
}

function Cartao({ item, conteudo, estado, guardarEstado, terminar }: PropsDaAtividade<Conteudo, Estado>) {
  const escolha = estado?.escolha;
  const dado = escolha !== undefined;
  const escolher = (i: number) => {
    if (dado) return;
    guardarEstado({ escolha: i });
    terminar({ resumo: `${conteudo.caso} ${conteudo.suspeitos[i].certo ? 'Acertou de primeira.' : 'Descobriu na explicação.'}` });
  };

  return (
    <div className="exm qfq">
      <h4 className="exm-caso">{conteudo.caso}</h4>
      <p className="exm-abertura">{conteudo.abertura}</p>
      <div className="exm-perg">
        <p className="exm-pq">{conteudo.pergunta}</p>
        {conteudo.instrucao && <p className="exm-pq-s">{conteudo.instrucao}</p>}
        <div className="exm-ops">
          {conteudo.suspeitos.map((s, i) => (
            <button key={s.nome} className={`exm-op ${dado ? 'dado sem-barra' : ''} ${dado && s.certo ? 'certo' : ''} ${escolha === i ? 'voce' : ''}`}
              disabled={dado} onClick={() => escolher(i)}>
              <span className="ol">{s.nome}</span>
            </button>
          ))}
        </div>
        {dado && <p className="exm-veredito" role="status">{conteudo.suspeitos[escolha].veredito}</p>}
      </div>

      {dado && (
        <section className="exm-fecho">
          <span className="exm-pk">como foi</span>
          {conteudo.esquema === 'pao' && <EsquemaDoPao />}
          <p className="exm-tx">{comItalico(conteudo.comoFoi)}</p>
          {conteudo.naoSeSabe && (
            <>
              <span className="exm-pk">o que ainda não se sabe</span>
              <p className="exm-tx">{conteudo.naoSeSabe}</p>
            </>
          )}
          {item.praIrAlem && <div className="exm-alem"><span>pra ir além</span><p>{item.praIrAlem}</p></div>}
        </section>
      )}
    </div>
  );
}

// O esquema do 058c: três quadros, da levedura ao furo.
function EsquemaDoPao() {
  return (
    <svg className="exm-esq qfq-esq" viewBox="0 0 330 110" role="img" aria-label="esquema: a levedura solta gás, o gás vira bolha, o forno firma a bolha">
      <rect className="q" x="4" y="8" width="98" height="74" rx="12" />
      <circle className="ch" cx="40" cy="44" r="13" /><circle className="ch" cx="60" cy="38" r="9" />
      <circle className="bo" cx="80" cy="30" r="3" strokeWidth="2" /><circle className="bo" cx="86" cy="44" r="4" strokeWidth="2" />
      <text x="53" y="100" textAnchor="middle">a levedura come</text>
      <rect className="q" x="116" y="8" width="98" height="74" rx="12" />
      <circle className="bo" cx="140" cy="36" r="10" strokeWidth="2.5" /><circle className="bo" cx="168" cy="52" r="14" strokeWidth="2.5" />
      <circle className="bo" cx="192" cy="30" r="8" strokeWidth="2.5" />
      <text x="165" y="100" textAnchor="middle">o glúten prende o gás</text>
      <rect className="q" x="228" y="8" width="98" height="74" rx="12" />
      <path className="ch" d="M240 70 Q277 6 314 70 Z" />
      <circle className="fu" cx="262" cy="56" r="6" /><circle className="fu" cx="284" cy="46" r="8" /><circle className="fu" cx="298" cy="60" r="4" />
      <text x="277" y="100" textAnchor="middle">o forno firma os furos</text>
    </svg>
  );
}

const modulo: ModuloDeAtividade<Conteudo, Estado> = { formato: 'quem-foi-que', versaoMolde: 1, conferir, Cartao };
export default modulo;
