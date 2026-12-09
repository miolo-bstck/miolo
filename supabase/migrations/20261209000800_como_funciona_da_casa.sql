-- miolo. · o Como funciona da estreia ganha formato próprio (caderno 026; achado de 9 dez, conta nova).
--
-- O caderno 053 tem um "Como funciona" de Política (como as instituições funcionam), com o slug
-- como-funciona (migração 2). A migração 6 tentou criar o Como funciona da casa com o mesmo slug
-- e, por causa do "on conflict do nothing", não criou nada: a estreia ficou usando o formato de
-- Política, com a área e os minutos dele. Aqui os dois se separam. O de Política fica como estava.

insert into public.formatos (slug, nome, area, tipo, minutos, camada, intervalo_minimo_dias, producao, caderno, situacao)
values ('como-funciona-o-miolo', 'Como funciona o miolo', 'miolo', 'leitura', 2, 'raro', 0, 'autoral', 26, 'aprovado')
on conflict (slug) do nothing;

-- O item da estreia passa para o formato da casa.
update public.itens set formato = 'como-funciona-o-miolo'
where formato = 'como-funciona'
  and id in (select ei.item from public.edicao_itens ei join public.edicoes e on e.data = ei.edicao where e.estreia);

-- A estreia publicada é montada de novo, já com o formato certo. Nada mais muda nela.
update public.edicoes set conteudo = interno.montar_edicao(data)
where estreia and conteudo is not null;
