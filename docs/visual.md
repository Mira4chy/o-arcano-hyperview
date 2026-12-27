# Visual do Arcano

Tema: tarô e ritual. Noite violeta, cartas cor de osso, lacre vermelho e círculos de invocação.
Tudo sai das variáveis de `assets/css/arcano.css`. Não invente cor, tamanho de letra ou canto fora delas.

## Cores

| Nome | Uso |
|---|---|
| `--n0` a `--n4` | Fundos, do mais escuro ao mais claro |
| `--osso`, `--osso-2`, `--osso-3` | Textos: principal, apoio e detalhe |
| `--lacre` | O botão que faz a coisa principal da tela |
| `--arcana` | O que está escolhido, e a sua vez |
| `--seiva`, `--mana`, `--corte` | Vida, mana e perigo |

## Regras

- **Letras:** Grenze Gotisch só em títulos. Alegreya Sans em todo o resto. São 9 tamanhos, de `--t1` a `--t9`.
- **Botões:** uma família só (`.bt`). No máximo um botão de lacre por bloco.
- **Superfícies lisas:** sem brilho, vidro, degradê roxo ou preto com dourado.
- **Evitar:** etiquetas em maiúsculas espaçadas, numeração 01/02/03, emoji como ícone, depoimento ou número inventado.
- **Céu:** `cosmos.js` desenha as estrelas atrás de tudo, na vitrine e na área logada. Dentro da mesa ele não aparece.
- **Cartas:** chegam de costas e viram uma vez; o lacre bate depois. O reflexo de folha metálica é o único brilho permitido.
- **Criaturas:** quem tem imagem mostra a imagem; quem não tem mostra o próprio sigilo.
- **Livros:** `#/Livros` é a estante, com todas as capas do mesmo tamanho. Dentro do Arcano, o índice fica sempre à vista: coluna no computador, faixa no celular. Parte vazia aparece como "em breve".
- **Movimento:** curvas `--sai` e `--mola`. Animação só em tela acima de 860 px e se a pessoa não pediu menos movimento. No celular, só a resposta ao toque.
- **Círculos de ritual:** `ArcanoSigilo.html('nome')` desenha sempre o mesmo círculo para o mesmo nome.
- **Imagens:** o mínimo. Pedidos passam pelo agente `diretor-de-arte` e ficam em `docs/imagens-leonardo.md`.

## Onde fica cada parte

`arcano.css` (base), `vitrine.css` (sem login), `salao.css` (área logada), `livro.css` (estante, índice, sumário e as telas em blocos: `.oficina` cria, `.acervo` lista, `.folha` mostra), `mesa.css` (chat e mapa). As cores do mapa ficam em `COMBAT_THEMES`, no `app.js`.

Mapa e peças: `terreno.js` (pisos e objetos: regra e desenho 2D), `token.js` (bordas do token), `atelie.js` (janela de token e miniatura) e `mini3d/` (tudo que é 3D). Os modelos do cenário e dos monstros saem de `ferramentas/cenario/cenario.py`, no Blender.
