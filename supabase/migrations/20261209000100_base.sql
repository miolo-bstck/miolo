-- miolo. · banco · migração 1: a base
-- Duas metades que não se misturam (caderno 200, decisão 4):
--   PRODUÇÃO: o que a casa faz e é igual para todo mundo (áreas, formatos, itens, edições).
--   USO: o que é de cada pessoa (ajustes, xodó, feitos, álbum, criações, escolhas).
-- Toda tabela nasce com regra de acesso ligada (decisão 7).

-- ============================================================
-- Tipos
-- ============================================================
create type public.par as enum ('anil', 'jabuticaba', 'mata', 'urucum', 'igarape');
create type public.camada as enum ('ancora', 'rotativo', 'raro', 'sabado');
create type public.producao as enum ('automatico', 'ia_com_revisao', 'revisao_rigorosa', 'banco_em_lote', 'banco_finito', 'autoral');
create type public.situacao_formato as enum ('em_criacao', 'aprovado', 'ativo', 'pausado');
create type public.situacao_item as enum ('ideia', 'rascunho', 'revisado', 'no_estoque', 'publicado');
create type public.tipo_edicao as enum ('comum', 'sexta', 'sabado', 'domingo');
create type public.situacao_edicao as enum ('montada', 'conferida', 'publicada');
create type public.momento as enum ('pra_comecar', 'pra_jogar', 'pra_pensar', 'pra_levar');
create type public.selo_certeza as enum ('tem_fonte', 'hipotese', 'disputada', 'lenda');
create type public.tipo_fonte as enum ('oficial', 'cientifica', 'acervo', 'referencia');

-- ============================================================
-- Quem é da casa
-- ============================================================
create table public.equipe (
  pessoa uuid primary key references auth.users (id) on delete cascade,
  papel text not null default 'casa' check (papel in ('casa')),
  criado_em timestamptz not null default now()
);
alter table public.equipe enable row level security;

create function public.e_da_casa() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipe where pessoa = (select auth.uid()));
$$;

create policy "a casa se vê" on public.equipe for select to authenticated
  using ((select public.e_da_casa()));

-- O dia, sempre no horário de Brasília.
create function public.hoje() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Sao_Paulo')::date;
$$;

create function public.tocar_atualizado_em() returns trigger
language plpgsql set search_path = '' as $$
begin new.atualizado_em := now(); return new; end;
$$;

-- ============================================================
-- PRODUÇÃO
-- ============================================================
create table public.areas (
  slug text primary key,
  nome text not null,
  azulejo text,              -- nome da peça em src/kit/azulejos
  selo text,                 -- nome da peça em src/kit/selos
  ordem smallint not null
);

create table public.formatos (
  slug text primary key,
  nome text not null,
  area text not null references public.areas (slug),
  tipo text not null,                         -- jogo, leitura, escrever, fazer, conversa, fora da tela
  minutos smallint not null check (minutos > 0),
  camada public.camada not null,
  intervalo_minimo_dias smallint not null check (intervalo_minimo_dias >= 0),
  producao public.producao not null,
  caderno smallint,                            -- o caderno da tela aprovada (100 em diante)
  situacao public.situacao_formato not null default 'em_criacao',
  versao_molde smallint not null default 1,   -- versão do molde do conteúdo próprio
  molde jsonb,                                -- esquema do conteúdo próprio do formato
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create trigger formatos_atualizado before update on public.formatos
  for each row execute function public.tocar_atualizado_em();

create table public.itens (
  id uuid primary key default gen_random_uuid(),
  formato text not null references public.formatos (slug),
  situacao public.situacao_item not null default 'ideia',
  titulo text,
  abertura text,
  miolo text,
  fecho text,
  pra_ir_alem text,
  pergunta_recapitulacao text,
  conteudo jsonb not null default '{}'::jsonb,   -- o que é próprio do formato (grade, solução, opções)
  versao_molde smallint not null default 1,
  tema text[] not null default '{}',
  colheita_de uuid references public.itens (id), -- plantar hoje, colher amanhã
  revisado_por uuid references auth.users (id),
  revisado_em timestamptz,
  exibicoes integer not null default 0,
  ultima_exibicao date,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  -- IA rascunha, nunca publica: nada sai de rascunho sem revisão.
  constraint revisado_tem_revisor check (
    situacao in ('ideia', 'rascunho') or (revisado_por is not null and revisado_em is not null)
  )
);
create index itens_formato_situacao on public.itens (formato, situacao);
create trigger itens_atualizado before update on public.itens
  for each row execute function public.tocar_atualizado_em();

create table public.fontes (
  id uuid primary key default gen_random_uuid(),
  item uuid not null references public.itens (id) on delete cascade,
  url text not null,
  titulo text,
  tipo public.tipo_fonte not null,
  selo public.selo_certeza not null default 'tem_fonte',
  consultado_em date not null,   -- regra do 131: dado que muda leva a data da coleta
  criado_em timestamptz not null default now()
);
create index fontes_item on public.fontes (item);

create table public.licencas (
  id uuid primary key default gen_random_uuid(),
  item uuid not null references public.itens (id) on delete cascade,
  descricao text not null,
  credito text not null,
  licenca text not null,
  url text not null
);
create index licencas_item on public.licencas (item);

create table public.edicoes (
  data date primary key,
  numero integer not null unique,
  tipo public.tipo_edicao not null default 'comum',
  par public.par not null,
  capa jsonb not null default '{}'::jsonb,
  situacao public.situacao_edicao not null default 'montada',
  -- A edição pronta, congelada na publicação: é isto que o app baixa.
  conteudo jsonb,
  publicada_em timestamptz,
  criado_em timestamptz not null default now(),
  constraint publicada_tem_conteudo check (situacao <> 'publicada' or (conteudo is not null and publicada_em is not null))
);

create table public.edicao_itens (
  edicao date not null references public.edicoes (data) on delete cascade,
  item uuid not null references public.itens (id),
  ordem smallint not null,
  momento public.momento not null,
  desde_versao smallint not null check (desde_versao in (15, 30, 45, 60)),
  primary key (edicao, item)
);

create table public.calendario (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  tipo text not null check (tipo in ('data_especial', 'estacao', 'tema_da_sexta')),
  titulo text not null,
  nota text
);
create index calendario_data on public.calendario (data);

-- Regras da produção: só a casa mexe; o público só lê edição publicada até hoje.
alter table public.areas enable row level security;
alter table public.formatos enable row level security;
alter table public.itens enable row level security;
alter table public.fontes enable row level security;
alter table public.licencas enable row level security;
alter table public.edicoes enable row level security;
alter table public.edicao_itens enable row level security;
alter table public.calendario enable row level security;

create policy "todos leem as áreas" on public.areas for select to anon, authenticated using (true);
create policy "todos leem os formatos" on public.formatos for select to anon, authenticated using (true);
create policy "a casa cuida das áreas" on public.areas for all to authenticated
  using ((select public.e_da_casa())) with check ((select public.e_da_casa()));
create policy "a casa cuida dos formatos" on public.formatos for all to authenticated
  using ((select public.e_da_casa())) with check ((select public.e_da_casa()));
create policy "a casa cuida dos itens" on public.itens for all to authenticated
  using ((select public.e_da_casa())) with check ((select public.e_da_casa()));
create policy "a casa cuida das fontes" on public.fontes for all to authenticated
  using ((select public.e_da_casa())) with check ((select public.e_da_casa()));
create policy "a casa cuida das licenças" on public.licencas for all to authenticated
  using ((select public.e_da_casa())) with check ((select public.e_da_casa()));
create policy "a casa cuida do calendário" on public.calendario for all to authenticated
  using ((select public.e_da_casa())) with check ((select public.e_da_casa()));
create policy "a casa cuida da montagem" on public.edicao_itens for all to authenticated
  using ((select public.e_da_casa())) with check ((select public.e_da_casa()));
create policy "a casa cuida das edições" on public.edicoes for all to authenticated
  using ((select public.e_da_casa())) with check ((select public.e_da_casa()));
create policy "todos leem a edição publicada" on public.edicoes for select to anon, authenticated
  using (situacao = 'publicada' and data <= (select public.hoje()));

-- ============================================================
-- USO
-- ============================================================
create table public.perfis (
  pessoa uuid primary key references auth.users (id) on delete cascade,
  nome text,
  criado_em timestamptz not null default now()
);

create table public.ajustes (
  pessoa uuid primary key references auth.users (id) on delete cascade,
  tempo smallint not null default 30 check (tempo in (15, 30, 45, 60)),
  hora_aviso time,
  domingo_leve boolean not null default true,
  tema text not null default 'sistema' check (tema in ('sistema', 'dia', 'noite')),
  tamanho_letra smallint not null default 2 check (tamanho_letra between 1 and 3),
  movimento_reduzido boolean not null default false,
  atualizado_em timestamptz not null default now()
);
create trigger ajustes_atualizado before update on public.ajustes
  for each row execute function public.tocar_atualizado_em();

create table public.xodos (
  pessoa uuid not null references auth.users (id) on delete cascade,
  formato text not null references public.formatos (slug),
  intervalo_dias smallint not null default 2 check (intervalo_dias between 1 and 14),
  criado_em timestamptz not null default now(),
  primary key (pessoa, formato)
);

-- No máximo dois xodós por pessoa.
create function public.limitar_xodos() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.xodos where pessoa = new.pessoa) >= 2 then
    raise exception 'Cada pessoa guarda até dois xodós.';
  end if;
  return new;
end;
$$;
create trigger xodos_no_maximo_dois before insert on public.xodos
  for each row execute function public.limitar_xodos();

create table public.feitos (
  pessoa uuid not null references auth.users (id) on delete cascade,
  edicao date not null references public.edicoes (data),
  item uuid not null references public.itens (id),
  estado jsonb not null default '{}'::jsonb,   -- onde a pessoa parou
  terminado_em timestamptz,
  minutos smallint,                             -- só para o Recapitulando; nunca vira placar
  dicas smallint not null default 0,
  atualizado_em timestamptz not null default now(),
  primary key (pessoa, edicao, item)
);
create trigger feitos_atualizado before update on public.feitos
  for each row execute function public.tocar_atualizado_em();

create table public.guardados (
  id uuid primary key default gen_random_uuid(),
  pessoa uuid not null references auth.users (id) on delete cascade,
  edicao date not null references public.edicoes (data),
  item uuid not null references public.itens (id),
  nota text,
  criado_em timestamptz not null default now(),
  unique (pessoa, edicao, item)
);

create table public.criacoes (
  id uuid primary key default gen_random_uuid(),
  pessoa uuid not null references auth.users (id) on delete cascade,
  edicao date not null references public.edicoes (data),
  item uuid not null references public.itens (id),
  tipo text not null check (tipo in ('texto', 'foto', 'desenho', 'resposta')),
  texto text,
  arquivo text,   -- caminho no cofre "criacoes", sempre dentro da pasta da pessoa
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index criacoes_pessoa on public.criacoes (pessoa, edicao);
create trigger criacoes_atualizado before update on public.criacoes
  for each row execute function public.tocar_atualizado_em();

-- Escolha de um toque, sem volta: grava uma vez, não muda, não apaga (só com a conta).
create table public.escolhas (
  pessoa uuid not null references auth.users (id) on delete cascade,
  item uuid not null references public.itens (id),
  opcao smallint not null check (opcao >= 0),
  criado_em timestamptz not null default now(),
  primary key (pessoa, item)
);

create table public.relatos (
  id uuid primary key default gen_random_uuid(),
  pessoa uuid not null references auth.users (id) on delete cascade,
  item uuid not null references public.itens (id),
  texto text not null check (char_length(texto) <= 1000),
  primeiro_nome text,
  cidade text,
  consentiu boolean not null default false,   -- a caixa nasce desmarcada (113 e 123)
  situacao text not null default 'aguardando' check (situacao in ('aguardando', 'aprovado', 'recusado')),
  criado_em timestamptz not null default now()
);

create table public.livros (
  id uuid primary key default gen_random_uuid(),
  pessoa uuid not null references auth.users (id) on delete cascade,
  titulo text not null,
  arquivo text not null,   -- caminho no cofre "livros"
  capitulo_atual smallint not null default 0,
  criado_em timestamptz not null default now()
);

create table public.inscricoes_aviso (
  id uuid primary key default gen_random_uuid(),
  pessoa uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  criado_em timestamptz not null default now()
);

-- Regras do uso: cada pessoa só vê e mexe no que é dela.
alter table public.perfis enable row level security;
alter table public.ajustes enable row level security;
alter table public.xodos enable row level security;
alter table public.feitos enable row level security;
alter table public.guardados enable row level security;
alter table public.criacoes enable row level security;
alter table public.escolhas enable row level security;
alter table public.relatos enable row level security;
alter table public.livros enable row level security;
alter table public.inscricoes_aviso enable row level security;

create policy "o perfil é da pessoa" on public.perfis for all to authenticated
  using (pessoa = (select auth.uid())) with check (pessoa = (select auth.uid()));
create policy "os ajustes são da pessoa" on public.ajustes for all to authenticated
  using (pessoa = (select auth.uid())) with check (pessoa = (select auth.uid()));
create policy "o xodó é da pessoa" on public.xodos for all to authenticated
  using (pessoa = (select auth.uid())) with check (pessoa = (select auth.uid()));
create policy "os feitos são da pessoa" on public.feitos for all to authenticated
  using (pessoa = (select auth.uid())) with check (pessoa = (select auth.uid()));
create policy "o álbum é da pessoa" on public.guardados for all to authenticated
  using (pessoa = (select auth.uid())) with check (pessoa = (select auth.uid()));
create policy "as criações são da pessoa" on public.criacoes for all to authenticated
  using (pessoa = (select auth.uid())) with check (pessoa = (select auth.uid()));
create policy "os livros são da pessoa" on public.livros for all to authenticated
  using (pessoa = (select auth.uid())) with check (pessoa = (select auth.uid()));
create policy "o aviso é da pessoa" on public.inscricoes_aviso for all to authenticated
  using (pessoa = (select auth.uid())) with check (pessoa = (select auth.uid()));

-- Escolhas: a pessoa vê e grava a sua, uma vez só. Sem política de update nem delete.
create policy "a pessoa vê a própria escolha" on public.escolhas for select to authenticated
  using (pessoa = (select auth.uid()));
create policy "a pessoa escolhe uma vez" on public.escolhas for insert to authenticated
  with check (pessoa = (select auth.uid()));

-- Relatos: a pessoa vê os seus; todos veem os aprovados com consentimento; a casa modera.
create policy "a pessoa vê os próprios relatos" on public.relatos for select to authenticated
  using (pessoa = (select auth.uid()));
create policy "todos veem relatos aprovados" on public.relatos for select to anon, authenticated
  using (situacao = 'aprovado' and consentiu);
create policy "a pessoa escreve o próprio relato" on public.relatos for insert to authenticated
  with check (pessoa = (select auth.uid()) and situacao = 'aguardando');
create policy "a casa modera os relatos" on public.relatos for update to authenticated
  using ((select public.e_da_casa())) with check ((select public.e_da_casa()));

-- A contagem que todos veem: só números somados, nunca quem votou.
-- Em "Os dois lados" o voto é secreto: a contagem não sai.
create function public.contagem_escolhas(p_item uuid)
returns table (opcao smallint, total bigint)
language sql stable security definer set search_path = '' as $$
  select e.opcao, count(*)::bigint
  from public.escolhas e
  join public.itens i on i.id = e.item
  where e.item = p_item and i.formato <> 'os-dois-lados'
  group by e.opcao
  order by e.opcao;
$$;
revoke all on function public.contagem_escolhas(uuid) from public;
grant execute on function public.contagem_escolhas(uuid) to anon, authenticated;

-- Conta nova ganha perfil e ajustes padrão.
create function public.nova_pessoa() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (pessoa, nome) values (new.id, new.raw_user_meta_data ->> 'name');
  insert into public.ajustes (pessoa) values (new.id);
  return new;
end;
$$;
create trigger ao_criar_conta after insert on auth.users
  for each row execute function public.nova_pessoa();

-- ============================================================
-- Cofres de arquivos (privados; cada pessoa na sua pasta)
-- ============================================================
insert into storage.buckets (id, name, public) values
  ('criacoes', 'criacoes', false),
  ('livros', 'livros', false)
on conflict (id) do nothing;

create policy "cada pessoa na sua pasta" on storage.objects for all to authenticated
  using (bucket_id in ('criacoes', 'livros') and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id in ('criacoes', 'livros') and (storage.foldername(name))[1] = (select auth.uid())::text);
