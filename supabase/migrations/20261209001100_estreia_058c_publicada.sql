-- miolo. · a estreia do 058c sai (conferência de fatos aprovada pela Ju em 9 dez, 12h52).
--
-- Roda depois de 20261209001000_primeira_vez_058c.sql.
-- 1. Os dois cartões que esperavam a conferência ficam revisados, por quem revisou o resto da estreia.
-- 2. Os seis cartões da estreia ficam publicados.
-- 3. A estreia nova é congelada em edicoes.conteudo, como publicar_edicao faz: é isso que o app baixa.
-- 4. Sai o que ficou sem uso, só se ninguém tiver tocado nele.

update public.itens i set
  situacao = 'revisado',
  revisado_por = r.revisado_por,
  revisado_em = now()
from (select revisado_por from public.itens where id = 'a1f4d771-a267-4e54-b1f3-d0f2e91b3f0a') r
where i.id in ('9dcef5c3-9aac-4697-8210-d765ad5b8ce8', '1a8db8b7-8ab9-4961-914e-8b001e5d79ea')
  and i.situacao = 'rascunho';

update public.itens set situacao = 'publicado'
where id in (select item from public.edicao_itens where edicao = '2026-12-09')
  and situacao in ('revisado', 'publicado');

update public.edicoes set conteudo = interno.montar_edicao(data)
where data = '2026-12-09' and estreia;

delete from public.itens i
where i.id = '2e85f07c-6ffc-41e0-92a9-54add38f623f'
  and not exists (select 1 from public.edicao_itens where item = i.id)
  and not exists (select 1 from public.feitos where item = i.id)
  and not exists (select 1 from public.guardados where item = i.id)
  and not exists (select 1 from public.escolhas where item = i.id)
  and not exists (select 1 from public.criacoes where item = i.id)
  and not exists (select 1 from public.relatos where item = i.id)
  and not exists (select 1 from public.itens where colheita_de = i.id);

delete from public.formatos f
where f.slug = 'como-funciona-o-miolo'
  and not exists (select 1 from public.itens where formato = f.slug)
  and not exists (select 1 from public.xodos where formato = f.slug);
