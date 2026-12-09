import { useState } from 'react';
import type { ModuloDeAtividade, PropsDaAtividade } from '../contrato';
import '../pergunta-de-levar/pergunta-de-levar.css';
import './memoria-de-cheiro.css';

// Memória de cheiro · na moldura do 103 (058c): o bilhete, um pedido curto, escrever e "guardar no álbum".
// Sem conta, guardar abre a folha "Guardar no seu álbum?"; o texto já fica no aparelho.
// Só fica feito ao guardar.

interface Conteudo { rotulo: string; pergunta: string; pedido: string; convite?: string }
interface Estado { resposta: string }

function conferir(c: unknown): Conteudo | null {
  if (!c || typeof c !== 'object') return null;
  const o = c as Record<string, unknown>;
  if (typeof o.pergunta !== 'string' || !o.pergunta.trim()) return null;
  return {
    rotulo: typeof o.rotulo === 'string' ? o.rotulo : 'pra lembrar',
    pergunta: o.pergunta,
    pedido: typeof o.pedido === 'string' ? o.pedido : '',
    convite: typeof o.convite === 'string' ? o.convite : undefined,
  };
}

const contarPalavras = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);

function Cartao({ item, conteudo, estado, guardarEstado, pessoa, album, voltar }: PropsDaAtividade<Conteudo, Estado>) {
  const [resposta, setResposta] = useState(estado?.resposta ?? '');
  const [aviso, setAviso] = useState('');
  const [tremendo, setTremendo] = useState(false);
  const guardada = album.noAlbum;
  const n = contarPalavras(resposta);

  function guardar() {
    const texto = resposta.trim();
    if (!texto) { setAviso('Escreva uma linha antes de guardar.'); setTremendo(false); requestAnimationFrame(() => setTremendo(true)); return; }
    guardarEstado({ resposta: texto });
    album.guardar(texto);
    if (!pessoa.comConta) pessoa.pedirConta(texto);
  }

  return (
    <div className="pdl mdc">
      <div className="pdl-bilhete">
        <span className="margem pdl-rotulo">{conteudo.rotulo}</span>
        <p className="pdl-pergunta">{conteudo.pergunta}</p>
      </div>
      <div className="pdl-caderno">
        {conteudo.pedido && <label className="mdc-pedido" htmlFor={`mdc-${item.id}`}>{conteudo.pedido}</label>}
        <textarea id={`mdc-${item.id}`} className={`campo ${tremendo ? 'tremendo' : ''}`} rows={4} value={resposta} readOnly={guardada}
          placeholder={conteudo.convite} onAnimationEnd={() => setTremendo(false)}
          onChange={(e) => { setResposta(e.target.value); setAviso(''); guardarEstado({ resposta: e.target.value }); }} />
        <div className="pdl-linha corpo-pequeno">
          <span>{n} {n === 1 ? 'palavra' : 'palavras'}</span>
          <span>só você vê</span>
        </div>
        <p className="margem mdc-msg" aria-live="polite">
          {guardada ? (pessoa.comConta ? 'Guardada no seu álbum.' : 'Guardada só neste aparelho.') : aviso}
        </p>
        <div className={`mdc-acoes ${voltar ? 'com-voltar' : ''}`}>
          {voltar}
          <button className="botao mdc-guardar" onClick={guardar} disabled={guardada}>
            {guardada ? (pessoa.comConta ? 'no álbum' : 'neste aparelho') : 'guardar no álbum'}
          </button>
        </div>
      </div>
    </div>
  );
}

const modulo: ModuloDeAtividade<Conteudo, Estado> = { formato: 'memoria-de-cheiro', versaoMolde: 1, conferir, Cartao, poeVoltar: true };
export default modulo;
