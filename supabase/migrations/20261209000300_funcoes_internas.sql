-- miolo. · banco · migração 3: funções de bastidor fora da API pública
-- e_da_casa() e nova_pessoa() rodam com poder de dono; ninguém de fora deve chamá-las.
-- contagem_escolhas() continua pública de propósito: só devolve números somados.

create schema if not exists interno;
revoke all on schema interno from public, anon, authenticated;
grant usage on schema interno to authenticated;

alter function public.e_da_casa() set schema interno;
alter function public.nova_pessoa() set schema interno;
revoke all on function interno.e_da_casa() from public, anon;
grant execute on function interno.e_da_casa() to authenticated;
revoke all on function interno.nova_pessoa() from public, anon, authenticated;
