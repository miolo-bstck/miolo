-- miolo. · edição nº 1, a estreia (caderno 026, prancha 03). Escolha da curadoria: 9 dez 2026, 2h32.
-- Isto é conteúdo, não estrutura: roda uma vez, no SQL Editor, depois das migrações.
-- Os itens entram como rascunho. A casa confere cada um na prova (?prova=2026-12-09) e só então publica.
-- 9 dez, conta nova: o Como funciona usa o formato da casa (como-funciona-o-miolo, migração 8), não o de Política.

insert into public.edicoes (data, numero, tipo, par, capa) values (
  '2026-12-09', 1, 'comum', 'anil',
  '{
    "molde": "palavra-gigante",
    "manchete": "miolo",
    "rotulo": "edição de estreia",
    "palavra": "miolo",
    "verbete": { "silabas": "mi·o·lo", "classe": "s.m.", "definicao": "a parte macia de dentro do pão; o juízo; o centro de qualquer coisa." },
    "saudacao": "Esta é a edição de estreia: dez minutos para conhecer a casa. Amanhã começa a edição de todo dia.",
    "fecho": { "titulo": "fim da estreia.", "texto": "amanhã às 7h chega a sua primeira edição de todo dia." }
  }'::jsonb
)
on conflict (data) do nothing;

with
palavra as (
  insert into public.itens (formato, situacao, titulo, pra_ir_alem, conteudo) values (
    'palavra-do-dia', 'rascunho', 'A palavra miolo',
    'Na próxima vez que comer pão francês, repare: tem gente que tira o miolo e tem gente que só come o miolo. De que lado você fica?',
    '{
      "palavra": "miolo",
      "silabas": "mi·o·lo",
      "classe": "substantivo masculino",
      "significado": "A parte macia de dentro do pão. O juízo de quem pensa. O centro de qualquer coisa.",
      "origem": { "texto": "Vem do latim medulla, o tutano, a parte de dentro do osso. Passou pelo latim tardio medullum e pelo galego-português meolo. Pelo caminho virou a parte macia do pão, depois o juízo.", "selo": "tem_fonte" },
      "frase": { "texto": "Perder o miolo é perder a cabeça. Comer o miolo é deixar a casca de lado.", "legenda": "dois usos, um no juízo e outro na mesa" },
      "primas": [
        { "palavra": "medula", "raiz": "med", "nota": "a irmã culta, que veio direto do latim" },
        { "palavra": "meollo", "raiz": "me", "nota": "a prima espanhola" }
      ]
    }'::jsonb
  ) returning id
),
fonte as (
  insert into public.fontes (item, url, titulo, tipo, selo, consultado_em)
  select id, 'https://en.wiktionary.org/wiki/miolo', 'Wiktionary, verbete miolo', 'referencia', 'tem_fonte', '2026-12-09' from palavra
  returning item
),
quatro as (
  insert into public.itens (formato, situacao, titulo, abertura, pra_ir_alem, conteudo) values (
    'quatro-de-quatro', 'rascunho', 'Coisas que têm miolo',
    'Quatro grupos de quatro. Um deles é de coisas que têm miolo, os outros três você descobre.',
    'Pergunte em casa como chamam a cabeça por lá. Cada canto do Brasil tem a sua: cuca, quengo, moringa, cachola.',
    '{
      "instrucao": "Separe as palavras em quatro grupos de quatro.",
      "grupos": [
        { "nome": "coisas que têm miolo", "nivel": 1, "palavras": ["pão", "girassol", "alface", "abacaxi"], "explicacao": "Todas guardam uma parte de dentro: o miolo do pão, do girassol, da alface e do abacaxi." },
        { "nome": "do fazer pão", "nivel": 2, "palavras": ["fermento", "sovar", "forno", "casca"], "explicacao": "O caminho do pão: fermento, sovar, forno, e a casca que nasce no fim." },
        { "nome": "o centro de tudo", "nivel": 3, "palavras": ["cerne", "âmago", "núcleo", "coração"], "explicacao": "Quatro jeitos de dizer o lugar mais de dentro. Coração era a armadilha: parecia sentimento." },
        { "nome": "a cabeça, em gíria", "nivel": 4, "palavras": ["cuca", "cachola", "moringa", "quengo"], "explicacao": "Cuca, cachola, moringa e quengo: onde mora o miolo de quem pensa." }
      ],
      "ordem": ["cuca", "pão", "cerne", "forno", "cachola", "girassol", "âmago", "sovar", "moringa", "alface", "núcleo", "casca", "quengo", "abacaxi", "coração", "fermento"],
      "comentario": "Casca e miolo ficaram em grupos diferentes. Como no pão."
    }'::jsonb
  ) returning id
),
pergunta as (
  insert into public.itens (formato, situacao, titulo, conteudo) values (
    'pergunta-de-levar', 'rascunho', 'Pergunta de levar',
    '{ "entrega": "pensar", "rotulo": "pra pensar no caminho", "pergunta": "Que cheiro te leva de volta pra infância?", "perguntaDaNoite": "E aí, que cheiro foi?" }'::jsonb
  ) returning id
),
como as (
  insert into public.itens (formato, situacao, titulo, conteudo) values (
    'como-funciona-o-miolo', 'rascunho', 'Como funciona',
    '{
      "blocos": [
        { "marca": "tempo", "titulo": "O tempo", "texto": "Toda manhã você escolhe 15, 30, 45 ou 60 minutos." },
        { "marca": "xodo", "titulo": "O xodó", "texto": "Gostou de uma atividade? Ela volta com a frequência que você escolher." },
        { "marca": "sexta", "titulo": "A sexta", "texto": "Edição temática, igual para todo mundo, feita com mais calma." },
        { "marca": "sabado", "titulo": "O sábado", "texto": "A semana recapitulada." }
      ],
      "fecho": "Até amanhã."
    }'::jsonb
  ) returning id
)
insert into public.edicao_itens (edicao, item, ordem, momento, desde_versao)
select date '2026-12-09', id, 1, 'pra_comecar'::public.momento, 15 from palavra
union all select date '2026-12-09', id, 2, 'pra_jogar'::public.momento, 15 from quatro
union all select date '2026-12-09', id, 3, 'pra_levar'::public.momento, 15 from pergunta
union all select date '2026-12-09', id, 4, 'pra_saber'::public.momento, 15 from como;
-- (a fonte da palavra entra pelo próprio with: no Postgres, todo insert dentro do with roda.)
