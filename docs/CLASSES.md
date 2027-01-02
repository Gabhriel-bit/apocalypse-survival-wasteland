# Classes do jogador e pontos de atributo (26.12.7.0)

Na primeira entrada no mundo, cada jogador escolhe uma classe e gasta 3 pontos em extras. Os bônus são permanentes
(continuam depois da morte), só ajudam (não há penalidade) e os itens iniciais saem uma vez só. A partir da 26.12.8.0
a classe e os 3 pontos se escolhem só dentro do ônibus de abertura (docs/CINEMATICAS.md), também num mundo que já existia; o
Retraining Manual abre a mesma passagem, sem a viagem. Todo texto do jogo é em inglês.

## Classes

| Classe | Bônus | Itens iniciais |
|---|---|---|
| Athlete | +15% velocidade, +20% nado, −50% dano de queda | espada de pedra, botas de couro, cantil (cheio, água purificada), 8 tochas, 8 pães |
| Marksman | −20% recuo, +15% velocidade de recarga, +20% dano na cabeça | Glock 17 com o carregador cheio (17), 60 balas 9mm, espada de pedra, 8 tochas, 4 pães |
| Miner | +25% velocidade de mineração, +1 bloco de alcance, 10% de chance de minério extra | picareta de ferro, capacete de couro, 32 tochas, 4 pães |
| Medic | +2 corações, +20% cura recebida, resistência à infecção de 25% para 50% | espada de pedra, 4 bandagens, 1 medkit, 4 águas purificadas, 8 tochas, 4 pães |
| Scavenger | 20% de chance de 1 item extra por baú de loot, 10% de chance de dobrar os drops de zumbi, +10% XP | mochila básica, machado de pedra, pé de cabra, 8 tochas, 4 pães |
| Ex-Con | +20% dano corpo a corpo, −25% desgaste da arma ao bater, +15% resistência a empurrão | pé de cabra, peitoral de couro, 2 bandagens, 8 tochas, 4 pães |
| Carpenter | +30% velocidade ao cortar madeira, o dobro de madeira dos móveis, +10% velocidade de ataque com machado | machado de ferro, 8 barricadas de carvalho, 8 tochas, 4 pães |
| Electrician | −50% dano de choque e de fogo, 20% mais peças dos móveis, +1 bloco de alcance | espada de pedra, chave de fenda, carretel de cobre, 2 lanternas, 4 pães |
| Diner Cook | a comida enche 20% mais, −20% consumo de sede, +1 coração | espada de pedra, defumador, cantil (cheio, água purificada), 8 tochas, 8 pães |

- **Minério extra:** 1 unidade do que o minério larga, com a ferramenta certa. Não conta com toque suave.
- **Item extra do baú:** sai da tabela do próprio baú, uma vez por baú e jogador (o Lootr guarda quem já abriu).
- **Dobro de drops:** não vale para chefes (Immortal, Dead Beard, Mutant Zombie, Mutant Brute, boss e miniboss do Apotheosis),
  zumbis de jogador, Mutant Core, amostras do Lázaro, itens que não empilham e o que o zumbi tinha na mão.
- **+10% XP:** o Apothic Attributes corta a fração (5 XP × 1,1 = 5). O script guarda a fração e paga quando completa 1 ponto:
  100 zumbis de 5 XP dão 550.

- **Desgaste do Ex-Con:** só o que a mão gasta batendo. Cavar ou cortar gasta o de sempre. Com Caretaker, 25% e depois 25% do que sobra.
- **Corte do Carpenter:** tudo que é de machado (`minecraft:mineable/axe`), com ou sem machado na mão. O script entra por último no evento,
  porque o Tree Harvester refaz a velocidade ao derrubar uma árvore.
- **Madeira e peças:** valem para o que um móvel do mundo larga, ao desmontar e ao quebrar (docs/DESMONTAR.md). As listas são `MADEIRAS` e
  `PECAS`. O Electrician ganha uma peça a mais com 20% de chance por peça. **Um móvel posto por um jogador rende o de sempre:** senão levar,
  pôr e desmontar daria material. Mesa de reciclagem do Apotheosis e receitas não mudam com a classe.
- **Choque e fogo:** os tipos de dano estão em `data/apocalypse/tags/damage_type/shock_and_fire.json`: todo o fogo do jogo e dos mods, raio,
  fio e cerca eletrificados, bobinas de Tesla e as armadilhas elétricas do SecurityCraft.
- **Comida do Diner Cook:** mede o que a barra subiu, venha de onde vier, e guarda a fração até completar um ponto. Com Camel, a sede cai 20%
  e depois 20% do que sobra.

## Extras

O jogador começa com 3 pontos, sem repetir extra. Lista completa: 19 pontos.

| Extra | Pontos | Efeito |
|---|---|---|
| Critical Eye | 2 | +15% de chance de crítico (bala e corpo a corpo) |
| Armor Breaker | 2 | ignora 15% da armadura do alvo |
| Evasive | 2 | +8% de esquiva |
| Bloodthirst | 2 | 2% do dano físico causado volta como vida |
| Lucky | 1 | +1 sorte, soma com a do tier do mundo |
| Brawler | 1 | +15% dano corpo a corpo |
| Quick Hands | 1 | +10% velocidade de ataque |
| Thick Skin | 1 | +2 armadura |
| Heavy Footed | 1 | +25% resistência a repulsão |
| Weatherproof | 1 | +3 graus de resistência a calor e frio |
| Light Eater | 1 | −20% consumo de fome |
| Camel | 1 | −20% consumo de sede |
| Quiet Steps | 1 | −20% do alcance do barulho do jogador, tiros incluídos |
| Surefooted | 1 | sobe 1 bloco sem pular |
| Caretaker | 1 | −25% desgaste de ferramentas, armas e armaduras |

**Bloodthirst** conta o dano antes da armadura do alvo, no corpo a corpo (Apothic Attributes) e nas balas (Modern Ragnarok).

**Limites do Quiet Steps:** o impacto da bala onde ela acerta, os veículos e a porcentagem mostrada no painel do Mob Senses não
mudam.

## Comprar pontos

Botão ao lado do de estatísticas no inventário. Preço da compra número *n* (no máximo 16, que completam a lista):

- XP: `300 × n^1,5` pontos
- diamantes: `2 × n`
- Mutant Core: `n − 3`, a partir da 4ª compra
- Advanced Control Circuit: `2 × (n − 7)`, a partir da 8ª

O preço é pago num depósito: XP (clique 1 nível, Shift 10, Ctrl tudo) e um espaço por item. Nada passa do preço, não há taxa e
tudo volta ao fechar a tela, trocar de tela ou dimensão, morrer (antes da perda), sair, parar o servidor ou, se o jogo cair, no
próximo login. Com o inventário cheio, o item cai aos pés. Pontos comprados não se perdem.

### Ritmo medido

Uma pessoa só, com um minuto por noite e tudo que nasceu perto morto na hora: é o ritmo de ganho por morte, não o de uma noite
jogada.

| Noite | Mortes | XP por morte | Mutant Cores por 100 mortes |
|---|---|---|---|
| dia 7 (horda) | 797 | 10,2 | 3,4 |
| dia 10 | 774 | 10,2 | 0,3 |
| dia 28 (horda) | 685 | 10,6 | 6,9 |
| dia 30 | 700 | 11,0 | 2,9 |
| dia 98 (horda) | 921 | 14,5 | 5,0 |
| dia 100 | 960 | 15,0 | 2,2 |
| dia 196 (horda) | 893 | 19,1 | 5,3 |
| dia 200 | 972 | 21,2 | 3,0 |

O XP por morte passa dos 5 do zumbi comum por causa dos zumbis especiais e dos tiers.

Estimativa com esses números (não foi jogada), sem gastar XP em encantamento. "Leve" mata metade de cada horda e 15 zumbis por
dia; "pesado" mata a horda inteira e 40 por dia. Compras que o XP e os núcleos acumulados pagam:

| Até o dia | Leve: XP | Leve: compras (XP / núcleos) | Pesado: XP | Pesado: compras (XP / núcleos) |
|---|---|---|---|---|
| 10 | 2.400 | 2 / 5 | 5.800 | 4 / 6 |
| 30 | 9.800 | 5 / 10 | 22.700 | 7 / 14 |
| 100 | 62.000 | 11 / 16 | 136.000 | 16 / 16 |
| 200 | 222.000 | 16 / 16 | 475.000 | 16 / 16 |

A lista inteira custa 132.623 XP, 272 diamantes, 91 núcleos e 90 circuitos. O XP é o que limita; os núcleos sobram. Os preços
propostos foram mantidos: quem joga leve completa a lista entre os dias 100 e 200, e quem joga pesado, perto do 100. Para
atrasar, suba o 300 da fórmula de XP; mexer nos núcleos quase não muda o ritmo.

## Retraining Manual

4 diamantes, 2 Precision Mechanisms, 2 chapas de aço e 1 livro. Abre a passagem do ônibus de abertura, sem a viagem
(`cbAbreManual`, em `client_scripts/cine_omnibus.js`): primeiro a classe, depois os extras. ESC fecha sem gastar o manual. O mundo segue
atrás e ninguém o protege. A tela antiga de classes não existe mais. O manual devolve todos os pontos (comprados também) e é
gasto ao confirmar. Pode manter a classe e mudar só os extras. Não dá itens iniciais nem baixa o preço do próximo ponto. Espera de
3 dias do jogo entre trocas.

## Arquivos

| Arquivo | Papel |
|---|---|
| `startup_scripts/classes.js` | listas, preços, itens novos, eventos do Forge |
| `startup_scripts/classes_tela.js` | medidas, contêiner da tela de atributos, botão do inventário |
| `server_scripts/classes.js` | dados, atributos, bônus com lógica própria, validação, manual |
| `server_scripts/classes_atributos.js` | conta do XP, depósito, compra e devolução |
| `client_scripts/classes.js` | desenho da tela de atributos e respostas do servidor |
| `client_scripts/cine_omnibus.js` | a passagem: primeira escolha e Retraining Manual |
| `scripts/gen_classes_art.py` | texturas |
| `test-kit/.../zz_selftest_classes.js` | autoteste: `/kubejs custom_command apoc_selftest_classes` |

Dados do jogador: `KubeJSPersistentData.apoc_classes` (formato no cabeçalho de `startup_scripts/classes.js`). Para mudar um valor,
edite `global.CLASSES`. Para um extra novo, acrescente uma linha com um número de UUID nunca usado (classes: até 17; extras: 21 a 32) e um ícone em `extras()` do
gerador; o custo total e o máximo de compras se recalculam.

O depósito de XP repete a ideia do Experience Holder do Just Dire Things (MIT), com código próprio e sem a taxa de 1 nível.
