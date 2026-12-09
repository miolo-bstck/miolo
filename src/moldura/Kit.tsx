// As peças do kit 040, já com as cores trocadas por variáveis (scripts/importar-kit.mjs).
// Por isso cada peça acompanha o par do dia e a noite sem arquivo extra.
const icones = import.meta.glob('../kit/icones/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const selos = import.meta.glob('../kit/selos/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const azulejos = import.meta.glob('../kit/azulejos/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
import assinatura from '../kit/assinatura/simples.svg?raw';

const pegar = (mapa: Record<string, string>, pasta: string, nome: string) => mapa[`../kit/${pasta}/${nome}.svg`];

interface PropsPeca { nome: string; tamanho?: number; className?: string }

function Peca({ svg, tamanho, className, rotulo }: { svg?: string; tamanho: number; className?: string; rotulo?: string }) {
  if (!svg) return null;
  return (
    <span className={`peca ${className ?? ''}`} style={{ width: tamanho, height: tamanho }}
      role={rotulo ? 'img' : undefined} aria-label={rotulo} aria-hidden={rotulo ? undefined : true}
      dangerouslySetInnerHTML={{ __html: svg }} />
  );
}

export const Icone = ({ nome, tamanho = 24, className, rotulo }: PropsPeca & { rotulo?: string }) =>
  <Peca svg={pegar(icones, 'icones', nome)} tamanho={tamanho} className={className} rotulo={rotulo} />;

export const Selo = ({ nome, tamanho = 44, className }: PropsPeca) =>
  <Peca svg={pegar(selos, 'selos', nome)} tamanho={tamanho} className={className} />;

export const Azulejo = ({ nome, tamanho = 32, className }: PropsPeca) =>
  <Peca svg={pegar(azulejos, 'azulejos', nome)} tamanho={tamanho} className={className} />;

// Faixa de azulejos: o módulo da área repetido, como no topo do cartão (caderno 021).
// Desenhada inline, com pattern, para as cores seguirem o par do dia e a noite.
export function FaixaDeAzulejo({ nome, altura = 20 }: { nome?: string; altura?: number }) {
  const svg = nome ? pegar(azulejos, 'azulejos', nome) : undefined;
  if (!svg) return <div className="faixa-vazia" style={{ height: altura }} aria-hidden />;
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? '0 0 100 100';
  const miolo = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const id = `azulejo-${nome}`;
  return (
    <svg className="faixa-azulejo" width="100%" height={altura} aria-hidden>
      <defs>
        <pattern id={id} width={altura} height={altura} patternUnits="userSpaceOnUse" viewBox={viewBox}
          dangerouslySetInnerHTML={{ __html: miolo }} />
      </defs>
      <rect width="100%" height={altura} fill={`url(#${id})`} />
    </svg>
  );
}

// Assinatura simples (sem recheio): a regra do 019 manda usar esta abaixo de 48 px.
export const Assinatura = ({ altura = 32 }: { altura?: number }) => (
  <span className="assinatura" role="img" aria-label="miolo." style={{ height: altura }}
    dangerouslySetInnerHTML={{ __html: assinatura }} />
);
