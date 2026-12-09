import { useState } from 'react';
import { dataPorExtenso } from './hoje';
import { publicarEdicao } from './carregar';

// A faixa da prova: só a casa vê. Publicar congela a edição para todo mundo.
export function FaixaDaProva({ dia }: { dia: string }) {
  const [confirmando, setConfirmando] = useState(false);
  const [estado, setEstado] = useState<'prova' | 'publicando' | 'publicada'>('prova');
  const [erro, setErro] = useState<string | null>(null);

  async function publicar() {
    setEstado('publicando'); setErro(null);
    const e = await publicarEdicao(dia);
    if (e) { setErro(e); setEstado('prova'); } else setEstado('publicada');
  }

  return (
    <div className="faixa-prova" role="region" aria-label="prova">
      <p className="rotulo">prova · {dataPorExtenso(dia)} · só a casa vê</p>
      {estado === 'publicada' && <p className="corpo-pequeno">Publicada. A partir do dia dela, todo mundo recebe esta edição.</p>}
      {estado !== 'publicada' && !confirmando && <button className="botao secundario" onClick={() => setConfirmando(true)}>publicar esta edição</button>}
      {estado !== 'publicada' && confirmando && (
        <div className="faixa-prova-botoes">
          <p className="corpo-pequeno">Depois de publicada, a edição fica igual para todos. Publicar?</p>
          <button className="botao" onClick={publicar} disabled={estado === 'publicando'}>publicar</button>
          <button className="botao discreto" onClick={() => setConfirmando(false)}>ainda não</button>
        </div>
      )}
      {erro && <p className="corpo-pequeno" role="alert">{erro}</p>}
    </div>
  );
}
