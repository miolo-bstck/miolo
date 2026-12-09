import { useEffect, useRef, useState, type FormEvent } from 'react';
import { banco } from '../dados/supabase';
import { Assinatura, Azulejado } from '../moldura/Kit';
import { apagarConta, baixarTudo, lerNome, salvarNome } from './dados';
import { Entrar, SenhaNova } from './Entrar';
import { useConta } from './sessao';

// O destino "seu miolo": entrar (A5), o nome (A6) e a conta (042: baixar tudo, apagar a conta).
export function SeuMiolo() {
  const { sessao, carregando, recuperandoSenha, mudarNome } = useConta();
  const [nome, setNomeAqui] = useState<string | null>(null);   // null: ainda lendo
  const setNome = (n: string) => { setNomeAqui(n); mudarNome(n); };
  const [apagada, setApagada] = useState(false);
  const pessoa = sessao?.user.id;

  useEffect(() => {
    let vivo = true;
    if (pessoa) lerNome().then((n) => { if (vivo) setNomeAqui(n); });
    return () => { vivo = false; };
  }, [pessoa]);

  if (carregando) return null;
  if (apagada) return <section className="conta-tela"><h1 className="titulo-1">Conta apagada.</h1><p>Tudo o que era seu saiu do miolo. A edição de hoje continua aqui, sem conta.</p></section>;
  if (!sessao || !pessoa) return <Entrar />;
  if (recuperandoSenha) return <SenhaNova />;
  if (nome === null) return null;
  if (nome === '') return <ComoTeChamar pessoa={pessoa} aoTerminar={setNome} />;
  return <Conta pessoa={pessoa} email={sessao.user.email} nome={nome} aoMudarNome={setNome} aoApagar={() => setApagada(true)} />;
}

// Como a gente te chama? (058c): o azulejo de flor diz "Bom dia, Nome." enquanto a pessoa digita.
export function ComoTeChamar({ pessoa, aoTerminar, inicial = '' }: { pessoa: string; aoTerminar: (n: string) => void; inicial?: string }) {
  const [nome, setNome] = useState(inicial);
  const [erro, setErro] = useState(false);
  const [tremendo, setTremendo] = useState(false);
  const [pulo, setPulo] = useState(false);
  const campo = useRef<HTMLInputElement>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim()) { setTremendo(false); requestAnimationFrame(() => setTremendo(true)); campo.current?.focus(); return; }
    if (await salvarNome(pessoa, nome)) aoTerminar(nome.trim());
    else setErro(true);
  }

  return (
    <section className="pv centro" aria-labelledby="nome-titulo">
      <div className="previa-n" aria-hidden>
        <Azulejado nome="flor" modulo={100} />
        <div className={`pl ${pulo ? 'pulo' : ''}`} onAnimationEnd={() => setPulo(false)}>{nome.trim() ? `Bom dia, ${nome.trim()}.` : 'Bom dia.'}</div>
      </div>
      <h1 id="nome-titulo">Como a gente te chama?</h1>
      <p>É assim que o miolo vai te dar bom dia.</p>
      <form onSubmit={enviar} noValidate>
        <div className={`campo-c ${tremendo ? 'tremendo' : ''}`} onAnimationEnd={() => setTremendo(false)}>
          <label className="so-leitor" htmlFor="conta-nome">nome ou apelido</label>
          <div className="caixa"><input ref={campo} id="conta-nome" autoComplete="given-name" maxLength={40} placeholder="seu nome ou apelido"
            value={nome} onChange={(e) => { setNome(e.target.value); setPulo(true); }} /></div>
        </div>
        <button className="pv-btn cheio" type="submit">é assim</button>
      </form>
      {erro && <p className="aviso-c" role="alert">Não deu para guardar o nome agora. Tente de novo em instantes.</p>}
    </section>
  );
}

function saudacao(): string {
  const h = new Date().getHours();
  return h < 12 ? 'bom dia' : h < 18 ? 'boa tarde' : 'boa noite';
}

function Conta({ pessoa, email, nome, aoMudarNome, aoApagar }: {
  pessoa: string; email?: string; nome: string; aoMudarNome: (n: string) => void; aoApagar: () => void;
}) {
  const [editando, setEditando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [ola] = useState(saudacao);

  if (editando) return <ComoTeChamar pessoa={pessoa} inicial={nome} aoTerminar={(n) => { aoMudarNome(n); setEditando(false); }} />;

  async function baixar() {
    setOcupado(true); setAviso(null);
    if (!await baixarTudo(pessoa, email)) setAviso('Não deu para juntar tudo agora. Tente de novo em instantes.');
    setOcupado(false);
  }

  async function apagar() {
    setOcupado(true); setAviso(null);
    if (await apagarConta(pessoa)) aoApagar();
    else { setAviso('Não deu para apagar a conta agora. Nada foi apagado. Tente de novo em instantes.'); setOcupado(false); }
  }

  return (
    <section className="conta-tela" aria-labelledby="conta-titulo">
      <Assinatura altura={44} />
      <h1 id="conta-titulo" className="titulo-1">{ola}, {nome}.</h1>

      <div className="conta-bloco">
        <p className="rotulo conta-rotulo">conta</p>
        <dl className="conta-dados">
          <div><dt className="corpo-pequeno">nome</dt><dd>{nome} <button className="botao discreto" onClick={() => setEditando(true)}>trocar</button></dd></div>
          <div><dt className="corpo-pequeno">e-mail</dt><dd>{email}</dd></div>
        </dl>
      </div>

      <div className="conta-bloco">
        <p className="rotulo conta-rotulo">o que é seu</p>
        <p className="corpo-pequeno">Um arquivo com tudo o que o miolo guarda de você: respostas, feitos, ajustes e criações.</p>
        <button className="botao secundario" onClick={baixar} disabled={ocupado}>baixar tudo o que é meu</button>
      </div>

      <div className="conta-bloco">
        <button className="botao secundario" onClick={() => banco.auth.signOut({ scope: 'local' })} disabled={ocupado}>sair</button>
        {!confirmando && <button className="botao discreto" onClick={() => setConfirmando(true)}>apagar minha conta</button>}
        {confirmando && (
          <div className="conta-apagar" role="group" aria-labelledby="apagar-titulo">
            <p id="apagar-titulo" className="titulo-cartao">Apagar a conta?</p>
            <p className="corpo-pequeno">Vão junto o seu álbum, os almanaques e tudo o que você guardou. Não tem volta. Se quiser, baixe tudo antes.</p>
            <div className="conta-apagar-botoes">
              <button className="botao" onClick={apagar} disabled={ocupado}>apagar de vez</button>
              <button className="botao discreto" onClick={() => setConfirmando(false)} disabled={ocupado}>não apagar</button>
            </div>
          </div>
        )}
      </div>

      {aviso && <p className="corpo-pequeno conta-aviso erro" role="alert">{aviso}</p>}
    </section>
  );
}
