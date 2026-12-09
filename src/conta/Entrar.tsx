import { useState, type FormEvent } from 'react';
import { banco } from '../dados/supabase';
import { useConta } from './sessao';
import { Azulejado } from '../moldura/Kit';

// A conta do 058c: topo de azulejo flor, placa com o título, abas iguais, bilhete colado,
// Google e Apple, depois e-mail e senha com rótulo e "mostrar". Erro sem vermelho.
// O link por e-mail fica só para "esqueci a senha". A conta fica aberta no aparelho.
// Google e Apple só aparecem depois de ligados no Supabase (VITE_ENTRADAS="email,google,apple").
export const ENTRADAS: string[] = (import.meta.env.VITE_ENTRADAS ?? 'email').split(',').map((s: string) => s.trim());

export type Aba = 'nova' | 'entrar';
export type DeOnde = 'abertura' | 'folha' | 'fecho' | 'visita';

// O título muda conforme de onde a pessoa vem (058c).
const TITULOS: Record<DeOnde, [string, string]> = {
  folha: ['Guarde o seu miolo', 'Crie a conta e o seu bilhete vai junto para o álbum.'],
  fecho: ['Para abrir a edição de hoje, guarde o seu miolo.', 'Assim o que você faz aqui volta com você.'],
  visita: ['Guarde o seu miolo', 'Assim o que você faz aqui volta com você.'],
  abertura: ['Crie a sua conta', 'Para o que você faz no miolo voltar com você.'],
};
const ENTRAR: [string, string] = ['Que bom te ver de volta.', 'Entre e a edição de hoje abre em seguida.'];

interface PropsEntrar {
  deOnde?: DeOnde;
  abaInicial?: Aba;
  emailInicial?: string;
  bilhete?: string;                             // o que a pessoa escreveu, colado na conta (vem da folha)
  aoVoltar?: () => void;
  aoSoOlhar?: () => void;                       // "agora não, só quero dar uma olhada" (só do fim da estreia)
  aoPedirConfirmacao?: (email: string) => void; // conta criada, falta abrir o link do e-mail
  aoAntesDeSair?: () => void;                   // Google e Apple saem do app: guarda a etapa antes
  aoComecarAEntrar?: () => void;                // a tela segura no lugar enquanto o banco responde
  aoEntrou?: () => void;                        // a conta abriu: a cortina leva adiante
  aoFalhou?: () => void;
}

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Erros = { email?: string; senha?: string; geral?: string };

export function Entrar({ deOnde = 'visita', abaInicial, emailInicial = '', bilhete, aoVoltar, aoSoOlhar, aoPedirConfirmacao, aoAntesDeSair, aoComecarAEntrar, aoEntrou, aoFalhou }: PropsEntrar) {
  const [aba, setAba] = useState<Aba>(abaInicial ?? (deOnde === 'abertura' ? 'entrar' : 'nova'));
  const [email, setEmail] = useState(emailInicial);
  const [senha, setSenha] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [erros, setErros] = useState<Erros>({});
  const [aviso, setAviso] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);
  const [tremendo, setTremendo] = useState(false);
  const volta = window.location.origin;
  const entrar = aba === 'entrar';
  const [titulo, sub] = entrar ? ENTRAR : TITULOS[deOnde];

  function tremer() { setTremendo(false); requestAnimationFrame(() => setTremendo(true)); }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setAviso(null);
    const novos: Erros = {};
    const em = email.trim();
    if (!em) novos.email = 'Falta o e-mail.';
    else if (!EMAIL_VALIDO.test(em)) novos.email = 'Esse e-mail parece incompleto.';
    if (!entrar && senha.length < 8) novos.senha = 'A senha precisa de 8 letras ou números, pelo menos.';
    if (entrar && !senha) novos.senha = 'Falta a senha.';
    setErros(novos);
    if (novos.email || novos.senha) { tremer(); return; }
    setIndo(true);
    aoComecarAEntrar?.();
    if (!entrar) {
      const { data, error } = await banco.auth.signUp({ email: em, password: senha, options: { emailRedirectTo: volta } });
      if (error) { setErros(erroDoBanco(error.message)); aoFalhou?.(); }
      else {
        localStorage.setItem('miolo:ja-teve-conta', '1');
        if (data.session) aoEntrou?.();
        else { aoFalhou?.(); aoPedirConfirmacao?.(em); }
      }
    } else {
      const { error } = await banco.auth.signInWithPassword({ email: em, password: senha });
      if (error) { setErros(erroDoBanco(error.message)); aoFalhou?.(); }
      else { localStorage.setItem('miolo:ja-teve-conta', '1'); aoEntrou?.(); }
    }
    setIndo(false);
  }

  async function esqueci() {
    const em = email.trim();
    if (!EMAIL_VALIDO.test(em)) { setErros({ email: em ? 'Esse e-mail parece incompleto.' : 'Falta o e-mail.' }); tremer(); return; }
    setErros({});
    const { error } = await banco.auth.resetPasswordForEmail(em, { redirectTo: volta });
    setAviso(error ? traduzir(error.message) : `Mandamos um link para ${em}. Ele leva a uma senha nova.`);
  }

  async function comProvedor(provider: 'google' | 'apple') {
    aoAntesDeSair?.();
    const { error } = await banco.auth.signInWithOAuth({ provider, options: { redirectTo: volta } });
    if (error) setErros({ geral: traduzir(error.message) });
  }

  return (
    <section className="pv conta-c" aria-labelledby="conta-titulo">
      <div className="topo-az" aria-hidden><Azulejado nome="flor" modulo={64} /></div>
      {aoVoltar && <button className="voltar" onClick={aoVoltar} aria-label="voltar">←</button>}
      <div className={`placa-t ${entrar ? 'entrar' : ''}`}>
        <h1 id="conta-titulo">{titulo}</h1>
        <p>{sub}</p>
        <div className={`abas ${entrar ? 'entrar' : ''}`} role="tablist" aria-label="conta">
          <span className="pilula" aria-hidden />
          <button role="tab" aria-selected={!entrar} className={!entrar ? 'on' : ''} onClick={() => { setAba('nova'); setErros({}); setAviso(null); }}>sou nova aqui</button>
          <button role="tab" aria-selected={entrar} className={entrar ? 'on' : ''} onClick={() => { setAba('entrar'); setErros({}); setAviso(null); }}>já tenho conta</button>
        </div>
      </div>

      <form className={`form-c ${tremendo ? 'tremendo' : ''}`} onSubmit={enviar} noValidate onAnimationEnd={() => setTremendo(false)}>
        {!entrar && bilhete && <div className="bilhete-t"><small>vai junto para o álbum</small><span>{bilhete}</span></div>}
        {(ENTRADAS.includes('google') || ENTRADAS.includes('apple')) && (
          <>
            <div className="pilha">
              {ENTRADAS.includes('google') && <button type="button" className="pv-btn social" onClick={() => comProvedor('google')}><MarcaGoogle />continuar com Google</button>}
              {ENTRADAS.includes('apple') && <button type="button" className="pv-btn social" onClick={() => comProvedor('apple')}><MarcaApple />continuar com Apple</button>}
            </div>
            <div className="ou">ou com e-mail</div>
          </>
        )}
        <div className={`campo-c ${erros.email ? 'erro' : ''}`}>
          <div className="rot"><label htmlFor="conta-email">e-mail</label></div>
          <div className="caixa"><input id="conta-email" type="email" autoComplete="email" placeholder="voce@exemplo.com"
            value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!erros.email} aria-describedby="conta-email-msg" /></div>
          <p className="msg" id="conta-email-msg" role={erros.email ? 'alert' : undefined}>{erros.email}</p>
        </div>
        <div className={`campo-c ${erros.senha ? 'erro' : ''}`}>
          <div className="rot"><label htmlFor="conta-senha">senha</label>{entrar && <button type="button" onClick={esqueci}>esqueci a senha</button>}</div>
          <div className="caixa">
            <input id="conta-senha" type={mostrar ? 'text' : 'password'} autoComplete={entrar ? 'current-password' : 'new-password'}
              placeholder="8 letras ou números, pelo menos" value={senha} onChange={(e) => setSenha(e.target.value)}
              aria-invalid={!!erros.senha} aria-describedby="conta-senha-msg" />
            <button type="button" className="mostrar" onClick={() => setMostrar(!mostrar)}>{mostrar ? 'esconder' : 'mostrar'}</button>
          </div>
          <p className="msg" id="conta-senha-msg" role={erros.senha ? 'alert' : undefined}>{erros.senha}</p>
        </div>
        <button className="pv-btn cheio" type="submit" disabled={indo}>{entrar ? 'entrar' : 'criar conta'}</button>
        {erros.geral && <p className="aviso-c" role="alert">{erros.geral}</p>}
        {aviso && <p className="aviso-c" role="status">{aviso}</p>}
        {aoSoOlhar && !entrar && <button type="button" className="pv-btn leve" onClick={aoSoOlhar}>agora não, só quero dar uma olhada</button>}
        {!entrar && <p className="roda-c">a gente não manda propaganda. prometido.</p>}
      </form>
    </section>
  );
}

// O erro do banco vai para o campo certo, sem vermelho.
function erroDoBanco(m: string): Erros {
  const t = m.toLowerCase();
  if (t.includes('invalid login') || t.includes('not confirmed')) return { senha: traduzir(m) };
  if (t.includes('already') || (t.includes('email') && !t.includes('rate'))) return { email: traduzir(m) };
  if (t.includes('password')) return { senha: traduzir(m) };
  return { geral: traduzir(m) };
}

// Volta do e-mail de "esqueci a senha": a pessoa já está dentro e escolhe a senha nova.
export function SenhaNova() {
  const { fimDaRecuperacao } = useConta();
  const [senha, setSenha] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (senha.length < 8) { setAviso('A senha precisa de 8 letras ou mais.'); return; }
    const { error } = await banco.auth.updateUser({ password: senha });
    if (error) setAviso(traduzir(error.message));
    else fimDaRecuperacao();
  }

  return (
    <section className="conta-tela" aria-labelledby="senha-titulo">
      <p className="rotulo conta-rotulo">senha nova</p>
      <h1 id="senha-titulo" className="titulo-1">Escolha a senha nova.</h1>
      <form className="conta-form" onSubmit={enviar} noValidate>
        <label className="so-leitor" htmlFor="senha-nova">senha nova</label>
        <input id="senha-nova" className="campo" type="password" minLength={8} required autoComplete="new-password"
          placeholder="senha · 8 letras ou mais" value={senha} onChange={(e) => setSenha(e.target.value)} />
        <button className="botao" type="submit">guardar a senha</button>
      </form>
      {aviso && <p className="corpo-pequeno conta-aviso erro" role="alert">{aviso}</p>}
    </section>
  );
}

// As mensagens do Supabase vêm em inglês; aqui viram a voz do miolo (038).
function traduzir(m: string): string {
  const t = m.toLowerCase();
  if (t.includes('invalid login')) return 'E-mail ou senha não conferem.';
  if (t.includes('already registered') || t.includes('already been registered')) return 'Este e-mail já tem conta. Entre com ele.';
  if (t.includes('not confirmed')) return 'Falta confirmar o e-mail. O link está na sua caixa de entrada.';
  if (t.includes('password')) return 'A senha precisa de 8 letras ou mais.';
  if (t.includes('rate limit') || t.includes('security purposes')) return 'Muitos pedidos seguidos. Espere um minuto e tente de novo.';
  if (t.includes('provider is not enabled')) return 'Esta entrada ainda não está ligada. Use o e-mail por enquanto.';
  if (t.includes('email')) return 'Confira o e-mail. Parece que falta alguma coisa.';
  return 'Não deu para falar com o miolo agora. Tente de novo em instantes.';
}

// As marcas seguem as regras de cada casa (026, A5): G colorido, maçã na cor do texto.
export function MarcaGoogle() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export function MarcaApple() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden fill="currentColor">
      <path d="M16.37 12.6c-.02-2.2 1.8-3.26 1.88-3.31-1.02-1.5-2.62-1.7-3.19-1.72-1.36-.14-2.65.8-3.34.8-.69 0-1.75-.78-2.88-.76-1.48.02-2.85.86-3.61 2.19-1.54 2.67-.39 6.62 1.11 8.79.73 1.06 1.6 2.25 2.75 2.2 1.1-.04 1.52-.71 2.85-.71 1.33 0 1.71.71 2.88.69 1.19-.02 1.94-1.08 2.67-2.14.84-1.23 1.19-2.42 1.21-2.48-.03-.01-2.32-.89-2.34-3.54zM14.17 6.13c.61-.74 1.02-1.76.91-2.78-.88.04-1.94.58-2.57 1.32-.56.65-1.06 1.7-.92 2.7.98.08 1.97-.5 2.58-1.24z" />
    </svg>
  );
}
