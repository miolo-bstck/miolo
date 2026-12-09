import { useState } from 'react';
import { dataPorExtenso } from './hoje';
import { marcarRevisado, publicarEdicao } from './carregar';
import type { Edicao } from './tipos';

// A faixa da prova: só a casa vê. Cada cartão precisa ser conferido por alguém da casa
// (a IA rascunha, nunca publica). Publicar congela a edição para todo mundo.
export function FaixaDaProva({ edicao, pendentes, aoConferir }: { edicao: Edicao; pendentes: string[]; aoConferir: (id: string) => void }) {
  const dia = edicao.data;
  const [confirmando, setConfirmando] = useState(false);
  const [estado, setEstado] = useState<'prova' | 'publicando' | 'publicada'>('prova');
  const [erro, setErro] = useState<string | null>(null);
  const aConferir = edicao.itens.filter((i) => pendentes.includes(i.id));

  async function conferir(id: string) {
    setErro(null);
    if (await marcarRevisado(id)) aoConferir(id);
    else setErro('Não deu para marcar como conferido agora.');
  }

  async function publicar() {
    setEstado('publicando'); setErro(null);
    const e = await publicarEdicao(dia);
    if (e) { setErro(e); setEstado('prova'); } else setEstado('publicada');
  }

  return (
    <div className="faixa-prova" role="region" aria-label="prova">
      <p className="rotulo">prova · {edicao.estreia ? 'estreia' : `nº ${edicao.numero}`} · {dataPorExtenso(dia)} · só a casa vê</p>
      {estado === 'publicada' && <p className="corpo-pequeno">Publicada. A partir do dia dela, todo mundo recebe esta edição.</p>}

      {estado !== 'publicada' && aConferir.length > 0 && (
        <>
          <p className="corpo-pequeno">Abra cada cartão, jogue e leia. Quando estiver certo, marque como conferido. Faltam {aConferir.length}.</p>
          <ul className="faixa-prova-lista">
            {aConferir.map((i) => (
              <li key={i.id}><span>{i.titulo}</span><button className="botao secundario" onClick={() => conferir(i.id)}>conferi</button></li>
            ))}
          </ul>
        </>
      )}

      {estado !== 'publicada' && aConferir.length === 0 && !confirmando && (
        <button className="botao secundario" onClick={() => setConfirmando(true)}>publicar esta edição</button>
      )}
      {estado !== 'publicada' && aConferir.length === 0 && confirmando && (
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
