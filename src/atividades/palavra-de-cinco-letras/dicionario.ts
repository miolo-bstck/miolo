// O dicionário da Palavra de cinco letras (caderno 101): as palavras que o jogo aceita como tentativa,
// sem acento e em minúsculas. A resposta do dia sempre vale, mesmo fora da lista,
// e a edição pode trazer mais palavras em conteudo.aceitas.
// Veio da página aprovada; a lista cresce pelo painel da casa, nunca por conta própria.
export const DICIONARIO = new Set(`
abril acaso acima adeus afeto agora aguas ainda alado album altar amigo amora andar anjos anzol
apito arara arcos areia aroma arroz astro atlas atriz audio aviao azedo bacia bagre baile baixo
balde balsa banco banda banho barco barro bater beijo berco bicho bingo bloco bolha bolsa bomba
bonde borda brasa brisa broto bruxa buzio cabra cacau caixa calda caldo calma campo canal canoa
canto capim carne carro carta casal caule cedro censo cerca certo chale chama chave chefe cheio
chuva cinco cinto circo claro clima cobra cocar coisa colar conto copos coral corda corpo couve
crase creme cuica curva dados danca dedal dengo dente deusa diabo disco doces dupla duplo durar
eleva errar etapa exame facas faixa farol fatia favor febre feira festa fiapo ficha filme firme
folha fonte forma forno forte fruta fubar fundo furia gaita galho garfo garra gente gesto girar
gosto graca grama grilo grito grude gruta guaca haste hiato horas horta hotel ideia igual ilhas
indio irmao janta jeito jogos joias juizo junho junta justo lagoa lapis lapso largo latas leite
lenco lenha letra levar lindo linha lirio livro lixos local lombo louca louro lousa lucro lugar
luvas macio magia maior malha manga manha manso marca marco massa mecha medos meias menor menta
mesas metro milho minas mirim missa moeda molde monte moral morro mosca mundo museu musgo nadar
naipe navio nervo ninho noite norte nuvem olhar ombro ondas opera ostra pacto padre palco palha
palma papel parte passo pasta patio pausa pedra pegar peito peixe penas perna perto piano pilha
pingo pipas pires pista placa plano polvo ponte porta posto praca prado praia prata prato prazo
preto primo prosa provo pulga pulso quilo raios ramos rampa rapaz razao redes regra reino relva
remos renda resto ritmo rocha rodas rosto roupa rumba sabao sabia sabor saias saida salto samba
santo sapos saude seiva selva senha serra sinal sobra sogra solar sonho sopro sorte suave sumir
surdo susto tampa tango tarde tatil tecla telha tempo terra tetos tigre tinta tolha torre traco
trago trama trapo treco trevo tribo tropa turma tutor uniao untar urubu usina vagao vagem valsa
vapor varal vasos velas verao verde verso vespa viola visao vista viver vozes xarpe zebra zinco
`.split(/\s+/).filter(Boolean));
