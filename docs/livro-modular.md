# Livro modular

25/12/2026. O livro do Arcano feito com peças que outro sistema possa usar depois. **Por enquanto só existe o Arcano**: nada de conteúdo de outros sistemas entra aqui.

Situação: **Magias prontas** (lista, página, criação e edição, no livro e nas mesas). O resto está na lista de etapas.

## Como funciona

| Arquivo | O que faz |
|---|---|
| `assets/js/blocos.js` | As telas: criar, carta, lista e página. Não sabe nenhuma regra de jogo |
| `assets/js/sistemas/arcano.js` | As regras do Arcano em listas: atributos, efeitos, blocos, moldes e a frase da carta. O combate lê daqui também |
| `assets/js/app.js`, "PARTES EM BLOCOS" | Liga as telas ao banco. Uma parte nova do livro é uma linha em `LIVRO_EM_BLOCOS` |

- **Bloco:** um grupo de campos (Custo, Dano, Tempo…) que se põe e se tira. Tirar não perde o que foi escrito até sair da tela.
- **Molde:** com quais blocos cada tipo começa. Magia ativa começa com Dano; passiva, com Quando funciona e Bônus.
- **Outro sistema** seria outro arquivo em `assets/js/sistemas/`, sem mexer nas telas.

## Os três sistemas usados como medida

D&D 5e, Tormenta20 e Ordem Paranormal. Não achei um ranking oficial recente do Brasil. A escolha vem do [relatório do Roll20 de 2021](https://blog.roll20.net/posts/the-orr-report-q4-2021), com D&D em primeiro e Tormenta entre os dez, e de uma [pesquisa de acessos de 2026](https://brasilinovador.com.br/us-media-aponta-lideranca-de-games-e-rpg-nacional-em-acessos-em-2026/), com Ordem Paranormal em quinto entre as comunidades do Fandom no Brasil. É um indício, não uma contagem de mesas.

O que uma magia pede em cada um:

| Bloco | Arcano | D&D | Tormenta | Ordem |
|---|---|---|---|---|
| O que é | Tipo, afinidade, classificação | Nível, escola | Círculo, escola | Elemento, círculo |
| Custo | MP ou HP | Espaço de magia (o nível) | PM | PE |
| Alcance e área | Quadrados | Pés ou metros | Curto, médio, longo | Curto, médio, longo |
| Como acerta | Ataque contra a DA | Ataque ou salvaguarda | Resistência | Resistência |
| Se o alvo resistir | Não tem | Metade ou nada | Metade, parcial, anula | Metade, parcial, anula |
| Dano ou cura | Sim | Sim | Sim | Sim |
| Tempo | Ação, duração, manter por turno | Ação, duração, concentração | Execução, duração, sustentada | Execução, duração, sustentada |
| Paga mais, muda algo | Efeitos adicionais | Nível maior | Aprimoramentos | Discente e Verdadeiro |
| Descrição | Sim | Sim | Sim | Sim |

**Conclusão:** os quatro cabem em nove blocos. Mudam os nomes, as opções e a conta, não a forma da tela. As colunas de Tormenta e Ordem vêm de fontes da comunidade e de conhecimento geral, não dos livros: confira neles antes de criar esses sistemas.

O teste `tests/e2e/livro.spec.js` monta o painel com a forma dos três (`tests/apoio/sistemas-exemplo.js`, que o site não carrega), preenche e salva. Isso prova o **painel**. O mapa ainda só sabe rolar as regras do Arcano: resistência com metade do dano e magia que cresce com o nível teriam de ser feitas junto com o sistema que precisar delas.

## O que o estudo encontrou

### Visual

Cada parte do livro foi feita numa época e ficou com um estilo próprio.

| Parte | Hoje | Problema |
|---|---|---|
| Magias | Livro aberto dentro de moldura dentro de moldura | Brilho e degradê que o `visual.md` proíbe; no celular, "Anterior" e "Próxima" ocupam meia tela antes da magia |
| Itens | Fichas em carrossel de 3 | Só 3 à vista por vez; é o único formulário já no estilo novo |
| Bestiário | Painéis vermelho-escuros | Letra pequena, tudo dentro de caixas |
| Raças | "Atlas", com losangos e verde | Numeração 01 a 06 e "ARQ-01", que o `visual.md` manda evitar |
| Regras, Histórias, Cenários | Capa verde lisa quando não há imagem | O botão diz "Nova história" até dentro de Regras |

O `styles.css` tem 167 cores escritas à mão, fora da paleta. Os botões de criar têm cinco aparências diferentes.

### Criação

Medido num celular de 390 × 844, com o formulário recém-aberto:

| Formulário | Telas de rolagem | Campos à vista | Cores de texto |
|---|---|---|---|
| Magia | 5,8 | 28 | 15 |
| Criatura | 3,6 | 36 | 13 |
| Raça (só o 1º de 6 passos) | 2,4 | 10 | 16 |
| Item | 2,4 | 20 | 4 |

A criação de magia pede a mesma coisa duas vezes: dano, alcance e área aparecem no texto e de novo em "Uso em combate".

### Regras e dados

- **Já existe uma boa base.** "Uso em combate" é um formato só, usado por itens, magias e criaturas. Os 27 itens já têm esse campo salvo.
- **As 9 magias e as 36 habilidades de criatura não têm.** O mapa lê o texto delas e tenta deduzir o dano, o alcance e o efeito a cada uso. Pode errar sem ninguém perceber.
- **O Arcano está escrito dentro do código.** Atributos, DF e DM, mana, Destino (1d12) e lista de efeitos estão espalhados pelo `app.js`.
- **O banco só aceita o Arcano.** A mesa tem uma trava que recusa outro sistema, e as páginas do livro não dizem de qual livro são.
- **O combate no banco é quase todo neutro.** Turnos, movimento e vida servem a qualquer sistema. Só o cálculo de movimento cita "Destreza".

## Direitos autorais, para quando houver outro sistema

| Sistema | Pode? | Condição |
|---|---|---|
| D&D | Sim, o conteúdo do SRD 5.2.1 (licença CC-BY-4.0) | Dar o crédito. A licença não cobre a marca e o logotipo. Não há versão oficial em português: a tradução seria nossa |
| Tormenta20 | **Não pela licença aberta** | A licença da Jambô (v1.0, 24/06/2026, item 2.2.1) exclui aplicativos, sites e mesas virtuais. A exceção é a ficha preenchível (item 5.2). Para mais que isso, pedir autorização por escrito |
| Sistema próprio | Sim | Cada Mestre define atributos, recursos e nomes e cadastra o que é dele. Precisa entrar nos termos de uso |

Fontes: [SRD do D&D](https://www.dndbeyond.com/srd), [perguntas para criadores](https://www.dndbeyond.com/creator-faq) e [Licença Aberta da Jambô](https://jamboeditora.com.br/licenca-aberta/). Isto é um resumo, não parecer jurídico.

A estante no ar já mostra "Tormenta" como "em breve". Sugiro trocar por "Sistema próprio" até haver autorização.

## Etapas

1. **Magias.** Feita.
2. **Itens.** Os 9 tipos viram moldes; os 27 itens já têm os dados de combate salvos. Lista, página, criação e os itens da mesa.
3. **Criaturas.** Blocos de vida por parte, defesa e habilidades. As 36 habilidades passam por conferência, como as magias.
4. **Raças.** O formulário de 6 passos vira blocos.
5. **Regras, Histórias, Cenários e o resto.** Mesma lista e mesma página, com o texto no lugar dos blocos.

Cada etapa pode ir ao ar sozinha.

### Cuidados

- As 9 magias não foram convertidas no banco. O site lê o texto antigo e mostra um aviso para o Mestre; ao editar e salvar, a regra fica confirmada.
- Editar guarda os campos que o painel não mostra (Era, Linhagem) e o texto escrito em cada escopo.
