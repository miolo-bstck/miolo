-- miolo. · o que a edição de estreia pede (caderno 026, prancha 03; curadoria de 9 dez, 2h32).

-- 1. O momento "pra saber", só da estreia por enquanto.
alter type public.momento add value if not exists 'pra_saber';

-- 2. "Como funciona" é da casa, não de uma das dez áreas: ganha a área "o miolo".
insert into public.areas (slug, nome, azulejo, selo, ordem) values ('miolo', 'O miolo', 'confete', null, 11)
on conflict (slug) do nothing;
insert into public.formatos (slug, nome, area, tipo, minutos, camada, intervalo_minimo_dias, producao, caderno, situacao)
values ('como-funciona', 'Como funciona', 'miolo', 'leitura', 2, 'raro', 0, 'autoral', 26, 'aprovado')
on conflict (slug) do nothing;

-- 3. Conferir um item na prova: só a casa, e quem confere assina.
create function interno.marcar_revisado(qual uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not interno.e_da_casa() then
    raise exception 'Só a casa confere.';
  end if;
  update public.itens
    set situacao = 'revisado', revisado_por = auth.uid(), revisado_em = now()
    where id = qual and situacao in ('ideia', 'rascunho');
end;
$$;
revoke all on function interno.marcar_revisado(uuid) from public, anon;
grant execute on function interno.marcar_revisado(uuid) to authenticated;

create function public.marcar_revisado(qual uuid) returns void
language sql security invoker set search_path = '' as $$ select interno.marcar_revisado(qual); $$;
revoke all on function public.marcar_revisado(uuid) from public, anon;
grant execute on function public.marcar_revisado(uuid) to authenticated;

-- 4. A prova passa a dizer quais itens ainda esperam a conferência.
create or replace function interno.ver_prova(dia date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not interno.e_da_casa() then
    raise exception 'A prova é só para a casa.';
  end if;
  return interno.montar_edicao(dia) || jsonb_build_object('pendentes', coalesce((
    select jsonb_agg(i.id)
    from public.edicao_itens ei join public.itens i on i.id = ei.item
    where ei.edicao = dia and i.situacao in ('ideia', 'rascunho')
  ), '[]'::jsonb));
end;
$$;
