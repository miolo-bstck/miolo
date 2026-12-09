import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { banco } from '../dados/supabase';
import { lerNome } from './dados';

// A conta fica aberta no aparelho até a pessoa sair (026, A5).
// Este contexto diz a qualquer tela se há alguém dentro, e abre a folha de "guardar no álbum" (A4).

interface Conta {
  sessao: Session | null;
  nome: string;                   // como a pessoa quer ser chamada (A6); vazio sem conta
  mudarNome: (n: string) => void;
  carregando: boolean;
  recuperandoSenha: boolean;      // voltou do e-mail de "esqueci a senha"
  fimDaRecuperacao: () => void;
  folhaAberta: boolean;
  pedirConta: () => void;         // abre a folha A4
  fecharFolha: () => void;
}

const ContextoDaConta = createContext<Conta | null>(null);

export function ProvedorDaConta({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [recuperandoSenha, setRecuperandoSenha] = useState(false);
  const [folhaAberta, setFolhaAberta] = useState(false);
  const [nome, setNome] = useState('');
  const pessoa = sessao?.user.id;

  useEffect(() => {
    let vivo = true;
    if (pessoa) lerNome().then((n) => { if (vivo) setNome(n); });
    return () => { vivo = false; };
  }, [pessoa]);

  useEffect(() => {
    banco.auth.getSession().then(({ data }) => { setSessao(data.session); setCarregando(false); });
    const { data } = banco.auth.onAuthStateChange((evento, s) => {
      setSessao(s);
      if (evento === 'PASSWORD_RECOVERY') setRecuperandoSenha(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <ContextoDaConta.Provider value={{
      sessao, nome: sessao ? nome : '', mudarNome: setNome, carregando, recuperandoSenha,
      fimDaRecuperacao: () => setRecuperandoSenha(false),
      folhaAberta, pedirConta: () => setFolhaAberta(true), fecharFolha: () => setFolhaAberta(false),
    }}>
      {children}
    </ContextoDaConta.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useConta(): Conta {
  const c = useContext(ContextoDaConta);
  if (!c) throw new Error('useConta fora do ProvedorDaConta');
  return c;
}
