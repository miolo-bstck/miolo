# miolo.

*o mundo merece sua curiosidade.*

Revista digital matinal e interativa. Uma edição por dia, igual para todo mundo, feita para os primeiros minutos da manhã. Este repositório é a casa por dentro: o app, o banco e as rotinas.

O plano e as decisões moram no **caderno 200 · como o miolo vira app**. Cada etapa ganha o seu caderno (201 em diante).

## Como a casa está montada

| pasta | o que mora ali |
| --- | --- |
| `src/estilo` | os tokens do caderno 050 (cor, letra, espaço, movimento) e a base de toda tela |
| `src/kit` | peças do kit 040 já com as cores trocadas por variáveis; acompanham o par do dia e a noite |
| `src/moldura` | o que toda edição tem: capa, tempo, sumário, cartão, navegação |
| `src/revista` | a revista em si: a edição do dia, a estreia ou a prova da casa |
| `src/primeira-vez` | abertura, cortina de azulejos e o fluxo até a conta (o fluxo mora em `App.tsx`) |
| `src/atividades` | uma pasta por atividade, cada uma cumprindo o contrato de `contrato.ts` |
| `src/edicao` | o formato da edição publicada e como o app a baixa e guarda no aparelho |
| `src/conta` | conta, nome e a sincronização do que a pessoa faz (`sincronizar.ts`) |
| `supabase/migrations` | o banco, em ordem: base com as duas metades, áreas e formatos, funções internas, apagar conta, montar e publicar, estreia |
| `supabase/edicoes` | conteúdo montado à mão (a estreia), rodado uma vez no SQL Editor |
| `testes` | testes no navegador, com o banco simulado |
| `scripts` | ferramentas da casa, como a importação do kit |
| `.github/workflows` | o despertador e a cópia de segurança diários; a conferência de cada PR |
| `public/fontes` | Caprasimo, Charis SIL, Kalam e Shrikhand (OFL), recortadas para o alfabeto latino |

## Para rodar no computador

```
npm install
npm run dev
```

Sem `.env`, o app usa o projeto `miolo` (São Paulo). Sem edição publicada, a revista mostra a espera ("a edição de hoje ainda está no forno").

## Testes

```
npm run conferir     # lint, compilar e testes no navegador
npm run testar       # só os testes no navegador (precisa de npm run build antes)
```

Os testes ficam em `testes/` e rodam com Playwright, no tamanho de celular e de computador. O banco é simulado em `testes/banco-simulado.ts`: nenhum teste fala com o Supabase de verdade. No GitHub, rodam sozinhos em todo PR (`.github/workflows/conferir.yml`). Mudou uma tela ou um fluxo? Ajuste o teste junto.

## Como uma atividade nova entra

1. A tela é aprovada no caderno dela (100 em diante).
2. Uma pasta nova em `src/atividades/<slug>` com um módulo que cumpre `ModuloDeAtividade`: confere o conteúdo, desenha o cartão, avisa quando terminou.
3. Uma linha em `src/atividades/registro.ts`.
4. No banco, o formato já existe (migração 2); muda a situação para `ativo` quando o módulo estiver na banca.

Nenhuma tabela muda.

## Prova e banca

`main` é a banca: o que está ali é o que as pessoas usam. Toda mudança nasce num ramo, ganha um endereço de prova e só entra em `main` depois da curadoria.

## Regras que valem para o código

- O banco nasce com regra de acesso em toda tabela. A metade da produção só a casa mexe; a metade do uso só a própria pessoa vê.
- Chave secreta nunca entra no repositório nem no app.
- Erro sem vermelho e sem "Ops!". Sem placar, ranking, sequência ou cronômetro na tela.
- À noite, a cor escura nunca vira texto.
- Alvo de toque de 44 px; tudo funciona no teclado; quem pede menos movimento não vê tremor.
- O texto da interface segue o guia de voz (caderno 038).

*a forma tem estrutura. a imaginação samba.*
