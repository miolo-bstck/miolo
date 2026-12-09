import { useState } from 'react';
import { banco } from '../dados/supabase';

// Conta criada, falta o link do e-mail. Quem abre o link neste aparelho volta direto
// para o "como a gente te chama?". Quem abre em outro lugar (no iPhone, o link abre no
// Safari, não no miolo da tela de início) volta aqui e entra com a senha.
export function Confirmar({ email, aoEntrar, aoTrocarEmail }: { email: string; aoEntrar: () => void; aoTrocarEmail: () => void }) {
  const [aviso, setAviso] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);

  async function reenviar() {
    setIndo(true); setAviso(null);
    const { error } = await banco.auth.resend({ type: 'signup', email, options: { emailRedirectTo: window.location.origin } });
    setAviso(error ? 'Não deu para mandar de novo agora. Espere um minuto e tente outra vez.' : 'Mandamos de novo. Confira também a caixa de spam.');
    setIndo(false);
  }

  return (
    <section className="conta-tela" aria-labelledby="confirmar-titulo">
      <p className="rotulo conta-rotulo">falta um passo</p>
      <h1 id="confirmar-titulo" className="titulo-1">Confira o seu e-mail.</h1>
      <p>Mandamos um link para <b>{email}</b>. Abra o link para confirmar a conta e a edição de hoje abre em seguida.</p>
      <div className="conta-form">
        <button className="botao" onClick={aoEntrar}>já confirmei · entrar</button>
        <button className="botao secundario" onClick={reenviar} disabled={indo}>mandar o e-mail de novo</button>
      </div>
      {aviso && <p className="corpo-pequeno conta-aviso" role="status">{aviso}</p>}
      <div className="conta-trocas">
        <button className="botao discreto" onClick={aoTrocarEmail}>usar outro e-mail</button>
      </div>
    </section>
  );
}
