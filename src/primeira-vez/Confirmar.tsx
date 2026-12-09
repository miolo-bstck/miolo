import { useState } from 'react';
import { banco } from '../dados/supabase';

// Confira o seu e-mail (058c): o envelope pula, três saídas. Quem entra com Google ou Apple pula esta tela.
// Quem abre o link neste aparelho volta direto para o "como a gente te chama?". Quem abre em outro
// lugar (no iPhone, o link abre no Safari, não no miolo da tela de início) toca em "já confirmei" e entra.
export function Confirmar({ email, aoJaConfirmei, aoTrocarEmail }: { email: string; aoJaConfirmei: () => void; aoTrocarEmail: () => void }) {
  const [mandado, setMandado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  async function reenviar() {
    setAviso(null);
    const { error } = await banco.auth.resend({ type: 'signup', email, options: { emailRedirectTo: window.location.origin } });
    if (error) { setAviso('Não deu para mandar de novo agora. Espere um minuto e tente outra vez.'); return; }
    setMandado(true);
    window.setTimeout(() => setMandado(false), 2500);
  }

  return (
    <section className="pv centro" aria-labelledby="confirmar-titulo">
      <svg className="envelope" viewBox="0 0 200 150" aria-hidden>
        <rect x="10" y="20" width="180" height="120" rx="14" fill="var(--escura)" />
        <path d="M10 34 L100 98 L190 34 V28 a14 14 0 0 0 -14 -14 H24 a14 14 0 0 0 -14 14Z" fill="var(--clara)" />
        <circle cx="100" cy="92" r="22" fill="var(--pv-sup)" />
        <circle cx="100" cy="92" r="11" fill="none" stroke="var(--escura)" strokeWidth="6" />
      </svg>
      <h1 id="confirmar-titulo">Confira o seu e-mail</h1>
      <p>Mandamos um link para <b>{email || 'o seu e-mail'}</b>. Toque nele e volte aqui.</p>
      <div className="pilha">
        <button className="pv-btn cheio" onClick={aoJaConfirmei}>já confirmei</button>
        <button className="pv-btn contorno" onClick={reenviar} disabled={mandado}>{mandado ? 'mandamos de novo' : 'mandar de novo'}</button>
        <button className="pv-btn leve" onClick={aoTrocarEmail}>trocar o e-mail</button>
      </div>
      {aviso && <p className="aviso-c" role="status">{aviso}</p>}
    </section>
  );
}
