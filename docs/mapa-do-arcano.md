# Mapa do Arcano

Versão de 23/12/2026. Este é o documento para abrir quando bater a sensação de "me perdi".
O plano longo, com loja, app e mesas oficiais, continua em `plano-implementacao.md`. Nada dele precisa ser decidido agora.

## 1. O que é o Arcano

Um lugar para jogar RPG com os amigos pelo navegador. São três partes:

| Parte | Para que serve | Situação |
|---|---|---|
| **Entrada** | Convencer quem chega a criar uma conta | Vitrine nova pronta, ainda não publicada |
| **Mesa** | Jogar: chat, dados, fichas, mapa | Refeita, ainda não publicada |
| **Livro do Arcano** | Consultar o mundo e as regras: raças, magias, itens, criaturas | Existe |

A Mesa é o produto. A Entrada traz gente para ela, e o Livro abastece ela.

## 2. A ordem

| Etapa | O que é | Pronta quando |
|---|---|---|
| **1. Mesa confiável** | Corrigir os defeitos da seção 4 | Uma luta inteira roda sem defeito, com Mestre e jogador em aparelhos diferentes |
| **2. Mesa simples** | Juntar funções repetidas e arrumar a tela (seção 3) | Alguém que nunca viu o site joga sem pedir ajuda |
| **3. Entrada bonita** | A vitrine: mostrar a mesa funcionando e convidar a criar conta | Quem chega entende o site em cinco segundos |
| **4. Mural e divulgação** | Mesas abertas para quem não tem grupo. Só então divulgar | Um jogador sozinho consegue achar uma mesa |

Regra da casa: **nenhuma função nova até a etapa 2 acabar.** Ideia nova vai para a seção 5.

## 3. O que cada função da mesa faz

### As 6 ferramentas (eram 9, sem perder nenhuma função)

| Ferramenta | Quem vê | Junta |
|---|---|---|
| **Dados** | Todos | Dados |
| **Personagens** | Todos | Fichas + NPCs. O jogador vê os personagens dos jogadores; o Mestre vê todos |
| **Combate** | Todos | Combate, com o chat visível ao lado do mapa |
| **Anotações** | Todos | Notas + Anotações do Mestre, em abas "A mesa lê" e "Só eu leio" (a segunda só para o Mestre) |
| **Cenas** | Mestre | Acervo + Cena |
| **Opções** | Todos | Opções |

O jogador tem 5 ícones, e o Mestre tem 6. No computador, o chat fica ao lado do mapa. No celular, há um botão Mapa/Chat no topo.

### O chat

Fica sempre na tela. Serve para falar como você, como personagem ou, no caso do Mestre, como NPC ou narrador.
Comandos: `/me` ação, `/w` sussurro, `/grita`, `/baixo`, `/ooc` fora do personagem, `/r` rolar.
Só do Mestre: `/gr` rolar em segredo, `/narrar`, `/cena`.

### Uma luta, do começo ao fim

1. O Mestre abre o combate e escolhe o mapa: em branco, imagem, masmorra gerada ou biblioteca.
2. Arrasta as peças para o mapa. Os jogadores ainda não veem nada.
3. Chama a iniciativa. Cada jogador rola a sua, e o Mestre começa a rodada 1.
4. Na sua vez, cada um anda e faz uma ação: atacar, magia, habilidade, item ou correr.
5. O Mestre encerra e escolhe se a vida e a mana voltam para as fichas.

## 4. Defeitos

Os 13 primeiros da lista antiga foram corrigidos em 23/12/2026: vida das criaturas, paredes que sumiam, peça que pulava ao tocar no vazio,
reforço sem vez, desfazer que apagava dano, NPC que voltava ao normal, magia sem mana, curado que continuava caído, vez pulada,
chat escondido, mapa pequeno no celular, ação livre travada e gravações ao mesmo tempo.

### Dependem de mexer no banco (precisam da sua autorização)

| O que acontece | O que falta |
|---|---|
| O navegador do jogador recebe os dados das peças ocultas. Não aparecem na tela, mas alguém curioso consegue achar | O banco precisa filtrar antes de enviar |
| O jogador não tem anotação só dele: as notas dos jogadores podem ser lidas pela mesa | Uma permissão nova para notas particulares |

As funções do combate agora têm cópia em `supabase-combate.sql`. A criação das tabelas do combate ainda não está no projeto.

### Para os defeitos não voltarem

`npm test` roda a vitrine, a área logada e a mesa com um banco de mentira (`tests/apoio/`). Nenhum teste toca nas mesas de verdade.
Nada é publicado com teste falhando.

## 5. Ideias para depois

Anote aqui em vez de começar.

-
