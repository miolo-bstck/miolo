import { useState } from 'react';
import { banco } from '../dados/supabase';
import { Azulejado } from '../moldura/Kit';
import { diaDaSemana, hojeEmBrasilia } from '../edicao/hoje';

// Que horas a edição chega? (058c). Um aviso por dia, só um. A hora fica em ajustes.hora_aviso;
// "sem aviso" grava vazio. O envio do aviso ainda não existe: por ora, a escolha fica guardada.
const HORAS = [6, 7, 8, 9];

export function Combinado({ pessoa, aoCombinar }: { pessoa: string; aoCombinar: () => void }) {
  const [hora, setHora] = useState<number | null>(7);
  const [indo, setIndo] = useState(false);
  const dia = diaDaSemana(hojeEmBrasilia());

  async function combinar() {
    setIndo(true);
    // Sem internet, a escolha não pode travar a entrada: segue assim mesmo.
    await banco.from('ajustes').update({ hora_aviso: hora === null ? null : `${String(hora).padStart(2, '0')}:00` }).eq('pessoa', pessoa)
      .then(() => undefined, () => undefined);
    aoCombinar();
  }

  return (
    <section className="pv centro" aria-labelledby="combinado-titulo">
      <h1 id="combinado-titulo">Que horas a edição chega?</h1>
      <p>Um aviso por dia, só um. Dá para mudar no perfil.</p>
      <div className="horas" role="radiogroup" aria-label="hora do aviso">
        {HORAS.map((h) => (
          <button key={h} role="radio" aria-checked={hora === h} className={hora === h ? 'on' : ''} onClick={() => setHora(h)}>{h}h</button>
        ))}
      </div>
      <button role="radio" aria-checked={hora === null} className={`hora-livre ${hora === null ? 'on' : ''}`} onClick={() => setHora(null)}>
        sem aviso, eu abro quando quiser
      </button>
      {hora !== null && (
        <div className="notif" key={hora} aria-label="prévia do aviso">
          <span className="ico" aria-hidden><Azulejado nome="flor" modulo={42} /></span>
          <span><b>miolo</b><span>Bom dia. A edição de {dia} chegou.</span></span>
          <small>{hora}:00</small>
        </div>
      )}
      <button className="pv-btn cheio" onClick={combinar} disabled={indo}>combinado</button>
    </section>
  );
}
