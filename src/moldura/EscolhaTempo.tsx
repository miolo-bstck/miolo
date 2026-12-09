import { VERSOES, type Versao } from '../edicao/tipos';

// 15, 30, 45 ou 60: o tempo muda a profundidade, não o assunto.
// Trocar no meio do dia mantém o que foi feito.
export function EscolhaTempo({ tempo, aoEscolher }: { tempo: Versao; aoEscolher: (v: Versao) => void }) {
  return (
    <div className="tempo" role="group" aria-label="quanto tempo você tem hoje">
      <span className="rotulo">quanto tempo hoje?</span>
      <div className="tempo-opcoes">
        {VERSOES.map((v) => (
          <button key={v} className={`tempo-opcao ${v === tempo ? 'ativo' : ''}`} aria-pressed={v === tempo} onClick={() => aoEscolher(v)}>
            <FatiaDeTempo minutos={v} /> <span>{v} min</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// O círculo enche de 15 a 60, sempre na marca (caderno 050).
export function FatiaDeTempo({ minutos, tamanho = 18 }: { minutos: number; tamanho?: number }) {
  const r = 8, fracao = Math.min(minutos, 60) / 60, ang = fracao * 2 * Math.PI;
  const x = 10 + r * Math.sin(ang), y = 10 - r * Math.cos(ang);
  const grande = fracao > 0.5 ? 1 : 0;
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 20 20" aria-hidden>
      <circle cx="10" cy="10" r={r} fill="none" stroke="currentColor" strokeWidth="1.5" />
      {fracao >= 1 ? <circle cx="10" cy="10" r={r} fill="currentColor" />
        : <path d={`M10 10 L10 ${10 - r} A${r} ${r} 0 ${grande} 1 ${x} ${y} Z`} fill="currentColor" />}
    </svg>
  );
}
