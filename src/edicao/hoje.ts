// O dia do miolo é sempre o de Brasília, mesmo para quem lê de fora.
export function hojeEmBrasilia(agora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora);
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

export function dataPorExtenso(iso: string, comAno = true): string {
  const [a, m, d] = iso.split('-').map(Number);
  const dia = new Date(Date.UTC(a, m - 1, d)).getUTCDay();
  return `${DIAS[dia]}, ${d} de ${MESES[m - 1]}${comAno ? ` de ${a}` : ''}`;
}

// "segunda", "terça", "sábado": como o dia aparece no rótulo dos jogos (108, 109).
const DIAS_CURTOS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
export function diaDaSemana(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number);
  return DIAS_CURTOS[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
}

// "quarta, 9 de dezembro": a linha da data na estreia e na edição de hoje (058c).
export function dataCurta(iso: string): string {
  const [, m, d] = iso.split('-').map(Number);
  return `${diaDaSemana(iso)}, ${d} de ${MESES[m - 1]}`;
}
