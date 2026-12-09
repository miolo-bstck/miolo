import { useEffect, useRef, useState } from 'react';
import { Azulejado } from '../moldura/Kit';
import { ENTRADAS, MarcaApple, MarcaGoogle } from './Entrar';
import { useConta } from './sessao';

// A folha "Guardar no seu álbum?" (058c). Abre quando alguém sem conta guarda algo.
// O que foi guardado já ficou no aparelho; a folha convida a criar a conta, com o bilhete
// do que a pessoa escreveu. "agora não" deixa tudo só neste aparelho, e a estreia segue.
export function FolhaDeGuardar({ aoCriar, aoEntrarCom }: {
  aoCriar: (bilhete?: string) => void;
  aoEntrarCom?: (provedor: 'google' | 'apple', bilhete?: string) => void;
}) {
  const { folhaAberta, fecharFolha, notaDaFolha, sessao } = useConta();
  const primeiro = useRef<HTMLButtonElement>(null);
  const [subindo, setSubindo] = useState(false);
  const aberta = folhaAberta && !sessao;

  useEffect(() => {
    if (!aberta) { setSubindo(false); return; }
    const r = requestAnimationFrame(() => { setSubindo(true); primeiro.current?.focus(); });
    return () => cancelAnimationFrame(r);
  }, [aberta]);
  if (!aberta) return null;

  const fechar = (depois?: () => void) => { fecharFolha(); depois?.(); };
  const comGoogle = ENTRADAS.includes('google') && aoEntrarCom;
  const comApple = ENTRADAS.includes('apple') && aoEntrarCom;

  return (
    <div className={`pv folha-g ${subindo ? 'aberta' : ''}`} onKeyDown={(e) => { if (e.key === 'Escape') fechar(); }}>
      <div className="veu" onClick={() => fechar()} />
      <div className="folha" role="dialog" aria-modal="true" aria-labelledby="folha-titulo">
        <div className="alca" aria-hidden />
        {notaDaFolha && (
          <div className="mini">
            <span className="tile" aria-hidden><Azulejado nome="flor" modulo={44} /></span>
            <p>{notaDaFolha}</p>
          </div>
        )}
        <h3 id="folha-titulo">Guardar no seu álbum?</h3>
        <p className="pq">Com uma conta, o que você escreve fica guardado e volta com você em qualquer aparelho.</p>
        <div className="pilha">
          {comGoogle && <button ref={primeiro} className="pv-btn social" onClick={() => fechar(() => aoEntrarCom('google', notaDaFolha))}><MarcaGoogle />continuar com Google</button>}
          {comApple && <button className="pv-btn social" onClick={() => fechar(() => aoEntrarCom('apple', notaDaFolha))}><MarcaApple />continuar com Apple</button>}
          <button ref={comGoogle ? undefined : primeiro} className="pv-btn cheio" onClick={() => fechar(() => aoCriar(notaDaFolha))}>criar conta com e-mail</button>
          <button className="pv-btn leve" onClick={() => fechar()}>agora não · fica só neste aparelho</button>
        </div>
      </div>
    </div>
  );
}
