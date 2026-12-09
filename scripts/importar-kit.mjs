// Copia peças do kit 040 para src/kit, sem metadados e com as cores trocadas
// por variáveis do tema. Assim uma peça serve para os cinco pares e para a noite.
// Uso: node scripts/importar-kit.mjs <pasta do miolo_kit>
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const kit = process.argv[2];
if (!kit) { console.error('Diga onde está a pasta miolo_kit.'); process.exit(1); }

const limpar = (svg, cores) => {
  let s = svg.replace(/<metadata>[\s\S]*?<\/metadata>/g, '')
    .replace(/\s*xmlns:c2pa="[^"]*"/g, '')
    .replace(/<svg[^>]*>/, (raiz) => raiz.replace(/\s(width|height)="[^"]*"/g, ''));
  for (const [hex, troca] of Object.entries(cores)) s = s.replaceAll(new RegExp(hex, 'gi'), troca);
  return s.trim() + '\n';
};

const levar = (origem, destino, filtro, nome, cores) => {
  mkdirSync(destino, { recursive: true });
  for (const f of readdirSync(origem).filter(filtro)) {
    writeFileSync(join(destino, nome(f)), limpar(readFileSync(join(origem, f), 'utf8'), cores));
  }
};

const raiz = new URL('../src/kit/', import.meta.url).pathname;
const doPar = { '#1F3FA8': 'var(--escura)', '#F4B82E': 'var(--clara)' };

levar(join(kit, '6_icones_da_casa'), join(raiz, 'icones'), f => f.endsWith('_tinta.svg'),
  f => f.replace('icone_', '').replace('_tinta', ''), { '#2B1D33': 'currentColor', '#FFFBF2': 'var(--fundo)' });
levar(join(kit, '3_azulejos', 'modulo'), join(raiz, 'azulejos'), f => f.endsWith('_anil-manga.svg'),
  f => f.replace('azulejo_', '').replace('_anil-manga', ''), doPar);
levar(join(kit, '4_selos'), join(raiz, 'selos'), f => f.endsWith('_anil-manga.svg'),
  f => f.replace('selo_', '').replace('_anil-manga', ''), doPar);
levar(join(kit, '1_assinatura', 'simples'), join(raiz, 'assinatura'), f => f.endsWith('_tinta.svg'),
  () => 'simples.svg', { '#2B1D33': 'currentColor' });
// Peças de capa: a versão clara-sobre-escura, para o painel da capa (fundo na escura do dia).
for (const area of readdirSync(join(kit, '5_pecas'))) {
  levar(join(kit, '5_pecas', area), join(raiz, 'pecas'), f => f.endsWith('_anil-manga_clara-sobre-escura.svg'),
    f => f.replace('peca_', '').replace('_anil-manga_clara-sobre-escura', ''), { ...doPar, '#F8EEDB': 'var(--coco)', '#FFFBF2': 'var(--papel)' });
}
// Assinatura com recheio sobre a escura (só a partir de 48 px, regra do 019).
levar(join(kit, '1_assinatura', 'com_recheio'), join(raiz, 'assinatura'), f => /_anil-manga_.*_sobre-escura\.svg$/.test(f),
  f => 'recheio-' + f.replace('miolo_assinatura_anil-manga_', '').replace('_sobre-escura', ''), { ...doPar, '#F8EEDB': 'var(--coco)', '#FFFBF2': 'var(--papel)' });
console.log('Kit importado em src/kit.');
