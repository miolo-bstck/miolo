import { createClient } from '@supabase/supabase-js';

// Endereço e chave publicável do projeto "miolo" (São Paulo).
// A chave publicável pode ficar no app: quem protege os dados são as regras do banco.
// Chave secreta nunca entra aqui nem no repositório.
const url = import.meta.env.VITE_SUPABASE_URL ?? 'https://pjoqjwmemzsybrrxpoot.supabase.co';
const chave = import.meta.env.VITE_SUPABASE_CHAVE_PUBLICAVEL ?? 'sb_publishable_nVqVn1CZNFiYRNlEBDKM0Q_D82nZcMM';

export const banco = createClient(url, chave, {
  auth: { persistSession: true, autoRefreshToken: true },
});
