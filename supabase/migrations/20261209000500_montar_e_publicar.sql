-- miolo. · montar, conferir (prova) e publicar a edição (caderno 200, "Publicação"; caderno 201).
-- A edição é uma só para todos e mora em edicoes.conteudo. Este arquivo escreve o objeto
-- que o app baixa; o formato é o de src/edicao/tipos.ts (Edicao). Mudou um, muda o outro.

-- Monta o objeto da edição a partir das tabelas de produção. Não grava nada.
create function interno.montar_edicao(dia date) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'data', e.data,
    'numero', e.numero,
    'tipo', e.tipo,
    'par', e.par,
    'capa', e.capa,
    'itens', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'id', i.id,
        'formato', i.formato,
        'area', f.area,
        'momento', ei.momento,
        'desde', ei.desde_versao,
        'minutos', f.minutos,
        'titulo', i.titulo,
        'abertura', i.abertura,
        'miolo', i.miolo,
        'fecho', i.fecho,
        'praIrAlem', i.pra_ir_alem,
        'conteudo', i.conteudo,
        'versaoMolde', i.versao_molde
      )) || jsonb_build_object('fontes', coalesce((
        select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
          'url', fo.url, 'titulo', fo.titulo, 'tipo', fo.tipo, 'selo', fo.selo, 'consultadoEm', fo.consultado_em
        )) order by fo.criado_em)
        from public.fontes fo where fo.item = i.id
      ), '[]'::jsonb)) order by ei.ordem)
      from public.edicao_itens ei
      join public.itens i on i.id = ei.item
      join public.formatos f on f.slug = i.formato
      where ei.edicao = e.data
    ), '[]'::jsonb)
  )
  from public.edicoes e
  where e.data = dia;
$$;
revoke all on function interno.montar_edicao(date) from public, anon, authenticated;

-- A prova: a casa vê a edição como vai sair, antes de publicar.
create function interno.ver_prova(dia date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not interno.e_da_casa() then
    raise exception 'A prova é só para a casa.';
  end if;
  return interno.montar_edicao(dia);
end;
$$;
revoke all on function interno.ver_prova(date) from public, anon;
grant execute on function interno.ver_prova(date) to authenticated;

-- Publicar: congela o objeto em edicoes.conteudo. Só a casa, só com tudo revisado.
create function interno.publicar_edicao(dia date) returns void
language plpgsql security definer set search_path = '' as $$
declare
  faltando int;
begin
  if not interno.e_da_casa() then
    raise exception 'Só a casa publica.';
  end if;
  if not exists (select 1 from public.edicoes where data = dia) then
    raise exception 'Não há edição montada para %.', dia;
  end if;
  if not exists (select 1 from public.edicao_itens where edicao = dia) then
    raise exception 'A edição de % está sem itens.', dia;
  end if;
  select count(*) into faltando
    from public.edicao_itens ei join public.itens i on i.id = ei.item
    where ei.edicao = dia and i.situacao not in ('revisado', 'no_estoque', 'publicado');
  if faltando > 0 then
    raise exception '% item(ns) da edição ainda sem revisão.', faltando;
  end if;

  update public.edicoes
    set conteudo = interno.montar_edicao(dia), situacao = 'publicada', publicada_em = now()
    where data = dia;
  update public.itens i
    set situacao = 'publicado', exibicoes = exibicoes + 1, ultima_exibicao = dia
    from public.edicao_itens ei
    where ei.edicao = dia and ei.item = i.id;
end;
$$;
revoke all on function interno.publicar_edicao(date) from public, anon;
grant execute on function interno.publicar_edicao(date) to authenticated;

-- As portas que o app enxerga, sem poder extra.
create function public.ver_prova(dia date) returns jsonb
language sql stable security invoker set search_path = '' as $$ select interno.ver_prova(dia); $$;
revoke all on function public.ver_prova(date) from public, anon;
grant execute on function public.ver_prova(date) to authenticated;

create function public.publicar_edicao(dia date) returns void
language sql security invoker set search_path = '' as $$ select interno.publicar_edicao(dia); $$;
revoke all on function public.publicar_edicao(date) from public, anon;
grant execute on function public.publicar_edicao(date) to authenticated;
