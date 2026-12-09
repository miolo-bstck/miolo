// As peças do kit 040, já com as cores trocadas por variáveis (scripts/importar-kit.mjs).
// Por isso cada peça acompanha o par do dia e a noite sem arquivo extra.
import { useId } from 'react';
import simples from '../kit/assinatura/simples.svg?raw';

const icones = import.meta.glob('../kit/icones/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const selos = import.meta.glob('../kit/selos/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const azulejos = import.meta.glob('../kit/azulejos/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const pecas = import.meta.glob('../kit/pecas/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const assinaturas = import.meta.glob('../kit/assinatura/recheio-*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const pegar = (mapa: Record<string, string>, pasta: string, nome: string) => mapa[`../kit/${pasta}/${nome}.svg`];

interface PropsPeca { nome: string; tamanho?: number; className?: string }

function Desenho({ svg, tamanho, className, rotulo }: { svg?: string; tamanho: number | string; className?: string; rotulo?: string }) {
  if (!svg) return null;
  return (
    <span className={`peca ${className ?? ''}`} style={{ width: tamanho, height: tamanho }}
      role={rotulo ? 'img' : undefined} aria-label={rotulo} aria-hidden={rotulo ? undefined : true}
      dangerouslySetInnerHTML={{ __html: svg }} />
  );
}

export const Icone = ({ nome, tamanho = 24, className, rotulo }: PropsPeca & { rotulo?: string }) =>
  <Desenho svg={pegar(icones, 'icones', nome)} tamanho={tamanho} className={className} rotulo={rotulo} />;

export const Selo = ({ nome, tamanho = 44, className }: PropsPeca) =>
  <Desenho svg={pegar(selos, 'selos', nome)} tamanho={tamanho} className={className} />;

// Peça de capa (kit 023/040), na clara sobre a escura do dia.
export const PecaDeCapa = ({ nome, tamanho = 120, className }: { nome: string; tamanho?: number | string; className?: string }) =>
  <Desenho svg={pegar(pecas, 'pecas', nome)} tamanho={tamanho} className={className} />;

// Um fundo de azulejos: o módulo da área repetido. Desenhado inline, com pattern,
// para as cores seguirem o par do dia e a noite. Ocupa todo o pai (position: absolute).
export function Azulejado({ nome, modulo = 24 }: { nome?: string; modulo?: number }) {
  const id = useId().replace(/:/g, '');
  const svg = nome ? pegar(azulejos, 'azulejos', nome) : undefined;
  if (!svg) return <span className="azulejado azulejado-liso" aria-hidden />;
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? '0 0 100 100';
  const miolo = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  return (
    <svg className="azulejado" aria-hidden>
      <defs>
        <pattern id={id} width={modulo} height={modulo} patternUnits="userSpaceOnUse" viewBox={viewBox}
          dangerouslySetInnerHTML={{ __html: miolo }} />
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

// Um azulejo só, do tamanho pedido. Serve para a abertura (1B) e a transição (A8),
// que montam e desmontam o painel peça por peça.
export const Azulejo = ({ nome, tamanho = 48, className }: { nome: string; tamanho?: number | string; className?: string }) =>
  <Desenho svg={pegar(azulejos, 'azulejos', nome)} tamanho={tamanho} className={className} />;

// Faixa de azulejos (topo do cartão, caderno 021; separadores da capa).
export const FaixaDeAzulejo = ({ nome, altura = 20, className }: { nome?: string; altura?: number; className?: string }) => (
  <div className={`faixa-azulejo ${className ?? ''}`} style={{ height: altura }} aria-hidden>
    <Azulejado nome={nome} modulo={altura} />
  </div>
);

// Assinatura. Abaixo de 48 px, sempre a simples (regra do 019).
// Com recheio, só sobre a escura do dia, como no painel da capa.
export function Assinatura({ altura = 32, recheio }: { altura?: number; recheio?: string }) {
  const comRecheio = recheio && altura >= 48 ? pegar(assinaturas, 'assinatura', `recheio-${recheio}`) : undefined;
  return (
    <span className={`assinatura ${comRecheio ? 'com-recheio' : ''}`} role="img" aria-label="miolo." style={{ height: altura }}
      dangerouslySetInnerHTML={{ __html: comRecheio ?? simples }} />
  );
}

// Ornamentos do kit 040 usados na estreia do 058c (cantoneira, ondinha, capitular, vinheta, sol no O).
const ornamentos = import.meta.glob('../kit/ornamentos/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
export const ornamento = (nome: string) => pegar(ornamentos, 'ornamentos', nome);
export const Ornamento = ({ nome, className, rotulo }: { nome: string; className?: string; rotulo?: string }) => (
  <span className={`ornamento ${className ?? ''}`} role={rotulo ? 'img' : undefined} aria-label={rotulo} aria-hidden={rotulo ? undefined : true}
    dangerouslySetInnerHTML={{ __html: ornamento(nome) ?? '' }} />
);

const papelSol = import.meta.glob('../kit/assinatura/papel-sol.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
// A assinatura com recheio de sol sobre papel (placa da abertura, 058c).
export const AssinaturaNaPlaca = ({ largura = 230 }: { largura?: number }) => (
  <span className="assinatura com-recheio" role="img" aria-label="miolo." style={{ width: largura, display: 'inline-block' }}
    dangerouslySetInnerHTML={{ __html: Object.values(papelSol)[0] ?? simples }} />
);
