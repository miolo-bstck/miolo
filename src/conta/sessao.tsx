import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { banco } from '../dados/supabase';
import { lerNome } from './dados';
import { ligarSincronizacao } from './sincronizar';

// A conta fica aberta no aparelho até a pessoa sair (026, A5).
// Este contexto diz a qualquer tela se há alguém dentro, e abre a folha de "guardar no álbum" (A4).

interface Conta {
  sessao: Session | null;
  nome: string;                   // como a pessoa quer ser chamada (A6); vazio sem conta
  nomeLido: boolean;              // com conta: já leu o nome no banco (vazio = ainda não escolheu)
  mudarNome: (n: string) => void;
  carregando: boolean;
  recuperandoSenha: boolean;      // voltou do e-mail de "esqueci a senha"
  fimDaRecuperacao: () => void;
  folhaAberta: boolean;
  notaDaFolha: string;            // o que a pessoa escreveu e quer guardar (vai no bilhete da folha)
  pedirConta: (nota?: string) => void;   // abre a folha "Guardar no seu álbum?"
  fecharFolha: () => void;
}

const ContextoDaConta = createContext<Conta | null>(null);

export function ProvedorDaConta({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [recuperandoSenha, setRecuperandoSenha] = useState(false);
  const [folhaAberta, setFolhaAberta] = useState(false);
  const [notaDaFolha, setNotaDaFolha] = useState('');
  const [lido, setLido] = useState<{ pessoa: string; nome: string } | null>(null);
  const pessoa = sessao?.user.id;
  // O nome lido vale só para a pessoa que está dentro agora.
  // Enquanto o banco não responde, vale o nome guardado no aparelho (a manhã sem internet não espera).
  const nome = pessoa && lido?.pessoa === pessoa ? lido.nome : pessoa ? localStorage.getItem('miolo:nome') : null;
  const setNome = (n: string) => { if (pessoa) setLido({ pessoa, nome: n }); };

  // Com alguém dentro, o que a pessoa faz vai e volta do banco.
  useEffect(() => (pessoa ? ligarSincronizacao() : undefined), [pessoa]);

  useEffect(() => {
    let vivo = true;
    if (pessoa) lerNome().then((n) => { if (vivo) setLido({ pessoa, nome: n }); });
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
      sessao, nome: sessao ? nome ?? '' : '', nomeLido: !!sessao && nome !== null, mudarNome: setNome, carregando, recuperandoSenha,
      fimDaRecuperacao: () => setRecuperandoSenha(false),
      folhaAberta, notaDaFolha,
      pedirConta: (nota?: string) => { setNotaDaFolha(nota ?? ''); setFolhaAberta(true); },
      fecharFolha: () => setFolhaAberta(false),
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
