import { useState, type FormEvent } from 'react';
import { banco } from '../dados/supabase';
import { useConta } from './sessao';

// A5 do caderno 026: Google, Apple ou e-mail com senha. A conta fica aberta no aparelho.
// O link por e-mail fica só para "esqueci a senha".
// Google e Apple só aparecem depois de ligados no Supabase (VITE_ENTRADAS="email,google,apple").
const ENTRADAS = (import.meta.env.VITE_ENTRADAS ?? 'email').split(',').map((s: string) => s.trim());

export type Modo = 'criar' | 'entrar' | 'esqueci';

interface PropsEntrar {
  modoInicial?: Modo;
  emailInicial?: string;
  rotulo?: string;                              // linha de cima, quando a tela vem dentro de um fluxo
  titulo?: string;                              // troca o "Quem é você?" do modo criar
  aoPedirConfirmacao?: (email: string) => void; // conta criada, falta abrir o link do e-mail
  aoVoltar?: () => void;                        // botão de voltar (ex.: para a abertura)
}

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Entrar({ modoInicial = 'criar', emailInicial = '', rotulo, titulo, aoPedirConfirmacao, aoVoltar }: PropsEntrar) {
  const [modo, setModo] = useState<Modo>(modoInicial);
  const [email, setEmail] = useState(emailInicial);
  const [senha, setSenha] = useState('');
  const [aviso, setAviso] = useState<{ texto: string; erro?: boolean } | null>(null);
  const [indo, setIndo] = useState(false);
  const volta = window.location.origin;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setAviso(null);
    // Os avisos são do miolo, não do navegador (form com noValidate).
    if (!EMAIL_VALIDO.test(email.trim())) { setAviso({ texto: 'Confira o e-mail. Parece que falta alguma coisa.', erro: true }); return; }
    if (modo !== 'esqueci' && senha.length < 8) { setAviso({ texto: 'A senha precisa de 8 letras ou mais.', erro: true }); return; }
    setIndo(true);
    if (modo === 'criar') {
      const { data, error } = await banco.auth.signUp({ email: email.trim(), password: senha, options: { emailRedirectTo: volta } });
      if (error) setAviso({ texto: traduzir(error.message), erro: true });
      else if (!data.session) {
        localStorage.setItem('miolo:ja-teve-conta', '1');
        if (aoPedirConfirmacao) aoPedirConfirmacao(email.trim());
        else setAviso({ texto: `Mandamos um e-mail para ${email}. Abra o link para confirmar a conta.` });
      }
    } else if (modo === 'entrar') {
      const { error } = await banco.auth.signInWithPassword({ email: email.trim(), password: senha });
      if (error) setAviso({ texto: traduzir(error.message), erro: true });
      else localStorage.setItem('miolo:ja-teve-conta', '1');
    } else {
      const { error } = await banco.auth.resetPasswordForEmail(email, { redirectTo: volta });
      setAviso(error ? { texto: traduzir(error.message), erro: true } : { texto: `Mandamos um link para ${email}. Ele leva a uma senha nova.` });
    }
    setIndo(false);
  }

  async function comProvedor(provider: 'google' | 'apple') {
    const { error } = await banco.auth.signInWithOAuth({ provider, options: { redirectTo: volta } });
    if (error) setAviso({ texto: traduzir(error.message), erro: true });
  }

  const comOutros = modo !== 'esqueci' && (ENTRADAS.includes('google') || ENTRADAS.includes('apple'));

  return (
    <section className="conta-tela" aria-labelledby="entrar-titulo">
      {aoVoltar && <button className="botao discreto conta-voltar" onClick={aoVoltar}>voltar</button>}
      <p className="rotulo conta-rotulo">{rotulo && modo === 'criar' ? rotulo : modo === 'criar' ? 'criar conta' : modo === 'entrar' ? 'entrar' : 'esqueci a senha'}</p>
      <h1 id="entrar-titulo" className="titulo-1">{modo === 'esqueci' ? 'Senha nova, então.' : modo === 'entrar' ? 'Que bom te ver.' : titulo ?? 'Quem é você?'}</h1>

      {comOutros && (
        <div className="conta-entradas">
          {ENTRADAS.includes('google') && (
            <button className="botao secundario conta-provedor" onClick={() => comProvedor('google')}>
              <MarcaGoogle /> continuar com Google
            </button>
          )}
          {ENTRADAS.includes('apple') && (
            <button className="botao secundario conta-provedor" onClick={() => comProvedor('apple')}>
              <MarcaApple /> continuar com Apple
            </button>
          )}
          <p className="conta-ou corpo-pequeno">ou com e-mail</p>
        </div>
      )}

      <form className="conta-form" onSubmit={enviar} noValidate>
        <label className="so-leitor" htmlFor="conta-email">e-mail</label>
        <input id="conta-email" className="campo" type="email" autoComplete="email" required
          placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        {modo !== 'esqueci' && (
          <>
            <label className="so-leitor" htmlFor="conta-senha">senha</label>
            <input id="conta-senha" className="campo" type="password" minLength={8} required
              autoComplete={modo === 'criar' ? 'new-password' : 'current-password'}
              placeholder="senha · 8 letras ou mais" value={senha} onChange={(e) => setSenha(e.target.value)} />
          </>
        )}
        <button className="botao" type="submit" disabled={indo}>
          {modo === 'criar' ? 'criar conta' : modo === 'entrar' ? 'entrar' : 'mandar o link'}
        </button>
      </form>

      {aviso && <p className={`corpo-pequeno conta-aviso ${aviso.erro ? 'erro' : ''}`} role={aviso.erro ? 'alert' : 'status'}>{aviso.texto}</p>}

      <div className="conta-trocas">
        {modo === 'criar' && <button className="botao discreto" onClick={() => { setModo('entrar'); setAviso(null); }}>já tenho conta · entrar</button>}
        {modo === 'entrar' && (
          <>
            <button className="botao discreto" onClick={() => { setModo('esqueci'); setAviso(null); }}>esqueci a senha</button>
            <button className="botao discreto" onClick={() => { setModo('criar'); setAviso(null); }}>ainda não tenho conta</button>
          </>
        )}
        {modo === 'esqueci' && <button className="botao discreto" onClick={() => { setModo('entrar'); setAviso(null); }}>voltar para entrar</button>}
      </div>

      <p className="margem conta-nota">a conta fica aberta neste aparelho até você sair.</p>
    </section>
  );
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
function MarcaGoogle() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function MarcaApple() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden fill="currentColor">
      <path d="M16.37 12.6c-.02-2.2 1.8-3.26 1.88-3.31-1.02-1.5-2.62-1.7-3.19-1.72-1.36-.14-2.65.8-3.34.8-.69 0-1.75-.78-2.88-.76-1.48.02-2.85.86-3.61 2.19-1.54 2.67-.39 6.62 1.11 8.79.73 1.06 1.6 2.25 2.75 2.2 1.1-.04 1.52-.71 2.85-.71 1.33 0 1.71.71 2.88.69 1.19-.02 1.94-1.08 2.67-2.14.84-1.23 1.19-2.42 1.21-2.48-.03-.01-2.32-.89-2.34-3.54zM14.17 6.13c.61-.74 1.02-1.76.91-2.78-.88.04-1.94.58-2.57 1.32-.56.65-1.06 1.7-.92 2.7.98.08 1.97-.5 2.58-1.24z" />
    </svg>
  );
}
