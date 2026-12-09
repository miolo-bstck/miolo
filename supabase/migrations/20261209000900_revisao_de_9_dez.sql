-- miolo. · revisão do banco de 9 dez (conta nova), depois dos passos 1 a 3.
-- Nada aqui muda dado de ninguém. São três ajustes que os avisos do Supabase e a revisão apontaram.

-- 1. Índices nas chaves estrangeiras que ainda não tinham (aviso de desempenho do Supabase).
--    Com poucas pessoas não faz diferença; com muitas, a busca e o apagar conta ficam rápidos.
create index if not exists feitos_edicao on public.feitos (edicao);
create index if not exists feitos_item on public.feitos (item);
create index if not exists guardados_pessoa_edicao on public.guardados (pessoa, edicao);
create index if not exists guardados_item on public.guardados (item);
create index if not exists guardados_edicao on public.guardados (edicao);
create index if not exists criacoes_item on public.criacoes (item);
create index if not exists criacoes_edicao on public.criacoes (edicao);
create index if not exists edicao_itens_item on public.edicao_itens (item);
create index if not exists escolhas_item on public.escolhas (item);
create index if not exists relatos_pessoa on public.relatos (pessoa);
create index if not exists relatos_item on public.relatos (item);
create index if not exists livros_pessoa on public.livros (pessoa);
create index if not exists inscricoes_aviso_pessoa on public.inscricoes_aviso (pessoa);
create index if not exists xodos_formato on public.xodos (formato);
create index if not exists formatos_area on public.formatos (area);
create index if not exists itens_colheita_de on public.itens (colheita_de);
create index if not exists itens_revisado_por on public.itens (revisado_por);

-- 2. A contagem das escolhas de um toque segue a regra da casa: o poder de dono mora no schema
--    interno e a porta pública só repassa. Como agora só quem tem conta vê o app, só quem tem
--    conta vê a contagem. Continua devolvendo só números somados; Os dois lados não mostra nada.
create function interno.contagem_escolhas(p_item uuid)
returns table (opcao smallint, total bigint)
language sql stable security definer set search_path = '' as $$
  select e.opcao, count(*)::bigint
  from public.escolhas e
  join public.itens i on i.id = e.item
  where e.item = p_item and i.formato <> 'os-dois-lados'
  group by e.opcao
  order by e.opcao;
$$;
revoke all on function interno.contagem_escolhas(uuid) from public, anon;
grant execute on function interno.contagem_escolhas(uuid) to authenticated;

create or replace function public.contagem_escolhas(p_item uuid)
returns table (opcao smallint, total bigint)
language sql stable security invoker set search_path = '' as $$
  select * from interno.contagem_escolhas(p_item);
$$;
revoke all on function public.contagem_escolhas(uuid) from public, anon;
grant execute on function public.contagem_escolhas(uuid) to authenticated;

-- 3. Os formatos que já têm módulo na banca passam a "ativo" (como manda o README).
update public.formatos set situacao = 'ativo'
where slug in ('palavra-do-dia', 'quatro-de-quatro', 'pergunta-de-levar', 'como-funciona-o-miolo');
