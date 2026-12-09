# miolo. · combinados para quem programa aqui

- Escreva em português, na voz do miolo (guia no caderno 038): frase curta, sem emoji, sem superlativo, sem voz de app ("conquista", "desbloqueie"), erro sem "Ops!".
- Nada se decide sozinho: a curadoria é da Julia. Proponha, explique o porquê, espere o sim antes de mudar o que foi aprovado.
- A edição é a mesma para todos (só o xodó muda) e é lançada dentro do app: mora em `edicoes.conteudo` e o app baixa e guarda no aparelho.
- Atividade nova = módulo em `src/atividades/<slug>` cumprindo `contrato.ts` + linha em `registro.ts`. As telas aprovadas (cadernos 100+) são o gabarito; não redesenhe.
- Banco: toda tabela com RLS. Produção só para `interno.e_da_casa()`; uso só para `auth.uid()`. Funções com poder de dono ficam no schema `interno`. Toda mudança é uma migração nova em `supabase/migrations`, nunca edição de uma antiga.
- Cores só por token (`--marca`, `--destaque`, `--texto`...). À noite a escura nunca é texto.
- `main` é a banca. Trabalhe em ramo e abra PR para a curadoria.
