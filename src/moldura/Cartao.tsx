import { useEffect, useState, type ReactNode } from 'react';
import type { ItemDaEdicao } from '../edicao/tipos';
import { AREAS } from '../edicao/areas';
import { ATIVIDADES } from '../atividades/registro';
import type { ModuloDeAtividade, PropsDaAtividade } from '../atividades/contrato';
import { FaixaDeAzulejo, Icone, Selo } from './Kit';
import { FatiaDeTempo } from './EscolhaTempo';
import { useEstadoDoItem } from './estado';
import { useConta } from '../conta/sessao';

// O cartão que se abre: faixa de azulejo, selo, rótulo da área, título, tempo em fatia.
export function Cartao({ item, data, numero }: { item: ItemDaEdicao; data: string; numero: number }) {
  const [aberto, setAberto] = useState(false);
  const area = AREAS[item.area];
  const { estado, guardar, feito, marcarFeito, noAlbum, guardarNoAlbum } = useEstadoDoItem(data, item.id);
  const corpoId = `cartao-${item.id}`;

  return (
    <article className={`cartao ${aberto ? 'aberto' : ''} ${feito ? 'feito' : ''}`} data-item={item.id}>
      <FaixaDeAzulejo nome={area?.azulejo} altura={18} />
      <button className="cartao-cabeca" aria-expanded={aberto} aria-controls={corpoId} onClick={() => setAberto(!aberto)}>
        <span className="cartao-numero rotulo">{String(numero).padStart(2, '0')}</span>
        {area?.selo && <Selo nome={area.selo} tamanho={40} className="cartao-selo" />}
        <span className="cartao-textos">
          <span className="rotulo cartao-area">{area?.nome ?? item.area}</span>
          <span className="titulo-cartao">{item.titulo}</span>
        </span>
        <span className="cartao-tempo corpo-pequeno">
          {feito ? <Icone nome="feito" tamanho={20} rotulo="feito" /> : <FatiaDeTempo minutos={item.minutos} />} {item.minutos} min
        </span>
      </button>
      {aberto && (
        <div id={corpoId} className="cartao-corpo">
          <CorpoDaAtividade item={item} data={data} estado={estado} guardar={guardar} terminar={marcarFeito}
            album={{ guardar: guardarNoAlbum, noAlbum }} />
        </div>
      )}
    </article>
  );
}

type Album = PropsDaAtividade<unknown, unknown>['album'];
type Terminar = PropsDaAtividade<unknown, unknown>['terminar'];

export function CorpoDaAtividade({ item, data, estado, guardar, terminar, album, voltar }: {
  item: ItemDaEdicao; data: string; estado: unknown; guardar: (e: unknown) => void; terminar: Terminar; album: Album; voltar?: ReactNode;
}) {
  const carregar = ATIVIDADES[item.formato];
  const [modulo, setModulo] = useState<ModuloDeAtividade<any, any> | null>(null);
  useEffect(() => {
    let vivo = true;
    carregar?.().then(({ default: m }) => { if (vivo) setModulo(m); });
    return () => { vivo = false; };
  }, [carregar]);

  const fim = voltar ? <div className="ativ-fim">{voltar}</div> : null;
  if (!carregar) return <><p className="margem">Esta atividade ainda está sendo montada no app. A tela dela já foi aprovada no caderno; logo ela chega aqui.</p>{fim}</>;
  if (!modulo) return <p className="corpo-pequeno">Abrindo…</p>;
  return (
    <>
      <Montada modulo={modulo} item={item} data={data} estado={estado} guardar={guardar} terminar={terminar} album={album}
        voltar={modulo.poeVoltar ? voltar : undefined} />
      {!modulo.poeVoltar && fim}
    </>
  );
}

function Montada({ modulo, item, data, estado, guardar, terminar, album, voltar }: {
  modulo: ModuloDeAtividade<any, any>; item: ItemDaEdicao; data: string; estado: unknown; guardar: (e: unknown) => void; terminar: Terminar; album: Album; voltar?: ReactNode;
}) {
  const { sessao, pedirConta } = useConta();
  const conteudo = modulo.conferir(item.conteudo);
  if (!conteudo) return <p className="margem">Este cartão veio incompleto hoje. A gente já está olhando.</p>;
  const C = modulo.Cartao;
  return <C item={item} data={data} conteudo={conteudo} estado={estado} guardarEstado={guardar} terminar={terminar}
    pessoa={{ comConta: !!sessao, pedirConta }} album={album} voltar={voltar} />;
}
