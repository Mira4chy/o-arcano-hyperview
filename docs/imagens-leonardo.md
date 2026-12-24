# Imagens para gerar no Leonardo.Ai

> **23/12/2026: as cinco chegaram, foram aprovadas e já estão no site.** Nada pendente.
> A cena usada é "Cinco aventureiros no observatório"; "Ritual sob o eclipse" fica de reserva.
> Os originais ficam em `assets/images/arcanos/entrada/`, só neste computador.

São **4 imagens indispensáveis** e **1 opcional**. O resto do site fica com as artes que já existem.

| Ordem | Arquivo | Onde aparece | Formato |
|---|---|---|---|
| 1 | `cena-ritual.png` | Fim da página, "Chame seu grupo" | 16:9, deitado |
| 2 | `arcano-mago.png` | Carta O Mago na capa. O rosto também vira a peça da Lia | 3:4, em pé |
| 3 | `retrato-nara.png` | Foto de perfil da Nara Quill | 1:1, quadrado |
| 4 | `retrato-teo.png` | Peça do Teo no mapa | 1:1, quadrado |
| Opcional | `arcano-sacerdotisa.png` | Carta A Sacerdotisa na capa | 3:4, em pé |

Salve em `assets/images/arcanos/entrada/`, com esses nomes. Se ficar em dúvida entre duas variações, mande as duas: `arcano-mago-a.png` e `arcano-mago-b.png`. Eu olho e digo **aprovada** ou **refazer**, com o prompt corrigido.

## Como configurar

1. **Modelo: Auto** (Auto Image). A ajuda oficial diz que os tokens grátis do dia só servem para o Auto Image e o Auto Video. O Leonardo escolhe o modelo sozinho.
   - **Segunda opção: Leonardo Phoenix**, só se ele aparecer liberado na sua conta sem pedir pagamento. Uma página da ajuda ainda diz que ele vale no gratuito, mas a página de geração diz que não.
2. **Private Mode: ligado**, antes de gerar. Se estiver bloqueado na sua conta, a imagem fica pública.
3. **Formato:** o da tabela, no maior tamanho que não peça pagamento. Se não houver 3:4, use 2:3.
4. **Estilo:** nenhum, se der para escolher. O estilo já está no prompt.
5. **Quantidade:** comece com 2 por prompt. O custo aparece no botão Generate. São 150 tokens grátis por dia, e o que sobra não acumula.
6. **Prompt negativo:** não confirmei se o Auto aceita, então os prompts já dizem o que evitar. Se aparecer o campo "Negative Prompt", cole isto:

```text
text, letters, numbers, logo, watermark, signature, frame, border, extra fingers, deformed hands, crossed eyes, extra limbs, photo, 3D render, glossy plastic skin, airbrushed, chibi, childlike, uniform lineart, rainbow colors, heavy bloom
```

## 1. cena-ritual.png

**Por quê:** a frase é "Chame seu grupo", mas a cena de hoje é um castelo vazio. Falta gente em volta da mesa.

```text
Wide cinematic dark fantasy painting, 16:9. Five adult adventurers of different ages, builds and skin tones gather around a large round stone ritual table in a vast ancient observatory. They lean in like a group of friends in the middle of a tense game. The table sits right of center, at about 60 percent of the image width, and all five figures stay close around it, in the right two thirds of the picture. The tabletop is carved with plain concentric circles, and a warm vermilion and gold glow rises from its center, lighting the faces and hands from below. This glow is the only light source. High behind them, a huge dark round window shows a thin pale eclipse ring in a deep violet sky.
The whole left third and the entire bottom quarter of the image are calm, empty, very dark violet shadow with almost no detail. Generous empty space above the heads, nobody cropped by the edges.
Opaque digital gouache, semi-realistic dark fantasy illustration, faceted masses of color, firm angular visible brushstrokes, uneven hand-painted finish, broken dark contours heavier on the silhouettes, hard edges at the focus and lost edges in the background. Palette of deep violet ink, bone white and a small amount of sealing-wax red. Natural hands and faces, simple gestures. A purely pictorial image with no writing, no symbols that look like letters, no border and no watermark.
```

**Ao escolher:** o canto de baixo à esquerda precisa ser escuro e vazio, porque o texto fica ali. Conte as pessoas e confira mãos e rostos. A mesa não pode ficar colada na borda direita, porque o celular mostra só uma faixa em pé da imagem.

## 2. arcano-mago.png (carta e peça da Lia)

**Por quê:** a imagem atual aparece na carta e na peça da Lia. Nas duas, o rosto está pequeno, escuro e virado para cima.

```text
Vertical 3:4 dark fantasy painting of an adult woman in her early thirties, a wandering mage, shown from the waist up and facing the viewer. Her face is large, clear and well lit, placed in the upper third of the image and centered horizontally, with empty space above her head. Brown skin, strong nose, dark curly hair loosely tied back, calm and daring look straight at the viewer, mouth closed. She wears a layered dark violet travelling coat with a bone-colored collar and one small sealing-wax red clasp. One hand is raised beside her shoulder, holding a small sphere of pale violet light. The other hand rests low on a stone table with a plain cup, a short blade, a wooden staff and a blank coin. The sphere is the only light source and it lights her face from the side, with a narrow rim light on the hair.
Simple dark violet background with one large faint circle behind her head.
Opaque digital gouache, semi-realistic dark fantasy illustration, faceted masses of color, firm angular visible brushstrokes, uneven hand-painted finish, broken dark contours heavier on the silhouette, hard edges on the face and lost edges in the background. Palette of deep violet ink, bone white and a tiny accent of red. Correct anatomy, five fingers on each hand, modest clothing. A purely pictorial image with no writing, no border and no watermark.
```

**Ao escolher:** prefira a de rosto mais claro e olhar mais firme. A mão e a luz não podem cobrir o rosto. Confira os dedos. Eu recorto a peça da Lia dessa mesma imagem, e só peço um retrato separado se o recorte não funcionar.

## 3. retrato-nara.png

**Por quê:** a Nara é uma pessoa, e o perfil dela mostra um monstro de máscara.

```text
Square 1:1 dark fantasy portrait of an adult woman of about fifty, a storyteller and game master, head and top of the shoulders only. Her face fills most of the frame, centered, turned very slightly to one side, with both eyes visible. Black woman with deep brown skin, short natural gray hair, fine lines around the eyes, one eyebrow slightly raised and a knowing half smile with closed lips, as if she already knows how the story ends. Dark high-collared robe with a thin bone-colored trim. A single warm amber candle glow from below and to the left is the only light source, and her whole face stays readable.
Plain, very dark violet background with no objects.
Opaque digital gouache, semi-realistic dark fantasy illustration, faceted masses of color, firm angular visible brushstrokes, uneven hand-painted finish, broken dark contours heavier on the silhouette, hard edges on the face and lost edges elsewhere. Palette of deep violet, bone and amber. Simple, bold shapes that stay readable at a very small size. A purely pictorial image with no hands, no writing, no border and no watermark.
```

**Ao escolher:** os dois olhos precisam estar alinhados. O topo da cabeça e o queixo devem caber num círculo. Prefira a expressão com mais personalidade, não a mais "bonita".

## 4. retrato-teo.png

**Por quê:** hoje o Teo é o recorte de um lince, e no mapa não dá para entender quem é.

```text
Square 1:1 dark fantasy portrait of an adult man in his late twenties, a scout, head and top of the shoulders only. His face fills most of the frame, centered, in a slight three-quarter view, with both eyes visible. Light olive skin, short messy copper-brown hair, light stubble, a small old scar across one eyebrow, alert sideways glance and a dry, almost amused expression with closed lips. A worn gray-blue hood is lowered around his neck, with a simple leather strap on one shoulder. A single cool blue lantern light from the right is the only light source, and his whole face stays readable, with a narrow rim light on the hair.
Plain, very dark violet background with no objects.
Opaque digital gouache, semi-realistic dark fantasy illustration, faceted masses of color, firm angular visible brushstrokes, uneven hand-painted finish, broken dark contours heavier on the silhouette, hard edges on the face and lost edges elsewhere. Palette of deep violet, slate blue and bone. Simple, bold shapes that stay readable at a very small size. A purely pictorial image with no hands, no writing, no border and no watermark.
```

**Ao escolher:** diminua a imagem até o tamanho de uma unha. Se ainda der para ver que é uma pessoa olhando de lado, serve. O capuz não pode cobrir a cabeça.

## Opcional: arcano-sacerdotisa.png

**Por quê:** a garça atual é bonita, mas aparece na capa, no mural e na tela de entrar. Só gere esta se sobrar vontade depois das quatro.

```text
Vertical 3:4 dark fantasy painting of an adult high priestess in her forties, seated and facing the viewer, shown from the knees up. Her face is large and clear, placed in the upper third and centered, with empty space above her head. East Asian features, long straight black hair with one white streak, serene and unreadable expression, eyes open. She wears heavy dark blue and violet robes with a plain bone-colored crescent headpiece. Both hands rest on a closed, unmarked book in her lap. Behind her stand two simple stone pillars, one dark and one pale, with a thin veil between them. A pale moonlight glow behind the veil and a soft reflection from it on her face are the only light.
Opaque digital gouache, semi-realistic dark fantasy illustration, faceted masses of color, firm angular visible brushstrokes, uneven hand-painted finish, broken dark contours heavier on the silhouette, hard edges on the face and lost edges in the background. Palette of deep violet ink, midnight blue and bone white. Correct anatomy, five fingers on each hand, modest clothing. A purely pictorial image with no writing, no border and no watermark.
```

**Ao escolher:** rosto claro, mãos certas e livro sem letras.

## O que fica como está

- As criaturas do bestiário, no mural e na faixa "Um mundo pronto".
- A Torre, a capa do perfil da Nara, a crônica e a tela de entrar.
- Dados, molduras, sigilos e ícones, que são feitos em código.

## Licença: leia antes de publicar

> **As imagens que estão no site vieram do ChatGPT, não do Leonardo** (os arquivos trazem essa marca de origem).
> Pelos [termos da OpenAI](https://openai.com/policies/row-terms-of-use/), o resultado é de quem gerou, até onde a lei permite, mas pode não ser único.
> O que segue abaixo vale só para imagens feitas no Leonardo.

O site terá assinatura, então isto importa. Conferi em 23/12/2026.

- **Pode usar comercialmente**, mesmo no gratuito. [Ajuda oficial](https://intercom.help/leonardo-ai/en/articles/8044018-commercial-use-and-ownership)
- **Mas a dona da imagem gratuita é o Leonardo.Ai, não você.** Você recebe uma licença de uso sem prazo, no mundo todo, sem pagar royalties. Ela não é exclusiva. (Mesma página.)
- **Para ser dona**, gere com assinatura ativa ou com tokens comprados. O Private Mode não muda quem é dono. (Mesma página.)
- **Privacidade:** a ajuda oficial diz que o Private Mode existe também no gratuito. Imagem pública pode ser vista e usada por outras pessoas, aparecer em buscadores e treinar a IA deles. [Ajuda oficial](https://intercom.help/leonardo-ai/en/articles/8044029-private-public-images)
- **Tokens e modelo:** 150 por dia, só no Auto. [Tokens](https://intercom.help/leonardo-ai/en/articles/9044700), [como gerar](https://intercom.help/leonardo-ai/en/articles/8942360-how-to-generate-images-with-leonardo-ai)

**Minha sugestão:** o gratuito serve para estas imagens. Para algo que precise ser só seu, como logotipo ou mascote, não use.

**Não consegui confirmar:**
- O texto dos Termos de Serviço e a página de preços, porque o site deles bloqueou a minha leitura. Leia a cláusula 8 dos [Termos](https://leonardo.ai/terms-of-service/) antes de publicar.
- Se o Private Mode está mesmo liberado na sua conta. Dois sites de avaliação, em novembro de 2026, dizem que não: [teste 1](https://www.ai-media-studio.com/leonardo-ai-review), [teste 2](https://aitoolsquare.com/visual-and-graphic-design/image-generation/leonardo-ai-review/).
- Quais formatos e tamanhos o Auto libera no gratuito. O teste 1 recebeu 1344 x 768 em 16:9 e gastou 8 tokens por imagem.
- Se o Phoenix ainda abre no gratuito. [A página dele](https://intercom.help/leonardo-ai/en/articles/9698289-leonardo-phoenix-leonardo-ai-s-foundational-model) diz que sim, e a de geração diz que não.
