-- miolo. · a primeira vez do 058c (aprovado pela Ju em 9 dez, 5h49).
--
-- A estreia passa a ter seis cartões: Palavra do dia, Quatro de quatro, Experimento mental,
-- Quem foi que…?, Memória de cheiro e As políticas da casa. Os textos são os do protótipo 058c.
--
-- Esta migração monta a estreia nova, mas não a publica: o que o app baixa (edicoes.conteudo)
-- continua sendo a estreia de antes. Dois cartões ficam em rascunho até a conferência de fatos
-- (a origem de "miolo" no Cunha e os fatos do fermento). Depois do sim da Ju, outra migração
-- marca os dois como revisados e congela a estreia nova.
--
-- Sem sujeira: os itens que já existiam são reaproveitados. O que fica sem uso
-- (a Pergunta de levar da estreia antiga e o formato "Como funciona o miolo") sai na migração
-- que congela a estreia nova.

-- 1. Memória e percepção ganha o azulejo do 058c.
update public.areas set azulejo = 'quadrinho' where slug = 'memoria' and azulejo is null;

-- 2. As políticas da casa: o card antigo do Como funciona, agora na área política.
insert into public.formatos (slug, nome, area, tipo, minutos, camada, intervalo_minimo_dias, producao, caderno, situacao)
select 'politicas-da-casa', 'As políticas da casa', 'politica', tipo, 2, camada, intervalo_minimo_dias, producao, 58, 'ativo'
from public.formatos where slug = 'como-funciona-o-miolo'
on conflict (slug) do nothing;

-- Os formatos que ganham módulo no app.
update public.formatos set situacao = 'ativo' where slug in ('experimento-mental', 'quem-foi-que', 'memoria-de-cheiro');

-- 3. Os cartões. Quem revisou os textos do protótipo é quem revisou a estreia de antes.
-- 3a. Palavra do dia: "miolo". Fica em rascunho até a origem ser conferida no Cunha.
update public.itens set
  titulo = 'Palavra do dia',
  situacao = 'rascunho', revisado_por = null, revisado_em = null,
  pra_ir_alem = 'Conte quantas expressões com miolo você conhece. A gente começa: perder o miolo, miolo mole, queimar os miolos.',
  conteudo = $j${
    "palavra": "miolo",
    "silabas": "mi·o·lo",
    "classe": "substantivo masculino",
    "significado": "A parte macia de dentro do pão; o juízo; o centro de qualquer coisa.",
    "origem": {"selo": "tem_fonte", "texto": "Do latim medulla, o tutano, a parte de dentro do osso. Pelo caminho virou a parte macia do pão e, depois, o juízo de quem pensa."},
    "frase": {"texto": "\"Esse aí tem miolo mole: acredita em tudo que chega no grupo da família.\"", "legenda": "frase do dia a dia"},
    "primas": [{"palavra": "medula", "raiz": "medul"}, {"palavra": "medular", "raiz": "medul"}],
    "notaDasPrimas": "Primas de longe: do mesmo latim saiu a medula dos médicos."
  }$j$::jsonb
where id = '9dcef5c3-9aac-4697-8210-d765ad5b8ce8';

-- 3b. Quatro de quatro: os grupos da estreia.
update public.itens set
  titulo = 'Quatro de quatro',
  abertura = 'Dezesseis palavras, quatro grupos escondidos. Cuidado: tem palavra que serve em dois.',
  pra_ir_alem = 'Pergunte a alguém de outro estado como se chama a cabeça por lá. Cachola, quengo, moringa: cada canto tem a sua.',
  conteudo = $j${
    "instrucao": "Separe as palavras em quatro grupos de quatro.",
    "grupos": [
      {"nome": "coisas que têm miolo", "nivel": 1, "palavras": ["pão", "alface", "girassol", "abacaxi"], "explicacao": "Pão, alface, girassol e abacaxi. Só o do pão a gente disputa à mesa."},
      {"nome": "jeitos de dizer cabeça", "nivel": 2, "palavras": ["cuca", "cachola", "quengo", "moringa"], "explicacao": "Quatro nomes populares para o lugar onde o miolo mora. Cuca era a armadilha: também é bolo."},
      {"nome": "o que fica no meio", "nivel": 3, "palavras": ["âmago", "cerne", "núcleo", "coração"], "explicacao": "Âmago, cerne, núcleo e coração. Coração era a outra armadilha: alface também tem."},
      {"nome": "o pão mais simples", "nivel": 4, "palavras": ["farinha", "água", "sal", "fermento"], "explicacao": "A receita mínima de um pão. O resto é enfeite."}
    ],
    "ordem": ["cuca", "pão", "âmago", "farinha", "alface", "cachola", "água", "cerne", "coração", "girassol", "sal", "quengo", "núcleo", "moringa", "abacaxi", "fermento"],
    "comentario": "Cuca quase foi para a padaria e coração quase foi para a salada. Quem separou de primeira, viu de longe."
  }$j$::jsonb
where id = 'a1f4d771-a267-4e54-b1f3-d0f2e91b3f0a';

-- 3c. As políticas da casa (era o Como funciona).
update public.itens set
  formato = 'politicas-da-casa',
  titulo = 'As políticas da casa',
  conteudo = $j${
    "abertura": "Poucas, claras e votadas em assembleia. A assembleia era de uma pessoa só, mas foi animada.",
    "politicas": [
      {"icone": "tempo", "titulo": "O tempo", "texto": "Toda manhã você escolhe 15, 30, 45 ou 60 minutos. Dá para trocar no meio."},
      {"icone": "salvo", "titulo": "O xodó", "texto": "Gostou de uma atividade? Fixe até duas e escolha de quanto em quanto tempo elas voltam."},
      {"icone": "feito", "titulo": "A sexta", "texto": "Edição temática, igual para todo mundo, feita com mais calma."},
      {"icone": "edicoes-anteriores", "titulo": "O sábado", "texto": "A semana recapitulada, para ver o que ficou."},
      {"icone": "inicio", "titulo": "O domingo", "texto": "Edição curta: uma palavra e uma pergunta. Domingo ninguém é de ferro."},
      {"icone": "perfil", "titulo": "O álbum", "texto": "O que você escreve e guarda fica com você. Só você vê."}
    ],
    "fecho": "Revogáveis a qualquer momento nos ajustes, menos a do domingo, que é cláusula pétrea. Mentira: essa também dá."
  }$j$::jsonb
where id = '341f7da7-5947-4d32-9c01-a7e907bc89fa';

-- 3d. Os três cartões novos.
insert into public.itens (id, formato, situacao, titulo, conteudo, revisado_por, revisado_em)
select v.id::uuid, v.formato, v.situacao::public.situacao_item, v.titulo, v.conteudo::jsonb,
       case when v.situacao = 'revisado' then r.revisado_por end,
       case when v.situacao = 'revisado' then now() end
from (values
  ('629e5108-c020-4ebd-acc4-8149746008f1', 'experimento-mental', 'revisado', 'Experimento mental', $j${
    "caso": "A jangada do seu Raimundo",
    "abertura": "Seu Raimundo pesca de jangada no Mucuripe, em Fortaleza, há quarenta anos. É a mesma jangada desde o começo, ele garante. Só que, a cada inverno, ele troca o que a maresia comeu: uma tábua, o mastro, a vela, outra tábua. Hoje não sobra nenhum pedaço da madeira do primeiro dia.",
    "mexer": "jangada",
    "instrucao": "Troque as peças, uma por vez, e repare quando a sua certeza muda.",
    "pergunta": "É a mesma jangada?",
    "opcoes": ["é a mesma", "não é", "depende"],
    "quem": {
      "titulo": "O navio de Teseu",
      "autores": "Plutarco, por volta do ano 100 · Thomas Hobbes, 1655",
      "texto": [
        "Plutarco conta, na Vida de Teseu, que os atenienses guardaram por séculos o navio em que o herói voltou de Creta. As tábuas podres iam saindo, as novas iam entrando, e o barco virou exemplo entre os filósofos: uns diziam que era o mesmo navio; outros, que não.",
        "Mais de mil e quinhentos anos depois, em 1655, o inglês Thomas Hobbes deu mais uma volta no parafuso."
      ]
    },
    "volta": {
      "texto": "Seu Zé, o vizinho, guardou cada tábua velha que o seu Raimundo deixou na areia. Um dia, montou com elas uma jangada igualzinha à do primeiro dia. Qual das duas é a jangada do seu Raimundo?",
      "opcoes": ["a das peças novas", "a das peças velhas", "as duas", "nenhuma"],
      "desfecho": "Hobbes não escolheu uma. Escreveu que, para saber se uma coisa é a mesma, é preciso ver por qual nome a gente pergunta: mesma matéria, mesma forma ou mesmo conjunto de qualidades. Cada pergunta tem a sua resposta."
    },
    "lados": [
      {"titulo": "é a mesma", "texto": "O que faz uma jangada é a forma, o trabalho e a troca aos poucos. Não houve um dia em que ela deixou de existir. O corpo da gente também troca de matéria a vida inteira, e ninguém vira outra pessoa por isso."},
      {"titulo": "não é", "texto": "Se a jangada é a madeira, a do primeiro dia foi embora tábua por tábua. E, quando o seu Zé monta a das peças velhas, é ela que parece ter direito ao nome."},
      {"titulo": "depende", "texto": "É a saída de Hobbes: a palavra “mesma” guarda mais de uma pergunta. Mesma matéria, mesma forma, mesma história. Separadas, cada uma tem resposta."}
    ],
    "alem": [
      {"titulo": "Stanford Encyclopedia of Philosophy: Material Constitution", "url": "https://plato.stanford.edu/entries/material-constitution/"},
      {"titulo": "Wikipédia: Navio de Teseu", "url": "https://pt.wikipedia.org/wiki/Navio_de_Teseu"}
    ],
    "licenca": "Fontes: Stanford Encyclopedia of Philosophy, “Material Constitution” (Plutarco, Vida de Teseu, 23.1); Hobbes, De Corpore, parte II, cap. 11, citado em W. Uzgalis, 20º Congresso Mundial de Filosofia (bu.edu/wcp). Informações coletadas em 8 de dezembro de 2026."
  }$j$),
  ('1a8db8b7-8ab9-4961-914e-8b001e5d79ea', 'quem-foi-que', 'rascunho', 'Quem foi que…?', $j${
    "caso": "Quem foi que furou o pão?",
    "abertura": "Você corta o pão e lá está: o miolo todo esburacado. Ninguém mexeu na massa depois que ela entrou no forno. Pista: o culpado estava na massa desde o começo, e vivo.",
    "pergunta": "Quem foi?",
    "instrucao": "Escolha um suspeito. Depois vem a explicação.",
    "suspeitos": [
      {"nome": "o forno", "veredito": "O forno estava na cena, mas chegou depois. Ele só fez crescer o que já estava lá."},
      {"nome": "o fermento", "certo": true, "veredito": "Na mosca. O fermento estava na massa desde o começo, e vivo."},
      {"nome": "o sal", "veredito": "O sal tem álibi: ele até segura o fermento, para a massa não crescer depressa demais."}
    ],
    "esquema": "pao",
    "comoFoi": "O fermento de pão é um fungo de uma célula só, a levedura Saccharomyces cerevisiae. Na massa, ela come os açúcares da farinha e solta gás carbônico e um pouco de álcool. A rede de glúten, que se forma quando a farinha encontra a água e é sovada, prende esse gás em bolhas. No forno, o calor faz as bolhas incharem, a levedura morre, o álcool evapora e as paredes em volta endurecem. Os furos do miolo são o lugar onde o gás estava.",
    "naoSeSabe": "Cada fermento natural de padaria tem a sua turma de leveduras e bactérias. Quanto dela vem da farinha, das mãos de quem faz e do ar da casa ainda está sendo estudado."
  }$j$),
  ('0d63ade9-a13f-4b78-b6b0-da0849571da1', 'memoria-de-cheiro', 'revisado', 'Memória de cheiro', $j${
    "rotulo": "pra lembrar",
    "pergunta": "Que cheiro te leva de volta pra infância?",
    "pedido": "Um cheiro, um lugar, uma pessoa.",
    "convite": "Escreva do jeito que vier."
  }$j$)
) as v(id, formato, situacao, titulo, conteudo)
cross join (select revisado_por from public.itens where id = 'a1f4d771-a267-4e54-b1f3-d0f2e91b3f0a') r
on conflict (id) do nothing;

insert into public.fontes (item, url, titulo, tipo, selo, consultado_em) values
  ('629e5108-c020-4ebd-acc4-8149746008f1', 'https://plato.stanford.edu/entries/material-constitution/', 'Stanford Encyclopedia of Philosophy, Material Constitution', 'referencia', 'tem_fonte', '2026-12-08');

-- 4. A montagem da estreia: seis cartões, na ordem do 058c.
delete from public.edicao_itens where edicao = '2026-12-09';
insert into public.edicao_itens (edicao, item, ordem, momento, desde_versao) values
  ('2026-12-09', '9dcef5c3-9aac-4697-8210-d765ad5b8ce8', 1, 'pra_comecar', 15),
  ('2026-12-09', 'a1f4d771-a267-4e54-b1f3-d0f2e91b3f0a', 2, 'pra_jogar', 15),
  ('2026-12-09', '629e5108-c020-4ebd-acc4-8149746008f1', 3, 'pra_pensar', 15),
  ('2026-12-09', '1a8db8b7-8ab9-4961-914e-8b001e5d79ea', 4, 'pra_pensar', 15),
  ('2026-12-09', '0d63ade9-a13f-4b78-b6b0-da0849571da1', 5, 'pra_levar', 15),
  ('2026-12-09', '341f7da7-5947-4d32-9c01-a7e907bc89fa', 6, 'pra_saber', 15);

-- A capa nº 0. Só a montagem: o que o app baixa muda quando a estreia for congelada.
update public.edicoes set capa = $j${
  "molde": "estreia",
  "manchete": "miolo",
  "palavra": "miolo",
  "rotulo": "edição de estreia · nº 0",
  "saudacao": "Bom dia. A edição de hoje já está pronta para o seu primeiro uso. Antes dela, esta aqui: a estreia, que só sai uma vez. Uma atividade de cada canto da casa, para você ver como a gente pensa. Vá na ordem ou pule, a casa é sua.",
  "fecho": {"titulo": "fim da estreia.", "texto": "A edição de hoje já saiu do forno."}
}$j$::jsonb
where data = '2026-12-09' and estreia;

-- 5. A Pergunta de levar da estreia antiga e o formato "Como funciona o miolo" ainda estão
--    na estreia que o app baixa hoje. Eles saem na migração que congela a estreia nova,
--    para ninguém marcar como feito um cartão que já não existe.

-- 6. O Experimento mental tem duas perguntas de um toque (a do caso e a volta do parafuso).
--    A escolha passa a dizer de qual parte ela é. E quem faz a estreia sem conta também vê
--    como o miolo respondeu: a contagem continua devolvendo só números somados.
alter table public.escolhas add column parte smallint not null default 0 check (parte >= 0);
alter table public.escolhas drop constraint escolhas_pkey;
alter table public.escolhas add primary key (pessoa, item, parte);

drop function public.contagem_escolhas(uuid);
drop function interno.contagem_escolhas(uuid);
create function interno.contagem_escolhas(p_item uuid)
returns table (parte smallint, opcao smallint, total bigint)
language sql stable security definer set search_path = '' as $$
  select e.parte, e.opcao, count(*)::bigint
  from public.escolhas e
  join public.itens i on i.id = e.item
  where e.item = p_item and i.formato <> 'os-dois-lados'
  group by e.parte, e.opcao
  order by e.parte, e.opcao;
$$;
revoke all on function interno.contagem_escolhas(uuid) from public;
grant execute on function interno.contagem_escolhas(uuid) to anon, authenticated;

create function public.contagem_escolhas(p_item uuid)
returns table (parte smallint, opcao smallint, total bigint)
language sql stable security invoker set search_path = '' as $$
  select * from interno.contagem_escolhas(p_item);
$$;
revoke all on function public.contagem_escolhas(uuid) from public;
grant execute on function public.contagem_escolhas(uuid) to anon, authenticated;
