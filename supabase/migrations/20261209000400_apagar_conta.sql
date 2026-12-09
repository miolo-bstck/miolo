-- miolo. · apagar a própria conta (caderno 201; política do 042: "conta apagada some em até 30 dias").
-- A conta some na hora. Perfil, ajustes, xodós, feitos, guardados, criações, escolhas,
-- relatos, livros e avisos vão junto, porque todos apontam para auth.users com "on delete cascade".
-- As cópias de segurança guardam o que havia por até 30 dias e depois expiram sozinhas.
-- Os arquivos dos cofres são apagados pelo app antes, com as regras da própria pessoa.

-- Com poder de dono, no schema interno. Só apaga quem está chamando: não recebe nenhum id.
create function interno.apagar_conta() returns void
language plpgsql security definer set search_path = '' as $$
declare
  quem uuid := auth.uid();
begin
  if quem is null then
    raise exception 'Só dá para apagar a conta estando dentro dela.';
  end if;
  delete from auth.users where id = quem;
end;
$$;
revoke all on function interno.apagar_conta() from public, anon;
grant execute on function interno.apagar_conta() to authenticated;

-- A porta que o app enxerga: roda com os direitos de quem chama e só repassa o pedido.
create function public.apagar_minha_conta() returns void
language sql security invoker set search_path = '' as $$
  select interno.apagar_conta();
$$;
revoke all on function public.apagar_minha_conta() from public, anon;
grant execute on function public.apagar_minha_conta() to authenticated;
