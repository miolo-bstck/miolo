import { useEffect } from 'react';
import { Icone } from '../../moldura/Kit';
import type { ModuloDeAtividade, PropsDaAtividade } from '../contrato';
import type { SeloCerteza } from '../../edicao/tipos';
import './palavra-do-dia.css';

// Palavra do dia · caderno 102, aprovado em 5 dez 2026, 22h35.
// Decidido: balanço de letra toda vez que o cartão abre (sem repetir); selo de certeza
// em "de onde vem" (tem fonte, hipótese, disputada, lenda); gesto final "guardar no álbum".

interface Prima { palavra: string; raiz?: string; nota?: string }
interface Conteudo {
  palavra: string;
  silabas?: string;
  classe?: string;
  registro?: string;
  significado: string;
  origem?: { texto: string; selo: SeloCerteza };
  trecho?: { texto: string; autor: string; obra?: string };
  frase?: { texto: string; legenda?: string };
  primas?: Prima[];
  notaDasPrimas?: string;   // uma linha embaixo das primas ("Primas de longe: ...")
}
interface Estado { guardada: boolean }

const SELOS: Record<SeloCerteza, string> = { tem_fonte: 'tem fonte', hipotese: 'hipótese', disputada: 'disputada', lenda: 'lenda' };

function conferir(c: unknown): Conteudo | null {
  if (!c || typeof c !== 'object') return null;
  const o = c as Conteudo;
  if (typeof o.palavra !== 'string' || !o.palavra.trim() || typeof o.significado !== 'string') return null;
  if (o.origem && !(o.origem.selo in SELOS)) return null;
  return o;
}

// Realça a raiz comum na clara, como no fecho do 102.
function ComRaiz({ palavra, raiz }: Prima) {
  const i = raiz ? palavra.indexOf(raiz) : -1;
  if (!raiz || i < 0) return <>{palavra}</>;
  return <>{palavra.slice(0, i)}<span className="pdd-raiz">{raiz}</span>{palavra.slice(i + raiz.length)}</>;
}

function Cartao({ item, conteudo, estado, terminar, pessoa, album, voltar }: PropsDaAtividade<Conteudo, Estado>) {
  // estado.guardada: como era guardado antes do álbum ir para o banco (9 dez).
  const guardada = album.noAlbum || !!estado?.guardada;

  // Ler já basta para o cartão ficar feito (curadoria de 9 dez, 4h39): guardar é escolha, não tarefa.
  useEffect(() => { terminar({ resumo: conteudo.palavra }); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function guardar() {
    album.guardar();
    if (!pessoa.comConta) pessoa.pedirConta();
  }

  return (
    <div className="pdd">
      <p className="pdd-palavra" aria-label={conteudo.palavra}>
        {Array.from(conteudo.palavra).map((l, n) => (
          <span key={n} aria-hidden className="pdd-letra" style={{ animationDelay: `${(n * 0.08).toFixed(2)}s` }}>{l}</span>
        ))}
      </p>
      {(conteudo.silabas || conteudo.classe || conteudo.registro) && (
        <p className="pdd-ficha corpo-pequeno">
          {[conteudo.silabas, conteudo.classe, conteudo.registro].filter(Boolean).join(' · ')}
        </p>
      )}
      <p className="pdd-significado">{conteudo.significado}</p>

      {conteudo.origem && (
        <div className="pdd-origem">
          <span className={`pdd-cert selo-${conteudo.origem.selo}`}><i aria-hidden />{SELOS[conteudo.origem.selo]}</span>
          <p><b>de onde vem.</b> {conteudo.origem.texto}</p>
        </div>
      )}

      {conteudo.trecho && (
        <blockquote className="pdd-trecho">
          <p>{conteudo.trecho.texto}</p>
          <footer className="corpo-pequeno">{conteudo.trecho.autor}{conteudo.trecho.obra && <>, <cite>{conteudo.trecho.obra}</cite></>}</footer>
        </blockquote>
      )}
      {conteudo.frase && (
        <figure className="pdd-frase">
          <blockquote>{conteudo.frase.texto}</blockquote>
          {conteudo.frase.legenda && <figcaption className="margem">{conteudo.frase.legenda}</figcaption>}
        </figure>
      )}

      {conteudo.primas && conteudo.primas.length > 0 && (
        <div className="pdd-primas">
          <span className="rotulo pdd-rotulo">primas</span>
          <ul>
            {conteudo.primas.map((p) => (
              <li key={p.palavra}><b><ComRaiz {...p} /></b>{p.nota && <span className="corpo-pequeno"> · {p.nota}</span>}</li>
            ))}
          </ul>
          {conteudo.notaDasPrimas && <p className="margem pdd-nota-primas">{conteudo.notaDasPrimas}</p>}
        </div>
      )}

      {item.praIrAlem && <div className="pdd-alem"><span className="rotulo">pra ir além</span><p>{item.praIrAlem}</p></div>}

      {item.fontes.length > 0 && (
        <p className="pdd-fontes corpo-pequeno">
          fonte: {item.fontes.map((f, n) => <span key={f.url}>{n > 0 && ' · '}<a href={f.url} target="_blank" rel="noreferrer">{f.titulo ?? f.url}</a></span>)}
        </p>
      )}

      {guardada && pessoa.comConta && <p className="margem pdd-guardada" aria-live="polite">Guardada no seu álbum.</p>}
      {guardada && !pessoa.comConta && (
        <p className="margem pdd-guardada" aria-live="polite">
          Guardada neste aparelho. Com a conta, ela vai para o seu álbum.{' '}
          <button className="botao discreto" onClick={() => pessoa.pedirConta()}>criar a conta</button>
        </p>
      )}
      {(!guardada || voltar) && (
        <div className={`pdd-acoes ${voltar ? 'com-voltar' : ''}`}>
          {voltar}
          {!guardada && <button className="pdd-guarda" onClick={guardar}><Icone nome="salvar" tamanho={18} />guardar no álbum</button>}
        </div>
      )}
    </div>
  );
}

const modulo: ModuloDeAtividade<Conteudo, Estado> = { formato: 'palavra-do-dia', versaoMolde: 1, conferir, Cartao, poeVoltar: true };
export default modulo;
