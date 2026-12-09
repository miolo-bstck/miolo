import { Assinatura, Azulejo } from '../moldura/Kit';

// 1B do caderno 026 (aprovada em 5 dez, 15h45): o azulejo se monta, peça por peça,
// e a casa se apresenta. Versão de teste: desenho, ritmo e texto finais ficam
// para a lapidação com a identidade.
const PECAS = ['flor', 'leque', 'onda', 'centelha', 'meialua', 'semente', 'degrau', 'balanco', 'confete'];

export function Abertura({ aoComecar, aoEntrar }: { aoComecar: () => void; aoEntrar: () => void }) {
  return (
    <section className="abertura" aria-labelledby="abertura-titulo">
      <div className="abertura-painel" aria-hidden>
        {Array.from({ length: 16 }, (_, n) => (
          <span key={n} className="abertura-peca" style={{ animationDelay: `${120 + n * 70}ms` }}>
            <Azulejo nome={PECAS[(n * 5) % PECAS.length]} tamanho="100%" />
          </span>
        ))}
        <span className="abertura-selo"><Assinatura altura={56} recheio="sol" /></span>
      </div>
      <h1 id="abertura-titulo" className="titulo-1 abertura-titulo">o mundo merece sua curiosidade.</h1>
      <p className="abertura-texto">Uma edição por dia, para os primeiros minutos da manhã. A primeira é a estreia: dez minutos para conhecer a casa.</p>
      <div className="abertura-botoes">
        <button className="botao" onClick={aoComecar}>começar pela estreia</button>
        <button className="botao discreto" onClick={aoEntrar}>já tenho conta · entrar</button>
      </div>
    </section>
  );
}
