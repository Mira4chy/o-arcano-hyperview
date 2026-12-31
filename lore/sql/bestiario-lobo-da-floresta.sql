-- O Arcano: Lobo da Floresta (Bestiário)
-- Pode rodar de novo: se a ficha já existir, não mexe nela (preserva edições feitas no site).

insert into public.stories (id, tab, title, summary, image, image_path, body_html, tags, subtype, fields) values

('lobo-da-floresta', 'Bestiario', 'Lobo da Floresta',
 'Ele não mora na floresta. Ele a plantou, um corpo por árvore.', 'assets/images/bestiary/lobo-da-floresta.webp', '',
 $html$
<p>A galhada dele é de madeira viva, e entre os dentes crescem sementes. Toda mordida deixa uma, e toda presa vira muda onde cai. Por isso a mata dele não tem ossos no chão e as árvores nunca crescem em fila.</p>
<p>Morto, ele cria raiz e vira a maior árvore da clareira. Na sétima noite, o tronco racha de dentro para fora.</p>
<blockquote>Meu irmão é o terceiro carvalho depois da ponte. No outono, ele perde as folhas do lado em que perdeu o braço. — Ilsa, lenhadora aposentada</blockquote>
$html$,
 $j$[{"label":"Avesso","color":"#4b5563"},{"label":"Floresta","color":"#15803d"}]$j$::jsonb, null,
 $j${
  "DF":"1","DM":"1","Mana":"30","Tipo":"Avesso semeador","Perigo":"Mortal","DA Base":"Destreza",
  "Habitat":"A mata que ele mesmo plantou",
  "Instinto":"Aumentar a floresta",
  "Atributos":{"Força":14,"Destreza":16,"Resistência":14,"Inteligência":8,"Sabedoria":16,"Carisma":10},
  "PartesHP":[{"name":"Corpo","hp":"70"},{"name":"Cabeça","hp":"34"},{"name":"Patas Dianteiras","hp":"30"},{"name":"Patas Traseiras","hp":"30"},{"name":"Galhada","hp":"36"}],
  "Sinais":"Uma árvore com aliança no galho. Outra com a casca em forma de grito.",
  "Fraquezas":"Sem a Galhada, não há Primavera. Fogo arranca as Sementes. Em pedra nua, nada brota.",
  "Condução":"Deixe o grupo descansar encostado numa árvore antes de contar o que ela é.",
  "Habilidades":[
   {"name":"Mordida Semeada","kind":"Ativa","cost":"","range":"Corpo a corpo","trigger":"","duration":"Instantâneo","effect":"Ataque de Destreza contra a DA, causando 3d6 físico de perfuração. Planta 1 Semente no alvo.","limit":"Máximo de 3 Sementes por alvo. Arrancar uma gasta a ação e causa 1d6 em quem a carrega.","summary":"A ferida fecha rápido demais, com algo dentro.","source":"custom","refId":"",
    "combat":{"v":1,"uso":"ataque","acao":"acao","alvos":"inimigos","atributo":"Destreza","alcance":1,"forma":"alvo","tamanho":1,"largura":1,"dano":[{"dados":"3d6","bonus":0,"tipo":"fisico","elemento":"perfuração"}],"mods":[],"efeitos":[],"custo":{"valor":0,"unidade":"MP"},"nota":"Planta 1 Semente no alvo (máximo 3)."}},
   {"name":"Primavera","kind":"Ativa","cost":"10 MP","range":"8q","trigger":"","duration":"1 turno","effect":"Ataque de Sabedoria contra a DA de um alvo com Semente. As raízes rompem a pele: 2d6 mágico e Imobilização por 1 turno. Cada Semente além da primeira soma 2d6. Todas são consumidas.","limit":"Não funciona se a Galhada estiver a 0 HP.","summary":"Ele uiva, e a resposta vem de dentro de você.","source":"custom","refId":"",
    "combat":{"v":1,"uso":"ataque","acao":"acao","alvos":"inimigos","atributo":"Sabedoria","alcance":8,"forma":"alvo","tamanho":1,"largura":1,"dano":[{"dados":"2d6","bonus":0,"tipo":"magico","elemento":"raiz"}],"mods":[],"efeitos":[{"nome":"Imobilização","nivel":"","turnos":1}],"custo":{"valor":10,"unidade":"MP"},"nota":"Só em alvo com Semente. +2d6 por Semente além da primeira. Consome todas."}},
   {"name":"Mais uma Árvore","kind":"Passiva","cost":"","range":"Próprio","trigger":"","duration":"Sempre","effect":"Parado na mata, é uma árvore para quem olha. Se começar o combate assim, a primeira mordida planta 2 Sementes.","limit":"As árvores dele não têm pássaros. Quem repara nisso não é surpreendido.","summary":"","source":"custom","refId":""},
   {"name":"Sétima Noite","kind":"Passiva","cost":"","range":"Próprio","trigger":"Ao morrer","duration":"7 noites","effect":"O corpo vira árvore. Na sétima noite, o Lobo sai dela com toda a vida.","limit":"Queimar a raiz antes disso o mata de vez, junto com todas as árvores que ele plantou.","summary":"","source":"custom","refId":""}
  ],
  "Drops":[
   {"refId":"","name":"Semente de Gente","summary":"","quantity":"1d4","chance":"100%","note":"Plantada, dá uma árvore com o rosto da última presa. Ela responde uma pergunta e seca."}
  ]
 }$j$::jsonb)

on conflict (id) do nothing;
