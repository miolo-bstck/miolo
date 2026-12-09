import { useEffect, useRef } from 'react';
import { FaixaDeAzulejo, Selo } from '../moldura/Kit';
import { useConta } from './sessao';

// A4 do caderno 026: a folha sobe no par do dia quando alguém sem conta guarda algo.
// O que foi guardado já ficou no aparelho; a folha só convida a criar a conta.
export function FolhaDeGuardar({ aoCriar }: { aoCriar: () => void }) {
  const { folhaAberta, fecharFolha, sessao } = useConta();
  const criar = useRef<HTMLButtonElement>(null);

  useEffect(() => { if (folhaAberta) criar.current?.focus(); }, [folhaAberta]);
  if (!folhaAberta || sessao) return null;

  return (
    <div className="folha-fundo" onClick={fecharFolha}>
      <div className="folha" role="dialog" aria-modal="true" aria-labelledby="folha-titulo" onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => { if (e.key === 'Escape') fecharFolha(); }}>
        <FaixaDeAzulejo nome="meialua" altura={22} className="folha-faixa" />
        <div className="folha-corpo">
          <Selo nome="rede" tamanho={56} />
          <h2 id="folha-titulo" className="titulo-1">Guardar no seu álbum?</h2>
          <p>Suas respostas viram um almanaque. Pra isso, o miolo precisa saber quem você é.</p>
          <button ref={criar} className="botao folha-criar" onClick={() => { fecharFolha(); aoCriar(); }}>criar minha conta</button>
          <button className="botao discreto" onClick={fecharFolha}>agora não</button>
        </div>
      </div>
    </div>
  );
}
