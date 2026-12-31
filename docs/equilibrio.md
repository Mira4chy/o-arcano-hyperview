# Equilíbrio de itens e magias

Proposta de 26/12/2026. **As armas, as partes vitais e o estado escondido já estão programados** (`assets/js/sistemas/arcano.js`, em `combate.armas`) e explicados em Sistemas › Armas Medievais. Defesa, magias, cura e preços ainda não foram aprovados. Meta: uma arma comum derruba um Humano iniciante em uns 10 acertos.

Os acertos são o valor do meio de 1.000 a 3.000 lutas simuladas com as regras do mapa: atributo de 1d6, parte sorteada pelo Destino e nenhuma cura.

## A regra que mudou: partes vitais

Antes, a criatura só caía quando **todas** as partes chegavam a 0. O golpe que caía numa parte já zerada se perdia. Por isso, nem uma arma de 12d8 baixava de 17 acertos.

**Agora:** a criatura cai quando **uma parte vital** chega a 0. Nas raças, são Cabeça, Peito e Abdômen. Nas criaturas, o nome da parte decide (cabeça, pescoço, tórax, corpo e parecidos), e o Mestre pode marcar outra coisa no bloco Vida. Sem parte vital, vale a regra antiga.

| Alvo, contra 3d6 | Regra antiga | Com partes vitais |
|---|---|---|
| Humano, sem defesa | 61 | 11 |
| Lince Véu-Cinza (DF 1) | 36 | 8 |
| Viúva de Cera (DF 3) | 89 | 14 |
| Baleia de Teto (DF 4) | 208 | 37 |
| Dragão (DF 5) | 468 | 96 |

Braço ou perna a 0 não derruba. O que acontece com eles ainda precisa de regra.

## Armas

As 11 armas foram escolhidas em 26/12/2026. Números de arma comum:

| Arma | Dano | Atributo | Mãos | Alcance | Mecânica |
|---|---|---|---|---|---|
| Espada | 3d6 | Força | Uma | 1q | **Guarda:** ao acertar, +1 de DA até o fim do seu próximo turno |
| Espada de duas mãos | 2d10 | Força | Duas | 1q | **Varrer:** ao acertar, outro inimigo encostado em você sofre metade do dano |
| Adaga | 2d6 | Destreza | Uma | 1q | **Emboscada:** escolhe a parte do corpo com Destino 7 ou mais. Se o alvo não vê você, escolhe sempre e dobra os dados (4d6) |
| Machado | 2d8 | Força | Uma | 1q | **Sangrar:** 1d4 na mesma parte, no fim do próximo turno do alvo. A DF reduz |
| Martelo | 3d6 | Força | Duas | 1q | **Esmagar:** ignora 1 nível de DF |
| Lança | 3d6 | Destreza | Duas | 2q | **Distância:** acerta a 2q, por trás de um aliado |
| Chicote | 2d8 | Destreza | Uma | 3q | **Prender:** ao acertar, o alvo não anda no próximo turno. Não vale dois turnos seguidos |
| Manoplas | 2d4 | Força | Duas | 1q | **Sequência:** dois ataques na mesma ação |
| Arco | 3d8 | Destreza | Duas | 8q | **Cadência:** atira todo turno. Metade dos dados com inimigo encostado |
| Besta | 6d8 | Destreza | Duas | 8q | **Tiro pesado:** gasta uma ação para recarregar. Metade dos dados com inimigo encostado |
| Cajado | 1d6 | Inteligência ou Sabedoria, a maior | Uma | 1q | **Canalizar:** +1 no Resultado Final das suas magias |

### Atributo

O atributo dá os dados do **ataque**, não do dano. O dano vem da arma e da raridade. A nota 10 não dá dado nenhum: sobra o Destino. A partir de 12, cada 2 pontos dão 1d6. Conta exata contra a DA de quem se defende com nota 10 e com nota 12:

| Nota | Dados | Acerto contra nota 10 | Acerto contra nota 12 |
|---|---|---|---|
| 10 | 0d6 | 54% | 29% |
| 12 | 1d6 | 77% | 53% |
| 14 | 2d6 | 91% | 75% |
| 16 | 3d6 | 98% | 89% |
| 18 | 4d6 | 100% | 96% |

As simulações de turnos deste documento foram feitas quando a nota 10 ainda dava 1d6.

### Emboscada

- **Vale quando** o alvo não vê quem ataca: escondido, no escuro, ou com o alvo sob Cegueira.
- **Esconder-se** gasta a ação: teste de Destreza contra Sabedoria do inimigo, fora da linha de visão dele.
- **Atacar revela** quem estava escondido.
- Começar a luta escondido derruba em 17 turnos, contra 18 sem isso. Esconder-se de novo a cada ataque leva 20. Se todo ataque fosse emboscada, seriam 8: invisibilidade que não acaba ao atacar deve ser rara.

### Simulação

Duelos de iniciante contra iniciante, com partes vitais. A coluna "turnos" conta os erros: com atributos iguais, cerca de metade dos ataques acerta.

| Arma | Turnos para derrubar | Vitórias, começando encostado | Vitórias, começando a 8q |
|---|---|---|---|
| Espada | 20 | 58% | 55% |
| Espada de duas mãos | 19 | 58% | 55% |
| Adaga | 18 | 59% | 54% |
| Machado | 19 | 62% | 58% |
| Martelo | 20 | 56% (75% contra DF 5) | 52% |
| Lança | 21 | 57% | 45% |
| Chicote | 24 | 48% | 41% |
| Manoplas | 20 | 53% | 51% |
| Arco | 16 | 16% | 36% |
| Besta | 15 | 34% | 52% |

- O arco e a besta batem mais por turno, mas perdem quando alguém encosta. Precisam de um aliado na frente.
- O duelo não mede Varrer (só vale contra dois inimigos) nem Canalizar. O +1 do cajado leva o acerto das magias de 53% para 60%.

### Raridade

Cada raridade acima de Comum soma 1 dado (a besta soma 2) **ou** melhora a mecânica. Exemplo: um chicote Incomum pode ter 3d8, ou continuar com 2d8 e prender por mais tempo. As versões mais raras ainda não foram simuladas.

| Raridade | Preço |
|---|---|
| Comum | 1 a 20 moedas |
| Incomum | 25 a 80 |
| Raro | 100 a 300 |
| Épico | 400 a 1.000 |
| Lendário | Não se vende |
| Único | Decidido caso a caso |

## Defesa

Com DF 2, os 11 acertos viram 14. Com DF 3, viram 17.

| Raridade | Armadura | Escudo ou acessório |
|---|---|---|
| Comum | 1 | 0 |
| Incomum | 2 | 1 |
| Raro | 3 | 1 |
| Épico | 4 | 1 |
| Lendário | 4 | 2 |

O nível máximo da soma é 6, que corta 75% do dano.

## Magias

O Humano começa com 15 de mana e desmaia se chegar a 0, então gasta no máximo 14.

| Custo | Um alvo | Em área | Usos de um Humano (15) | Usos de um Elfo (40) |
|---|---|---|---|---|
| 1 MP | 3d6 | 2d6 | 14 | 39 |
| 3 MP | 4d6 | 3d6 | 4 | 13 |
| 5 MP | 6d6 | 4d6 | 2 | 7 |
| 8 MP | 8d6 | 6d6 | 1 | 4 |
| 12 MP | 10d6 | 8d6 | 1 | 3 |

- Aplicar um efeito da Lista de Efeitos custa 1 dado de dano ou +1 MP.
- Magia mantida por turno cobra metade do custo, arredondando para cima.
- Magia paga com HP: 3 HP no lugar de cada MP.

## Cura

| Raridade | Poção | Preço |
|---|---|---|
| Comum | 3d6 | 10 moedas |
| Incomum | 5d6 | 35 |
| Raro | 8d6 | 120 |

Uma poção comum desfaz cerca de um golpe de arma comum.

## O que é palpite

- **Preços:** o livro não diz quanto um personagem ganha.
- **Custos por efeito, manutenção e HP:** não foram simulados. Precisam de teste na mesa.
