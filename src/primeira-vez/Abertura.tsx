import { AssinaturaNaPlaca, Azulejo } from '../moldura/Kit';

// Abertura do 058c: a parede de azulejos das áreas (5 × 7) monta na diagonal, 90 ms por peça.
// A placa com a assinatura com recheio de sol sobe em 1,15 s, e os botões aparecem em 1,5 s.
const PECAS = ['degrau', 'leque', 'onda', 'flor', 'centelha', 'meialua', 'semente', 'quadrinho', 'balanco'];

export function Abertura({ aoComecar, aoEntrar }: { aoComecar: () => void; aoEntrar: () => void }) {
  return (
    <section className="pv abertura" aria-label="miolo, uma edição por dia">
      <div className="parede" aria-hidden>
        {Array.from({ length: 35 }, (_, n) => {
          const linha = Math.floor(n / 5), coluna = n % 5;
          return (
            <b key={n} style={{ ['--d' as string]: linha + coluna }}>
              <Azulejo nome={PECAS[(linha * 2 + coluna * 5) % PECAS.length]} tamanho="100%" />
            </b>
          );
        })}
      </div>
      <div className="placa">
        <h1 className="so-leitor">miolo.</h1>
        <AssinaturaNaPlaca largura={230} />
        <p className="kalam">uma edição por dia, para ler sem pressa.</p>
      </div>
      <div className="abertura-acoes">
        <button className="pv-btn cheio" onClick={aoComecar}>começar pela estreia</button>
        <button className="pv-btn contorno" onClick={aoEntrar}>já tenho conta</button>
      </div>
    </section>
  );
}
