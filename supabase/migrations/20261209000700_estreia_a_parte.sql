-- miolo. · a estreia é uma edição à parte (curadoria de 9 dez, 3h08).
-- Quem chega faz a estreia, sempre a mesma, em qualquer dia. Ela não entra na série:
-- não tem número e não é a edição do dia. Feita a estreia, a pessoa recebe a edição do dia, igual para todos.

alter table public.edicoes add column estreia boolean not null default false;
alter table public.edicoes alter column numero drop not null;
alter table public.edicoes add constraint serie_tem_numero check (estreia or numero is not null);

-- Com conta, o miolo lembra que a pessoa já fez a estreia, em qualquer aparelho.
alter table public.perfis add column estreia_feita_em timestamptz;

-- O objeto que o app baixa passa a dizer se é a estreia.
create or replace function interno.montar_edicao(dia date) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'data', e.data,
    'numero', e.numero,
    'estreia', e.estreia,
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

-- A estreia de 9 de dezembro sai da série: perde o número e vira a estreia.
update public.edicoes
  set estreia = true, numero = null,
      conteudo = case when conteudo is null then null else conteudo || '{"estreia": true, "numero": null}'::jsonb end
  where data = '2026-12-09';
